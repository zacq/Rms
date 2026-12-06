import type {
  Account,
  Allocation,
  Charge,
  ChargePlan,
  ChargeType,
  Lease,
  Payment,
  Tenant,
  Unit,
} from '@/types/domain';

export interface ChargeLineSummary {
  charge: Charge;
  paidAmount: number;
  outstandingAmount: number;
}

export interface LedgerSummary {
  totalBilled: number;
  totalPaid: number;
  netBalanceDue: number;
  creditCarriedForward: number;
  breakdownByType: Record<ChargeType, { billed: number; paid: number; due: number }>;
  ageingBuckets: {
    '0-30': number;
    '31-60': number;
    '61-90': number;
    '90+': number;
  };
  awaitingHelb: boolean;
  lines: ChargeLineSummary[];
}

export interface WaterBillPreview {
  valid: boolean;
  error?: string;
  unitsConsumed: number;
  amountKes: number;
  anomalyFlagged: boolean;
}

/**
 * Computes water usage and cost, enforcing monotonic meter readings and >2x average anomaly detection.
 */
export function calculateWaterBill(
  previousReading: number,
  currentReading: number,
  ratePerUnit: number,
  minimumCharge: number,
  historicalAverageUnits: number
): WaterBillPreview {
  if (!Number.isFinite(currentReading) || currentReading < 0) {
    return {
      valid: false,
      error: 'Enter a valid non-negative meter reading.',
      unitsConsumed: 0,
      amountKes: 0,
      anomalyFlagged: false,
    };
  }
  if (currentReading < previousReading) {
    return {
      valid: false,
      error: `Reading (${currentReading}) cannot be lower than previous reading (${previousReading}).`,
      unitsConsumed: 0,
      amountKes: 0,
      anomalyFlagged: false,
    };
  }

  const unitsConsumed = Number((currentReading - previousReading).toFixed(2));
  const rawCost = Math.round(unitsConsumed * ratePerUnit);
  const amountKes = unitsConsumed > 0 ? Math.max(rawCost, minimumCharge) : minimumCharge;
  const anomalyFlagged = historicalAverageUnits > 0 && unitsConsumed > historicalAverageUnits * 2;

  return {
    valid: true,
    unitsConsumed,
    amountKes,
    anomalyFlagged,
  };
}

/**
 * Computes pro-rata rent for part-month move-in or full/half month rules.
 */
export function calculatePartMonthRent(
  monthlyRent: number,
  daysOccupied: number,
  daysInMonth: number,
  rule: Account['partMonthRule']
): number {
  if (daysOccupied <= 0 || daysInMonth <= 0) return 0;
  if (daysOccupied >= daysInMonth || rule === 'full_month') return monthlyRent;
  if (rule === 'half_month') {
    return daysOccupied <= Math.ceil(daysInMonth / 2) ? Math.round(monthlyRent / 2) : monthlyRent;
  }
  return Math.round((monthlyRent / daysInMonth) * daysOccupied);
}

/**
 * Generates expected monthly/term charges from a unit's charge plan.
 */
export function generatePeriodicCharges(params: {
  accountId: string;
  lease: Lease;
  plan: ChargePlan;
  period: string;
  dueDate: string;
  waterUnitsAmount?: number;
  meterPhotoRef?: string;
  daysOccupied?: number;
  daysInMonth?: number;
  partMonthRule?: Account['partMonthRule'];
}): Charge[] {
  const {
    accountId,
    lease,
    plan,
    period,
    dueDate,
    waterUnitsAmount = 0,
    meterPhotoRef,
    daysOccupied,
    daysInMonth = 30,
    partMonthRule = 'daily_prorata',
  } = params;

  const now = new Date().toISOString();
  const baseRent = lease.leaseType === 'term' ? plan.termRent : plan.monthlyRent;
  const rentAmount =
    lease.leaseType === 'monthly' && daysOccupied !== undefined
      ? calculatePartMonthRent(baseRent, daysOccupied, daysInMonth, partMonthRule)
      : baseRent;

  const charges: Charge[] = [
    {
      id: `chg-${lease.id}-${period}-rent`,
      accountId,
      leaseId: lease.id,
      unitId: lease.unitId,
      period,
      type: 'rent',
      description: lease.leaseType === 'term' ? `Term Rent (${period})` : `Monthly Rent (${period})`,
      amount: rentAmount,
      dueDate,
      createdAt: now,
    },
  ];

  if (waterUnitsAmount > 0) {
    charges.push({
      id: `chg-${lease.id}-${period}-water`,
      accountId,
      leaseId: lease.id,
      unitId: lease.unitId,
      period,
      type: 'water',
      description: `Metered Water (${period})`,
      amount: waterUnitsAmount,
      dueDate,
      createdAt: now,
      meterPhotoRef,
    });
  }

  if (plan.garbageFee > 0) {
    charges.push({
      id: `chg-${lease.id}-${period}-garbage`,
      accountId,
      leaseId: lease.id,
      unitId: lease.unitId,
      period,
      type: 'garbage',
      description: `Garbage Collection (${period})`,
      amount: plan.garbageFee,
      dueDate,
      createdAt: now,
    });
  }

  if (plan.wifiFee > 0) {
    charges.push({
      id: `chg-${lease.id}-${period}-wifi`,
      accountId,
      leaseId: lease.id,
      unitId: lease.unitId,
      period,
      type: 'wifi',
      description: `Building Wi-Fi (${period})`,
      amount: plan.wifiFee,
      dueDate,
      createdAt: now,
    });
  }

  return charges;
}

/**
 * Allocates a payment strictly FIFO (oldest due date first), and within the same due date/period
 * according to the owner's configured priority (default: water -> garbage -> rent).
 */
export function allocatePaymentFIFO(params: {
  payment: Payment;
  charges: Charge[];
  existingAllocations: Allocation[];
  priorityOrder?: ChargeType[];
}): { newAllocations: Allocation[]; unallocatedCredit: number } {
  const {
    payment,
    charges,
    existingAllocations,
    priorityOrder = ['water', 'garbage', 'rent', 'wifi', 'penalty', 'booking'],
  } = params;

  const paidByCharge = new Map<string, number>();
  for (const alloc of existingAllocations) {
    paidByCharge.set(alloc.chargeId, (paidByCharge.get(alloc.chargeId) ?? 0) + alloc.amount);
  }

  const priorityRank = (t: ChargeType) => {
    const idx = priorityOrder.indexOf(t);
    return idx === -1 ? 99 : idx;
  };

  const sortedCharges = [...charges]
    .filter((c) => c.leaseId === payment.leaseId)
    .sort((a, b) => {
      const dateDiff = a.dueDate.localeCompare(b.dueDate);
      if (dateDiff !== 0) return dateDiff;
      const pDiff = priorityRank(a.type) - priorityRank(b.type);
      if (pDiff !== 0) return pDiff;
      return a.createdAt.localeCompare(b.createdAt);
    });

  let remaining = payment.amount;
  const newAllocations: Allocation[] = [];

  for (const charge of sortedCharges) {
    if (remaining <= 0) break;
    const alreadyPaid = paidByCharge.get(charge.id) ?? 0;
    const owed = Math.max(0, charge.amount - alreadyPaid);
    if (owed <= 0) continue;

    const applied = Math.min(remaining, owed);
    newAllocations.push({
      id: `alloc-${payment.id}-${charge.id}`,
      paymentId: payment.id,
      chargeId: charge.id,
      amount: applied,
    });
    remaining -= applied;
  }

  return {
    newAllocations,
    unallocatedCredit: remaining,
  };
}

/**
 * Recomputes all allocations across all payments for a lease chronologically, ensuring
 * zero manual balance editing and exact credit carry-forward.
 */
export function calculateLeaseLedger(params: {
  lease: Lease;
  charges: Charge[];
  payments: Payment[];
  priorityOrder?: ChargeType[];
  asOfDate?: Date;
}): LedgerSummary {
  const {
    lease,
    charges,
    payments,
    priorityOrder = ['water', 'garbage', 'rent', 'wifi', 'penalty', 'booking'],
    asOfDate = new Date('2026-12-06T09:00:00+03:00'),
  } = params;

  const leaseCharges = charges.filter((c) => c.leaseId === lease.id);
  const leasePayments = [...payments]
    .filter((p) => p.leaseId === lease.id)
    .sort((a, b) => a.confirmedAt.localeCompare(b.confirmedAt));

  const allAllocations: Allocation[] = [];
  let totalPaid = 0;

  for (const p of leasePayments) {
    totalPaid += p.amount;
    const { newAllocations } = allocatePaymentFIFO({
      payment: p,
      charges: leaseCharges,
      existingAllocations: allAllocations,
      priorityOrder,
    });
    allAllocations.push(...newAllocations);
  }

  const paidByCharge = new Map<string, number>();
  for (const a of allAllocations) {
    paidByCharge.set(a.chargeId, (paidByCharge.get(a.chargeId) ?? 0) + a.amount);
  }

  const breakdownByType: LedgerSummary['breakdownByType'] = {
    rent: { billed: 0, paid: 0, due: 0 },
    water: { billed: 0, paid: 0, due: 0 },
    garbage: { billed: 0, paid: 0, due: 0 },
    wifi: { billed: 0, paid: 0, due: 0 },
    penalty: { billed: 0, paid: 0, due: 0 },
    booking: { billed: 0, paid: 0, due: 0 },
  };

  const ageingBuckets: LedgerSummary['ageingBuckets'] = {
    '0-30': 0,
    '31-60': 0,
    '61-90': 0,
    '90+': 0,
  };

  let totalBilled = 0;
  const lines: ChargeLineSummary[] = [];

  for (const c of leaseCharges) {
    const paid = paidByCharge.get(c.id) ?? 0;
    const outstanding = Math.max(0, c.amount - paid);
    totalBilled += c.amount;

    breakdownByType[c.type].billed += c.amount;
    breakdownByType[c.type].paid += paid;
    breakdownByType[c.type].due += outstanding;

    if (outstanding > 0) {
      const dueMs = new Date(c.dueDate).getTime();
      const daysPastDue = Math.floor((asOfDate.getTime() - dueMs) / (1000 * 60 * 60 * 24));
      if (daysPastDue > 90) ageingBuckets['90+'] += outstanding;
      else if (daysPastDue > 60) ageingBuckets['61-90'] += outstanding;
      else if (daysPastDue > 30) ageingBuckets['31-60'] += outstanding;
      else if (daysPastDue >= 0) ageingBuckets['0-30'] += outstanding;
      else ageingBuckets['0-30'] += outstanding;
    }

    lines.push({ charge: c, paidAmount: paid, outstandingAmount: outstanding });
  }

  const rawNet = totalBilled - totalPaid;
  const netBalanceDue = Math.max(0, rawNet);
  const creditCarriedForward = Math.max(0, -rawNet);

  const awaitingHelb = Boolean(
    lease.helbExpectedDate && new Date(lease.helbExpectedDate).getTime() > asOfDate.getTime() && netBalanceDue > 0
  );

  return {
    totalBilled,
    totalPaid,
    netBalanceDue,
    creditCarriedForward,
    breakdownByType,
    ageingBuckets,
    awaitingHelb,
    lines: lines.sort((a, b) => b.charge.dueDate.localeCompare(a.charge.dueDate)),
  };
}

export interface C2BValidationResult {
  accepted: boolean;
  resultCode: '0' | 'C2B00012' | 'C2B00013' | 'C2B00016';
  resultDesc: string;
  matchedUnit?: Unit;
  matchedLease?: Lease;
  matchedTenant?: Tenant;
}

/**
 * Simulates Safaricom Daraja C2B Validation within the 8-second window:
 * Rejects unknown account references and duplicate M-Pesa receipt numbers.
 */
export function validateC2BTransaction(params: {
  accountId: string;
  billRefNumber: string;
  amount: number;
  mpesaReceipt?: string;
  units: Unit[];
  leases: Lease[];
  tenants: Tenant[];
  existingPayments: Payment[];
}): C2BValidationResult {
  const { accountId, billRefNumber, amount, mpesaReceipt, units, leases, tenants, existingPayments } = params;
  const normalizedRef = billRefNumber.trim().toUpperCase();

  if (!normalizedRef) {
    return {
      accepted: false,
      resultCode: 'C2B00012',
      resultDesc: 'Rejected: Missing unit code or tenant account reference.',
    };
  }

  if (amount <= 0) {
    return {
      accepted: false,
      resultCode: 'C2B00013',
      resultDesc: 'Rejected: Invalid payment amount.',
    };
  }

  if (
    mpesaReceipt &&
    existingPayments.some(
      (p) => p.accountId === accountId && p.mpesaReceipt.toUpperCase() === mpesaReceipt.trim().toUpperCase()
    )
  ) {
    return {
      accepted: false,
      resultCode: 'C2B00016',
      resultDesc: `Rejected: Duplicate M-Pesa receipt ${mpesaReceipt} already processed.`,
    };
  }

  const matchedUnit = units.find(
    (u) => u.accountId === accountId && u.code.toUpperCase() === normalizedRef && u.status !== 'Archived'
  );

  if (!matchedUnit) {
    return {
      accepted: false,
      resultCode: 'C2B00012',
      resultDesc: `Rejected by C2B Validation: Account reference "${billRefNumber}" does not match any active unit.`,
    };
  }

  const matchedLease = leases.find(
    (l) => l.accountId === accountId && l.unitId === matchedUnit.id && l.status !== 'ended'
  );

  if (!matchedLease) {
    return {
      accepted: false,
      resultCode: 'C2B00012',
      resultDesc: `Rejected by C2B Validation: Unit ${matchedUnit.code} has no active lease.`,
    };
  }

  const matchedTenant = tenants.find((t) => t.id === matchedLease.primaryTenantId);

  return {
    accepted: true,
    resultCode: '0',
    resultDesc: `Accepted: Confirmed for Unit ${matchedUnit.code} (${matchedTenant?.fullName ?? 'Tenant'}).`,
    matchedUnit,
    matchedLease,
    matchedTenant,
  };
}

export interface VerificationVerdict {
  status: 'official' | 'scam_warning' | 'unverified';
  headline: string;
  explanation: string;
}

/**
 * Checks any pasted phone number, Paybill, SMS text, or URL against the owner's locked config.
 */
export function verifyPaymentRequestInput(input: string, account: Account): VerificationVerdict {
  const clean = input.trim();
  if (!clean) {
    return {
      status: 'unverified',
      headline: 'Enter a message, phone number, Paybill, or link',
      explanation: 'Paste anything suspicious you received via SMS, WhatsApp, or phone call.',
    };
  }

  const lower = clean.toLowerCase();
  const officialPaybill = account.paybill.shortcode;
  const officialDomain = (account.brand.customDomain || account.brand.subdomain).toLowerCase();
  const officialBiz = account.paybill.registeredBusinessName.toLowerCase();

  // Detect common Kenyan rent diversion scam signatures
  const mentionsPaybillSwitch =
    /new paybill|changed paybill|lipa kwa namba|send to 07|send to 01|till number|pochi la biashara|mpesa namba/i.test(
      clean
    );
  const containsForeignPhone = /(?:07|01|\+2547|\+2541)\d{8}/.test(clean.replace(/\s+/g, ''));
  const containsOtherShortcode = /\b\d{5,7}\b/.test(clean) && !clean.includes(officialPaybill);
  const containsForeignLink =
    /https?:\/\/[^\s]+/i.test(clean) && !lower.includes(officialDomain) && !lower.includes('kodisalama');

  if (mentionsPaybillSwitch || containsForeignPhone || containsOtherShortcode || containsForeignLink) {
    const reasons: string[] = [];
    if (mentionsPaybillSwitch) reasons.push('Claims payment details changed via message/call (strictly prohibited in your agreement).');
    if (containsOtherShortcode) reasons.push(`Contains an unrecognised Paybill/Till not matching ${officialPaybill}.`);
    if (containsForeignPhone) reasons.push('Asks you to pay to a personal mobile number instead of the locked business Paybill.');
    if (containsForeignLink) reasons.push(`Contains a link outside the official domain (${officialDomain}).`);

    return {
      status: 'scam_warning',
      headline: 'WARNING: Likely Rent Diversion Scam — DO NOT PAY',
      explanation: reasons.join(' '),
    };
  }

  if (clean.includes(officialPaybill) || lower.includes(officialDomain) || lower.includes(officialBiz)) {
    return {
      status: 'official',
      headline: `Verified Official ${account.brand.displayName} Channel`,
      explanation: `Matches locked Paybill ${officialPaybill} (${account.paybill.registeredBusinessName}) and official domain ${officialDomain}. Always tap Pay inside the portal so the prompt displays "${account.paybill.registeredBusinessName}".`,
    };
  }

  return {
    status: 'unverified',
    headline: 'Cannot verify this sender or number',
    explanation: `Official payments ONLY go to Paybill ${officialPaybill} (${account.paybill.registeredBusinessName}) initiated from ${officialDomain}. Never pay to personal numbers.`,
  };
}

export interface KraTaxEstimate {
  grossResidentialRent: number;
  taxRatePercent: number;
  estimatedTaxKes: number;
  regimeLabel: string;
  filingDueDateLabel: string;
}

/**
 * Estimates Kenya Monthly Residential Rental Income (MRI) tax (7.5% resident band or 30% non-resident).
 */
export function calculateKraRentalTax(
  grossMonthlyRent: number,
  isNonResidentOwner: boolean
): KraTaxEstimate {
  const rate = isNonResidentOwner ? 0.3 : 0.075;
  return {
    grossResidentialRent: grossMonthlyRent,
    taxRatePercent: isNonResidentOwner ? 30 : 7.5,
    estimatedTaxKes: Math.round(grossMonthlyRent * rate),
    regimeLabel: isNonResidentOwner
      ? 'Non-Resident Rental Income Withholding (30%)'
      : 'Resident Monthly Rental Income — MRI (7.5% · KES 288k–15M/yr band)',
    filingDueDateLabel: 'File & pay on iTax / eRITS by the 20th of the following month',
  };
}

/**
 * Produces a deterministic SHA-256 hex digest in both browser and Node environments.
 */
export async function computeAgreementSha256(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Web Crypto API (crypto.subtle) is required for SHA-256 signing.');
}
