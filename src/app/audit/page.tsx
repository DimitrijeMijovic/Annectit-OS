'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface AuditRow {
  id: string;
  actor_email: string | null;
  actor_role: string | null;
  action: string | null;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string | null;
}

export default function AuditPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<AuditRow[]>([]);

  useEffect(() => {
    supabase
      .from('audit_trail')
      .select('id, actor_email, actor_role, action, entity_type, entity_id, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => setRows(data || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Trail</h1>
        <p className="text-sm text-slate-500">Hronološki dnevnik akcija i kontrolnih tačaka</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Vrijeme</th>
              <th className="px-4 py-3">Korisnik / Rola</th>
              <th className="px-4 py-3">Akcija</th>
              <th className="px-4 py-3">Entitet</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">Nema zabilježenih akcija.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs">{r.created_at ? new Date(r.created_at).toLocaleString() : '-'}</td>
                <td className="px-4 py-3">{r.actor_email || '-'} ({r.actor_role || '-'})</td>
                <td className="px-4 py-3 font-medium">{r.action || '-'}</td>
                <td className="px-4 py-3 text-xs">{r.entity_type || '-'} · {r.entity_id || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
