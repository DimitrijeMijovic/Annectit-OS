'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface RfqQuote {
  id: string;
  rfq_id: string | null;
  boq_item_id: string | null;
  factory_unit_price: number | null;
  quote_currency: string | null;
  incoterm_quoted: string | null;
  moq: number | null;
  lead_time_days: number | null;
  cbm_total: number | null;
  gross_weight_kg: number | null;
}

interface BoqOpt {
  id: string;
  annectit_item_code: string;
  description: string | null;
}

export default function RfqsPage() {
  const supabase = createClient();
  const [quotes, setQuotes] = useState<RfqQuote[]>([]);
  const [boqItems, setBoqItems] = useState<BoqOpt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    boq_item_id: '',
    factory_unit_price: '',
    quote_currency: 'USD',
    incoterm_quoted: 'FOB',
    moq: '',
    lead_time_days: '',
    cbm_total: '',
    gross_weight_kg: '',
    fx_rate_to_project: '1',
    fx_buffer_pct: '3',
  });

  async function loadData() {
    const [{ data: qData }, { data: bData }] = await Promise.all([
      supabase.from('rfq_quotes').select('*').order('id', { ascending: false }),
      supabase.from('boq_items').select('id, annectit_item_code, description'),
    ]);
    setQuotes(qData || []);
    setBoqItems(bData || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje ponude fabrike...');
    const { error } = await supabase.from('rfq_quotes').insert({
      boq_item_id: form.boq_item_id || null,
      factory_unit_price: form.factory_unit_price ? Number(form.factory_unit_price) : null,
      quote_currency: form.quote_currency,
      incoterm_quoted: form.incoterm_quoted,
      moq: form.moq ? Number(form.moq) : null,
      lead_time_days: form.lead_time_days ? Number(form.lead_time_days) : null,
      cbm_total: form.cbm_total ? Number(form.cbm_total) : null,
      gross_weight_kg: form.gross_weight_kg ? Number(form.gross_weight_kg) : null,
      fx_rate_to_project: form.fx_rate_to_project ? Number(form.fx_rate_to_project) : 1,
      fx_buffer_pct: form.fx_buffer_pct ? Number(form.fx_buffer_pct) : 0,
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus('Ponuda fabrike sačuvana.');
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">RFQ & Ponude Fabrika</h1>
          <p className="text-sm text-slate-500">Unos i like-to-like poređenje fabričkih ponuda (EXW / FOB / CIF)</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? 'Zatvori formu' : '+ Nova ponuda fabrike'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <select value={form.boq_item_id} onChange={(e) => setForm({ ...form, boq_item_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- BOQ stavka (opciono) --</option>
            {boqItems.map((b) => <option key={b.id} value={b.id}>{b.annectit_item_code} · {b.description || ''}</option>)}
          </select>
          <input required type="number" step="0.01" placeholder="Jedinična cijena fabrike" value={form.factory_unit_price} onChange={(e) => setForm({ ...form, factory_unit_price: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.quote_currency} onChange={(e) => setForm({ ...form, quote_currency: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="CNY">CNY</option>
            <option value="GBP">GBP</option>
          </select>
          <select value={form.incoterm_quoted} onChange={(e) => setForm({ ...form, incoterm_quoted: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="EXW">EXW</option>
            <option value="FOB">FOB</option>
            <option value="CIF">CIF</option>
            <option value="DDP">DDP</option>
          </select>
          <input type="number" placeholder="MOQ" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" placeholder="Lead time (dani)" value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder="CBM ukupno" value={form.cbm_total} onChange={(e) => setForm({ ...form, cbm_total: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder="Bruto težina (kg)" value={form.gross_weight_kg} onChange={(e) => setForm({ ...form, gross_weight_kg: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.0001" placeholder="FX kurs ka valuti projekta" value={form.fx_rate_to_project} onChange={(e) => setForm({ ...form, fx_rate_to_project: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj ponudu</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Cijena</th>
              <th className="px-4 py-3">Incoterm</th>
              <th className="px-4 py-3">MOQ</th>
              <th className="px-4 py-3">Lead Time</th>
              <th className="px-4 py-3">CBM / Težina</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {quotes.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Nema unijetih ponuda fabrika.</td></tr>
            ) : quotes.map((q) => (
              <tr key={q.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{q.factory_unit_price ?? '-'} {q.quote_currency || ''}</td>
                <td className="px-4 py-3">{q.incoterm_quoted || '-'}</td>
                <td className="px-4 py-3">{q.moq ?? '-'}</td>
                <td className="px-4 py-3">{q.lead_time_days ? `${q.lead_time_days} d` : '-'}</td>
                <td className="px-4 py-3">{q.cbm_total ?? '-'} m³ / {q.gross_weight_kg ?? '-'} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
