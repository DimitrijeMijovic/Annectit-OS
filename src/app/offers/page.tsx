'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface ClientOffer {
  id: string;
  offer_code: string;
  version_no: number | null;
  incoterms: string | null;
  currency: string | null;
  subtotal_ex_vat: number | null;
  total_inc_vat: number | null;
  margin_pct: number | null;
  factory_scrub_verified: boolean | null;
  status: string | null;
  valid_until: string | null;
}

interface ProjectOpt {
  id: string;
  project_code: string;
  project_name: string;
}

export default function OffersPage() {
  const supabase = createClient();
  const [offers, setOffers] = useState<ClientOffer[]>([]);
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    offer_code: '',
    project_id: '',
    version_no: '1',
    incoterms: 'DDP',
    currency: 'EUR',
    internal_landed_cost: '',
    opex_pct: '5',
    margin_pct: '20',
    subtotal_ex_vat: '',
    vat_rate_pct: '20',
    valid_until: '',
    delivery_buffer_days: '14',
    factory_scrub_verified: true,
    status: 'DRAFT',
  });

  async function loadData() {
    const [{ data: oData }, { data: pData }] = await Promise.all([
      supabase.from('client_offers').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name'),
    ]);
    setOffers(oData || []);
    setProjects(pData || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje ponude...');
    const sub = form.subtotal_ex_vat ? Number(form.subtotal_ex_vat) : 0;
    const vatRate = form.vat_rate_pct ? Number(form.vat_rate_pct) : 0;
    const vatAmt = Number(((sub * vatRate) / 100).toFixed(2));
    const total = Number((sub + vatAmt).toFixed(2));

    const { error } = await supabase.from('client_offers').insert({
      offer_code: form.offer_code.trim(),
      project_id: form.project_id || null,
      version_no: Number(form.version_no) || 1,
      incoterms: form.incoterms,
      currency: form.currency,
      internal_landed_cost: form.internal_landed_cost ? Number(form.internal_landed_cost) : null,
      opex_pct: form.opex_pct ? Number(form.opex_pct) : null,
      margin_pct: form.margin_pct ? Number(form.margin_pct) : null,
      subtotal_ex_vat: sub,
      vat_rate_pct: vatRate,
      vat_amount: vatAmt,
      total_inc_vat: total,
      valid_until: form.valid_until || null,
      delivery_buffer_days: form.delivery_buffer_days ? Number(form.delivery_buffer_days) : null,
      factory_scrub_verified: form.factory_scrub_verified,
      status: form.status,
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus('Ponuda klijentu sačuvana.');
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Ponude Klijentima</h1>
          <p className="text-sm text-slate-500">Annectit komercijalne ponude, marže i firewall verifikacija</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? 'Zatvori formu' : '+ Nova ponuda'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input required placeholder="Šifra ponude (npr. OFF-2026-001)" value={form.offer_code} onChange={(e) => setForm({ ...form, offer_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Projekat --</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
          </select>
          <input type="number" placeholder="Verzija" value={form.version_no} onChange={(e) => setForm({ ...form, version_no: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder="Interni Landed Cost" value={form.internal_landed_cost} onChange={(e) => setForm({ ...form, internal_landed_cost: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.1" placeholder="Marža %" value={form.margin_pct} onChange={(e) => setForm({ ...form, margin_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input required type="number" step="0.01" placeholder="Subtotal EX VAT" value={form.subtotal_ex_vat} onChange={(e) => setForm({ ...form, subtotal_ex_vat: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.1" placeholder="VAT %" value={form.vat_rate_pct} onChange={(e) => setForm({ ...form, vat_rate_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="DRAFT">DRAFT</option>
            <option value="SENT">SENT</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          <label className="flex items-center gap-2 text-sm px-2 md:col-span-2">
            <input type="checkbox" checked={form.factory_scrub_verified} onChange={(e) => setForm({ ...form, factory_scrub_verified: e.target.checked })} />
            Factory Scrub Verified (Firewall: bez imena fabrika u ponudi)
          </label>
          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj ponudu</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kod / Ver.</th>
              <th className="px-4 py-3">EX VAT</th>
              <th className="px-4 py-3">INC VAT</th>
              <th className="px-4 py-3">Marža</th>
              <th className="px-4 py-3">Firewall</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {offers.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Nema ponuda klijentima.</td></tr>
            ) : offers.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{o.offer_code} (v{o.version_no || 1})</td>
                <td className="px-4 py-3">{o.subtotal_ex_vat ? `${Number(o.subtotal_ex_vat).toLocaleString()} ${o.currency || ''}` : '-'}</td>
                <td className="px-4 py-3">{o.total_inc_vat ? `${Number(o.total_inc_vat).toLocaleString()} ${o.currency || ''}` : '-'}</td>
                <td className="px-4 py-3">{o.margin_pct ? `${o.margin_pct}%` : '-'}</td>
                <td className="px-4 py-3">{o.factory_scrub_verified ? 'OK' : 'PENDING'}</td>
                <td className="px-4 py-3">{o.status || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
