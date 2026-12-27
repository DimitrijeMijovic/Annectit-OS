'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface PO {
  id: string;
  po_number: string;
  currency: string | null;
  total_amount: number | null;
  client_deposit_received: boolean | null;
  shop_drawings_signed: boolean | null;
  golden_samples_sealed: boolean | null;
  psi_passed: boolean | null;
  etd: string | null;
  eta: string | null;
  status: string | null;
}

interface Opt { id: string; label: string; }

export default function OrdersPage() {
  const supabase = createClient();
  const [orders, setOrders] = useState<PO[]>([]);
  const [projects, setProjects] = useState<Opt[]>([]);
  const [factories, setFactories] = useState<Opt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    po_number: '',
    project_id: '',
    factory_id: '',
    currency: 'USD',
    total_amount: '',
    client_deposit_received: false,
    shop_drawings_signed: false,
    golden_samples_sealed: false,
    nnn_signed: false,
    psi_passed: false,
    etd: '',
    eta: '',
    status: 'DRAFT',
  });

  async function loadData() {
    const [{ data: oData }, { data: pData }, { data: fData }] = await Promise.all([
      supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name'),
      supabase.from('factories').select('id, factory_code, factory_name'),
    ]);
    setOrders(oData || []);
    setProjects((pData || []).map((p) => ({ id: p.id, label: `${p.project_code} · ${p.project_name}` })));
    setFactories((fData || []).map((f) => ({ id: f.id, label: `${f.factory_code} · ${f.factory_name}` })));
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje PO...');
    const { error } = await supabase.from('purchase_orders').insert({
      po_number: form.po_number.trim(),
      project_id: form.project_id || null,
      factory_id: form.factory_id || null,
      currency: form.currency,
      total_amount: form.total_amount ? Number(form.total_amount) : null,
      client_deposit_received: form.client_deposit_received,
      shop_drawings_signed: form.shop_drawings_signed,
      golden_samples_sealed: form.golden_samples_sealed,
      nnn_signed: form.nnn_signed,
      psi_passed: form.psi_passed,
      etd: form.etd || null,
      eta: form.eta || null,
      status: form.status,
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus('Narudžbenica sačuvana.');
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Narudžbenice (PO)</h1>
          <p className="text-sm text-slate-500">Kontrola depozita, shop crteža, uzoraka, NNN ugovora i PSI</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? 'Zatvori formu' : '+ Nova narudžbenica'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input required placeholder="PO broj (npr. PO-2026-001)" value={form.po_number} onChange={(e) => setForm({ ...form, po_number: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Projekat --</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <select value={form.factory_id} onChange={(e) => setForm({ ...form, factory_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Fabrika --</option>
            {factories.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
          <input type="number" step="0.01" placeholder="Ukupan iznos" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Valuta (USD/EUR)" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Status (DRAFT/IN_PRODUCTION/SHIPPED)" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={form.etd} onChange={(e) => setForm({ ...form, etd: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={form.eta} onChange={(e) => setForm({ ...form, eta: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.client_deposit_received} onChange={(e) => setForm({ ...form, client_deposit_received: e.target.checked })} /> Depozit klijenta</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.shop_drawings_signed} onChange={(e) => setForm({ ...form, shop_drawings_signed: e.target.checked })} /> Shop crteži</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.golden_samples_sealed} onChange={(e) => setForm({ ...form, golden_samples_sealed: e.target.checked })} /> Golden uzorci</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.nnn_signed} onChange={(e) => setForm({ ...form, nnn_signed: e.target.checked })} /> NNN potpisan</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.psi_passed} onChange={(e) => setForm({ ...form, psi_passed: e.target.checked })} /> PSI prošao</label>
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj PO</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">PO Broj</th>
              <th className="px-4 py-3">Iznos</th>
              <th className="px-4 py-3">Kontrole</th>
              <th className="px-4 py-3">ETD / ETA</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Nema narudžbenica.</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{o.po_number}</td>
                <td className="px-4 py-3">{o.total_amount ? `${Number(o.total_amount).toLocaleString()} ${o.currency || ''}` : '-'}</td>
                <td className="px-4 py-3 text-xs">
                  Dep:{o.client_deposit_received ? '✓' : '✗'} · Crteži:{o.shop_drawings_signed ? '✓' : '✗'} · PSI:{o.psi_passed ? '✓' : '✗'}
                </td>
                <td className="px-4 py-3 text-xs">{o.etd || '-'} / {o.eta || '-'}</td>
                <td className="px-4 py-3">{o.status || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
