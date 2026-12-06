'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  ClipboardCheck,
  Home,
  Lock,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useKodiStore } from '@/lib/store';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    activeAccount,
    setActiveAccountId,
    isOffline,
    setIsOffline,
    syncOfflineQueue,
    resetDemoData,
  } = useKodiStore();

  const pendingApprovals = state.approvals.filter(
    (a) => a.accountId === activeAccount.id && a.status === 'pending'
  ).length;
  const offlineCount = state.offlineQueue.filter(
    (q) => q.accountId === activeAccount.id
  ).length;

  const navItems = [
    { href: '/', label: 'Overview', icon: Sparkles },
    { href: '/admin', label: 'Owner Admin', icon: Building2, badge: pendingApprovals || undefined },
    { href: '/manage', label: 'Manager Desk', icon: ClipboardCheck, badge: offlineCount || undefined },
    { href: '/portal', label: 'Tenant Portal', icon: Home },
    { href: '/onboarding', label: 'New Brand', icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top White-Label Presentation & Tenant Context Bar */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div
          className="text-white text-xs py-1.5 px-4 flex flex-wrap items-center justify-between gap-2"
          style={{ backgroundColor: activeAccount.brand.secondaryColor }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span className="font-medium">
              White-Label Workspace: <strong className="underline decoration-white/40">{activeAccount.brand.subdomain}</strong>
            </span>
            <span className="hidden sm:inline text-white/75">
              · Locked Paybill <span className="font-mono-code font-semibold">{activeAccount.paybill.shortcode}</span> ({activeAccount.paybill.registeredBusinessName})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="brand-switcher" className="text-white/80 hidden md:inline">
              Switch Owner Brand:
            </label>
            <select
              id="brand-switcher"
              value={activeAccount.id}
              onChange={(e) => setActiveAccountId(e.target.value)}
              className="rounded bg-white/15 border border-white/25 px-2 py-0.5 text-xs text-white focus:outline-none"
            >
              {state.accounts.map((acc) => (
                <option key={acc.id} value={acc.id} className="text-slate-900">
                  {acc.brand.displayName} ({acc.plan})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                if (isOffline && offlineCount > 0) {
                  syncOfflineQueue();
                } else {
                  setIsOffline(!isOffline);
                }
              }}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition cursor-pointer ${
                isOffline
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
              title="Toggle offline mode to test Caretaker Offline Queue"
            >
              {isOffline ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
              {isOffline ? `Offline (${offlineCount} queued)` : 'Online'}
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 rounded bg-white/10 hover:bg-white/20 px-2 py-0.5 text-xs text-white/90 transition cursor-pointer"
              title="Reset demo data to initial Kwa Vonza & Amani Heights state"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
              style={{ backgroundColor: activeAccount.brand.primaryColor }}
            >
              {activeAccount.brand.logoText}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-base leading-tight">
                  {activeAccount.brand.displayName}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <Lock className="w-2.5 h-2.5" />
                  KodiSalama Powered
                </span>
              </div>
              <p className="text-xs text-slate-500 line-clamp-1">{activeAccount.brand.tagline}</p>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={
                    active
                      ? { backgroundColor: activeAccount.brand.primaryColor, color: '#ffffff' }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? 'shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span
                      className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        active ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>

      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <strong>KodiSalama</strong> by NeuraFlow · White-Label Rental Platform · Data Protection Act 2019 & KRA eRITS/eTIMS Ready
          </div>
          <div>
            Active Brand: <strong>{activeAccount.brand.legalEntityName}</strong> · SMS Sender:{' '}
            <span className="font-mono-code">{activeAccount.brand.smsSenderName}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
