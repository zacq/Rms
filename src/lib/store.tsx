'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateWaterBill,
  computeAgreementSha256,
  validateC2BTransaction,
  type C2BValidationResult,
} from '@/lib/billing-engine';
import { generateMpesaReceipt } from '@/lib/format';
import { createSeedState, type KodiSalamaState } from '@/lib/seed-data';
import type {
  Account,
  ApprovalItem,
  AuditLog,
  Charge,
  InspectionItem,
  Lead,
  LeadStage,
  Lease,
  LeaseType,
  RepairTicket,
  Unit,
  UnitStatus,
  UnitType,
  UserRole,
} from '@/types/domain';

const STORAGE_KEY = 'kodisalama_state_v1';

interface StoreContextValue {
  state: KodiSalamaState;
  activeAccountId: string;
  activeAccount: Account;
  setActiveAccountId: (id: string) => void;
  activeTenantId: string;
  setActiveTenantId: (id: string) => void;
  isOffline: boolean;
  setIsOffline: (v: boolean) => void;
  resetDemoData: () => void;

  // Actions
  createOwnerAccount: (input: {
    displayName: string;
    legalEntityName: string;
    kraPin: string;
    primaryColor: string;
    accentColor: string;
    subdomain: string;
    smsSenderName: string;
    paybillShortcode: string;
    registeredBusinessName: string;
    propertyName: string;
    propertyLocation: string;
    propertyType: 'family_apartments' | 'student_hostel' | 'mixed';
    blockPrefix: string;
    unitCount: number;
    defaultRent: number;
  }) => { accountId: string; testReceipt: string };

  requestPaybillChange: (newShortcode: string, newBusinessName: string, twoFactorCode: string) => { ok: boolean; message: string };
  decideApproval: (approvalId: string, decision: 'approved' | 'declined', comment: string) => void;
  recordStkPayment: (leaseId: string, amount: number, payerPhone: string, payerName: string) => { receipt: string };
  simulateC2BPayment: (billRef: string, amount: number, payerPhone: string, payerName: string, receipt?: string) => C2BValidationResult;
  updateUnitStatus: (unitId: string, status: UnitStatus, reason?: string, expectedReturnDate?: string) => void;
  bulkAddUnits: (params: {
    propertyId: string;
    block: string;
    floors: number;
    unitsPerFloor: number;
    unitType: UnitType;
    monthlyRent: number;
    termRent: number;
  }) => number;
  recordWaterReading: (unitId: string, currentValue: number, photoLabel: string) => { ok: boolean; message: string; anomaly?: boolean; queued?: boolean };
  submitCashReceipt: (leaseId: string, unitId: string, amount: number, payerName: string, receiptBookRef: string) => { queued: boolean };
  createRepairTicket: (input: {
    propertyId: string;
    unitId: string;
    title: string;
    category: RepairTicket['category'];
    urgency: RepairTicket['urgency'];
    reportedBy: string;
    quoteLabour: number;
    quoteMaterials: number;
    requiresVacantUnit: boolean;
    billTo: RepairTicket['billTo'];
  }) => { autoApproved: boolean };
  completeRepairTicket: (ticketId: string, afterPhotoLabel: string, receiptRef: string) => void;
  rateRepairTicket: (ticketId: string, rating: number) => void;
  recordInspection: (input: {
    unitId: string;
    leaseId?: string;
    type: 'move_in' | 'mid_term' | 'move_out' | 'ad_hoc';
    items: InspectionItem[];
    waterReading: number;
    kplcTokenBalance: string;
    keysCount: number;
  }) => void;
  advanceLeadStage: (leadId: string, stage: LeadStage) => void;
  addLead: (input: {
    propertyId: string;
    name: string;
    phone: string;
    source: Lead['source'];
    preferredUnitId?: string;
    preferredLeaseType: LeaseType;
    roommateName?: string;
    waitlistForTerm?: string;
  }) => void;
  onboardTenant: (input: {
    propertyId: string;
    unitId: string;
    fullName: string;
    phone: string;
    idNumber: string;
    isStudent: boolean;
    institution?: string;
    guardianName?: string;
    guardianPhone?: string;
    nextOfKinName: string;
    nextOfKinPhone: string;
    leaseType: LeaseType;
    openingWaterReading: number;
  }) => { leaseId: string };
  signAgreementElectronic: (agreementId: string, signerName: string, signerPhone: string, otp: string) => Promise<{ ok: boolean; message: string; hash?: string }>;
  submitScamReport: (tenantId: string, suspiciousInput: string, broadcastWarning: boolean) => void;
  broadcastNotice: (subject: string, body: string, channel: 'SMS' | 'WhatsApp' | 'In-App', recipient: string) => void;
  setHelbExpectedDate: (leaseId: string, helbDate: string) => void;
  requestMoveOut: (leaseId: string, vacateDate: string, reason: string) => void;
  syncOfflineQueue: () => { syncedCount: number };
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<KodiSalamaState>(() => createSeedState());
  const [activeAccountId, setActiveAccountId] = useState<string>('acc-wisemuka');
  const [activeTenantId, setActiveTenantId] = useState<string>('ten-faith');
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as KodiSalamaState;
        if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
          setState(parsed);
        }
      }
    } catch {
      // Ignore storage read errors and fall back to seed
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const activeAccount = useMemo(
    () => state.accounts.find((a) => a.id === activeAccountId) ?? state.accounts[0],
    [state.accounts, activeAccountId]
  );

  // When account switches, ensure activeTenantId belongs to that account if available
  useEffect(() => {
    const accountTenants = state.tenants.filter((t) => t.accountId === activeAccount.id);
    if (accountTenants.length > 0 && !accountTenants.some((t) => t.id === activeTenantId)) {
      setActiveTenantId(accountTenants[0].id);
    }
  }, [activeAccount.id, state.tenants, activeTenantId]);

  const appendAudit = (
    prev: KodiSalamaState,
    entry: Omit<AuditLog, 'id' | 'timestamp'>
  ): AuditLog[] => [
    {
      ...entry,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    },
    ...prev.auditLogs,
  ];

  const resetDemoData = () => {
    const fresh = createSeedState();
    setState(fresh);
    setActiveAccountId('acc-wisemuka');
    setActiveTenantId('ten-faith');
    setIsOffline(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const createOwnerAccount: StoreContextValue['createOwnerAccount'] = (input) => {
    const accountId = `acc-${Date.now().toString(36)}`;
    const propertyId = `prop-${Date.now().toString(36)}`;
    const testReceipt = generateMpesaReceipt();
    const now = new Date().toISOString();

    const newAccount: Account = {
      id: accountId,
      plan: input.unitCount > 100 ? 'Pro' : input.unitCount > 30 ? 'Growth' : 'Starter',
      status: 'active',
      isNonResidentOwner: false,
      approvalLimitKes: 3000,
      defaultGraceDays: 5,
      partMonthRule: 'daily_prorata',
      allocationOrder: ['water', 'garbage', 'rent', 'wifi', 'penalty', 'booking'],
      brand: {
        displayName: input.displayName,
        tagline: `Verified Living · ${input.propertyLocation}`,
        logoText: input.displayName
          .split(' ')
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        primaryColor: input.primaryColor,
        secondaryColor: '#0F172A',
        accentColor: input.accentColor,
        subdomain: `${input.subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '')}.kodisalama.co.ke`,
        smsSenderName: input.smsSenderName.toUpperCase().slice(0, 11),
        emailSender: `rent@${input.subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '')}.co.ke`,
        legalEntityName: input.legalEntityName,
        kraPin: input.kraPin || 'P051000000A',
      },
      paybill: {
        id: `pb-${accountId}`,
        accountId,
        shortcode: input.paybillShortcode,
        registeredBusinessName: input.registeredBusinessName.toUpperCase(),
        darajaEnvironment: 'sandbox',
        verifiedAt: now,
        testTransactionReceipt: testReceipt,
        locked: true,
      },
      dataRetentionMonths: 12,
      createdAt: now,
    };

    const newProperty = {
      id: propertyId,
      accountId,
      name: input.propertyName,
      location: input.propertyLocation,
      type: input.propertyType,
      kraPropertyNumber: `KRA-PR-${Math.floor(100000 + Math.random() * 899999)}`,
      managerUserId: `usr-${accountId}`,
      academicTerms: [],
      archived: false,
    };

    const count = Math.min(Math.max(input.unitCount, 1), 24);
    const newUnits: Unit[] = Array.from({ length: count }, (_, idx) => {
      const code = `${input.blockPrefix.toUpperCase()}${idx + 1}`;
      const unitId = `unit-${accountId}-${idx + 1}`;
      return {
        id: unitId,
        accountId,
        propertyId,
        code,
        nickname: `${input.propertyName} Unit ${code}`,
        block: `Block ${input.blockPrefix.toUpperCase()}`,
        floor: Math.floor(idx / 4),
        type: input.propertyType === 'student_hostel' ? 'Bedsitter' : '1 Bedroom',
        maxOccupants: 2,
        waterMeterNo: `WM-${code}`,
        kplcMeterNo: `1429${Math.floor(1000000 + Math.random() * 8999999)}`,
        status: 'Available',
        conditionScore: 5.0,
        amenities: ['Prepaid KPLC', 'Metered Water', 'Verified Paybill'],
        photoLabel: `${code} newly onboarded unit`,
        chargePlan: {
          id: `cp-${unitId}`,
          unitId,
          monthlyRent: input.defaultRent,
          termRent: input.defaultRent * 4,
          waterRatePerUnit: 150,
          waterMinimumCharge: 300,
          garbageFee: 300,
          wifiFee: 500,
          depositMonths: 1,
          bookingFee: 2000,
          lateFeeAllowed: false,
          lateFeeAmount: 0,
          effectiveFrom: now.slice(0, 10),
        },
      };
    });

    setState((prev) => ({
      ...prev,
      accounts: [newAccount, ...prev.accounts],
      properties: [newProperty, ...prev.properties],
      units: [...newUnits, ...prev.units],
      auditLogs: appendAudit(prev, {
        accountId,
        actor: input.legalEntityName,
        role: 'owner',
        action: 'WHITE_LABEL_ACCOUNT_ONBOARDED',
        entity: `${input.displayName} (${newAccount.brand.subdomain})`,
        after: `Paybill ${input.paybillShortcode} verified (${testReceipt}) · ${count} units created`,
      }),
    }));
    setActiveAccountId(accountId);
    return { accountId, testReceipt };
  };

  const requestPaybillChange: StoreContextValue['requestPaybillChange'] = (
    newShortcode,
    newBusinessName,
    twoFactorCode
  ) => {
    if (twoFactorCode.trim().length < 6) {
      return { ok: false, message: 'Enter a valid 6-digit 2FA authenticator/SMS code.' };
    }
    const now = new Date();
    const coolingOffEnds = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) =>
        acc.id === activeAccount.id
          ? {
              ...acc,
              paybill: {
                ...acc.paybill,
                pendingChange: {
                  newShortcode: newShortcode.trim(),
                  newBusinessName: newBusinessName.trim().toUpperCase(),
                  requestedAt: now.toISOString(),
                  coolingOffEndsAt: coolingOffEnds,
                },
              },
            }
          : acc
      ),
      messages: [
        {
          id: `msg-${Date.now()}`,
          accountId: activeAccount.id,
          channel: 'In-App',
          recipient: `All ${activeAccount.brand.displayName} Tenants`,
          subject: 'Security Alert: Owner Requested Paybill Review (48h Cooling-Off)',
          body: `The verified owner requested a Paybill change review to ${newShortcode} (${newBusinessName.toUpperCase()}). Continue paying to ${activeAccount.paybill.shortcode} until the 48-hour cooling-off period completes.`,
          lang: 'en',
          sentAt: now.toISOString(),
        },
        ...prev.messages,
      ],
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'Owner (2FA Verified)',
        role: 'owner',
        action: 'PAYBILL_CHANGE_REQUESTED',
        entity: `Paybill ${activeAccount.paybill.shortcode}`,
        after: `Pending ${newShortcode} (${newBusinessName.toUpperCase()}) · 48h cooling-off started & tenants alerted`,
      }),
    }));

    return {
      ok: true,
      message: '2FA verified. 48-hour cooling-off started and all tenants notified in-app.',
    };
  };

  const decideApproval: StoreContextValue['decideApproval'] = (approvalId, decision, comment) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.approvals.find((a) => a.id === approvalId);
      if (!target || target.status !== 'pending') return prev;

      const updatedApprovals = prev.approvals.map((a) =>
        a.id === approvalId
          ? { ...a, status: decision, decisionComment: comment || (decision === 'approved' ? 'Approved by owner' : 'Declined by owner'), decidedAt: now }
          : a
      );

      let payments = prev.payments;
      let repairTickets = prev.repairTickets;
      let depositEntries = prev.depositEntries;

      if (decision === 'approved') {
        if (target.type === 'cash_receipt' && target.payload?.leaseId && target.payload?.unitId) {
          const receipt = `CASH-${Math.floor(1000 + Math.random() * 8999)}`;
          payments = [
            {
              id: `pay-${Date.now()}`,
              accountId: target.accountId,
              leaseId: String(target.payload.leaseId),
              unitId: String(target.payload.unitId),
              mpesaReceipt: receipt,
              amount: target.amountKes,
              payerPhone: 'Cash Office',
              payerName: String(target.payload.payerName ?? 'Tenant Cash'),
              accountReferenceUsed: target.unitCode ?? 'CASH',
              channel: 'cash_approved',
              confirmedAt: now,
              immutable: true,
            },
            ...payments,
          ];
        } else if (target.type === 'expense' && target.payload?.ticketId) {
          repairTickets = repairTickets.map((t) =>
            t.id === String(target.payload?.ticketId) ? { ...t, status: 'Approved' } : t
          );
        } else if (target.type === 'deposit_refund' && target.payload?.leaseId) {
          const b2cRef = `B2C${generateMpesaReceipt()}`;
          depositEntries = [
            ...(Number(target.payload.deduction ?? 0) > 0
              ? [
                  {
                    id: `dep-ded-${Date.now()}`,
                    accountId: target.accountId,
                    leaseId: String(target.payload.leaseId),
                    entryType: 'deduction' as const,
                    amount: Number(target.payload.deduction),
                    reason: 'Approved exit repaint / repair deduction (with receipt)',
                    receiptRef: 'REC-HW-881',
                    approvedBy: 'Owner',
                    createdAt: now,
                  },
                ]
              : []),
            {
              id: `dep-ref-${Date.now()}`,
              accountId: target.accountId,
              leaseId: String(target.payload.leaseId),
              entryType: 'refund' as const,
              amount: target.amountKes,
              reason: 'Approved M-Pesa B2C Deposit Refund',
              mpesaB2CRef: b2cRef,
              approvedBy: 'Owner (2FA)',
              createdAt: now,
            },
            ...depositEntries,
          ];
        }
      }

      return {
        ...prev,
        approvals: updatedApprovals,
        payments,
        repairTickets,
        depositEntries,
        auditLogs: appendAudit(prev, {
          accountId: target.accountId,
          actor: 'Owner',
          role: 'owner',
          action: `APPROVAL_${decision.toUpperCase()}`,
          entity: target.title,
          after: comment || decision,
        }),
      };
    });
  };

  const recordStkPayment: StoreContextValue['recordStkPayment'] = (
    leaseId,
    amount,
    payerPhone,
    payerName
  ) => {
    const receipt = generateMpesaReceipt();
    const now = new Date().toISOString();

    setState((prev) => {
      const lease = prev.leases.find((l) => l.id === leaseId);
      const unit = prev.units.find((u) => u.id === lease?.unitId);
      if (!lease || !unit) return prev;

      return {
        ...prev,
        payments: [
          {
            id: `pay-${Date.now()}`,
            accountId: lease.accountId,
            leaseId: lease.id,
            unitId: unit.id,
            mpesaReceipt: receipt,
            amount: Math.round(amount),
            payerPhone,
            payerName: payerName.toUpperCase(),
            accountReferenceUsed: unit.code,
            channel: 'stk_push',
            confirmedAt: now,
            immutable: true,
          },
          ...prev.payments,
        ],
        auditLogs: appendAudit(prev, {
          accountId: lease.accountId,
          actor: 'Safaricom Daraja STK Callback',
          role: 'system',
          action: 'STK_PAYMENT_CONFIRMED',
          entity: `Unit ${unit.code} · ${receipt}`,
          after: `KSh ${Math.round(amount).toLocaleString()} credited automatically (FIFO)`,
        }),
      };
    });

    return { receipt };
  };

  const simulateC2BPayment: StoreContextValue['simulateC2BPayment'] = (
    billRef,
    amount,
    payerPhone,
    payerName,
    receiptInput
  ) => {
    const receipt = (receiptInput && receiptInput.trim()) || generateMpesaReceipt();
    const validation = validateC2BTransaction({
      accountId: activeAccount.id,
      billRefNumber: billRef,
      amount,
      mpesaReceipt: receipt,
      units: state.units,
      leases: state.leases,
      tenants: state.tenants,
      existingPayments: state.payments,
    });

    if (validation.accepted && validation.matchedLease && validation.matchedUnit) {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        payments: [
          {
            id: `pay-${Date.now()}`,
            accountId: activeAccount.id,
            leaseId: validation.matchedLease!.id,
            unitId: validation.matchedUnit!.id,
            mpesaReceipt: receipt,
            amount: Math.round(amount),
            payerPhone,
            payerName: payerName.toUpperCase(),
            accountReferenceUsed: validation.matchedUnit!.code,
            channel: 'c2b_paybill',
            confirmedAt: now,
            immutable: true,
          },
          ...prev.payments,
        ],
        auditLogs: appendAudit(prev, {
          accountId: activeAccount.id,
          actor: 'Safaricom Daraja C2B',
          role: 'system',
          action: 'C2B_VALIDATED_AND_POSTED',
          entity: `Unit ${validation.matchedUnit!.code} · ${receipt}`,
          after: `KSh ${Math.round(amount).toLocaleString()} confirmed`,
        }),
      }));
    } else {
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, {
          accountId: activeAccount.id,
          actor: 'Safaricom Daraja C2B Validation',
          role: 'system',
          action: 'C2B_REJECTED',
          entity: `Ref "${billRef}" (${receipt})`,
          after: validation.resultDesc,
        }),
      }));
    }

    return validation;
  };

  const updateUnitStatus: StoreContextValue['updateUnitStatus'] = (
    unitId,
    status,
    reason,
    expectedReturnDate
  ) => {
    setState((prev) => {
      const unit = prev.units.find((u) => u.id === unitId);
      if (!unit) return prev;
      return {
        ...prev,
        units: prev.units.map((u) =>
          u.id === unitId
            ? { ...u, status, statusReason: reason, expectedReturnDate }
            : u
        ),
        auditLogs: appendAudit(prev, {
          accountId: unit.accountId,
          actor: 'Management',
          role: 'manager',
          action: 'UNIT_STATUS_UPDATED',
          entity: `Unit ${unit.code}`,
          before: unit.status,
          after: `${status}${reason ? ` (${reason})` : ''}`,
        }),
      };
    });
  };

  const bulkAddUnits: StoreContextValue['bulkAddUnits'] = ({
    propertyId,
    block,
    floors,
    unitsPerFloor,
    unitType,
    monthlyRent,
    termRent,
  }) => {
    const created: Unit[] = [];
    const now = new Date().toISOString();
    const prefix = block.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 2) || 'BL';

    for (let f = 1; f <= floors; f++) {
      for (let u = 1; u <= unitsPerFloor; u++) {
        const code = `${prefix}${f}0${u}`;
        const id = `unit-${Date.now().toString(36)}-${f}-${u}`;
        created.push({
          id,
          accountId: activeAccount.id,
          propertyId,
          code,
          nickname: `${block} Floor ${f} Unit ${u}`,
          block,
          floor: f,
          type: unitType,
          maxOccupants: unitType === '2 Bedroom' ? 4 : 2,
          waterMeterNo: `WM-${code}`,
          kplcMeterNo: `1429${Math.floor(1000000 + Math.random() * 8999999)}`,
          status: 'Available',
          conditionScore: 5.0,
          amenities: ['Prepaid KPLC', 'Metered Water', 'Wi-Fi Ready'],
          photoLabel: `${code} newly added unit`,
          chargePlan: {
            id: `cp-${id}`,
            unitId: id,
            monthlyRent,
            termRent,
            waterRatePerUnit: 150,
            waterMinimumCharge: 300,
            garbageFee: 300,
            wifiFee: 500,
            depositMonths: 1,
            bookingFee: 2000,
            lateFeeAllowed: false,
            lateFeeAmount: 0,
            effectiveFrom: now.slice(0, 10),
          },
        });
      }
    }

    setState((prev) => ({
      ...prev,
      units: [...prev.units, ...created],
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'Owner / Admin',
        role: 'owner',
        action: 'BULK_UNITS_ADDED',
        entity: `${block} (${created.length} units)`,
        after: `${floors} floors × ${unitsPerFloor} units @ KSh ${monthlyRent.toLocaleString()}/mo`,
      }),
    }));

    return created.length;
  };

  const recordWaterReading: StoreContextValue['recordWaterReading'] = (
    unitId,
    currentValue,
    photoLabel
  ) => {
    const unit = state.units.find((u) => u.id === unitId);
    if (!unit) return { ok: false, message: 'Unit not found.' };

    const history = state.meterReadings.filter((m) => m.unitId === unitId);
    const lastReading = history[0]?.currentValue ?? 50;
    const avgUnits =
      history.length > 0
        ? history.reduce((sum, m) => sum + m.unitsConsumed, 0) / history.length
        : 4;

    const preview = calculateWaterBill(
      lastReading,
      currentValue,
      unit.chargePlan.waterRatePerUnit,
      unit.chargePlan.waterMinimumCharge,
      avgUnits
    );

    if (!preview.valid) {
      return { ok: false, message: preview.error ?? 'Invalid reading' };
    }

    const now = new Date().toISOString();
    if (isOffline) {
      setState((prev) => ({
        ...prev,
        offlineQueue: [
          {
            id: `off-${Date.now()}`,
            accountId: unit.accountId,
            kind: 'water_reading',
            summary: `Unit ${unit.code}: ${lastReading} → ${currentValue} m³ (${preview.unitsConsumed} units · KSh ${preview.amountKes})`,
            unitCode: unit.code,
            createdAt: now,
            payload: { unitId, previousValue: lastReading, currentValue, photoLabel, preview },
          },
          ...prev.offlineQueue,
        ],
      }));
      return {
        ok: true,
        queued: true,
        anomaly: preview.anomalyFlagged,
        message: `Saved offline! Queued water reading for ${unit.code} (${preview.unitsConsumed} units).`,
      };
    }

    const activeLease = state.leases.find((l) => l.unitId === unitId && l.status !== 'ended');

    setState((prev) => {
      const newReading = {
        id: `mr-${Date.now()}`,
        accountId: unit.accountId,
        unitId: unit.id,
        previousValue: lastReading,
        currentValue,
        unitsConsumed: preview.unitsConsumed,
        averageUnits: Number(avgUnits.toFixed(1)),
        anomalyFlagged: preview.anomalyFlagged,
        photoCaptured: true,
        photoLabel: photoLabel || `${unit.waterMeterNo} @ ${currentValue} m³`,
        readBy: 'House Manager',
        readAt: now,
      };

      const newCharges: Charge[] = activeLease
        ? [
            {
              id: `chg-w-${Date.now()}`,
              accountId: unit.accountId,
              leaseId: activeLease.id,
              unitId: unit.id,
              period: now.slice(0, 7),
              type: 'water',
              description: `Metered Water (${lastReading} → ${currentValue} = ${preview.unitsConsumed} units)`,
              amount: preview.amountKes,
              dueDate: now.slice(0, 10),
              createdAt: now,
              meterPhotoRef: newReading.photoLabel,
            },
            ...prev.charges,
          ]
        : prev.charges;

      return {
        ...prev,
        meterReadings: [newReading, ...prev.meterReadings],
        charges: newCharges,
        auditLogs: appendAudit(prev, {
          accountId: unit.accountId,
          actor: 'House Manager',
          role: 'manager',
          action: preview.anomalyFlagged ? 'WATER_READING_ANOMALY_FLAGGED' : 'WATER_READING_BILLED',
          entity: `Unit ${unit.code}`,
          after: `${lastReading} → ${currentValue} m³ (${preview.unitsConsumed} units = KSh ${preview.amountKes})`,
        }),
      };
    });

    return {
      ok: true,
      anomaly: preview.anomalyFlagged,
      message: preview.anomalyFlagged
        ? `Billed KSh ${preview.amountKes} — WARNING: usage is >2× unit average (${avgUnits.toFixed(1)} m³)!`
        : `Water reading saved with photo & KSh ${preview.amountKes} posted to invoice.`,
    };
  };

  const submitCashReceipt: StoreContextValue['submitCashReceipt'] = (
    leaseId,
    unitId,
    amount,
    payerName,
    receiptBookRef
  ) => {
    const unit = state.units.find((u) => u.id === unitId);
    const now = new Date().toISOString();

    if (isOffline) {
      setState((prev) => ({
        ...prev,
        offlineQueue: [
          {
            id: `off-${Date.now()}`,
            accountId: activeAccount.id,
            kind: 'cash_receipt',
            summary: `Cash receipt KSh ${amount.toLocaleString()} for ${unit?.code ?? unitId} (Ref #${receiptBookRef})`,
            unitCode: unit?.code ?? 'UNIT',
            createdAt: now,
            payload: { leaseId, unitId, amount, payerName, receiptBookRef },
          },
          ...prev.offlineQueue,
        ],
      }));
      return { queued: true };
    }

    const approval: ApprovalItem = {
      id: `app-${Date.now()}`,
      accountId: activeAccount.id,
      type: 'cash_receipt',
      title: `Cash Receipt Entry: ${unit?.code ?? ''} (KSh ${amount.toLocaleString()})`,
      description: `${payerName} paid KSh ${amount.toLocaleString()} cash. Pending owner approval before updating ledger.`,
      amountKes: Math.round(amount),
      unitCode: unit?.code,
      requestedBy: 'House Manager',
      requestedAt: now,
      status: 'pending',
      hasReceiptPhoto: true,
      evidenceSummary: `Receipt book #${receiptBookRef} photo attached`,
      payload: { leaseId, unitId, payerName },
    };

    setState((prev) => ({
      ...prev,
      approvals: [approval, ...prev.approvals],
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'House Manager',
        role: 'manager',
        action: 'CASH_RECEIPT_SUBMITTED_FOR_APPROVAL',
        entity: `Unit ${unit?.code ?? unitId}`,
        after: `KSh ${amount.toLocaleString()} (#${receiptBookRef}) awaiting owner approval`,
      }),
    }));

    return { queued: false };
  };

  const createRepairTicket: StoreContextValue['createRepairTicket'] = (input) => {
    const totalQuote = input.quoteLabour + input.quoteMaterials;
    const autoApproved = totalQuote > 0 && totalQuote <= activeAccount.approvalLimitKes;
    const now = new Date().toISOString();
    const ticketId = `tkt-${Date.now()}`;
    const unit = state.units.find((u) => u.id === input.unitId);

    const newTicket: RepairTicket = {
      id: ticketId,
      accountId: activeAccount.id,
      propertyId: input.propertyId,
      unitId: input.unitId,
      title: input.title,
      category: input.category,
      urgency: input.urgency,
      status: totalQuote === 0 ? 'Open' : autoApproved ? 'Approved' : 'Quoted',
      reportedBy: input.reportedBy,
      quoteLabour: input.quoteLabour,
      quoteMaterials: input.quoteMaterials,
      billTo: input.billTo,
      requiresVacantUnit: input.requiresVacantUnit,
      beforePhotoLabel: 'Timestamped photo attached',
      createdAt: now,
    };

    const newApproval: ApprovalItem | null =
      totalQuote > activeAccount.approvalLimitKes
        ? {
            id: `app-${Date.now()}`,
            accountId: activeAccount.id,
            type: 'expense',
            title: `Repair Quote: ${unit?.code ?? ''} — ${input.title}`,
            description: `Labour KSh ${input.quoteLabour.toLocaleString()} + Materials KSh ${input.quoteMaterials.toLocaleString()} = KSh ${totalQuote.toLocaleString()} (exceeds KSh ${activeAccount.approvalLimitKes.toLocaleString()} limit).`,
            amountKes: totalQuote,
            unitCode: unit?.code,
            requestedBy: input.reportedBy,
            requestedAt: now,
            status: 'pending',
            hasReceiptPhoto: true,
            evidenceSummary: 'Fundi quote + before photo attached',
            payload: { ticketId },
          }
        : null;

    setState((prev) => ({
      ...prev,
      repairTickets: [newTicket, ...prev.repairTickets],
      approvals: newApproval ? [newApproval, ...prev.approvals] : prev.approvals,
      units: input.requiresVacantUnit
        ? prev.units.map((u) =>
            u.id === input.unitId
              ? {
                  ...u,
                  status: 'Under repair',
                  statusReason: input.title,
                  expectedReturnDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
                }
              : u
          )
        : prev.units,
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: input.reportedBy,
        role: 'manager',
        action: 'REPAIR_TICKET_CREATED',
        entity: `Unit ${unit?.code ?? input.unitId}`,
        after: `${input.title} · Quote KSh ${totalQuote.toLocaleString()} (${autoApproved ? 'Auto-approved' : totalQuote === 0 ? 'Open' : 'Sent for owner approval'})`,
      }),
    }));

    return { autoApproved };
  };

  const completeRepairTicket: StoreContextValue['completeRepairTicket'] = (
    ticketId,
    afterPhotoLabel,
    receiptRef
  ) => {
    setState((prev) => {
      const ticket = prev.repairTickets.find((t) => t.id === ticketId);
      if (!ticket) return prev;
      return {
        ...prev,
        repairTickets: prev.repairTickets.map((t) =>
          t.id === ticketId
            ? { ...t, status: 'Completed', afterPhotoLabel, receiptRef }
            : t
        ),
        auditLogs: appendAudit(prev, {
          accountId: ticket.accountId,
          actor: 'House Manager',
          role: 'manager',
          action: 'REPAIR_COMPLETED',
          entity: ticket.title,
          after: `After photo & receipt ${receiptRef} logged`,
        }),
      };
    });
  };

  const rateRepairTicket: StoreContextValue['rateRepairTicket'] = (ticketId, rating) => {
    setState((prev) => ({
      ...prev,
      repairTickets: prev.repairTickets.map((t) =>
        t.id === ticketId ? { ...t, tenantRating: rating } : t
      ),
    }));
  };

  const recordInspection: StoreContextValue['recordInspection'] = (input) => {
    const avgScore = Number(
      (
        input.items.reduce((sum, item) => sum + item.score, 0) /
        Math.max(input.items.length, 1)
      ).toFixed(1)
    );
    const now = new Date().toISOString();
    const unit = state.units.find((u) => u.id === input.unitId);

    setState((prev) => ({
      ...prev,
      inspections: [
        {
          id: `insp-${Date.now()}`,
          accountId: activeAccount.id,
          unitId: input.unitId,
          leaseId: input.leaseId,
          type: input.type,
          overallScore: avgScore,
          waterReading: input.waterReading,
          kplcTokenBalance: input.kplcTokenBalance,
          keysCount: input.keysCount,
          items: input.items,
          inspectorName: 'Peter Musyoka',
          inspectedAt: now,
        },
        ...prev.inspections,
      ],
      units: prev.units.map((u) =>
        u.id === input.unitId ? { ...u, conditionScore: avgScore } : u
      ),
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'House Manager',
        role: 'manager',
        action: 'INSPECTION_RECORDED',
        entity: `Unit ${unit?.code ?? input.unitId} (${input.type})`,
        after: `Condition score ${avgScore}/5 · Water ${input.waterReading} m³`,
      }),
    }));
  };

  const advanceLeadStage: StoreContextValue['advanceLeadStage'] = (leadId, stage) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage } : l)),
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'House Manager',
        role: 'manager',
        action: 'LEAD_STAGE_ADVANCED',
        entity: leadId,
        after: stage,
      }),
    }));
  };

  const addLead: StoreContextValue['addLead'] = (input) => {
    const now = new Date().toISOString();
    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      accountId: activeAccount.id,
      propertyId: input.propertyId,
      name: input.name,
      phone: input.phone,
      source: input.source,
      stage: input.source === 'Portal Booking' ? 'Booking fee paid' : 'Enquiry',
      preferredUnitId: input.preferredUnitId,
      preferredLeaseType: input.preferredLeaseType,
      roommateName: input.roommateName,
      waitlistForTerm: input.waitlistForTerm,
      holdExpiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      leads: [newLead, ...prev.leads],
      units: input.preferredUnitId && input.source === 'Portal Booking'
        ? prev.units.map((u) =>
            u.id === input.preferredUnitId && u.status === 'Available'
              ? { ...u, status: 'Reserved', statusReason: `Portal hold for ${input.name}` }
              : u
          )
        : prev.units,
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: input.source,
        role: 'system',
        action: 'LEAD_CREATED',
        entity: input.name,
        after: `${newLead.stage}${input.roommateName ? ` (Roommate: ${input.roommateName})` : ''}`,
      }),
    }));
  };

  const onboardTenant: StoreContextValue['onboardTenant'] = (input) => {
    const now = new Date().toISOString();
    const tenantId = `ten-${Date.now()}`;
    const leaseId = `lease-${Date.now()}`;
    const agreementId = `agr-${Date.now()}`;
    const unit = state.units.find((u) => u.id === input.unitId)!;

    const newLease: Lease = {
      id: leaseId,
      accountId: activeAccount.id,
      propertyId: input.propertyId,
      unitId: input.unitId,
      tenantIds: [tenantId],
      primaryTenantId: tenantId,
      leaseType: input.leaseType,
      startDate: now.slice(0, 10),
      dueDay: 1,
      graceDays: activeAccount.defaultGraceDays,
      depositRequired: unit.chargePlan.monthlyRent * unit.chargePlan.depositMonths,
      status: 'active',
      studentWaterMode: 'monthly',
      agreementId,
    };

    setState((prev) => ({
      ...prev,
      tenants: [
        {
          id: tenantId,
          accountId: activeAccount.id,
          fullName: input.fullName,
          phone: input.phone,
          idNumber: input.idNumber,
          isStudent: input.isStudent,
          institution: input.institution,
          guardianName: input.guardianName,
          guardianPhone: input.guardianPhone,
          nextOfKinName: input.nextOfKinName,
          nextOfKinPhone: input.nextOfKinPhone,
          consentAcceptedAt: now,
          preferredLang: 'en',
        },
        ...prev.tenants,
      ],
      leases: [newLease, ...prev.leases],
      units: prev.units.map((u) =>
        u.id === input.unitId ? { ...u, status: 'Occupied', statusReason: undefined } : u
      ),
      agreements: [
        {
          id: agreementId,
          accountId: activeAccount.id,
          leaseId,
          templateVersion: 'v2.4 (Advocate Reviewed · EN/SW)',
          sha256Hash: 'pending-signature',
          status: 'draft',
        },
        ...prev.agreements,
      ],
      meterReadings: [
        {
          id: `mr-open-${Date.now()}`,
          accountId: activeAccount.id,
          unitId: input.unitId,
          previousValue: input.openingWaterReading,
          currentValue: input.openingWaterReading,
          unitsConsumed: 0,
          averageUnits: 4,
          anomalyFlagged: false,
          photoCaptured: true,
          photoLabel: `Opening meter reading @ ${input.openingWaterReading} m³`,
          readBy: 'House Manager',
          readAt: now,
        },
        ...prev.meterReadings,
      ],
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'House Manager',
        role: 'manager',
        action: 'TENANT_ONBOARDED',
        entity: `${input.fullName} → Unit ${unit.code}`,
        after: `Opening water ${input.openingWaterReading} m³ · Agreement generated`,
      }),
    }));

    return { leaseId };
  };

  const signAgreementElectronic: StoreContextValue['signAgreementElectronic'] = async (
    agreementId,
    signerName,
    signerPhone,
    otp
  ) => {
    if (otp.trim().length < 6) {
      return { ok: false, message: 'Enter the 6-digit SMS verification code (demo: 482910).' };
    }
    const now = new Date().toISOString();
    const payload = `${agreementId}|${activeAccount.id}|${activeAccount.paybill.shortcode}|${signerName}|${signerPhone}|${now}`;
    const sha256Hash = await computeAgreementSha256(payload);

    setState((prev) => ({
      ...prev,
      agreements: prev.agreements.map((a) =>
        a.id === agreementId
          ? {
              ...a,
              status: 'signed_electronic',
              sha256Hash,
              signedByName: signerName,
              signedPhone: signerPhone,
              otpVerified: true,
              signedAt: now,
              deviceSummary: 'Web Portal · SMS OTP Verified',
            }
          : a
      ),
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: signerName,
        role: 'tenant',
        action: 'AGREEMENT_SIGNED_ELECTRONICALLY',
        entity: agreementId,
        after: `SHA-256 ${sha256Hash.slice(0, 16)}…`,
      }),
    }));

    return { ok: true, message: 'Agreement signed & sealed with SHA-256 fingerprint.', hash: sha256Hash };
  };

  const submitScamReport: StoreContextValue['submitScamReport'] = (
    tenantId,
    suspiciousInput,
    broadcastWarning
  ) => {
    const now = new Date().toISOString();
    const tenant = state.tenants.find((t) => t.id === tenantId);

    setState((prev) => ({
      ...prev,
      scamReports: [
        {
          id: `scam-${Date.now()}`,
          accountId: activeAccount.id,
          reportedByTenantId: tenantId,
          suspiciousInput,
          verdict: 'scam_flagged',
          reason: 'Reported via Tenant Portal Verify Tool',
          broadcastSent: broadcastWarning,
          createdAt: now,
        },
        ...prev.scamReports,
      ],
      messages: broadcastWarning
        ? [
            {
              id: `msg-scam-${Date.now()}`,
              accountId: activeAccount.id,
              channel: 'SMS',
              recipient: `All ${activeAccount.brand.displayName} Tenants`,
              subject: 'URGENT SCAM WARNING — Ignore Fake Paybill Messages',
              body: `SECURITY ALERT from ${activeAccount.brand.displayName}: A tenant reported a fake payment request ("${suspiciousInput.slice(0, 60)}"). ONLY pay via your portal to ${activeAccount.paybill.registeredBusinessName}.`,
              lang: 'en',
              sentAt: now,
            },
            ...prev.messages,
          ]
        : prev.messages,
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: tenant?.fullName ?? 'Tenant',
        role: 'tenant',
        action: 'SCAM_REPORTED',
        entity: suspiciousInput.slice(0, 50),
        after: broadcastWarning ? 'Warning broadcast to all building tenants' : 'Logged for review',
      }),
    }));
  };

  const broadcastNotice: StoreContextValue['broadcastNotice'] = (
    subject,
    body,
    channel,
    recipient
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      messages: [
        {
          id: `msg-${Date.now()}`,
          accountId: activeAccount.id,
          channel,
          recipient,
          subject,
          body,
          lang: 'en',
          sentAt: now,
        },
        ...prev.messages,
      ],
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'Management',
        role: 'manager',
        action: `NOTICE_SENT_${channel.toUpperCase()}`,
        entity: recipient,
        after: subject,
      }),
    }));
  };

  const setHelbExpectedDate: StoreContextValue['setHelbExpectedDate'] = (leaseId, helbDate) => {
    setState((prev) => ({
      ...prev,
      leases: prev.leases.map((l) =>
        l.id === leaseId ? { ...l, helbExpectedDate: helbDate } : l
      ),
      auditLogs: appendAudit(prev, {
        accountId: activeAccount.id,
        actor: 'House Manager',
        role: 'manager',
        action: 'HELB_EXPECTED_DATE_SET',
        entity: leaseId,
        after: `Reminders paused until ${helbDate}`,
      }),
    }));
  };

  const requestMoveOut: StoreContextValue['requestMoveOut'] = (leaseId, vacateDate, reason) => {
    const now = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const lease = prev.leases.find((l) => l.id === leaseId);
      if (!lease) return prev;
      return {
        ...prev,
        leases: prev.leases.map((l) =>
          l.id === leaseId ? { ...l, status: 'notice_given', noticeDate: now, vacateDate } : l
        ),
        units: prev.units.map((u) =>
          u.id === lease.unitId
            ? { ...u, status: 'Notice given', statusReason: reason, expectedReturnDate: vacateDate }
            : u
        ),
        auditLogs: appendAudit(prev, {
          accountId: lease.accountId,
          actor: 'Tenant Portal',
          role: 'tenant',
          action: 'MOVE_OUT_NOTICE_SUBMITTED',
          entity: leaseId,
          after: `Vacate ${vacateDate} · ${reason}`,
        }),
      };
    });
  };

  const syncOfflineQueue: StoreContextValue['syncOfflineQueue'] = () => {
    const itemsToSync = state.offlineQueue.filter((q) => q.accountId === activeAccount.id);
    if (itemsToSync.length === 0) return { syncedCount: 0 };

    const now = new Date().toISOString();
    setState((prev) => {
      let approvals = prev.approvals;
      let meterReadings = prev.meterReadings;
      let auditLogs = prev.auditLogs;

      for (const item of itemsToSync) {
        if (item.kind === 'water_reading') {
          const unitId = String(item.payload.unitId ?? '');
          const currentValue = Number(item.payload.currentValue ?? 0);
          const prevVal = Number(item.payload.previousValue ?? Math.max(0, currentValue - 3));
          const unitsConsumed = Math.max(0, currentValue - prevVal);
          meterReadings = [
            {
              id: `mr-sync-${item.id}`,
              accountId: item.accountId,
              unitId,
              previousValue: prevVal,
              currentValue,
              unitsConsumed,
              averageUnits: 4,
              anomalyFlagged: false,
              photoCaptured: true,
              photoLabel: `Offline-synced meter photo @ ${currentValue} m³`,
              readBy: 'Peter Musyoka (Synced)',
              readAt: item.createdAt,
              offlineSynced: true,
            },
            ...meterReadings,
          ];
        } else if (item.kind === 'cash_receipt') {
          approvals = [
            {
              id: `app-sync-${item.id}`,
              accountId: item.accountId,
              type: 'cash_receipt',
              title: `Synced Cash Receipt: ${item.unitCode}`,
              description: item.summary,
              amountKes: Number(item.payload.amount ?? 0),
              unitCode: item.unitCode,
              requestedBy: 'House Manager (Offline Sync)',
              requestedAt: now,
              status: 'pending',
              hasReceiptPhoto: true,
              evidenceSummary: `Receipt #${String(item.payload.receiptBookRef ?? 'SYNC')}`,
              payload: item.payload as Record<string, string | number>,
            },
            ...approvals,
          ];
        }

        auditLogs = [
          {
            id: `aud-sync-${item.id}`,
            accountId: item.accountId,
            actor: 'Offline Sync Worker',
            role: 'system' as UserRole | 'system',
            action: 'OFFLINE_ITEM_SYNCED',
            entity: item.unitCode,
            after: item.summary,
            timestamp: now,
          },
          ...auditLogs,
        ];
      }

      return {
        ...prev,
        meterReadings,
        approvals,
        auditLogs,
        offlineQueue: prev.offlineQueue.filter((q) => q.accountId !== activeAccount.id),
      };
    });

    setIsOffline(false);
    return { syncedCount: itemsToSync.length };
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        activeAccountId: activeAccount.id,
        activeAccount,
        setActiveAccountId,
        activeTenantId,
        setActiveTenantId,
        isOffline,
        setIsOffline,
        resetDemoData,
        createOwnerAccount,
        requestPaybillChange,
        decideApproval,
        recordStkPayment,
        simulateC2BPayment,
        updateUnitStatus,
        bulkAddUnits,
        recordWaterReading,
        submitCashReceipt,
        createRepairTicket,
        completeRepairTicket,
        rateRepairTicket,
        recordInspection,
        advanceLeadStage,
        addLead,
        onboardTenant,
        signAgreementElectronic,
        submitScamReport,
        broadcastNotice,
        setHelbExpectedDate,
        requestMoveOut,
        syncOfflineQueue,
      }}
    >
      <div
        style={
          {
            '--brand-primary': activeAccount.brand.primaryColor,
            '--brand-secondary': activeAccount.brand.secondaryColor,
            '--brand-accent': activeAccount.brand.accentColor,
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </StoreContext.Provider>
  );
}

export function useKodiStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useKodiStore must be used inside StoreProvider');
  return ctx;
}
