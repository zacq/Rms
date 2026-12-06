import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/lib/store';

export const metadata: Metadata = {
  title: 'KodiSalama — White-Label Scam-Proof Rental Platform',
  description:
    'Multi-tenant rental apartment management platform for Kenya. Scam-proof M-Pesa Daraja paybill collection, metered water billing, student & monthly leases, and white-label tenant portals.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
