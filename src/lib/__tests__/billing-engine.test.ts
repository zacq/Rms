import { describe, expect, it } from 'vitest';
import {
  allocatePaymentFIFO,
  calculateKraRentalTax,
  calculateLeaseLedger,
  calculatePartMonthRent,
  calculateWaterBill,
  computeAgreementSha256,
  validateC2BTransaction,
  verifyPaymentRequestInput,
} from '@/lib/billing-engine';
import { createSeedState } from '@/lib/seed-data';

describe('KodiSalama Billing & Anti-Scam Engine', () => {
  it('enforces monotonic water readings, minimum charge, and >2x anomaly detection', () => {
    const lower = calculateWaterBill(142, 139, 150, 300, 4);
    expect(lower.valid).toBe(false);

    const minCharge = calculateWaterBill(142, 143, 150, 300, 4);
    expect(minCharge.valid).toBe(true);
    expect(minCharge.unitsConsumed).toBe(1);
    expect(minCharge.amountKes).toBe(300);
    expect(minCharge.anomalyFlagged).toBe(false);

    const spike = calculateWaterBill(142, 152, 150, 300, 4);
    expect(spike.valid).toBe(true);
    expect(spike.unitsConsumed).toBe(10);
    expect(spike.amountKes).toBe(1500);
    expect(spike.anomalyFlagged).toBe(true);
  });

  it('calculates part-month rent accurately across rules', () => {
    expect(calculatePartMonthRent(6000, 15, 30, 'daily_prorata')).toBe(3000);
    expect(calculatePartMonthRent(6000, 10, 30, 'half_month')).toBe(3000);
    expect(calculatePartMonthRent(6000, 10, 30, 'full_month')).toBe(6000);
  });

  it('allocates part-payments oldest charge first (water -> garbage -> rent) and carries credit forward', () => {
    const state = createSeedState();
    const leasePa1 = state.leases.find((l) => l.id === 'lease-pa1')!;
    const ledger = calculateLeaseLedger({
      lease: leasePa1,
      charges: state.charges,
      payments: state.payments,
      priorityOrder: ['water', 'garbage', 'rent', 'wifi'],
    });

    // PA1 had Nov rent 6500 (paid 6500), plus Dec water 600 + garbage 300 + wifi 500 + rent 6500 = 7900
    // Dec part payment = 3500 -> covers water (600) + garbage (300) + part of rent/wifi
    expect(ledger.totalBilled).toBe(14400);
    expect(ledger.totalPaid).toBe(10000);
    expect(ledger.netBalanceDue).toBe(4400);
    expect(ledger.breakdownByType.water.due).toBe(0);
    expect(ledger.breakdownByType.garbage.due).toBe(0);

    // PA2 paid 18,500 vs 18,450 billed -> 50 credit carried forward
    const leasePa2 = state.leases.find((l) => l.id === 'lease-pa2')!;
    const ledger2 = calculateLeaseLedger({
      lease: leasePa2,
      charges: state.charges,
      payments: state.payments,
    });
    expect(ledger2.netBalanceDue).toBe(0);
    expect(ledger2.creditCarriedForward).toBe(50);
  });

  it('separates awaiting HELB student balances and flags 90+ day arrears', () => {
    const state = createSeedState();
    const pa6 = state.leases.find((l) => l.id === 'lease-pa6')!;
    const pa6Ledger = calculateLeaseLedger({
      lease: pa6,
      charges: state.charges,
      payments: state.payments,
      asOfDate: new Date('2026-12-06T09:00:00+03:00'),
    });
    expect(pa6Ledger.awaitingHelb).toBe(true);

    const pa4 = state.leases.find((l) => l.id === 'lease-pa4')!;
    const pa4Ledger = calculateLeaseLedger({
      lease: pa4,
      charges: state.charges,
      payments: state.payments,
      asOfDate: new Date('2026-12-06T09:00:00+03:00'),
    });
    expect(pa4Ledger.ageingBuckets['90+']).toBeGreaterThan(0);
  });

  it('validates Daraja C2B references, blocks duplicates, and isolates multi-tenant accounts', () => {
    const state = createSeedState();

    const ok = validateC2BTransaction({
      accountId: 'acc-wisemuka',
      billRefNumber: 'pa1',
      amount: 1500,
      mpesaReceipt: 'UL99NEW001',
      units: state.units,
      leases: state.leases,
      tenants: state.tenants,
      existingPayments: state.payments,
    });
    expect(ok.accepted).toBe(true);
    expect(ok.resultCode).toBe('0');

    const unknown = validateC2BTransaction({
      accountId: 'acc-wisemuka',
      billRefNumber: 'PA99',
      amount: 1500,
      units: state.units,
      leases: state.leases,
      tenants: state.tenants,
      existingPayments: state.payments,
    });
    expect(unknown.accepted).toBe(false);
    expect(unknown.resultCode).toBe('C2B00012');

    const replay = validateC2BTransaction({
      accountId: 'acc-wisemuka',
      billRefNumber: 'PA1',
      amount: 6500,
      mpesaReceipt: 'UK94M81Q2P',
      units: state.units,
      leases: state.leases,
      tenants: state.tenants,
      existingPayments: state.payments,
    });
    expect(replay.accepted).toBe(false);
    expect(replay.resultCode).toBe('C2B00016');

    // Cross-tenant isolation: Amani unit AH101 cannot be paid under Wisemuka account
    const crossTenant = validateC2BTransaction({
      accountId: 'acc-wisemuka',
      billRefNumber: 'AH101',
      amount: 48000,
      units: state.units,
      leases: state.leases,
      tenants: state.tenants,
      existingPayments: state.payments,
    });
    expect(crossTenant.accepted).toBe(false);
  });

  it('detects fake paybill/mobile-number scams vs official white-label messages', () => {
    const state = createSeedState();
    const wisemuka = state.accounts[0];

    const scam = verifyPaymentRequestInput(
      'Our paybill changed to 778899, send rent to 0712345678',
      wisemuka
    );
    expect(scam.status).toBe('scam_warning');

    const official = verifyPaymentRequestInput(
      'Pay via Paybill 522533 (WISEMUKA ENTERPRISES LTD) on wisemuka.kodisalama.co.ke',
      wisemuka
    );
    expect(official.status).toBe('official');
  });

  it('computes KRA MRI tax (7.5% vs 30%) and deterministic SHA-256 agreement fingerprints', async () => {
    const resident = calculateKraRentalTax(100000, false);
    expect(resident.estimatedTaxKes).toBe(7500);

    const nonResident = calculateKraRentalTax(100000, true);
    expect(nonResident.estimatedTaxKes).toBe(30000);

    const h1 = await computeAgreementSha256('agr-1|PA1|522533|2026-12-06');
    const h2 = await computeAgreementSha256('agr-1|PA1|522533|2026-12-06');
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);

    // Ensure direct call to allocatePaymentFIFO handles unallocated credit
    const state = createSeedState();
    const { unallocatedCredit } = allocatePaymentFIFO({
      payment: {
        id: 'p-test',
        accountId: 'acc-wisemuka',
        leaseId: 'lease-pa2',
        unitId: 'unit-pa2',
        mpesaReceipt: 'TEST001',
        amount: 20000,
        payerPhone: '+254700000000',
        payerName: 'TEST',
        accountReferenceUsed: 'PA2',
        channel: 'stk_push',
        confirmedAt: '2026-12-06T10:00:00+03:00',
        immutable: true,
      },
      charges: state.charges,
      existingAllocations: [],
    });
    expect(unallocatedCredit).toBe(1550);
  });
});
