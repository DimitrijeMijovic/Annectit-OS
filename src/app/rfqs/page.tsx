'use client';

import { useEffect, useMemo, useState, FormEvent } from 'react';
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
  fx_rate_to_project: number | null;
  fx_buffer_pct: number | null;
}

interface BoqOpt {
  id: string;
  annectit_item_code: string;
  description: string | null;
  order_qty: number | null;
  unit: string | null;
}

export default function RfqsPage() {
  const supabase = createClient();
  const [quotes, setQuotes] = useState<RfqQuote[]>([]);
  const [boqItems, setBoqItems] = useState<BoqOpt[]>([]);
  const [selectedBoq, setSelectedBoq] = useState<string>('ALL');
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
    fx_rate_to_project: '0.92',
    fx_buffer_pct: '3',
  });

  async function loadData() {
    const [{ data: qData }, { data: bData }] = await Promise.all([
      supabase.from('rfq_quotes').select('*').order('id', { ascending: false }),
      supabase.from('boq_items').select('id, annectit_item_code, description, order_qty, unit'),
    ]);
    setQuotes(qData || []);
    setBoqItems(bData || []);
  }

  useEffect(() => { loadData(); }, []);

  const boqMap = useMemo(() => {
    const map = new Map<string, BoqOpt>();
    boqItems.forEach((b) => map.set(b.id, b));
    return map;
  }, [boqItems]);

  const enriched = useMemo(() => {
    const filtered = selectedBoq === 'ALL'
      ? quotes
      : quotes.filter((q) => q.boq_item_id === selectedBoq);

    const rows = filtered.map((q) => {
      const unit = Number(q.factory_unit_price || 0);
      const fx = Number(q.fx_rate_to_project || 1);
      const buf = Number(q.fx_buffer_pct || 0);
      const effUnit = unit * fx * (1 + buf / 100);
      const boq = q.boq_item_id ? boqMap.get(q.boq_item_id) : undefined;
      const qty = Number(boq?.order_qty || 1);
      const extTotal = effUnit * qty;
      return { ...q, boq, effUnit, qty, extTotal };
    });

    const minPriceByBoq = new Map<string, number>();
    const minLeadByBoq = new Map<string, number>();

    rows.forEach((r) => {
      const key = r.boq_item_id || 'NONE';
      if (r.effUnit > 0) {
        const cur = minPriceByBoq.get(key);
        if (cur === undefined || r.effUnit < cur) minPriceByBoq.set(key, r.effUnit);
      }
      if (r.lead_time_days && r.lead_time_days > 0) {
        const curL = minLeadByBoq.get(key);
        if (curL === undefined || r.lead_time_days < curL) minLeadByBoq.set(key, r.lead_time_days);
      }
    });

    return rows.map((r) => {
      const key = r.boq_item_id || 'NONE';
      return {
        ...r,
        isBestPrice: r.effUnit > 0 && minPriceByBoq.get(key) === r.effUnit,
        isFastest: Boolean(r.lead_time_days && minLeadByBoq.get(key) === r.lead_time_days),
      };
    });
  }, [quotes, selectedBoq, boqMap]);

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
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">RFQ & Bid Leveling Matrica</h1>
          <p className="text-sm text-slate-500">Like-to-like poređenje fabričkih ponuda sa FX konverzijom i automatskim rangiranjem</p>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedBoq}
            onChange={(e) => setSelectedBoq(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">Sve BOQ stavke</option>
            {boqItems.map((b) => (
              <option key={b.id} value={b.id}>{b.annectit_item_code} · {b.description || ''}</option>
            ))}
          </select>
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
            {showForm ? 'Zatvori formu' : '+ Nova ponuda fabrike'}
          </button>
        </div>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <select required value={form.boq_item_id} onChange={(e) => setForm({ ...form, boq_item_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Izaberi BOQ stavku --</option>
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
          <input type="number" step="0.1" placeholder="FX Buffer %" value={form.fx_buffer_pct} onChange={(e) => setForm({ ...form, fx_buffer_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-2 flex justify-end items-center">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj ponudu</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">BOQ Stavka</th>
              <th className="px-4 py-3">Fabrička cijena</th>
              <th className="px-4 py-3">Efektivna jed. (FX+Buf)</th>
              <th className="px-4 py-3">Ukupno (Qty)</th>
              <th className="px-4 py-3">Lead / MOQ</th>
              <th className="px-4 py-3">Rang</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {enriched.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Nema unijetih ponuda fabrika.</td></tr>
            ) : enriched.map((q) => (
              <tr key={q.id} className={q.isBestPrice ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}>
                <td className="px-4 py-3 font-medium">
                  {q.boq ? `${q.boq.annectit_item_code} · ${q.boq.description || ''}` : '-'}
                </td>
                <td className="px-4 py-3">{q.factory_unit_price ?? '-'} {q.quote_currency || ''} ({q.incoterm_quoted || '-'})</td>
                <td className="px-4 py-3 font-semibold">{q.effUnit.toFixed(2)}</td>
                <td className="px-4 py-3">{q.extTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({q.qty} {q.boq?.unit || ''})</td>
                <td className="px-4 py-3 text-xs">{q.lead_time_days ? `${q.lead_time_days} d` : '-'} / MOQ {q.moq ?? '-'}</td>
                <td className="px-4 py-3 space-x-1">
                  {q.isBestPrice && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">BEST PRICE</span>}
                  {q.isFastest && <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-xs font-semibold">FASTEST</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
