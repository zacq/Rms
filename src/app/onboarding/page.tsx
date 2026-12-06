'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, CheckCircle2, Palette, ShieldCheck, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useKodiStore } from '@/lib/store';

export default function WhiteLabelOnboardingPage() {
  const router = useRouter();
  const { createOwnerAccount } = useKodiStore();

  const [displayName, setDisplayName] = useState('Baraka Springs Apartments');
  const [legalEntityName, setLegalEntityName] = useState('Baraka Springs Holdings Ltd');
  const [kraPin, setKraPin] = useState('P051992310F');
  const [primaryColor, setPrimaryColor] = useState('#0F766E');
  const [accentColor, setAccentColor] = useState('#EA580C');
  const [subdomain, setSubdomain] = useState('baraka');
  const [smsSenderName, setSmsSenderName] = useState('BARAKA');
  const [paybillShortcode, setPaybillShortcode] = useState('541200');
  const [registeredBusinessName, setRegisteredBusinessName] = useState('BARAKA SPRINGS HOLDINGS LTD');
  const [propertyName, setPropertyName] = useState('Baraka Court Juja');
  const [propertyLocation, setPropertyLocation] = useState('Juja Gate C, Kiambu');
  const [propertyType, setPropertyType] = useState<'family_apartments' | 'student_hostel' | 'mixed'>('student_hostel');
  const [blockPrefix, setBlockPrefix] = useState('BJ');
  const [unitCount, setUnitCount] = useState(8);
  const [defaultRent, setDefaultRent] = useState(7500);
  const [darajaTested, setDarajaTested] = useState(false);

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    createOwnerAccount({
      displayName,
      legalEntityName,
      kraPin,
      primaryColor,
      accentColor,
      subdomain,
      smsSenderName,
      paybillShortcode,
      registeredBusinessName,
      propertyName,
      propertyLocation,
      propertyType,
      blockPrefix,
      unitCount,
      defaultRent,
    });
    router.push('/admin');
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> Live White-Label Onboarding Wizard
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
            Launch a New Landlord Brand in Under 1 Minute
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Show prospective owners how fast KodiSalama spins up an isolated workspace with their
            colours, subdomain, SMS sender name, Daraja paybill verification, and units.
          </p>
        </div>

        <form onSubmit={handleLaunch} className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-emerald-700" />
              1. Branding, Domain &amp; SMS Sender
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Brand Display Name</label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Legal Entity Name</label>
                <input
                  required
                  value={legalEntityName}
                  onChange={(e) => setLegalEntityName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subdomain</label>
                <div className="flex items-center">
                  <input
                    required
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value)}
                    className="w-full rounded-l-lg border border-slate-300 px-3 py-2 font-mono-code"
                  />
                  <span className="bg-slate-100 border border-l-0 border-slate-300 px-2.5 py-2 rounded-r-lg text-slate-600 font-mono-code">
                    .kodisalama.co.ke
                  </span>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">SMS Sender ID</label>
                <input
                  required
                  maxLength={11}
                  value={smsSenderName}
                  onChange={(e) => setSmsSenderName(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                />
              </div>
              <div className="flex items-center gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Primary Colour</label>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-16 h-9 rounded cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Accent Colour</label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-16 h-9 rounded cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">KRA PIN</label>
                <input
                  value={kraPin}
                  onChange={(e) => setKraPin(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                />
              </div>
            </div>

            <hr className="border-slate-200" />

            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              2. Direct Safaricom Daraja Paybill Verification
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">M-Pesa Paybill</label>
                <input
                  required
                  value={paybillShortcode}
                  onChange={(e) => setPaybillShortcode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-code"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Registered Business Name</label>
                <input
                  required
                  value={registeredBusinessName}
                  onChange={(e) => setRegisteredBusinessName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDarajaTested(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 px-3 py-2 font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {darajaTested
                ? `KSh 1 Daraja Test Verified (${registeredBusinessName})`
                : 'Run KSh 1 Daraja Test Transaction'}
            </button>

            <hr className="border-slate-200" />

            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-700" />
              3. First Property &amp; Bulk Units
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Property Name"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                required
                placeholder="Location"
                value={propertyLocation}
                onChange={(e) => setPropertyLocation(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2"
              />
              <select
                value={propertyType}
                onChange={(e) =>
                  setPropertyType(e.target.value as 'family_apartments' | 'student_hostel' | 'mixed')
                }
                className="rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="student_hostel">Student Hostel</option>
                <option value="family_apartments">Family Apartments</option>
                <option value="mixed">Mixed</option>
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={blockPrefix}
                  onChange={(e) => setBlockPrefix(e.target.value)}
                  placeholder="Prefix"
                  className="rounded-lg border border-slate-300 px-2 py-2 font-mono-code"
                />
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={unitCount}
                  onChange={(e) => setUnitCount(Number(e.target.value))}
                  placeholder="Units"
                  className="rounded-lg border border-slate-300 px-2 py-2"
                />
                <input
                  type="number"
                  value={defaultRent}
                  onChange={(e) => setDefaultRent(Number(e.target.value))}
                  placeholder="Rent"
                  className="rounded-lg border border-slate-300 px-2 py-2"
                />
              </div>
            </div>
          </div>

          {/* Live Portal Brand Preview Card */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Live Brand Preview</p>
              <div
                className="rounded-xl p-4 text-white space-y-2"
                style={{ backgroundColor: primaryColor }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center font-bold">
                    {displayName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{displayName}</p>
                    <p className="text-[11px] text-white/80 font-mono-code">
                      {subdomain.toLowerCase()}.kodisalama.co.ke
                    </p>
                  </div>
                </div>
                <div className="text-[11px] bg-black/20 rounded-lg px-2.5 py-1.5 font-mono-code">
                  Paybill {paybillShortcode} · {registeredBusinessName}
                </div>
              </div>

              <p className="text-xs text-slate-600">
                Launching creates an isolated multi-tenant workspace with {unitCount} units at{' '}
                <strong>KSh {defaultRent.toLocaleString()}/mo</strong> and switches your active view to
                it immediately.
              </p>

              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="w-full text-white font-bold py-3 rounded-xl text-sm shadow cursor-pointer"
              >
                Create Workspace &amp; Launch →
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
