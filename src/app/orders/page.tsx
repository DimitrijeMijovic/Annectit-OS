'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';
import { CURRENCIES_TOP10 } from '@/lib/options';

export default function OrdersPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [orders, setOrders] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [factories, setFactories] = useState<any[]>([]);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    po_number: 'PO-2026-001',
    project_id: '',
    factory_id: '',
    currency: 'USD',
    total_amount: '',
    deposit_pct: '30',
    etd_date: '',
    status: 'ISSUED',
  });

  async function loadData() {
    const [o, p, f] = await Promise.all([
      supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name').order('created_at', { ascending: false }),
      supabase.from('factories').select('id, factory_name').order('factory_name'),
    ]);
    setOrders(o.data || []);
    setProjects(p.data || []);
    setFactories(f.data || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('purchase_orders').insert({
      po_number: form.po_number.trim(),
      project_id: form.project_id || null,
      factory_id: form.factory_id || null,
      currency: form.currency,
      total_amount: Number(form.total_amount || 0),
      deposit_pct: Number(form.deposit_pct || 30),
      etd_date: form.etd_date || null,
      status: form.status,
    });
    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setStatus(tx('Narudžbenica (PO) sačuvana.', 'Purchase Order (PO) saved.'));
    loadData();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('Narudžbenice (PO)', 'Purchase Orders (PO)')}</h1>
        <p className="text-sm text-slate-500">{tx('Izdavanje narudžbenica fabrikama, avansi i rokovi otpreme (ETD)', 'Factory purchase orders, deposits, and ETD tracking')}</p>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Broj narudžbenice (PO)', 'PO Number')}</label>
            <input required value={form.po_number} onChange={(e) => setForm({ ...form, po_number: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Projekat', 'Project')}</label>
            <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">{tx('-- Izaberi projekat --', '-- Select Project --')}</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Fabrika', 'Factory')}</label>
            <select value={form.factory_id} onChange={(e) => setForm({ ...form, factory_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">{tx('-- Izaberi fabriku --', '-- Select Factory --')}</option>
              {factories.map((f) => <option key={f.id} value={f.id}>{f.factory_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Status PO', 'PO Status')}</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="ISSUED">ISSUED</option><option value="IN_PRODUCTION">IN_PRODUCTION</option><option value="QC_PASSED">QC_PASSED</option><option value="SHIPPED">SHIPPED</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Ukupan iznos', 'Total Amount')}</label>
            <input required type="number" step="0.01" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Valuta', 'Currency')}</label>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {CURRENCIES_TOP10.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Avans (%)', 'Deposit (%)')}</label>
            <input type="number" value={form.deposit_pct} onChange={(e) => setForm({ ...form, deposit_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Planirani datum otpreme (ETD)', 'Estimated Departure (ETD)')}</label>
            <input type="date" value={form.etd_date} onChange={(e) => setForm({ ...form, etd_date: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{tx('Sačuvaj narudžbenicu', 'Save Purchase Order')}</button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('PO Broj', 'PO Number')}</th>
              <th className="px-4 py-3">{tx('Iznos', 'Amount')}</th>
              <th className="px-4 py-3">{tx('Avans', 'Deposit')}</th>
              <th className="px-4 py-3">ETD</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">{tx('Nema narudžbenica.', 'No purchase orders found.')}</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono font-semibold">{o.po_number}</td>
                <td className="px-4 py-3">{o.total_amount?.toLocaleString()} {o.currency}</td>
                <td className="px-4 py-3">{o.deposit_pct}%</td>
                <td className="px-4 py-3">{o.etd_date || '-'}</td>
                <td className="px-4 py-3 font-medium">{o.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
