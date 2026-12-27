'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { LanguageSwitcher, useLang } from '@/lib/i18n';

export default function DashboardPage() {
  const supabase = createClient();
  const { t } = useLang();
  const [counts, setCounts] = useState({ projects: 0, offers: 0, factories: 0, clients: 0 });

  useEffect(() => {
    Promise.all([
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('client_offers').select('id', { count: 'exact', head: true }),
      supabase.from('factories').select('id', { count: 'exact', head: true }),
      supabase.from('clients').select('id', { count: 'exact', head: true }),
    ]).then(([p, o, f, c]) => {
      setCounts({
        projects: p.count || 0,
        offers: o.count || 0,
        factories: f.count || 0,
        clients: c.count || 0,
      });
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t('dashTitle')}</h1>
          <p className="text-sm text-slate-500">{t('dashSub')}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">{t('langLabel')}:</span>
          <LanguageSwitcher />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">{t('statProjects')}</div>
          <div className="text-2xl font-bold mt-1">{counts.projects}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">{t('statOffers')}</div>
          <div className="text-2xl font-bold mt-1">{counts.offers}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">{t('statFactories')}</div>
          <div className="text-2xl font-bold mt-1">{counts.factories}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">{t('statClients')}</div>
          <div className="text-2xl font-bold mt-1">{counts.clients}</div>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <div className="font-semibold text-sm">{t('quickActions')}</div>
        <div className="flex flex-wrap gap-3">
          <Link href="/projects" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">{t('qaNewProject')}</Link>
          <Link href="/offers" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{t('qaNewOffer')}</Link>
          <Link href="/rfqs" className="px-4 py-2 rounded-lg border bg-white text-sm font-medium">{t('qaRfq')}</Link>
          <Link href="/mail" className="px-4 py-2 rounded-lg border bg-white text-sm font-medium">{t('qaMail')}</Link>
        </div>
      </div>
    </div>
  );
}
