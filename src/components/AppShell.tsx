'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';

const navItems = [
  { href: '/', label: 'Dashboard' },
  { href: '/projects', label: 'Projekti (G0–G7)' },
  { href: '/boq', label: 'BOQ & Audit' },
  { href: '/rfqs', label: 'RFQ & Ponude Fabrika' },
  { href: '/offers', label: 'Ponude Klijentima' },
  { href: '/offers/import', label: 'Excel → Ponuda' },
  { href: '/orders', label: 'Narudžbenice (PO)' },
  { href: '/qc', label: 'QC Inspekcije' },
  { href: '/factories', label: 'Fabrike (Kina / EU)' },
  { href: '/clients', label: 'Klijenti' },
  { href: '/audit', label: 'Audit Trail' },
  { href: '/mail', label: 'Loopia Email Hub' },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0 border-r border-slate-800 print:hidden">
        <div className="p-5 border-b border-slate-800">
          <div className="text-lg font-bold tracking-wide">annectit® OS</div>
          <div className="text-xs text-slate-400 mt-0.5">Procurement v3.0 · Dubai</div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          Annectit Development FZCO
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-x-auto">{children}</main>
    </div>
  );
}
