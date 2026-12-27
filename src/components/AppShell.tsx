'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import { LanguageProvider, LanguageSwitcher, useLang, DictKey } from '@/lib/i18n';

const navItems: { href: string; key: DictKey }[] = [
  { href: '/', key: 'navDashboard' },
  { href: '/projects', key: 'navProjects' },
  { href: '/boq', key: 'navBoq' },
  { href: '/rfqs', key: 'navRfqs' },
  { href: '/offers', key: 'navOffers' },
  { href: '/orders', key: 'navOrders' },
  { href: '/qc', key: 'navQc' },
  { href: '/factories', key: 'navFactories' },
  { href: '/clients', key: 'navClients' },
  { href: '/audit', key: 'navAudit' },
  { href: '/mail', key: 'navMail' },
];

function AppShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t } = useLang();

  if (pathname === '/login') {
    return <>{children}</>;
  }

  
  const { lang: shellLang } = useLang();
  const tx = (sr: string, en: string) => (shellLang === 'en' ? en : sr);
  const [isAdminUser, setIsAdminUser] = useState(false);
  useEffect(() => {
    const sb = createClient();
    sb.auth.getUser().then(async ({ data }) => {
      if (!data?.user) return;
      const { data: r } = await sb.from('user_roles').select('role, active').eq('user_id', data.user.id).single();
      if (r?.role === 'admin' && r?.active) setIsAdminUser(true);
    });
  }, []);

  
  async function handleLogout() {
    const sb = createClient();
    await sb.auth.signOut();
    window.location.href = '/login';
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0 border-r border-slate-800 print:hidden">
        <div className="p-5 border-b border-slate-800">
          <div className="text-lg font-bold tracking-wide">annectit® OS</div>
          <div className="text-xs text-slate-400 mt-0.5">{t('brandSub')}</div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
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
                {t(item.key)}
              </Link>
            );
          })}
          {isAdminUser && (
          <a href="/settings" className="block px-3 py-2 rounded-lg text-sm font-medium text-amber-400 hover:bg-slate-800">
            {tx('Podešavanja (Admin)', 'Settings (Admin)')}
          </a>
        )}
      
        <button
          type="button"
          onClick={handleLogout}
          className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-slate-800 mt-2"
        >
          {tx('Odjava', 'Log Out')}
        </button>
      </nav>
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">{t('langLabel')}</span>
            <LanguageSwitcher dark />
          </div>
          <div className="text-xs text-slate-500">Annectit Development FZCO</div>
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-x-auto">{children}</main>
    </div>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <AppShellInner>{children}</AppShellInner>
    </LanguageProvider>
  );
}
