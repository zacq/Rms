'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  Copy,
  Droplets,
  FileCheck2,
  Home,
  Languages,
  LogOut,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Star,
  Wallet,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { calculateLeaseLedger, verifyPaymentRequestInput } from '@/lib/billing-engine';
import { formatDateTime, formatKes, formatShortDate } from '@/lib/format';
import { DICT, type Lang } from '@/lib/i18n';
import { useKodiStore } from '@/lib/store';
import type { RepairTicket } from '@/types/domain';

type PortalTab = 'home' | 'pay' | 'verify' | 'units' | 'agreement' | 'repairs';

export default function TenantPortalPage() {
  const {
    state,
    activeAccount,
    activeTenantId,
    setActiveTenantId,
    recordStkPayment,
    submitScamReport,
    addLead,
    signAgreementElectronic,
    createRepairTicket,
    rateRepairTicket,
    requestMoveOut,
  } = useKodiStore();

  const [lang, setLang] = useState<Lang>('en');
  const [tab, setTab] = useState<PortalTab>('home');
  const t = DICT[lang];

  // STK Push state
  const [payAmount, setPayAmount] = useState<string>('3000');
  const [payPhone, setPayPhone] = useState<string>('');
  const [stkReceipt, setStkReceipt] = useState<string | null>(null);
  const [guardianCopied, setGuardianCopied] = useState(false);

  // Verify request state
  const [verifyText, setVerifyText] = useState(
    'New Paybill 889900! Send your December rent to 0712000999 before 5pm.'
  );
  const [scamReportedMsg, setScamReportedMsg] = useState<string | null>(null);

  // Public booking state
  const [bookingUnitId, setBookingUnitId] = useState<string | null>(null);
  const [bookName, setBookName] = useState('');
  const [bookPhone, setBookPhone] = useState('');
  const [bookRoommate, setBookRoommate] = useState('');
  const [bookSuccess, setBookSuccess] = useState<string | null>(null);

  // Agreement e-sign state
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [otpInput, setOtpInput] = useState('482910');
  const [signResult, setSignResult] = useState<string | null>(null);

  // Repair & Move-out state
  const [repTitle, setRepTitle] = useState('');
  const [repCat, setRepCat] = useState<RepairTicket['category']>('Plumbing');
  const [repUrgency, setRepUrgency] = useState<RepairTicket['urgency']>('Medium');
  const [repSaved, setRepSaved] = useState<string | null>(null);
  const [moveOutDate, setMoveOutDate] = useState('2026-12-31');
  const [moveOutReason, setMoveOutReason] = useState('Completing semester / relocating');
  const [moveOutSaved, setMoveOutSaved] = useState<string | null>(null);

  const accTenants = useMemo(
    () => state.tenants.filter((ten) => ten.accountId === activeAccount.id),
    [state.tenants, activeAccount.id]
  );

  const currentTenant =
    accTenants.find((ten) => ten.id === activeTenantId) ?? accTenants[0];

  const currentLease = useMemo(
    () =>
      state.leases.find(
        (l) =>
          l.accountId === activeAccount.id &&
          l.primaryTenantId === currentTenant?.id &&
          l.status !== 'ended'
      ),
    [state.leases, activeAccount.id, currentTenant]
  );

  const currentUnit = useMemo(
    () => state.units.find((u) => u.id === currentLease?.unitId),
    [state.units, currentLease]
  );

  const currentProperty = useMemo(
    () => state.properties.find((p) => p.id === currentUnit?.propertyId),
    [state.properties, currentUnit]
  );

  const ledger = useMemo(() => {
    if (!currentLease) return null;
    return calculateLeaseLedger({
      lease: currentLease,
      charges: state.charges,
      payments: state.payments,
      priorityOrder: activeAccount.allocationOrder,
    });
  }, [currentLease, state.charges, state.payments, activeAccount.allocationOrder]);

  const tenantPayments = useMemo(
    () =>
      currentLease
        ? state.payments.filter((p) => p.leaseId === currentLease.id)
        : [],
    [state.payments, currentLease]
  );

  const unitReadings = useMemo(
    () =>
      currentUnit
        ? state.meterReadings.filter((m) => m.unitId === currentUnit.id)
        : [],
    [state.meterReadings, currentUnit]
  );

  const agreement = useMemo(
    () =>
      currentLease
        ? state.agreements.find((a) => a.leaseId === currentLease.id)
        : undefined,
    [state.agreements, currentLease]
  );

  const availableUnits = useMemo(
    () =>
      state.units.filter(
        (u) => u.accountId === activeAccount.id && u.status === 'Available'
      ),
    [state.units, activeAccount.id]
  );

  const verifyVerdict = useMemo(
    () => verifyPaymentRequestInput(verifyText, activeAccount),
    [verifyText, activeAccount]
  );

  const tenantDeposits = useMemo(
    () =>
      currentLease
        ? state.depositEntries.filter((d) => d.leaseId === currentLease.id)
        : [],
    [state.depositEntries, currentLease]
  );

  const handleAgreementScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) {
      setScrolledToBottom(true);
    }
  };

  return (
    <AppShell>
      {/* White-Label Tenant Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
              style={{ backgroundColor: activeAccount.brand.primaryColor }}
            >
              <ShieldCheck className="w-3 h-3" /> {t.scamProofBadge}
            </span>
            <span className="text-xs text-slate-500 font-mono-code">
              {activeAccount.brand.subdomain}
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
            {activeAccount.brand.displayName} — {t.portalTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currentTenant?.id ?? ''}
            onChange={(e) => {
              setActiveTenantId(e.target.value);
              setStkReceipt(null);
            }}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium bg-white"
          >
            {accTenants.map((ten) => (
              <option key={ten.id} value={ten.id}>
                Signed in as: {ten.fullName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'sw' : 'en')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            {t.languageToggle}
          </button>
        </div>
      </div>

      {/* Portal Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-5 border-b border-slate-200">
        {[
          { id: 'home', label: t.myHome, icon: Home },
          { id: 'pay', label: t.payNow, icon: Wallet },
          { id: 'verify', label: t.verifyRequest, icon: ShieldAlert },
          { id: 'units', label: `${t.availableUnits} (${availableUnits.length})`, icon: Building },
          { id: 'agreement', label: t.agreement, icon: FileCheck2 },
          { id: 'repairs', label: `${t.repairs} & ${t.moveOut}`, icon: Wrench },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as PortalTab)}
              style={
                active
                  ? { backgroundColor: activeAccount.brand.primaryColor, color: '#fff' }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                active ? 'shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* MY HOME TAB */}
      {tab === 'home' && currentTenant && currentLease && currentUnit && ledger && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Balance Banner */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 font-medium">
                  Unit <span className="font-mono-code font-bold text-slate-900">{currentUnit.code}</span> ·{' '}
                  {currentProperty?.name}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  {ledger.creditCarriedForward > 0
                    ? t.creditAvailable
                    : ledger.netBalanceDue === 0
                    ? t.allPaid
                    : t.currentBalance}
                </p>
                <p
                  className={`text-3xl font-extrabold mt-0.5 ${
                    ledger.creditCarriedForward > 0
                      ? 'text-emerald-700'
                      : ledger.netBalanceDue > 0
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {ledger.creditCarriedForward > 0
                    ? formatKes(ledger.creditCarriedForward)
                    : formatKes(ledger.netBalanceDue)}
                </p>
                {ledger.awaitingHelb && (
                  <p className="text-xs text-indigo-700 font-semibold mt-1">
                    HELB disbursement expected: {formatShortDate(currentLease.helbExpectedDate ?? '')}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-start sm:items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPayAmount(String(ledger.netBalanceDue || currentUnit.chargePlan.monthlyRent));
                    setTab('pay');
                  }}
                  style={{ backgroundColor: activeAccount.brand.primaryColor }}
                  className="inline-flex items-center gap-2 text-white font-bold px-5 py-3 rounded-xl text-sm shadow-sm cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  {t.payWithMpesa}
                </button>
                <p className="text-[11px] text-slate-500">
                  Paybill <strong className="font-mono-code">{activeAccount.paybill.shortcode}</strong> · Acct{' '}
                  <strong className="font-mono-code">{currentUnit.code}</strong>
                </p>
              </div>
            </div>

            {/* Itemised Statement (Rent, Water, Garbage Separate) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">{t.statementBreakdown}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-slate-500">{t.rentLabel}</p>
                  <p className="font-bold text-slate-900 mt-1">
                    {formatKes(ledger.breakdownByType.rent.due)} due
                  </p>
                </div>
                <div className="rounded-xl bg-sky-50 border border-sky-200 p-3">
                  <p className="text-sky-800">{t.waterLabel}</p>
                  <p className="font-bold text-sky-950 mt-1">
                    {formatKes(ledger.breakdownByType.water.due)} due
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-slate-500">{t.garbageLabel}</p>
                  <p className="font-bold text-slate-900 mt-1">
                    {formatKes(ledger.breakdownByType.garbage.due)} due
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="text-slate-500">{t.wifiLabel}</p>
                  <p className="font-bold text-slate-900 mt-1">
                    {formatKes(ledger.breakdownByType.wifi.due)} due
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 text-xs pt-2">
                {ledger.lines.map((line) => (
                  <div key={line.charge.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-800">{line.charge.description}</p>
                      <p className="text-[11px] text-slate-500">
                        Due {formatShortDate(line.charge.dueDate)}
                        {line.charge.meterPhotoRef ? ` · 📷 ${line.charge.meterPhotoRef}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">{formatKes(line.charge.amount)}</p>
                      <p className="text-[11px] text-emerald-700">
                        Paid {formatKes(line.paidAmount)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Confirmed M-Pesa Receipts */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Safaricom-Confirmed Receipts</h2>
              <div className="space-y-2 text-xs">
                {tenantPayments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono-code font-bold text-emerald-950">{p.mpesaReceipt}</p>
                      <p className="text-[11px] text-emerald-800">
                        {p.payerName} · {formatDateTime(p.confirmedAt)}
                      </p>
                    </div>
                    <span className="font-extrabold text-emerald-900">{formatKes(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Water Usage + Notices */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-600" />
                {t.waterUsageTitle}
              </h2>
              {unitReadings.length === 0 ? (
                <p className="text-xs text-slate-500">No meter readings logged yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {unitReadings.map((r) => (
                    <div key={r.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>
                          {r.previousValue} → {r.currentValue} m³
                        </span>
                        <span>{r.unitsConsumed} units</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        📷 {r.photoLabel} · {formatShortDate(r.readAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">{t.noticesTitle}</h2>
              <div className="space-y-2 text-xs">
                {state.messages
                  .filter((m) => m.accountId === activeAccount.id)
                  .slice(0, 4)
                  .map((m) => (
                    <div key={m.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <p className="font-bold text-slate-900">{m.subject}</p>
                      <p className="text-slate-600 mt-1">{m.body}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(m.sentAt)}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAY NOW TAB */}
      {tab === 'pay' && currentTenant && currentLease && currentUnit && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">{t.payWithMpesa}</h2>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-950 space-y-1">
              <p className="font-semibold">{t.expectedBizNotice}</p>
              <p className="text-base font-extrabold tracking-wide">
                {activeAccount.paybill.registeredBusinessName}
              </p>
              <p className="font-mono-code">
                Paybill: <strong>{activeAccount.paybill.shortcode}</strong> · Account:{' '}
                <strong>{currentUnit.code}</strong>
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = recordStkPayment(
                  currentLease.id,
                  Number(payAmount) || 0,
                  payPhone || currentTenant.phone,
                  currentTenant.fullName
                );
                setStkReceipt(res.receipt);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  M-Pesa Phone Number
                </label>
                <input
                  value={payPhone || currentTenant.phone}
                  onChange={(e) => setPayPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono-code"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Amount to Pay (KSh) — Part-payments allowed
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-bold"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-3 rounded-xl text-sm shadow-sm cursor-pointer"
              >
                Trigger M-Pesa Prompt ({formatKes(Number(payAmount) || 0)})
              </button>
            </form>

            {stkReceipt && (
              <div className="rounded-xl bg-emerald-100 border border-emerald-300 p-3.5 text-xs text-emerald-950 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    Safaricom Callback Confirmed · Receipt {stkReceipt}
                  </p>
                  <p className="mt-0.5">
                    Ledger updated automatically (oldest charge first: water → garbage → rent).
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {/* Guardian Link */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4 text-indigo-600" />
                {t.guardianLinkTitle}
              </h3>
              <p className="text-xs text-slate-600">{t.guardianLinkDesc}</p>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs">
                <code className="flex-1 truncate font-mono-code text-slate-700">
                  https://{activeAccount.brand.subdomain}/pay/{currentUnit.code}?guardian=1
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      `https://${activeAccount.brand.subdomain}/pay/${currentUnit.code}?guardian=1`
                    );
                    setGuardianCopied(true);
                  }}
                  className="inline-flex items-center gap-1 bg-slate-900 text-white px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {guardianCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* M-Pesa Ratiba */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <h3 className="text-sm font-bold text-slate-900">{t.ratibaTitle}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{t.ratibaDesc}</p>
              <p className="text-xs font-mono-code bg-slate-50 rounded-lg p-2.5 border border-slate-200">
                Paybill: {activeAccount.paybill.shortcode} · Account: {currentUnit.code}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* VERIFY A PAYMENT REQUEST TAB */}
      {tab === 'verify' && currentTenant && (
        <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t.verifyTitle}</h2>
            <p className="text-xs text-slate-600 mt-0.5">{t.verifySubtitle}</p>
          </div>

          <textarea
            rows={4}
            value={verifyText}
            onChange={(e) => setVerifyText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3 text-xs"
          />

          <div
            className={`rounded-xl p-4 text-xs border ${
              verifyVerdict.status === 'official'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : verifyVerdict.status === 'scam_warning'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <p className="font-bold text-sm">{verifyVerdict.headline}</p>
            <p className="mt-1">{verifyVerdict.explanation}</p>
          </div>

          {verifyVerdict.status !== 'official' && (
            <button
              type="button"
              onClick={() => {
                submitScamReport(currentTenant.id, verifyText, true);
                setScamReportedMsg(
                  'Scam alert sent to Management AND all tenants in this building have been warned!'
                );
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2.5 text-xs cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              {t.reportScamBtn}
            </button>
          )}
          {scamReportedMsg && (
            <p className="text-xs font-semibold text-emerald-700">{scamReportedMsg}</p>
          )}
        </div>
      )}

      {/* PUBLIC AVAILABLE UNITS & BOOKING TAB */}
      {tab === 'units' && (
        <div className="space-y-4">
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-xs text-sky-900">
            Only <strong>Available</strong> units appear here. Units marked{' '}
            <strong>Under repair</strong> drop off listings automatically.
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableUnits.map((u) => {
              const prop = state.properties.find((p) => p.id === u.propertyId);
              return (
                <div
                  key={u.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code font-extrabold text-sm bg-slate-100 px-2.5 py-0.5 rounded">
                        {u.code}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">Available Now</span>
                    </div>
                    <h3 className="font-bold text-slate-900 mt-2">{u.nickname}</h3>
                    <p className="text-xs text-slate-500">
                      {prop?.name} {prop?.distanceToCampus ? `· ${prop.distanceToCampus}` : ''}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl">
                      <div>
                        <span className="text-slate-500 block">Monthly</span>
                        <span className="font-bold">{formatKes(u.chargePlan.monthlyRent)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Student Term</span>
                        <span className="font-bold">{formatKes(u.chargePlan.termRent)}</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 mt-2">
                      Water KSh {u.chargePlan.waterRatePerUnit}/unit · Garbage{' '}
                      {formatKes(u.chargePlan.garbageFee)} · {u.amenities.join(' · ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBookingUnitId(u.id);
                      setBookSuccess(null);
                    }}
                    style={{ backgroundColor: activeAccount.brand.primaryColor }}
                    className="w-full text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer"
                  >
                    Book Unit ({formatKes(u.chargePlan.bookingFee)} Booking Fee)
                  </button>
                </div>
              );
            })}
          </div>

          {bookingUnitId && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const unit = availableUnits.find((u) => u.id === bookingUnitId);
                if (!unit) return;
                addLead({
                  propertyId: unit.propertyId,
                  name: bookName,
                  phone: bookPhone,
                  source: 'Portal Booking',
                  preferredUnitId: unit.id,
                  preferredLeaseType: 'term',
                  roommateName: bookRoommate || undefined,
                });
                setBookSuccess(
                  `Unit ${unit.code} held for 48 hours! Booking fee confirmed via M-Pesa.`
                );
                setBookingUnitId(null);
                setBookName('');
                setBookPhone('');
                setBookRoommate('');
              }}
              className="bg-white rounded-2xl border-2 border-slate-900 p-5 max-w-lg space-y-3 text-xs"
            >
              <h3 className="font-bold text-sm">Complete Booking (Solo or With Roommate)</h3>
              <input
                required
                placeholder="Your Full Name"
                value={bookName}
                onChange={(e) => setBookName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                required
                placeholder="Your M-Pesa Phone (+2547...)"
                value={bookPhone}
                onChange={(e) => setBookPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                placeholder="Roommate Name (optional — for shared student rooms)"
                value={bookRoommate}
                onChange={(e) => setBookRoommate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Pay Booking Fee via M-Pesa &amp; Hold Unit
              </button>
            </form>
          )}
          {bookSuccess && (
            <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
              {bookSuccess}
            </p>
          )}
        </div>
      )}

      {/* AGREEMENT E-SIGNATURE TAB */}
      {tab === 'agreement' && currentTenant && currentLease && currentUnit && (
        <div className="max-w-3xl bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Residential Tenancy Agreement — {activeAccount.brand.legalEntityName}
              </h2>
              <p className="text-xs text-slate-500">
                Auto-filled for {currentTenant.fullName} · Unit {currentUnit.code}
              </p>
            </div>
            {agreement?.status === 'signed_electronic' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 px-3 py-1 text-xs font-bold">
                <FileCheck2 className="w-3.5 h-3.5" /> {t.agreementSignedBadge}
              </span>
            )}
          </div>

          <div
            onScroll={handleAgreementScroll}
            className="h-64 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-800 space-y-2.5 leading-relaxed"
          >
            <p className="font-bold text-sm">
              PARTIES: {activeAccount.brand.legalEntityName} (&ldquo;Landlord&rdquo;) AND{' '}
              {currentTenant.fullName} (ID: {currentTenant.idNumber}) (&ldquo;Tenant&rdquo;)
            </p>
            <p>
              <strong>PREMISES:</strong> Unit {currentUnit.code} ({currentUnit.nickname}) at{' '}
              {currentProperty?.name}, {currentProperty?.location}.
            </p>
            <p>
              <strong>RENT &amp; CHARGES:</strong> Monthly Rent {formatKes(currentUnit.chargePlan.monthlyRent)}{' '}
              (or Term {formatKes(currentUnit.chargePlan.termRent)}), Metered Water at KSh{' '}
              {currentUnit.chargePlan.waterRatePerUnit}/unit (with meter photo), Garbage{' '}
              {formatKes(currentUnit.chargePlan.garbageFee)}/month, Deposit{' '}
              {formatKes(currentLease.depositRequired)}.
            </p>
            <p className="font-bold text-emerald-900 bg-emerald-50 p-2 rounded border border-emerald-200">
              MANDATORY ANTI-SCAM CLAUSES:
              <br />1. Rent is payable ONLY to Paybill {activeAccount.paybill.shortcode} (
              {activeAccount.paybill.registeredBusinessName}) with account reference{' '}
              {currentUnit.code}.
              <br />2. Payment details will NEVER be changed by SMS, WhatsApp, or phone call.
              <br />3. Payment confirmations are taken ONLY from Safaricom callbacks on the platform,
              never from forwarded screenshots.
              <br />4. Any deposit deduction at move-out must be supported by a receipt and side-by-side
              exit inspection.
            </p>
            <p className="text-slate-700 bg-white p-2 rounded border border-slate-200">
              <strong>Muhtasari kwa Kiswahili:</strong> Kodi italipwa kupitia Paybill{' '}
              {activeAccount.paybill.shortcode} ({activeAccount.paybill.registeredBusinessName}) pekee.
              Maelezo ya malipo hayatabadilishwa kupitia SMS au simu. Makato yoyote ya amana
              lazima yaambatanishwe na risiti halali.
            </p>
            <p className="text-[11px] text-slate-500 pt-2">
              — End of Agreement Document ({agreement?.templateVersion ?? 'v2.4'}) —
            </p>
          </div>

          {agreement?.status === 'signed_electronic' ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs space-y-1">
              <p className="font-bold text-emerald-950">Tamper-Evident Electronic Signing Record</p>
              <p>Signed by: {agreement.signedByName} ({agreement.signedPhone})</p>
              <p>Timestamp: {formatDateTime(agreement.signedAt ?? '')}</p>
              <p className="font-mono-code text-[11px] break-all">
                SHA-256: {agreement.sha256Hash}
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {!scrolledToBottom && (
                <p className="text-amber-700 font-medium">{t.agreementScrollHint}</p>
              )}
              <label className="flex items-start gap-2 font-medium text-slate-800">
                <input
                  type="checkbox"
                  disabled={!scrolledToBottom}
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5"
                />
                <span>{t.agreementAcceptLabel}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="482910"
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono-code w-40"
                />
                <button
                  type="button"
                  disabled={!acceptedTerms || !agreement}
                  onClick={async () => {
                    if (!agreement) return;
                    const res = await signAgreementElectronic(
                      agreement.id,
                      currentTenant.fullName,
                      currentTenant.phone,
                      otpInput
                    );
                    setSignResult(res.message);
                  }}
                  style={{ backgroundColor: activeAccount.brand.primaryColor }}
                  className="text-white font-bold px-4 py-2 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  {t.agreementSignBtn}
                </button>
              </div>
              {signResult && <p className="text-emerald-700 font-semibold">{signResult}</p>}
            </div>
          )}
        </div>
      )}

      {/* REPAIRS & MOVE-OUT TAB */}
      {tab === 'repairs' && currentTenant && currentLease && currentUnit && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Report a Repair Issue</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!repTitle) return;
                createRepairTicket({
                  propertyId: currentUnit.propertyId,
                  unitId: currentUnit.id,
                  title: repTitle,
                  category: repCat,
                  urgency: repUrgency,
                  reportedBy: `${currentTenant.fullName} (Tenant Portal)`,
                  quoteLabour: 0,
                  quoteMaterials: 0,
                  requiresVacantUnit: false,
                  billTo: 'owner_unit',
                });
                setRepTitle('');
                setRepSaved('Repair ticket logged! Management has been notified.');
              }}
              className="space-y-3 text-xs"
            >
              <input
                required
                placeholder="Describe issue (e.g. Shower tap leaking)"
                value={repTitle}
                onChange={(e) => setRepTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={repCat}
                  onChange={(e) => setRepCat(e.target.value as RepairTicket['category'])}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="Plumbing">Plumbing</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Carpentry">Carpentry</option>
                  <option value="Security">Security</option>
                </select>
                <select
                  value={repUrgency}
                  onChange={(e) => setRepUrgency(e.target.value as RepairTicket['urgency'])}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Submit Repair Ticket
              </button>
              {repSaved && <p className="text-emerald-700 font-semibold">{repSaved}</p>}
            </form>

            <div className="space-y-2 border-t border-slate-200 pt-3 text-xs">
              {state.repairTickets
                .filter((tk) => tk.unitId === currentUnit.id)
                .map((tk) => (
                  <div key={tk.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{tk.title}</p>
                      <p className="text-[11px] text-slate-500">Status: {tk.status}</p>
                    </div>
                    {tk.status === 'Completed' && (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => rateRepairTicket(tk.id, star)}
                            className="cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                (tk.tenantRating ?? 0) >= star
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>

          {/* Move-out Notice & Deposit Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <LogOut className="w-4 h-4 text-slate-700" />
              Deposit Ledger &amp; Move-Out Notice
            </h2>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5">
              <p className="font-bold text-slate-800">
                Deposit Held: {formatKes(currentLease.depositRequired)}
              </p>
              {tenantDeposits.map((d) => (
                <div key={d.id} className="flex justify-between text-[11px]">
                  <span>{d.reason}</span>
                  <span className="font-semibold">{formatKes(d.amount)}</span>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                requestMoveOut(currentLease.id, moveOutDate, moveOutReason);
                setMoveOutSaved(
                  `Move-out notice recorded for ${moveOutDate}. Exit inspection will be scheduled.`
                );
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Planned Vacate Date
                </label>
                <input
                  type="date"
                  value={moveOutDate}
                  onChange={(e) => setMoveOutDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <input
                value={moveOutReason}
                onChange={(e) => setMoveOutReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 text-white font-bold py-2.5 cursor-pointer"
              >
                Give Move-Out Notice
              </button>
              {moveOutSaved && <p className="text-emerald-700 font-semibold">{moveOutSaved}</p>}
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
