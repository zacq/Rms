'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Home,
  Lock,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  calculateKraRentalTax,
  calculateLeaseLedger,
  verifyPaymentRequestInput,
} from '@/lib/billing-engine';
import { formatKes } from '@/lib/format';
import { useKodiStore } from '@/lib/store';

export default function HomePage() {
  const {
    state,
    activeAccount,
    setActiveAccountId,
    simulateC2BPayment,
  } = useKodiStore();

  const [c2bRef, setC2bRef] = useState('PA1');
  const [c2bAmount, setC2bAmount] = useState('2000');
  const [c2bReceipt, setC2bReceipt] = useState('');
  const [c2bResult, setC2bResult] = useState<{ accepted: boolean; msg: string } | null>(null);

  const [scamInput, setScamInput] = useState(
    'Dear tenant, our Paybill changed to 778899. Send December rent via M-Pesa to 0712998877 urgently.'
  );

  const metrics = useMemo(() => {
    const accUnits = state.units.filter((u) => u.accountId === activeAccount.id && u.status !== 'Archived');
    const accLeases = state.leases.filter((l) => l.accountId === activeAccount.id && l.status !== 'ended');
    const accApprovals = state.approvals.filter((a) => a.accountId === activeAccount.id && a.status === 'pending');

    let totalBilled = 0;
    let totalPaid = 0;
    let totalArrears = 0;
    let awaitingHelb = 0;

    for (const lease of accLeases) {
      const ledger = calculateLeaseLedger({
        lease,
        charges: state.charges,
        payments: state.payments,
        priorityOrder: activeAccount.allocationOrder,
      });
      totalBilled += ledger.totalBilled;
      totalPaid += ledger.totalPaid;
      totalArrears += ledger.netBalanceDue;
      if (ledger.awaitingHelb) awaitingHelb += ledger.netBalanceDue;
    }

    const occupiedCount = accUnits.filter((u) => u.status === 'Occupied' || u.status === 'Notice given').length;
    const availableCount = accUnits.filter((u) => u.status === 'Available').length;
    const repairCount = accUnits.filter((u) => u.status === 'Under repair').length;
    const collectionRate = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 100;
    const monthlyGrossExpected = accUnits
      .filter((u) => u.status === 'Occupied' || u.status === 'Notice given')
      .reduce((sum, u) => sum + u.chargePlan.monthlyRent, 0);

    const tax = calculateKraRentalTax(monthlyGrossExpected, activeAccount.isNonResidentOwner);

    return {
      totalUnits: accUnits.length,
      occupiedCount,
      availableCount,
      repairCount,
      totalBilled,
      totalPaid,
      totalArrears,
      awaitingHelb,
      collectionRate,
      pendingApprovals: accApprovals.length,
      tax,
    };
  }, [state, activeAccount]);

  const scamVerdict = useMemo(
    () => verifyPaymentRequestInput(scamInput, activeAccount),
    [scamInput, activeAccount]
  );

  const handleC2bTest = (e: React.FormEvent) => {
    e.preventDefault();
    const res = simulateC2BPayment(
      c2bRef,
      Number(c2bAmount) || 0,
      '+254714223344',
      'Demo Payer',
      c2bReceipt || undefined
    );
    setC2bResult({ accepted: res.accepted, msg: res.resultDesc });
  };

  return (
    <AppShell>
      {/* Hero Banner */}
      <section
        className="rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${activeAccount.brand.secondaryColor} 0%, ${activeAccount.brand.primaryColor} 100%)`,
        }}
      >
        <div className="max-w-4xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3 py-1 text-xs font-semibold tracking-wide">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>KodiSalama · White-Label Rental Platform for Kenya (10–200 Units)</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Scam-proof rent, fair metered water, and total visibility — under{' '}
            <span className="underline decoration-amber-300">{activeAccount.brand.displayName}&apos;s</span> own brand.
          </h1>

          <p className="text-sm sm:text-base text-white/90 max-w-3xl leading-relaxed">
            Replaces Word rent books, WhatsApp payment screenshots, and unapproved cash deductions.
            Money goes straight to the owner&apos;s locked M-Pesa Paybill (
            <span className="font-mono-code font-bold">{activeAccount.paybill.shortcode}</span>) via Safaricom Daraja —
            never through a middleman wallet.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-900 font-semibold px-4 py-2.5 text-sm shadow hover:bg-slate-100 transition"
            >
              <Building2 className="w-4 h-4" />
              Open Owner Admin
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/manage"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold px-4 py-2.5 text-sm border border-white/25 transition"
            >
              <ClipboardCheck className="w-4 h-4" />
              House Manager Desk
            </Link>
            <Link
              href="/portal"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold px-4 py-2.5 text-sm border border-white/25 transition"
            >
              <Home className="w-4 h-4" />
              Tenant Portal (EN / SW)
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold px-4 py-2.5 text-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              Launch New Owner Brand
            </Link>
          </div>
        </div>
      </section>

      {/* Live Portfolio Snapshot */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Portfolio Units</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{metrics.totalUnits}</p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.occupiedCount} occupied · {metrics.availableCount} open · {metrics.repairCount} repair
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Safaricom Confirmed</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatKes(metrics.totalPaid)}</p>
          <p className="text-xs text-slate-500 mt-1">{metrics.collectionRate}% of {formatKes(metrics.totalBilled)} billed</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Total Arrears</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{formatKes(metrics.totalArrears)}</p>
          <p className="text-xs text-amber-700 mt-1">
            {formatKes(metrics.awaitingHelb)} awaiting HELB
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 font-medium">Pending Approvals</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{metrics.pendingApprovals}</p>
          <p className="text-xs text-slate-500 mt-1">Cash, quotes & refunds</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-500 font-medium">KRA Est. Tax ({metrics.tax.taxRatePercent}%)</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatKes(metrics.tax.estimatedTaxKes)}</p>
          <p className="text-xs text-slate-500 mt-1">File by 20th · eRITS ready</p>
        </div>
      </section>

      {/* Multi-Tenant White-Label Proof + Role Walkthrough */}
      <section className="grid lg:grid-cols-2 gap-6 mt-6">
        {/* Interactive Anti-Scam & C2B Validation Sandbox */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <Lock className="w-3 h-3" /> Live Daraja Sandbox Demo
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1.5">
                1. Test 8-Second C2B Validation & FIFO Ledger
              </h2>
              <p className="text-xs text-slate-600">
                Try unit <code className="bg-slate-100 px-1 rounded">PA1</code> (valid),{' '}
                <code className="bg-slate-100 px-1 rounded">PA99</code> (unknown unit → rejected before money leaves), or replay receipt{' '}
                <code className="bg-slate-100 px-1 rounded">UK94M81Q2P</code>.
              </p>
            </div>
          </div>

          <form onSubmit={handleC2bTest} className="grid sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Account Ref (Unit)</label>
              <input
                value={c2bRef}
                onChange={(e) => setC2bRef(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-code"
                placeholder="PA1"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount (KSh)</label>
              <input
                type="number"
                value={c2bAmount}
                onChange={(e) => setC2bAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">M-Pesa Receipt (Optional)</label>
              <input
                value={c2bReceipt}
                onChange={(e) => setC2bReceipt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-code"
                placeholder="Auto or UK94M81Q2P"
              />
            </div>
            <div className="sm:col-span-3 flex flex-wrap gap-2">
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="inline-flex items-center gap-1.5 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                Run Daraja C2B Validation
              </button>
              <button
                type="button"
                onClick={() => {
                  setC2bRef('PA99');
                  setC2bReceipt('');
                }}
                className="text-xs px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                Load Unknown Unit (PA99)
              </button>
              <button
                type="button"
                onClick={() => {
                  setC2bRef('PA1');
                  setC2bReceipt('UK94M81Q2P');
                }}
                className="text-xs px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              >
                Load Duplicate Receipt
              </button>
            </div>
          </form>

          {c2bResult && (
            <div
              className={`rounded-xl p-3 text-xs flex items-start gap-2 border ${
                c2bResult.accepted
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {c2bResult.accepted ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">{c2bResult.accepted ? 'Safaricom C2B Accepted (ResultCode: 0)' : 'Safaricom C2B Rejected'}</p>
                <p className="mt-0.5">{c2bResult.msg}</p>
              </div>
            </div>
          )}
        </div>

        {/* Live Scam SMS / Paybill Detector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
              <ShieldAlert className="w-3 h-3" /> Tenant Anti-Scam Shield
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-1.5">
              2. Verify Any Payment Message or Number
            </h2>
            <p className="text-xs text-slate-600">
              Tenants paste suspicious SMS or WhatsApp &ldquo;new paybill&rdquo; requests before paying.
            </p>
          </div>

          <textarea
            rows={3}
            value={scamInput}
            onChange={(e) => setScamInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setScamInput(
                  `Pay rent via Paybill ${activeAccount.paybill.shortcode} (${activeAccount.paybill.registeredBusinessName}) on ${activeAccount.brand.subdomain}`
                )
              }
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Test Official Message
            </button>
            <button
              type="button"
              onClick={() =>
                setScamInput(
                  'Dear tenant, our Paybill changed to 778899. Send December rent via M-Pesa to 0712998877 urgently.'
                )
              }
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              Test Fake Paybill SMS
            </button>
          </div>

          <div
            className={`rounded-xl p-3 text-xs border ${
              scamVerdict.status === 'official'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : scamVerdict.status === 'scam_warning'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <p className="font-bold">{scamVerdict.headline}</p>
            <p className="mt-1">{scamVerdict.explanation}</p>
          </div>
        </div>
      </section>

      {/* Kwa Vonza Pilot Evidence Table + White-Label Brand Switch */}
      <section className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Built from Real Kwa Vonza (2019–2025) Rent Book Edge Cases
              </h2>
              <p className="text-xs text-slate-500">
                Every workflow in KodiSalama solves a documented leak in manual apartment management.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Manual Rent Book Failure</th>
                  <th className="py-2 pr-3 font-semibold">KodiSalama Control</th>
                  <th className="py-2 font-semibold">Try It Live</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    Unit PA4 defaulting since Nov 2023 (KSh 38,800)
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    Arrears ageing (0–30, 31–60, 61–90, 90+d) + payment plans + lawful tribunal pack
                  </td>
                  <td className="py-2.5">
                    <Link href="/admin" className="text-emerald-700 font-semibold hover:underline">
                      Admin Ageing →
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    Manual arithmetic errors &amp; 7 small part-payments
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    System-calculated balances only; oldest-charge-first FIFO allocation
                  </td>
                  <td className="py-2.5">
                    <Link href="/portal" className="text-emerald-700 font-semibold hover:underline">
                      Tenant Ledger →
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    Informal discounts &amp; cash never reaching owner
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    Cash needs receipt book photo + owner approval before updating balance
                  </td>
                  <td className="py-2.5">
                    <Link href="/admin" className="text-emerald-700 font-semibold hover:underline">
                      Approval Inbox →
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    Student HELB delays &amp; shared rooms (PA3, PA6)
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    Academic terms, HELB expected date pause, joint tenants &amp; guardian pay links
                  </td>
                  <td className="py-2.5">
                    <Link href="/manage" className="text-emerald-700 font-semibold hover:underline">
                      Manager Desk →
                    </Link>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-slate-800">
                    Unlawful lockouts &amp; undocumented deposit deductions
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    Zero lockout features; side-by-side 1–5 exit inspection + receipted B2C refund
                  </td>
                  <td className="py-2.5">
                    <Link href="/manage" className="text-emerald-700 font-semibold hover:underline">
                      Inspections →
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* White-Label Instant Switch & Pricing Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" /> True Multi-Tenant White-Label
            </span>
            <h2 className="text-base font-bold text-slate-900 mt-2">
              One Codebase, Every Landlord&apos;s Own Brand
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Click any workspace below to prove complete data, Paybill, domain, and colour isolation:
            </p>

            <div className="space-y-2 mt-3">
              {state.accounts.map((acc) => {
                const isSelected = acc.id === activeAccount.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setActiveAccountId(acc.id)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-lg text-white text-xs font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: acc.brand.primaryColor }}
                      >
                        {acc.brand.logoText}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{acc.brand.displayName}</p>
                        <p className="text-[11px] text-slate-500 font-mono-code">
                          {acc.brand.subdomain} · PB {acc.paybill.shortcode}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                      {acc.plan}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 text-white p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Zero Rent Commission</span>
              <span className="text-emerald-400 font-bold">100% Direct to Paybill</span>
            </div>
            <p className="text-slate-300 text-[11px]">
              Starter (≤30 units): KSh 1,500/mo · Growth (≤100): KSh 4,000/mo · Pro (100+): KSh 40/unit.
            </p>
            <div className="pt-1 flex items-center gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" /> 3G &amp; Offline Ready
              </span>
              <span className="inline-flex items-center gap-1">
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" /> DPA 2019 Compliant
              </span>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
