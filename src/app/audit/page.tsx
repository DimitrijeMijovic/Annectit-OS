'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';

export default function AuditTrailPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    supabase.from('audit_trail').select('*').order('created_at', { ascending: false }).limit(100).then(({ data }) => {
      setLogs(data || []);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('Audit Trail (Revizorski trag)', 'Audit Trail')}</h1>
        <p className="text-sm text-slate-500">{tx('Hronološki zapis svih ključnih promjena, odobrenja i Firewall provjera', 'Chronological log of key changes, approvals, and Firewall checks')}</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Vrijeme', 'Timestamp')}</th>
              <th className="px-4 py-3">{tx('Tabela / Modul', 'Table / Module')}</th>
              <th className="px-4 py-3">{tx('Akcija', 'Action')}</th>
              <th className="px-4 py-3">{tx('Detalji', 'Details')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {logs.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">{tx('Nema zabilježenih aktivnosti.', 'No audit logs recorded.')}</td></tr>
            ) : logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 text-xs font-mono">{l.created_at ? new Date(l.created_at).toLocaleString() : '-'}</td>
                <td className="px-4 py-3 font-medium">{l.table_name || l.entity || '-'}</td>
                <td className="px-4 py-3 font-semibold">{l.action || '-'}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{typeof l.details === 'string' ? l.details : JSON.stringify(l.details || '-')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
