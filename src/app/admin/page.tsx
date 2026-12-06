'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  Download,
  FileText,
  Lock,
  Printer,
  Receipt,
  Shield,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  calculateKraRentalTax,
  calculateLeaseLedger,
} from '@/lib/billing-engine';
import { formatDateTime, formatKes, formatShortDate } from '@/lib/format';
import { useKodiStore } from '@/lib/store';
import type { UnitStatus, UnitType } from '@/types/domain';

type AdminTab = 'overview' | 'approvals' | 'units' | 'paybill' | 'tax_reports' | 'audit';

export default function AdminDashboardPage() {
  const {
    state,
    activeAccount,
    decideApproval,
    requestPaybillChange,
    updateUnitStatus,
    bulkAddUnits,
  } = useKodiStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [nonResidentOverride, setNonResidentOverride] = useState<boolean>(
    activeAccount.isNonResidentOwner
  );
  const [decisionComments, setDecisionComments] = useState<Record<string, string>>({});

  // Paybill change form
  const [newShortcode, setNewShortcode] = useState('');
  const [newBusinessName, setNewBusinessName] = useState('');
  const [twoFaCode, setTwoFaCode] = useState('');
  const [paybillMsg, setPaybillMsg] = useState<string | null>(null);

  // Bulk unit form
  const [bulkBlock, setBulkBlock] = useState('Block C');
  const [bulkFloors, setBulkFloors] = useState(2);
  const [bulkUnitsPerFloor, setBulkUnitsPerFloor] = useState(3);
  const [bulkType, setBulkType] = useState<UnitType>('Bedsitter');
  const [bulkRent, setBulkRent] = useState(6500);
  const [bulkMsg, setBulkMsg] = useState<string | null>(null);

  const accProperties = useMemo(
    () => state.properties.filter((p) => p.accountId === activeAccount.id && !p.archived),
    [state.properties, activeAccount.id]
  );

  const accUnits = useMemo(
    () =>
      state.units.filter(
        (u) =>
          u.accountId === activeAccount.id &&
          (selectedPropertyId === 'all' || u.propertyId === selectedPropertyId)
      ),
    [state.units, activeAccount.id, selectedPropertyId]
  );

  const accLeases = useMemo(
    () =>
      state.leases.filter(
        (l) =>
          l.accountId === activeAccount.id &&
          l.status !== 'ended' &&
          (selectedPropertyId === 'all' || l.propertyId === selectedPropertyId)
      ),
    [state.leases, activeAccount.id, selectedPropertyId]
  );

  const accApprovals = useMemo(
    () => state.approvals.filter((a) => a.accountId === activeAccount.id),
    [state.approvals, activeAccount.id]
  );

  const portfolio = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let arrears = 0;
    let awaitingHelb = 0;
    const ageing = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };

    const unitRows = accLeases.map((lease) => {
      const unit = state.units.find((u) => u.id === lease.unitId);
      const tenant = state.tenants.find((t) => t.id === lease.primaryTenantId);
      const ledger = calculateLeaseLedger({
        lease,
        charges: state.charges,
        payments: state.payments,
        priorityOrder: activeAccount.allocationOrder,
      });

      billed += ledger.totalBilled;
      paid += ledger.totalPaid;
      arrears += ledger.netBalanceDue;
      if (ledger.awaitingHelb) awaitingHelb += ledger.netBalanceDue;

      ageing['0-30'] += ledger.ageingBuckets['0-30'];
      ageing['31-60'] += ledger.ageingBuckets['31-60'];
      ageing['61-90'] += ledger.ageingBuckets['61-90'];
      ageing['90+'] += ledger.ageingBuckets['90+'];

      return { lease, unit, tenant, ledger };
    });

    const repairExpenses = state.repairTickets
      .filter(
        (t) =>
          t.accountId === activeAccount.id &&
          (selectedPropertyId === 'all' || t.propertyId === selectedPropertyId) &&
          (t.status === 'Approved' || t.status === 'In Progress' || t.status === 'Completed')
      )
      .reduce((sum, t) => sum + t.quoteLabour + t.quoteMaterials, 0);

    const occupied = accUnits.filter((u) => u.status === 'Occupied' || u.status === 'Notice given').length;
    const available = accUnits.filter((u) => u.status === 'Available').length;
    const underRepair = accUnits.filter((u) => u.status === 'Under repair').length;
    const activeNonArchived = accUnits.filter((u) => u.status !== 'Archived').length;
    const occupancyRate = activeNonArchived > 0 ? Math.round((occupied / activeNonArchived) * 100) : 0;
    const collectionRate = billed > 0 ? Math.round((paid / billed) * 100) : 100;

    const monthlyGrossRent = accUnits
      .filter((u) => u.status === 'Occupied' || u.status === 'Notice given')
      .reduce((sum, u) => sum + u.chargePlan.monthlyRent, 0);

    const tax = calculateKraRentalTax(monthlyGrossRent, nonResidentOverride);

    return {
      billed,
      paid,
      arrears,
      awaitingHelb,
      ageing,
      unitRows,
      repairExpenses,
      netIncome: paid - repairExpenses,
      occupancyRate,
      collectionRate,
      occupied,
      available,
      underRepair,
      activeNonArchived,
      tax,
    };
  }, [accLeases, accUnits, state.units, state.tenants, state.charges, state.payments, state.repairTickets, activeAccount, selectedPropertyId, nonResidentOverride]);

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportEtims = () => {
    const propMap = new Map(accProperties.map((p) => [p.id, p]));
    const headers = [
      'Account_Legal_Entity',
      'KRA_PIN',
      'KRA_Property_No',
      'Unit_Code',
      'Tenant_Name',
      'Lease_Type',
      'Confirmed_Paid_KES',
      'Estimated_MRI_Tax_KES',
    ];
    const rows = portfolio.unitRows.map((row) => {
      const prop = row.unit ? propMap.get(row.unit.propertyId) : undefined;
      const estTax = Math.round(row.ledger.totalPaid * (portfolio.tax.taxRatePercent / 100));
      return [
        activeAccount.brand.legalEntityName,
        activeAccount.brand.kraPin,
        prop?.kraPropertyNumber ?? 'N/A',
        row.unit?.code ?? 'N/A',
        row.tenant?.fullName ?? 'N/A',
        row.lease.leaseType,
        row.ledger.totalPaid,
        estTax,
      ];
    });
    downloadCsv(`${activeAccount.brand.subdomain}-kra-erits-export.csv`, headers, rows);
  };

  const handleBulkAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProp = selectedPropertyId === 'all' ? accProperties[0]?.id : selectedPropertyId;
    if (!targetProp) return;
    const count = bulkAddUnits({
      propertyId: targetProp,
      block: bulkBlock,
      floors: bulkFloors,
      unitsPerFloor: bulkUnitsPerFloor,
      unitType: bulkType,
      monthlyRent: bulkRent,
      termRent: bulkRent * 4,
    });
    setBulkMsg(`Added ${count} units in ${bulkBlock} successfully.`);
  };

  const pendingApprovalsCount = accApprovals.filter((a) => a.status === 'pending').length;

  return (
    <AppShell>
      {/* Header & Property Filter */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Owner Admin Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            What came in, who owes, what needs your approval — {activeAccount.brand.legalEntityName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="all">All Properties ({accProperties.length})</option>
            {accProperties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Owner Statement
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto pb-2 mb-5 border-b border-slate-200">
        {[
          { id: 'overview', label: 'Portfolio Overview' },
          { id: 'approvals', label: `Approval Inbox (${pendingApprovalsCount})` },
          { id: 'units', label: `Properties & Units (${portfolio.activeNonArchived})` },
          { id: 'paybill', label: 'Locked Paybill (2FA)' },
          { id: 'tax_reports', label: 'Tax & Statements' },
          { id: 'audit', label: 'Roles & Audit Log' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as AdminTab)}
            style={
              tab === t.id
                ? { backgroundColor: activeAccount.brand.primaryColor, color: '#fff' }
                : undefined
            }
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              tab === t.id ? 'shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="print-card bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Confirmed Collected</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{formatKes(portfolio.paid)}</p>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(portfolio.collectionRate, 100)}%`,
                    backgroundColor: activeAccount.brand.primaryColor,
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {portfolio.collectionRate}% of {formatKes(portfolio.billed)} billed
              </p>
            </div>

            <div className="print-card bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Arrears (Ageing)</p>
              <p className="text-2xl font-bold text-rose-600 mt-1">{formatKes(portfolio.arrears)}</p>
              <p className="text-[11px] text-amber-700 font-medium mt-1">
                Includes {formatKes(portfolio.awaitingHelb)} awaiting HELB
              </p>
              <p className="text-[11px] text-slate-500">
                90+ days: {formatKes(portfolio.ageing['90+'])}
              </p>
            </div>

            <div className="print-card bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Occupancy &amp; Repairs</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{portfolio.occupancyRate}%</p>
              <p className="text-[11px] text-slate-500 mt-1">
                {portfolio.occupied}/{portfolio.activeNonArchived} occupied · {portfolio.available} vacant
              </p>
              <p className="text-[11px] text-amber-700">
                {portfolio.underRepair} unit(s) under repair
              </p>
            </div>

            <div className="print-card bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Net Position &amp; Est. KRA Tax</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{formatKes(portfolio.netIncome)}</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Repairs committed: {formatKes(portfolio.repairExpenses)}
              </p>
              <p className="text-[11px] text-indigo-700 font-medium">
                KRA MRI ({portfolio.tax.taxRatePercent}%): {formatKes(portfolio.tax.estimatedTaxKes)}
              </p>
            </div>
          </div>

          {/* Arrears Ageing Breakdown */}
          <div className="print-card bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Arrears by Age (Catching Debts Early)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ['0-30 Days', portfolio.ageing['0-30'], 'bg-amber-50 border-amber-200 text-amber-900'],
                  ['31-60 Days', portfolio.ageing['31-60'], 'bg-orange-50 border-orange-200 text-orange-900'],
                  ['61-90 Days', portfolio.ageing['61-90'], 'bg-rose-50 border-rose-200 text-rose-900'],
                  ['90+ Days (Legacy/Legal)', portfolio.ageing['90+'], 'bg-red-100 border-red-300 text-red-950'],
                ] as const
              ).map(([label, val, cls]) => (
                <div key={label} className={`rounded-xl border p-3 ${cls}`}>
                  <p className="text-[11px] font-semibold">{label}</p>
                  <p className="text-lg font-extrabold mt-1">{formatKes(val)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Live Rent Roll & Ledger Table */}
          <div className="print-card bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Live Rent Roll (System-Calculated Balances Only)
              </h2>
              <button
                type="button"
                onClick={handleExportEtims}
                className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Unit</th>
                    <th className="py-2 pr-3">Tenant</th>
                    <th className="py-2 pr-3">Lease</th>
                    <th className="py-2 pr-3 text-right">Billed</th>
                    <th className="py-2 pr-3 text-right">Confirmed Paid</th>
                    <th className="py-2 pr-3 text-right">Balance / Credit</th>
                    <th className="py-2">Status / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {portfolio.unitRows.map(({ lease, unit, tenant, ledger }) => (
                    <tr key={lease.id}>
                      <td className="py-2.5 pr-3 font-mono-code font-bold text-slate-900">
                        {unit?.code}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-800">
                        {tenant?.fullName}
                        {tenant?.isStudent && (
                          <span className="ml-1.5 text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
                            {tenant.institution}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-slate-600">{lease.leaseType}</td>
                      <td className="py-2.5 pr-3 text-right">{formatKes(ledger.totalBilled)}</td>
                      <td className="py-2.5 pr-3 text-right text-emerald-700 font-semibold">
                        {formatKes(ledger.totalPaid)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold">
                        {ledger.creditCarriedForward > 0 ? (
                          <span className="text-emerald-700">
                            Credit {formatKes(ledger.creditCarriedForward)}
                          </span>
                        ) : ledger.netBalanceDue > 0 ? (
                          <span className="text-rose-600">{formatKes(ledger.netBalanceDue)}</span>
                        ) : (
                          <span className="text-slate-500">KSh 0</span>
                        )}
                      </td>
                      <td className="py-2.5 text-[11px]">
                        {ledger.awaitingHelb ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 font-medium">
                            Awaiting HELB ({formatShortDate(lease.helbExpectedDate ?? '')})
                          </span>
                        ) : lease.paymentPlanNote ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-medium">
                            {lease.paymentPlanNote}
                          </span>
                        ) : lease.status === 'notice_given' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            Vacating {formatShortDate(lease.vacateDate ?? '')}
                          </span>
                        ) : (
                          <span className="text-slate-500">Active</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* APPROVAL INBOX TAB */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
            <strong>Remote Owner Control:</strong> Cash receipts, repair quotes above{' '}
            <strong>{formatKes(activeAccount.approvalLimitKes)}</strong>, discounts, and deposit refunds
            never affect balances or trigger B2C payouts until you approve them here.
          </div>

          {accApprovals.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      app.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : app.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {app.status}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 capitalize">
                    {app.type.replace('_', ' ')}
                  </span>
                  {app.unitCode && (
                    <span className="font-mono-code text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                      {app.unitCode}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-900">{app.title}</h3>
                <p className="text-xs text-slate-600">{app.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                  <span>Requested by: <strong>{app.requestedBy}</strong></span>
                  <span>· {formatDateTime(app.requestedAt)}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <Receipt className="w-3.5 h-3.5" /> {app.evidenceSummary}
                  </span>
                </div>
                {app.decisionComment && (
                  <p className="text-xs text-slate-700 bg-slate-50 rounded-lg px-2.5 py-1.5 mt-1">
                    Owner note: {app.decisionComment}
                  </p>
                )}
              </div>

              <div className="sm:text-right shrink-0 space-y-2">
                <p className="text-lg font-extrabold text-slate-900">{formatKes(app.amountKes)}</p>
                {app.status === 'pending' && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Optional note..."
                      value={decisionComments[app.id] ?? ''}
                      onChange={(e) =>
                        setDecisionComments((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      className="w-full sm:w-48 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex sm:justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          decideApproval(app.id, 'approved', decisionComments[app.id] ?? '')
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          decideApproval(app.id, 'declined', decisionComments[app.id] ?? '')
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Decline
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* UNITS & BULK GENERATOR TAB */}
      {tab === 'units' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Units, Meter Numbers &amp; Lifecycle Status (Archived, Never Deleted)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2">Code</th>
                    <th className="py-2 pr-2">Type</th>
                    <th className="py-2 pr-2">Meters (Water / KPLC)</th>
                    <th className="py-2 pr-2">Rent (Mo / Term)</th>
                    <th className="py-2 pr-2">Status</th>
                    <th className="py-2">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accUnits.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-2 font-mono-code font-bold">{u.code}</td>
                      <td className="py-2.5 pr-2">{u.type}</td>
                      <td className="py-2.5 pr-2 font-mono-code text-[11px] text-slate-600">
                        {u.waterMeterNo} / {u.kplcMeterNo}
                      </td>
                      <td className="py-2.5 pr-2">
                        {formatKes(u.chargePlan.monthlyRent)} / {formatKes(u.chargePlan.termRent)}
                      </td>
                      <td className="py-2.5 pr-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.status === 'Occupied'
                              ? 'bg-emerald-100 text-emerald-800'
                              : u.status === 'Available'
                              ? 'bg-sky-100 text-sky-800'
                              : u.status === 'Under repair'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <select
                          value={u.status}
                          onChange={(e) =>
                            updateUnitStatus(
                              u.id,
                              e.target.value as UnitStatus,
                              e.target.value === 'Under repair' ? 'Scheduled maintenance' : undefined
                            )
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                        >
                          {(
                            [
                              'Available',
                              'Reserved',
                              'Occupied',
                              'Notice given',
                              'Under repair',
                              'Off-market',
                              'Archived',
                            ] as UnitStatus[]
                          ).map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-700" />
              Bulk Add Block / Floors
            </h2>
            <p className="text-xs text-slate-500">
              Add an entire apartment block in one click (e.g. Block C, 2 floors, 3 units each).
            </p>
            <form onSubmit={handleBulkAdd} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Block Name</label>
                <input
                  value={bulkBlock}
                  onChange={(e) => setBulkBlock(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Floors</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={bulkFloors}
                    onChange={(e) => setBulkFloors(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Units / Floor</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={bulkUnitsPerFloor}
                    onChange={(e) => setBulkUnitsPerFloor(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Unit Type</label>
                <select
                  value={bulkType}
                  onChange={(e) => setBulkType(e.target.value as UnitType)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="Bedsitter">Bedsitter</option>
                  <option value="Single Room">Single Room</option>
                  <option value="Shared Student Room">Shared Student Room</option>
                  <option value="1 Bedroom">1 Bedroom</option>
                  <option value="2 Bedroom">2 Bedroom</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Monthly Rent (KSh)</label>
                <input
                  type="number"
                  value={bulkRent}
                  onChange={(e) => setBulkRent(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="w-full text-white font-semibold py-2.5 rounded-lg cursor-pointer"
              >
                Generate {bulkFloors * bulkUnitsPerFloor} Units
              </button>
              {bulkMsg && <p className="text-emerald-700 font-medium">{bulkMsg}</p>}
            </form>
          </div>
        </div>
      )}

      {/* LOCKED PAYBILL TAB */}
      {tab === 'paybill' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Locked Collection Account</h2>
                <p className="text-xs text-slate-500">
                  House managers &amp; caretakers can NEVER view keys or edit this Paybill.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Paybill Shortcode</span>
                <span className="font-mono-code font-bold text-slate-900 text-sm">
                  {activeAccount.paybill.shortcode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Registered Business Name</span>
                <span className="font-bold text-slate-900">
                  {activeAccount.paybill.registeredBusinessName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Daraja Test Verification</span>
                <span className="font-mono-code text-emerald-700 font-semibold">
                  {activeAccount.paybill.testTransactionReceipt} · Verified
                </span>
              </div>
            </div>

            {activeAccount.paybill.pendingChange && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  48-Hour Cooling-Off Active
                </p>
                <p>
                  Pending switch to <strong>{activeAccount.paybill.pendingChange.newShortcode}</strong> (
                  {activeAccount.paybill.pendingChange.newBusinessName}).
                </p>
                <p className="text-[11px]">
                  Cooling-off completes: {formatDateTime(activeAccount.paybill.pendingChange.coolingOffEndsAt)}. All
                  tenants have been notified in the portal.
                </p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Request Paybill Change (Requires Owner 2FA + 48h Cooling-Off)
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = requestPaybillChange(newShortcode, newBusinessName, twoFaCode);
                setPaybillMsg(res.message);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Paybill Shortcode</label>
                <input
                  required
                  value={newShortcode}
                  onChange={(e) => setNewShortcode(e.target.value)}
                  placeholder="e.g. 542542"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Registered M-Pesa Business Name
                </label>
                <input
                  required
                  value={newBusinessName}
                  onChange={(e) => setNewBusinessName(e.target.value)}
                  placeholder="e.g. WISEMUKA HOLDINGS LTD"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Owner 6-Digit 2FA Code (Demo: 123456)
                </label>
                <input
                  required
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 cursor-pointer"
              >
                Start 48-Hour Cooling-Off &amp; Notify Tenants
              </button>
              {paybillMsg && <p className="text-emerald-700 font-medium">{paybillMsg}</p>}
            </form>
          </div>
        </div>
      )}

      {/* TAX & STATEMENTS TAB */}
      {tab === 'tax_reports' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="print-card bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                KRA Monthly Rental Income Tax (MRI)
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonResidentOverride}
                  onChange={(e) => setNonResidentOverride(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Non-Resident Owner (30%)
              </label>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <p className="text-slate-600">{portfolio.tax.regimeLabel}</p>
              <div className="flex justify-between pt-1">
                <span>Monthly Expected Gross Residential Rent</span>
                <span className="font-bold">{formatKes(portfolio.tax.grossResidentialRent)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t border-slate-200 pt-2">
                <span>Estimated Monthly Tax ({portfolio.tax.taxRatePercent}%)</span>
                <span>{formatKes(portfolio.tax.estimatedTaxKes)}</span>
              </div>
              <p className="text-[11px] text-amber-800 font-medium pt-1">
                Reminder: {portfolio.tax.filingDueDateLabel}. Estimates only; confirm with your accountant.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-700 mb-2">KRA Property Number Register</h3>
              <div className="space-y-1.5 text-xs">
                {accProperties.map((p) => (
                  <div key={p.id} className="flex justify-between bg-slate-50 px-3 py-2 rounded-lg">
                    <span>{p.name}</span>
                    <span className="font-mono-code font-semibold">{p.kraPropertyNumber}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportEtims}
                style={{ backgroundColor: activeAccount.brand.primaryColor }}
                className="inline-flex items-center gap-1.5 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download eRITS / eTIMS CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 border border-slate-300 text-slate-800 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Monthly Statement (PDF)
              </button>
            </div>
          </div>

          <div className="print-card bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-600" />
              Repair Spend &amp; Deposit Liability Summary
            </h2>
            <div className="space-y-2 text-xs">
              {state.repairTickets
                .filter((t) => t.accountId === activeAccount.id)
                .map((t) => (
                  <div key={t.id} className="flex items-center justify-between border border-slate-100 rounded-lg p-2.5">
                    <div>
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {t.category} · {t.status} · {t.fundiName ?? 'Unassigned'}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900">
                      {formatKes(t.quoteLabour + t.quoteMaterials)}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ROLES & AUDIT LOG TAB */}
      {tab === 'audit' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-700" />
              Staff &amp; Role Isolation
            </h2>
            <div className="space-y-2 text-xs">
              {state.staffUsers
                .filter((u) => u.accountId === activeAccount.id)
                .map((u) => (
                  <div key={u.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{u.name}</span>
                      <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {u.phone} · 2FA: {u.twoFactorEnabled ? 'Enabled' : 'Not required'}
                    </p>
                  </div>
                ))}
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] text-emerald-900">
              <p className="font-bold flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> Data Protection Act 2019
              </p>
              <p className="mt-1">
                ID images auto-purge {activeAccount.dataRetentionMonths} months after tenancy end (unless an open dispute exists).
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Immutable Audit Trail</h2>
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {state.auditLogs
                .filter((a) => a.accountId === activeAccount.id)
                .map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs flex flex-wrap items-start justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono-code font-bold text-slate-900">{log.action}</span>{' '}
                      <span className="text-slate-600">on {log.entity}</span>
                      {log.after && <p className="text-slate-700 mt-0.5">{log.after}</p>}
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Actor: {log.actor} ({log.role})
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDateTime(log.timestamp)}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
