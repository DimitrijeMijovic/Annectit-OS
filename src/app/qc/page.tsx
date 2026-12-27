'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';

export default function QcPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [inspections, setInspections] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    project_id: '',
    inspection_type: 'PSI',
    agency: 'SGS',
    inspection_date: '',
    result: 'PENDING',
    report_url: '',
    findings: '',
  });

  async function loadData() {
    const [i, p] = await Promise.all([
      supabase.from('qc_inspections').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name').order('created_at', { ascending: false }),
    ]);
    setInspections(i.data || []);
    setProjects(p.data || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('qc_inspections').insert({
      project_id: form.project_id || null,
      inspection_type: form.inspection_type,
      agency: form.agency.trim() || 'SGS',
      inspection_date: form.inspection_date || null,
      result: form.result,
      report_url: form.report_url.trim() || null,
      findings: form.findings.trim() || null,
    });
    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setStatus(tx('QC inspekcija sačuvana.', 'QC inspection saved.'));
    loadData();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('QC Inspekcije (IQC / IPQC / PSI / CLS)', 'QC Inspections (IQC / IPQC / PSI / CLS)')}</h1>
        <p className="text-sm text-slate-500">{tx('Kontrola kvaliteta, SGS izvještaji i nadzor utovara kontejnera', 'Quality control, SGS reports, and container loading supervision')}</p>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Projekat', 'Project')}</label>
            <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">{tx('-- Izaberi projekat --', '-- Select Project --')}</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tip inspekcije', 'Inspection Type')}</label>
            <select value={form.inspection_type} onChange={(e) => setForm({ ...form, inspection_type: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="IQC">IQC</option><option value="IPQC">IPQC</option><option value="PSI">PSI</option><option value="CLS">CLS</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Inspekcijska kuća', 'Inspection Agency')}</label>
            <input value={form.agency} onChange={(e) => setForm({ ...form, agency: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Datum inspekcije', 'Inspection Date')}</label>
            <input type="date" value={form.inspection_date} onChange={(e) => setForm({ ...form, inspection_date: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Rezultat', 'Result')}</label>
            <select value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="PENDING">PENDING</option><option value="PASS">PASS</option><option value="FAIL">FAIL</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Link do izvještaja / foto', 'Report / Photo URL')}</label>
            <input value={form.report_url} onChange={(e) => setForm({ ...form, report_url: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Nalazi i korektivne mjere', 'Findings & Corrective Actions')}</label>
          <textarea rows={2} value={form.findings} onChange={(e) => setForm({ ...form, findings: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>

        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{tx('Sačuvaj inspekciju', 'Save Inspection')}</button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Tip', 'Type')}</th>
              <th className="px-4 py-3">{tx('Agencija', 'Agency')}</th>
              <th className="px-4 py-3">{tx('Datum', 'Date')}</th>
              <th className="px-4 py-3">{tx('Rezultat', 'Result')}</th>
              <th className="px-4 py-3">{tx('Nalazi', 'Findings')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {inspections.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">{tx('Nema evidentiranih inspekcija.', 'No QC inspections found.')}</td></tr>
            ) : inspections.map((ins) => (
              <tr key={ins.id}>
                <td className="px-4 py-3 font-semibold">{ins.inspection_type}</td>
                <td className="px-4 py-3">{ins.agency}</td>
                <td className="px-4 py-3">{ins.inspection_date || '-'}</td>
                <td className="px-4 py-3 font-bold">{ins.result}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{ins.findings || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
