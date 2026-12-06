'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Megaphone,
  RefreshCw,
  UserPlus,
  Users,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { calculateLeaseLedger } from '@/lib/billing-engine';
import { formatDateTime, formatKes, formatShortDate } from '@/lib/format';
import { useKodiStore } from '@/lib/store';
import type { InspectionItem, LeadStage, LeaseType, RepairTicket } from '@/types/domain';

type ManageTab = 'today' | 'water' | 'leads_onboard' | 'rent_cash' | 'inspections_repairs';

const LEAD_STAGES: LeadStage[] = [
  'Enquiry',
  'Viewing',
  'Unit offered',
  'Booking fee paid',
  'Agreement signed',
  'Moved in',
];

export default function ManagementDashboardPage() {
  const {
    state,
    activeAccount,
    isOffline,
    syncOfflineQueue,
    recordWaterReading,
    submitCashReceipt,
    createRepairTicket,
    completeRepairTicket,
    recordInspection,
    advanceLeadStage,
    addLead,
    onboardTenant,
    broadcastNotice,
    setHelbExpectedDate,
  } = useKodiStore();

  const [tab, setTab] = useState<ManageTab>('today');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    () => state.units.find((u) => u.accountId === activeAccount.id)?.id ?? ''
  );

  // Water reading state
  const [waterUnitId, setWaterUnitId] = useState<string>(
    () => state.units.find((u) => u.accountId === activeAccount.id && u.status === 'Occupied')?.id ?? ''
  );
  const [waterValue, setWaterValue] = useState<string>('151');
  const [waterPhotoLabel, setWaterPhotoLabel] = useState<string>('Meter photo captured on Android');
  const [waterMsg, setWaterMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Cash receipt state
  const [cashLeaseId, setCashLeaseId] = useState<string>(
    () => state.leases.find((l) => l.accountId === activeAccount.id)?.id ?? ''
  );
  const [cashAmount, setCashAmount] = useState('2500');
  const [cashReceiptRef, setCashReceiptRef] = useState('0425');
  const [cashMsg, setCashMsg] = useState<string | null>(null);

  // Notice broadcast state
  const [noticeSubject, setNoticeSubject] = useState('Water Pumping Schedule');
  const [noticeBody, setNoticeBody] = useState(
    'Borehole tank refill completes at 4:00 PM today. Pay rent strictly via your official portal.'
  );
  const [noticeChannel, setNoticeChannel] = useState<'SMS' | 'WhatsApp' | 'In-App'>('SMS');
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // Lead & Onboard forms
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSource, setLeadSource] = useState<'Walk-in' | 'WhatsApp' | 'Referral'>('Walk-in');
  const [leadWaitlist, setLeadWaitlist] = useState('');

  const [onbUnitId, setOnbUnitId] = useState<string>(
    () => state.units.find((u) => u.accountId === activeAccount.id && u.status === 'Available')?.id ?? ''
  );
  const [onbName, setOnbName] = useState('');
  const [onbPhone, setOnbPhone] = useState('');
  const [onbIdNo, setOnbIdNo] = useState('');
  const [onbIsStudent, setOnbIsStudent] = useState(true);
  const [onbInstitution, setOnbInstitution] = useState('SEKU');
  const [onbGuardianName, setOnbGuardianName] = useState('');
  const [onbGuardianPhone, setOnbGuardianPhone] = useState('');
  const [onbLeaseType, setOnbLeaseType] = useState<LeaseType>('term');
  const [onbWaterOpen, setOnbWaterOpen] = useState('45');
  const [onbMsg, setOnbMsg] = useState<string | null>(null);

  // Inspection & Repair state
  const [inspUnitId, setInspUnitId] = useState<string>(
    () => state.units.find((u) => u.accountId === activeAccount.id)?.id ?? ''
  );
  const [inspType, setInspType] = useState<'move_in' | 'mid_term' | 'move_out'>('move_out');
  const [inspScores, setInspScores] = useState<Record<string, number>>({
    'Walls & Paint': 4,
    'Doors & Locks': 5,
    'Windows & Glass': 5,
    'Taps, Sink & Shower': 4,
    'Sockets & Lights': 5,
  });
  const [inspWater, setInspWater] = useState('57');
  const [inspMsg, setInspMsg] = useState<string | null>(null);

  const [tktUnitId, setTktUnitId] = useState<string>(
    () => state.units.find((u) => u.accountId === activeAccount.id)?.id ?? ''
  );
  const [tktTitle, setTktTitle] = useState('');
  const [tktCat, setTktCat] = useState<RepairTicket['category']>('Plumbing');
  const [tktLabour, setTktLabour] = useState('1500');
  const [tktMaterials, setTktMaterials] = useState('2200');
  const [tktVacant, setTktVacant] = useState(false);
  const [tktMsg, setTktMsg] = useState<string | null>(null);

  const accProperties = useMemo(
    () => state.properties.filter((p) => p.accountId === activeAccount.id && !p.archived),
    [state.properties, activeAccount.id]
  );

  const accUnits = useMemo(
    () => state.units.filter((u) => u.accountId === activeAccount.id && u.status !== 'Archived'),
    [state.units, activeAccount.id]
  );

  const accLeases = useMemo(
    () => state.leases.filter((l) => l.accountId === activeAccount.id && l.status !== 'ended'),
    [state.leases, activeAccount.id]
  );

  const offlineItems = useMemo(
    () => state.offlineQueue.filter((q) => q.accountId === activeAccount.id),
    [state.offlineQueue, activeAccount.id]
  );

  const unitSummaries = useMemo(() => {
    return accUnits.map((unit) => {
      const lease = accLeases.find((l) => l.unitId === unit.id);
      const tenant = lease ? state.tenants.find((t) => t.id === lease.primaryTenantId) : undefined;
      const ledger = lease
        ? calculateLeaseLedger({
            lease,
            charges: state.charges,
            payments: state.payments,
            priorityOrder: activeAccount.allocationOrder,
          })
        : null;
      const lastReading = state.meterReadings.find((m) => m.unitId === unit.id);
      return { unit, lease, tenant, ledger, lastReading };
    });
  }, [accUnits, accLeases, state.tenants, state.charges, state.payments, state.meterReadings, activeAccount.allocationOrder]);

  const activeSelectedUnit =
    unitSummaries.find((s) => s.unit.id === selectedUnitId) ?? unitSummaries[0];

  const availableUnits = accUnits.filter((u) => u.status === 'Available');

  const statusColor = (status: string, hasArrears: boolean) => {
    if (status === 'Under repair') return 'bg-amber-50 border-amber-300 text-amber-950';
    if (status === 'Available') return 'bg-sky-50 border-sky-300 text-sky-950';
    if (status === 'Reserved') return 'bg-violet-50 border-violet-300 text-violet-950';
    if (status === 'Notice given') return 'bg-orange-50 border-orange-300 text-orange-950';
    if (hasArrears) return 'bg-rose-50 border-rose-300 text-rose-950';
    return 'bg-emerald-50 border-emerald-300 text-emerald-950';
  };

  return (
    <AppShell>
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Management &amp; Caretaker Desk
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Mobile-first 3-tap operations · Offline-ready · Zero Paybill/Fee override access
          </p>
        </div>

        {offlineItems.length > 0 && (
          <div className="flex items-center gap-2 bg-amber-100 border border-amber-300 text-amber-950 px-3 py-2 rounded-xl text-xs">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              <strong>{offlineItems.length}</strong> offline action(s) queued
            </span>
            <button
              type="button"
              onClick={() => syncOfflineQueue()}
              className="inline-flex items-center gap-1 bg-amber-900 text-white px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Sync Now
            </button>
          </div>
        )}
      </div>

      {/* Navigation Pills (Big Tap Targets for Caretakers) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-5 border-b border-slate-200">
        {[
          { id: 'today', label: 'Today & Unit Board', icon: ClipboardCheck },
          { id: 'water', label: 'Water Walk-Route', icon: Droplets },
          { id: 'leads_onboard', label: 'Leads & Onboarding', icon: UserPlus },
          { id: 'rent_cash', label: 'Rent Desk & Notices', icon: Megaphone },
          { id: 'inspections_repairs', label: 'Inspections & Repairs', icon: Wrench },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as ManageTab)}
              style={
                active
                  ? { backgroundColor: activeAccount.brand.primaryColor, color: '#fff' }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                active ? 'shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TODAY & UNIT BOARD */}
      {tab === 'today' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Today Board Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] text-slate-500 font-semibold">Overdue / Arrears</p>
                <p className="text-xl font-extrabold text-rose-600 mt-1">
                  {unitSummaries.filter((u) => (u.ledger?.netBalanceDue ?? 0) > 0).length} units
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] text-slate-500 font-semibold">Open Repair Tickets</p>
                <p className="text-xl font-extrabold text-amber-600 mt-1">
                  {
                    state.repairTickets.filter(
                      (t) => t.accountId === activeAccount.id && t.status !== 'Completed'
                    ).length
                  }
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] text-slate-500 font-semibold">Active Leads</p>
                <p className="text-xl font-extrabold text-indigo-700 mt-1">
                  {state.leads.filter((l) => l.accountId === activeAccount.id).length}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                <p className="text-[11px] text-slate-500 font-semibold">Move-Outs Due</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {accUnits.filter((u) => u.status === 'Notice given').length}
                </p>
              </div>
            </div>

            {/* Colour-Coded Unit Board Grid */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-slate-900">
                  Unit Board (Tap any unit for ledger, water &amp; condition)
                </h2>
                <div className="flex flex-wrap gap-2 text-[10px] font-semibold">
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">Cleared</span>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900">Arrears</span>
                  <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900">Available</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">Under Repair</span>
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-900">Notice</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {unitSummaries.map(({ unit, tenant, ledger }) => {
                  const hasArrears = (ledger?.netBalanceDue ?? 0) > 0;
                  const selected = activeSelectedUnit?.unit.id === unit.id;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedUnitId(unit.id)}
                      className={`text-left rounded-xl border-2 p-3 transition cursor-pointer ${statusColor(
                        unit.status,
                        hasArrears
                      )} ${selected ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-code font-extrabold text-sm">{unit.code}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/70">
                          ★ {unit.conditionScore}
                        </span>
                      </div>
                      <p className="text-xs font-semibold mt-1 truncate">
                        {tenant?.fullName ?? unit.status}
                      </p>
                      <p className="text-[11px] font-bold mt-1">
                        {ledger
                          ? ledger.netBalanceDue > 0
                            ? `Owes ${formatKes(ledger.netBalanceDue)}`
                            : ledger.creditCarriedForward > 0
                            ? `Cr ${formatKes(ledger.creditCarriedForward)}`
                            : 'Paid KSh 0'
                          : formatKes(unit.chargePlan.monthlyRent)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tapped Unit Detail Card */}
          {activeSelectedUnit && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono-code text-lg font-extrabold text-slate-900">
                    {activeSelectedUnit.unit.code}
                  </span>
                  <p className="text-xs text-slate-500">{activeSelectedUnit.unit.nickname}</p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800">
                  {activeSelectedUnit.unit.status}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tenant</span>
                  <span className="font-bold text-slate-900">
                    {activeSelectedUnit.tenant?.fullName ?? 'Vacant'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Water Meter</span>
                  <span className="font-mono-code">
                    {activeSelectedUnit.unit.waterMeterNo} (
                    {activeSelectedUnit.lastReading?.currentValue ?? '—'} m³)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">KPLC Prepaid</span>
                  <span className="font-mono-code">{activeSelectedUnit.unit.kplcMeterNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Condition Score</span>
                  <span className="font-bold">{activeSelectedUnit.unit.conditionScore} / 5.0</span>
                </div>
                {activeSelectedUnit.ledger && (
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold">
                    <span>Ledger Balance</span>
                    <span
                      className={
                        activeSelectedUnit.ledger.netBalanceDue > 0
                          ? 'text-rose-600'
                          : 'text-emerald-700'
                      }
                    >
                      {formatKes(activeSelectedUnit.ledger.netBalanceDue)}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWaterUnitId(activeSelectedUnit.unit.id);
                    setTab('water');
                  }}
                  className="text-xs font-semibold py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  Log Water Reading
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTktUnitId(activeSelectedUnit.unit.id);
                    setTab('inspections_repairs');
                  }}
                  className="text-xs font-semibold py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  Open Repair Ticket
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WATER WALK-ROUTE TAB */}
      {tab === 'water' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-600" />
              Monthly Water Meter Walk-Route
            </h2>
            <p className="text-xs text-slate-600">
              Requires meter photo evidence. Automatically blocks readings lower than last month and
              flags anomalies above <strong>2× unit average</strong>.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = recordWaterReading(
                  waterUnitId,
                  Number(waterValue),
                  waterPhotoLabel
                );
                setWaterMsg({ ok: res.ok, text: res.message });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Unit</label>
                <select
                  value={waterUnitId}
                  onChange={(e) => {
                    const uid = e.target.value;
                    setWaterUnitId(uid);
                    const last = state.meterReadings.find((m) => m.unitId === uid);
                    if (last) setWaterValue(String(last.currentValue + 4));
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                >
                  {unitSummaries.map(({ unit, lastReading }) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.code} ({unit.waterMeterNo}) — Last: {lastReading?.currentValue ?? 50} m³
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  New Meter Reading (m³)
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={waterValue}
                  onChange={(e) => setWaterValue(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-mono-code font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Meter Photo Capture (Timestamped)
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5">
                  <Camera className="w-4 h-4 text-slate-500 shrink-0" />
                  <input
                    value={waterPhotoLabel}
                    onChange={(e) => setWaterPhotoLabel(e.target.value)}
                    className="w-full bg-transparent text-xs focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-3 rounded-xl text-sm shadow-sm cursor-pointer"
              >
                {isOffline ? 'Save Reading Offline (Queue)' : 'Submit Reading & Bill Invoice'}
              </button>

              {waterMsg && (
                <div
                  className={`rounded-xl p-3 border flex items-start gap-2 ${
                    waterMsg.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {waterMsg.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{waterMsg.text}</span>
                </div>
              )}
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Recent Photo-Backed Meter Readings</h2>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {state.meterReadings
                .filter((m) => m.accountId === activeAccount.id)
                .map((m) => {
                  const unit = accUnits.find((u) => u.id === m.unitId);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
                        m.anomalyFlagged
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {unit?.code ?? 'Unit'}: {m.previousValue} → {m.currentValue} m³ (
                          {m.unitsConsumed} units)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          📷 {m.photoLabel} · {formatDateTime(m.readAt)}
                        </p>
                      </div>
                      {m.anomalyFlagged && (
                        <span className="text-[10px] font-bold bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full">
                          &gt;2× Avg Alert
                        </span>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* LEADS & ONBOARDING TAB */}
      {tab === 'leads_onboard' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                6-Stage Lead Pipeline &amp; Waitlist
              </h2>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!leadName || !leadPhone) return;
                addLead({
                  propertyId: accProperties[0]?.id ?? '',
                  name: leadName,
                  phone: leadPhone,
                  source: leadSource,
                  preferredLeaseType: 'term',
                  waitlistForTerm: leadWaitlist || undefined,
                });
                setLeadName('');
                setLeadPhone('');
                setLeadWaitlist('');
              }}
              className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200"
            >
              <input
                required
                placeholder="Lead name..."
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              />
              <input
                required
                placeholder="+2547..."
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              />
              <select
                value={leadSource}
                onChange={(e) => setLeadSource(e.target.value as 'Walk-in' | 'WhatsApp' | 'Referral')}
                className="rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="Walk-in">Walk-in</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Referral">Referral</option>
              </select>
              <input
                placeholder="Waitlist term (optional)"
                value={leadWaitlist}
                onChange={(e) => setLeadWaitlist(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              />
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="col-span-2 text-white font-semibold py-2 rounded-lg cursor-pointer"
              >
                + Add Lead / Waitlist Entry
              </button>
            </form>

            <div className="space-y-2.5">
              {state.leads
                .filter((l) => l.accountId === activeAccount.id)
                .map((lead) => (
                  <div key={lead.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{lead.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {lead.phone} · {lead.source}
                          {lead.roommateName ? ` · Pair: ${lead.roommateName}` : ''}
                          {lead.waitlistForTerm ? ` · Waitlist: ${lead.waitlistForTerm}` : ''}
                        </p>
                      </div>
                      <select
                        value={lead.stage}
                        onChange={(e) => advanceLeadStage(lead.id, e.target.value as LeadStage)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold"
                      >
                        {LEAD_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Tenant Onboarding Form */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-700" />
              One-Tap Tenant Onboarding &amp; Auto-Agreement
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!onbUnitId || !onbName || !onbPhone) return;
                onboardTenant({
                  propertyId:
                    accUnits.find((u) => u.id === onbUnitId)?.propertyId ?? accProperties[0]?.id ?? '',
                  unitId: onbUnitId,
                  fullName: onbName,
                  phone: onbPhone,
                  idNumber: onbIdNo || '41200991',
                  isStudent: onbIsStudent,
                  institution: onbIsStudent ? onbInstitution : undefined,
                  guardianName: onbIsStudent ? onbGuardianName : undefined,
                  guardianPhone: onbIsStudent ? onbGuardianPhone : undefined,
                  nextOfKinName: onbGuardianName || 'Family Next of Kin',
                  nextOfKinPhone: onbGuardianPhone || '+254722000111',
                  leaseType: onbLeaseType,
                  openingWaterReading: Number(onbWaterOpen) || 0,
                });
                setOnbMsg(`${onbName} onboarded! Agreement generated & unit marked Occupied.`);
                setOnbName('');
                setOnbPhone('');
              }}
              className="space-y-2.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assign Available Unit</label>
                <select
                  value={onbUnitId}
                  onChange={(e) => setOnbUnitId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {availableUnits.length === 0 ? (
                    <option value="">No available units right now</option>
                  ) : (
                    availableUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} — {u.type} ({formatKes(u.chargePlan.monthlyRent)}/mo)
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Tenant Full Name"
                  value={onbName}
                  onChange={(e) => setOnbName(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  required
                  placeholder="Phone (+2547...)"
                  value={onbPhone}
                  onChange={(e) => setOnbPhone(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  placeholder="National / Student ID"
                  value={onbIdNo}
                  onChange={(e) => setOnbIdNo(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <select
                  value={onbLeaseType}
                  onChange={(e) => setOnbLeaseType(e.target.value as LeaseType)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="term">Student Term</option>
                  <option value="monthly">Monthly Long-Stay</option>
                  <option value="three_month">3-Month Fixed</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={onbIsStudent}
                  onChange={(e) => setOnbIsStudent(e.target.checked)}
                />
                Student Tenant (record institution &amp; guardian)
              </label>

              {onbIsStudent && (
                <div className="grid grid-cols-3 gap-2">
                  <input
                    placeholder="Institution"
                    value={onbInstitution}
                    onChange={(e) => setOnbInstitution(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-2"
                  />
                  <input
                    placeholder="Guardian Name"
                    value={onbGuardianName}
                    onChange={(e) => setOnbGuardianName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-2"
                  />
                  <input
                    placeholder="Guardian Phone"
                    value={onbGuardianPhone}
                    onChange={(e) => setOnbGuardianPhone(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-2"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Opening Water Meter Reading (m³)
                </label>
                <input
                  type="number"
                  value={onbWaterOpen}
                  onChange={(e) => setOnbWaterOpen(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                />
              </div>

              <button
                type="submit"
                disabled={availableUnits.length === 0}
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl disabled:opacity-40 cursor-pointer"
              >
                Complete Onboarding &amp; Generate Agreement
              </button>
              {onbMsg && <p className="text-emerald-700 font-semibold">{onbMsg}</p>}
            </form>
          </div>
        </div>
      )}

      {/* RENT DESK, CASH RECEIPTS & HELB TAB */}
      {tab === 'rent_cash' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Record Cash Receipt (Requires Photo + Owner Approval)
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const lease = accLeases.find((l) => l.id === cashLeaseId);
                if (!lease) return;
                const tenant = state.tenants.find((t) => t.id === lease.primaryTenantId);
                const res = submitCashReceipt(
                  lease.id,
                  lease.unitId,
                  Number(cashAmount) || 0,
                  tenant?.fullName ?? 'Tenant',
                  cashReceiptRef
                );
                setCashMsg(
                  res.queued
                    ? 'Saved offline! Will route to Owner Approval when back online.'
                    : 'Submitted to Owner Approval Inbox. Ledger updates only after owner approves.'
                );
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tenant / Unit</label>
                <select
                  value={cashLeaseId}
                  onChange={(e) => setCashLeaseId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {accLeases.map((l) => {
                    const u = accUnits.find((un) => un.id === l.unitId);
                    const t = state.tenants.find((ten) => ten.id === l.primaryTenantId);
                    return (
                      <option key={l.id} value={l.id}>
                        {u?.code} — {t?.fullName}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (KSh)</label>
                  <input
                    type="number"
                    required
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Receipt Book #</label>
                  <input
                    required
                    value={cashReceiptRef}
                    onChange={(e) => setCashReceiptRef(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                  />
                </div>
              </div>
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Submit Cash Entry with Receipt Photo
              </button>
              {cashMsg && <p className="text-emerald-700 font-medium">{cashMsg}</p>}
            </form>

            {/* Student HELB Date Controls */}
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <h3 className="text-xs font-bold text-slate-800">
                Student HELB Expected Payment Date (Pauses Arrears Reminders)
              </h3>
              {accLeases
                .filter((l) => l.leaseType === 'term')
                .map((l) => {
                  const u = accUnits.find((un) => un.id === l.unitId);
                  const t = state.tenants.find((ten) => ten.id === l.primaryTenantId);
                  return (
                    <div
                      key={l.id}
                      className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 text-xs"
                    >
                      <span>
                        <strong>{u?.code}</strong> · {t?.fullName}
                      </span>
                      <input
                        type="date"
                        value={l.helbExpectedDate ?? ''}
                        onChange={(e) => setHelbExpectedDate(l.id, e.target.value)}
                        className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                      />
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Broadcast Notice (No Paybill Numbers Allowed!) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-600" />
              Send Official Building Notice (EN / SW)
            </h2>
            <p className="text-xs text-slate-500">
              Anti-scam policy: SMS broadcasts never contain Paybill numbers — links point strictly to{' '}
              <span className="font-mono-code">{activeAccount.brand.subdomain}</span>.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                broadcastNotice(
                  noticeSubject,
                  noticeBody,
                  noticeChannel,
                  `All ${activeAccount.brand.displayName} Tenants`
                );
                setNoticeMsg(`Sent via ${noticeChannel} from sender "${activeAccount.brand.smsSenderName}".`);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={noticeSubject}
                  onChange={(e) => setNoticeSubject(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <select
                  value={noticeChannel}
                  onChange={(e) => setNoticeChannel(e.target.value as 'SMS' | 'WhatsApp' | 'In-App')}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="SMS">SMS ({activeAccount.brand.smsSenderName})</option>
                  <option value="WhatsApp">WhatsApp Business</option>
                  <option value="In-App">In-App Notice</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
              />
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Send Broadcast Notice
              </button>
              {noticeMsg && <p className="text-emerald-700 font-medium">{noticeMsg}</p>}
            </form>
          </div>
        </div>
      )}

      {/* INSPECTIONS & REPAIRS TAB */}
      {tab === 'inspections_repairs' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Side-by-Side Move-In vs Move-Out Inspection */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Room-by-Room Inspection (1–5 Score)
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const items: InspectionItem[] = Object.entries(inspScores).map(([area, score]) => ({
                  area,
                  score,
                  note: score < 5 ? 'Minor wear noted with timestamped photo' : 'Good condition',
                  hasPhoto: true,
                }));
                recordInspection({
                  unitId: inspUnitId,
                  type: inspType,
                  items,
                  waterReading: Number(inspWater) || 0,
                  kplcTokenBalance: '12.0 units',
                  keysCount: 2,
                });
                setInspMsg('Inspection saved & unit condition score updated!');
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={inspUnitId}
                  onChange={(e) => setInspUnitId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  {accUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.nickname}
                    </option>
                  ))}
                </select>
                <select
                  value={inspType}
                  onChange={(e) => setInspType(e.target.value as 'move_in' | 'mid_term' | 'move_out')}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="move_in">Move-In Inspection</option>
                  <option value="mid_term">Mid-Term Check</option>
                  <option value="move_out">Move-Out Exit Check</option>
                </select>
              </div>

              <div className="space-y-2">
                {Object.entries(inspScores).map(([area, score]) => (
                  <div key={area} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg">
                    <span className="font-medium text-slate-800">{area}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setInspScores((p) => ({ ...p, [area]: n }))}
                          className={`w-7 h-7 rounded-lg font-bold cursor-pointer ${
                            score === n
                              ? 'bg-slate-900 text-white'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label className="font-semibold text-slate-700">Exit Water (m³):</label>
                <input
                  type="number"
                  value={inspWater}
                  onChange={(e) => setInspWater(e.target.value)}
                  className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono-code"
                />
              </div>

              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Save Inspection &amp; Update Condition Score
              </button>
              {inspMsg && <p className="text-emerald-700 font-semibold">{inspMsg}</p>}
            </form>

            {/* Latest inspection records */}
            <div className="border-t border-slate-200 pt-3 space-y-2 text-xs">
              <p className="font-bold text-slate-700">Saved Inspections</p>
              {state.inspections
                .filter((i) => i.accountId === activeAccount.id)
                .slice(0, 4)
                .map((i) => {
                  const u = accUnits.find((un) => un.id === i.unitId);
                  return (
                    <div key={i.id} className="flex justify-between bg-slate-50 px-3 py-2 rounded-lg">
                      <span>
                        <strong>{u?.code}</strong> · {i.type.replace('_', '-')} ({formatShortDate(i.inspectedAt)})
                      </span>
                      <span className="font-bold">★ {i.overallScore}/5</span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Repair Tickets & Fundi Quotes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-600" />
              Repair Tickets &amp; Fundi Quotes
            </h2>
            <p className="text-xs text-slate-500">
              Quotes above <strong>{formatKes(activeAccount.approvalLimitKes)}</strong> automatically
              require owner approval.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!tktTitle) return;
                const unit = accUnits.find((u) => u.id === tktUnitId);
                const res = createRepairTicket({
                  propertyId: unit?.propertyId ?? accProperties[0]?.id ?? '',
                  unitId: tktUnitId,
                  title: tktTitle,
                  category: tktCat,
                  urgency: 'Medium',
                  reportedBy: 'Peter Musyoka',
                  quoteLabour: Number(tktLabour) || 0,
                  quoteMaterials: Number(tktMaterials) || 0,
                  requiresVacantUnit: tktVacant,
                  billTo: 'owner_unit',
                });
                setTktMsg(
                  res.autoApproved
                    ? 'Ticket created & auto-approved (within owner limit).'
                    : 'Ticket created & quote sent to Owner Approval Inbox!'
                );
                setTktTitle('');
              }}
              className="space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={tktUnitId}
                  onChange={(e) => setTktUnitId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  {accUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code}
                    </option>
                  ))}
                </select>
                <select
                  value={tktCat}
                  onChange={(e) => setTktCat(e.target.value as RepairTicket['category'])}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="Plumbing">Plumbing</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Carpentry">Carpentry</option>
                  <option value="Painting">Painting</option>
                </select>
              </div>
              <input
                required
                placeholder="Repair issue (e.g. Replace kitchen tap)"
                value={tktTitle}
                onChange={(e) => setTktTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Labour (KSh)"
                  value={tktLabour}
                  onChange={(e) => setTktLabour(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  type="number"
                  placeholder="Materials (KSh)"
                  value={tktMaterials}
                  onChange={(e) => setTktMaterials(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={tktVacant}
                  onChange={(e) => setTktVacant(e.target.checked)}
                />
                Needs unit vacant (automatically sets status to Under repair)
              </label>
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-bold py-2.5 rounded-xl cursor-pointer"
              >
                Create Ticket &amp; Submit Quote
              </button>
              {tktMsg && <p className="text-emerald-700 font-semibold">{tktMsg}</p>}
            </form>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              {state.repairTickets
                .filter((t) => t.accountId === activeAccount.id)
                .map((t) => {
                  const u = accUnits.find((un) => un.id === t.unitId);
                  return (
                    <div key={t.id} className="rounded-xl border border-slate-200 p-3 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">
                          {u?.code} · {t.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {t.status} · Quote {formatKes(t.quoteLabour + t.quoteMaterials)}
                        </p>
                      </div>
                      {t.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => completeRepairTicket(t.id, 'After repair photo', 'REC-FUNDI-99')}
                          className="text-[11px] font-semibold bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg cursor-pointer"
                        >
                          Mark Done
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
