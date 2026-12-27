'use client';

import { useEffect, useMemo, useState, FormEvent } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';
import { COUNTRIES, CURRENCIES_TOP10, INCOTERMS_2020 } from '@/lib/options';

interface Project {
  id: string;
  project_code: string;
  project_name: string;
  destination_country: string | null;
  incoterms: string | null;
  currency: string | null;
  current_gate: string | null;
  overall_rag: string | null;
}

interface OfferSumRow {
  project_id: string | null;
  subtotal_ex_vat: number | null;
  include_in_budget?: boolean | null;
}

const emptyForm = {
  project_name: '',
  destination_country: 'United Kingdom',
  incoterms: 'DDP',
  currency: 'EUR',
};

function previewCountryCode(val: string): string {
  const raw = (val || '').replace(/[^A-Za-z]/g, '').toUpperCase();
  if (raw === 'UK' || raw === 'GB' || raw.includes('UNITEDKINGDOM')) return 'UK';
  if (raw === 'ME' || raw === 'CG' || raw.includes('MONTENEGRO') || raw.includes('CRNAGORA')) return 'ME';
  if (raw === 'RS' || raw.includes('SERBIA') || raw.includes('SRBIJA')) return 'RS';
  if (raw === 'AE' || raw === 'UAE' || raw.includes('DUBAI') || raw.includes('EMIRAT')) return 'AE';
  if (raw === 'PL' || raw.includes('POLAND') || raw.includes('POLJSKA')) return 'PL';
  if (raw === 'GR' || raw.includes('GREECE') || raw.includes('GRCKA')) return 'GR';
  return raw.length >= 2 ? raw.slice(0, 2) : 'GL';
}

export default function ProjectsPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [estimatedValueInput, setEstimatedValueInput] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [offers, setOffers] = useState<OfferSumRow[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState<string>('');
  const [status, setStatus] = useState('');

  async function loadProjects() {
    const [{ data: pData }, { data: oData }] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('client_offers').select('project_id, subtotal_ex_vat, include_in_budget'),
    ]);
    setProjects(pData || []);
    setOffers(oData || []);
  }

  useEffect(() => { loadProjects(); }, []);

  const offerTotalsByProject = useMemo(() => {
    const map: Record<string, { sum: number; count: number }> = {};
    for (const o of offers) {
      if (!o.project_id || o.include_in_budget === false) continue;
      if (!map[o.project_id]) map[o.project_id] = { sum: 0, count: 0 };
      map[o.project_id].sum += Number(o.subtotal_ex_vat || 0);
      map[o.project_id].count += 1;
    }
    return map;
  }, [offers]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      project_name: form.project_name.trim(),
      destination_country: form.destination_country,
      incoterms: form.incoterms,
      currency: form.currency,
    };

    if (editingId) {
      const { error } = await supabase.from('projects').update(payload).eq('id', editingId);
      if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
      setStatus(tx(`Projekat ${editingCode} ažuriran.`, `Project ${editingCode} updated.`));
      setEditingId(null);
      setEditingCode('');
    } else {
      const { data, error } = await supabase
        .from('projects')
        .insert({
        estimated_value: estimatedValueInput ? Number(estimatedValueInput) : null, ...payload, project_code: 'AUTO', current_gate: 'G0', overall_rag: 'AMBER' })
        .select('project_code')
        .single();
      if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
      setStatus(tx(`Projekat kreiran sa šifrom: ${data.project_code}`, `Project created with code: ${data.project_code}`));
    }
    setForm(emptyForm);
    loadProjects();
  }

  function startEdit(p: Project) {
    setEditingId(p.id);
    setEditingCode(p.project_code);
    setForm({
      project_name: p.project_name || '',
      destination_country: p.destination_country || 'United Kingdom',
      incoterms: p.incoterms || 'DDP',
      currency: p.currency || 'EUR',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(p: Project) {
    const ok = window.confirm(tx(`Obrisati projekat ${p.project_code} (${p.project_name})? Šifra se neće ponovo koristiti.`, `Delete project ${p.project_code} (${p.project_name})? The code will never be reused.`));
    if (!ok) return;
    const { error } = await supabase.from('projects').delete().eq('id', p.id);
    if (error) { setStatus(`${tx('Brisanje blokirano', 'Delete blocked')}:${error.message}`); return; }
    setStatus(tx(`Projekat ${p.project_code} obrisan.`, `Project ${p.project_code} deleted.`));
    loadProjects();
  }

  const codePreview = editingId
    ? editingCode
    : `ANN-${new Date().getFullYear()}-${previewCountryCode(form.destination_country)}-AUTO`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('Projekti (G0–G7)', 'Projects (G0–G7)')}</h1>
        <p className="text-sm text-slate-500">{tx('Upravljanje projektima, Stage-Gate fazama i RAG kontrolama', 'Manage projects, Stage-Gate phases, and RAG controls')}</p>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="font-semibold text-sm">{editingId ? tx('Izmjena projekta', 'Edit Project') : tx('Novi projekat', 'New Project')}</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Šifra projekta (automatski)', 'Project Code (Auto)')}</label>
            <input readOnly value={codePreview} className="w-full border rounded-lg px-3 py-2 text-sm bg-slate-50 font-mono text-slate-600" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Naziv projekta', 'Project Name')}</label>
            <input required value={form.project_name} onChange={(e) => setForm({ ...form, project_name: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Destinacija (država)', 'Destination Country')}</label>
            <select value={form.destination_country} onChange={(e) => setForm({ ...form, destination_country: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          <input
            type="text"
            readOnly
            value={estimatedValueInput ? `${Number(estimatedValueInput).toLocaleString()} EUR` : 'Automatski iz čekiranih ponuda'}
            title="Vrijednost se automatski povlači iz čekiranih ponuda"
            className="border rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-600 cursor-not-allowed"
          />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Incoterms (2020)</label>
            <select value={form.incoterms} onChange={(e) => setForm({ ...form, incoterms: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {INCOTERMS_2020.map((inc) => <option key={inc} value={inc}>{inc}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Valuta', 'Currency')}</label>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {CURRENCIES_TOP10.map((cur) => <option key={cur} value={cur}>{cur}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setEditingCode(''); setForm(emptyForm); }} className="px-4 py-2 rounded-lg border text-sm">
              {tx('Otkaži', 'Cancel')}
            </button>
          )}
          <input type="number" step="0.01" value={estimatedValueInput} onChange={(e) => setEstimatedValueInput(e.target.value)} placeholder="Vrijednost projekta (EUR, opciono)" className="border rounded-lg px-3 py-2 text-sm" />
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">
            {editingId ? tx('Sačuvaj izmjene', 'Save Changes') : tx('+ Kreiraj projekat', '+ Create Project')}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Šifra', 'Code')}</th>
              <th className="px-4 py-3">{tx('Naziv', 'Name')}</th>
              <th className="px-4 py-3">{tx('Destinacija', 'Destination')}</th>
              <th className="px-4 py-3">{tx('Budžet (iz ponuda · info)', 'Budget (from offers · info)')}</th>
              <th className="px-4 py-3">Gate</th>
              <th className="px-4 py-3">RAG</th>
              <th className="px-4 py-3 text-right">{tx('Akcije', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {projects.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">{tx('Nema unesenih projekata.', 'No projects found.')}</td></tr>
            ) : projects.map((p) => {
              const oStats = offerTotalsByProject[p.id];
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-semibold"><Link href={`/projects/${p.id}`} className="text-emerald-700 hover:underline">{p.project_code}</Link></td>
                  <td className="px-4 py-3">{p.project_name}</td>
                  <td className="px-4 py-3">{p.destination_country || '-'}</td>
                  <td className="px-4 py-3">
                    {oStats && oStats.count > 0 ? (
                      <div>
                        <div className="font-semibold text-emerald-700">{oStats.sum.toLocaleString()} {p.currency || 'EUR'}</div>
                        <div className="text-xs text-slate-500">{tx(`${oStats.count} ponuda (EX VAT)`, `${oStats.count} offer(s) (EX VAT)`)}</div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">{tx('Čeka ponude', 'Awaiting offers')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.current_gate || 'G0'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${p.overall_rag === 'RED' ? 'bg-red-100 text-red-700' : p.overall_rag === 'GREEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {p.overall_rag || 'AMBER'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Link href={`/projects/${p.id}`} className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-medium">{tx('Otvori', 'Open')}</Link>
                    <button type="button" onClick={() => startEdit(p)} className="px-2.5 py-1 rounded border text-xs font-medium">{tx('Izmijeni', 'Edit')}</button>
                    <button type="button" onClick={() => handleDelete(p)} className="px-2.5 py-1 rounded border border-red-200 text-red-600 text-xs font-medium">{tx('Obriši', 'Delete')}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
