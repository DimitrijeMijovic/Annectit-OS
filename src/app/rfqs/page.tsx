'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';

export default function RfqsPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [projects, setProjects] = useState<any[]>([]);
  const [factories, setFactories] = useState<any[]>([]);
  const [boqItems, setBoqItems] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    project_id: '',
    boq_item_id: '',
    factory_id: '',
    currency: 'USD',
    factory_unit_price: '',
    moq: '',
    lead_time_days: '',
    cbm_per_unit: '',
    incoterms: 'FOB',
    notes: '',
  });

  async function loadData() {
    const [p, f, b, q] = await Promise.all([
      supabase.from('projects').select('id, project_code, project_name').order('created_at', { ascending: false }),
      supabase.from('factories').select('id, factory_name, country').order('factory_name'),
      supabase.from('boq_items').select('id, project_id, annectit_item_code, description').order('created_at', { ascending: false }),
      supabase.from('rfq_quotes').select('*').order('created_at', { ascending: false }),
    ]);
    setProjects(p.data || []);
    setFactories(f.data || []);
    setBoqItems(b.data || []);
    setQuotes(q.data || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('rfq_quotes').insert({
      boq_item_id: form.boq_item_id || null,
      factory_id: form.factory_id || null,
      currency: form.currency,
      factory_unit_price: Number(form.factory_unit_price || 0),
      moq: form.moq ? Number(form.moq) : null,
      lead_time_days: form.lead_time_days ? Number(form.lead_time_days) : null,
      cbm_per_unit: form.cbm_per_unit ? Number(form.cbm_per_unit) : null,
      incoterms: form.incoterms,
      notes: form.notes.trim() || null,
    });
    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setStatus(tx('Ponuda fabrike sačuvana.', 'Factory quote saved.'));
    setForm({ ...form, factory_unit_price: '', moq: '', lead_time_days: '', cbm_per_unit: '', notes: '' });
    loadData();
  }

  const filteredBoq = form.project_id ? boqItems.filter((b) => b.project_id === form.project_id) : boqItems;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('RFQ & Ponude Fabrika', 'RFQ & Factory Quotes')}</h1>
        <p className="text-sm text-slate-500">{tx('Evidencija fabričkih ponuda i poređenje cijena', 'Factory quote intake and bid leveling')}</p>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Projekat (filter)', 'Project (Filter)')}</label>
            <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value, boq_item_id: '' })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">{tx('-- Svi projekti --', '-- All Projects --')}</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('BOQ stavka', 'BOQ Item')}</label>
            <select required value={form.boq_item_id} onChange={(e) => setForm({ ...form, boq_item_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">{tx('-- Izaberi BOQ stavku --', '-- Select BOQ Item --')}</option>
              {filteredBoq.map((b) => <option key={b.id} value={b.id}>{b.annectit_item_code} · {b.description}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Fabrika', 'Factory')}</label>
            <select required value={form.factory_id} onChange={(e) => setForm({ ...form, factory_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">{tx('-- Izaberi fabriku --', '-- Select Factory --')}</option>
              {factories.map((f) => <option key={f.id} value={f.id}>{f.factory_name} ({f.country || '-'})</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Jedinična cijena fabrike', 'Factory Unit Price')}</label>
            <input required type="number" step="0.01" value={form.factory_unit_price} onChange={(e) => setForm({ ...form, factory_unit_price: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Valuta', 'Currency')}</label>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="USD">USD</option><option value="EUR">EUR</option><option value="RMB">RMB</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Incoterms</label>
            <select value={form.incoterms} onChange={(e) => setForm({ ...form, incoterms: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="EXW">EXW</option><option value="FOB">FOB</option><option value="CIF">CIF</option><option value="DDP">DDP</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Minimalna količina (MOQ)', 'Minimum Order Qty (MOQ)')}</label>
            <input type="number" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Rok proizvodnje (dani)', 'Lead Time (Days)')}</label>
            <input type="number" value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Zapremina po jedinici (CBM)', 'Volume per Unit (CBM)')}</label>
            <input type="number" step="0.001" value={form.cbm_per_unit} onChange={(e) => setForm({ ...form, cbm_per_unit: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Napomena fabrike / uslovi', 'Factory Notes / Terms')}</label>
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>

        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{tx('Sačuvaj ponudu fabrike', 'Save Factory Quote')}</button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Cijena', 'Price')}</th>
              <th className="px-4 py-3">Incoterms</th>
              <th className="px-4 py-3">MOQ</th>
              <th className="px-4 py-3">{tx('Rok (dani)', 'Lead Time')}</th>
              <th className="px-4 py-3">CBM</th>
              <th className="px-4 py-3">{tx('Napomena', 'Notes')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {quotes.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{tx('Nema unesenih ponuda fabrika.', 'No factory quotes found.')}</td></tr>
            ) : quotes.map((q) => (
              <tr key={q.id}>
                <td className="px-4 py-3 font-semibold">{q.factory_unit_price} {q.currency}</td>
                <td className="px-4 py-3">{q.incoterms || '-'}</td>
                <td className="px-4 py-3">{q.moq ?? '-'}</td>
                <td className="px-4 py-3">{q.lead_time_days ?? '-'}</td>
                <td className="px-4 py-3">{q.cbm_per_unit ?? '-'}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{q.notes || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
