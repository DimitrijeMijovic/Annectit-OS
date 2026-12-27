'use client';

import { useEffect, useMemo, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface ClientOffer {
  id: string;
  offer_code: string;
  project_id: string | null;
  version_no: number | null;
  incoterms: string | null;
  currency: string | null;
  internal_landed_cost: number | null;
  opex_pct: number | null;
  margin_pct: number | null;
  subtotal_ex_vat: number | null;
  vat_rate_pct: number | null;
  vat_amount: number | null;
  total_inc_vat: number | null;
  factory_scrub_verified: boolean | null;
  status: string | null;
  valid_until: string | null;
}

interface ProjectOpt {
  id: string;
  project_code: string;
  project_name: string;
  currency: string | null;
  incoterms: string | null;
}

interface BoqRow {
  id: string;
  project_id: string | null;
  annectit_item_code: string;
  description: string | null;
  unit: string | null;
  order_qty: number | null;
}

interface QuoteRow {
  id: string;
  boq_item_id: string | null;
  factory_unit_price: number | null;
  fx_rate_to_project: number | null;
  fx_buffer_pct: number | null;
}

export default function OffersPage() {
  const supabase = createClient();
  const [offers, setOffers] = useState<ClientOffer[]>([]);
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [boqItems, setBoqItems] = useState<BoqRow[]>([]);
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('');
  const [previewOffer, setPreviewOffer] = useState<ClientOffer | null>(null);

  const [form, setForm] = useState({
    offer_code: '',
    project_id: '',
    version_no: '1',
    incoterms: 'DDP',
    currency: 'EUR',
    freight_cost: '0',
    customs_duty_cost: '0',
    qc_cost: '0',
    opex_pct: '5',
    margin_pct: '20',
    vat_rate_pct: '20',
    valid_until: '',
    delivery_buffer_days: '14',
    factory_scrub_verified: true,
    status: 'DRAFT',
  });

  async function loadData() {
    const [{ data: oData }, { data: pData }, { data: bData }, { data: qData }] = await Promise.all([
      supabase.from('client_offers').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name, currency, incoterms'),
      supabase.from('boq_items').select('id, project_id, annectit_item_code, description, unit, order_qty'),
      supabase.from('rfq_quotes').select('id, boq_item_id, factory_unit_price, fx_rate_to_project, fx_buffer_pct'),
    ]);
    setOffers(oData || []);
    setProjects(pData || []);
    setBoqItems(bData || []);
    setQuotes(qData || []);
  }

  useEffect(() => { loadData(); }, []);

  // Automatski obračun iz najboljih fabričkih ponuda za izabrani projekat
  const calc = useMemo(() => {
    const projBoq = boqItems.filter((b) => b.project_id === form.project_id);
    let goodsCost = 0;

    projBoq.forEach((b) => {
      const itemQuotes = quotes.filter((q) => q.boq_item_id === b.id && q.factory_unit_price);
      if (itemQuotes.length === 0) return;
      const bestUnit = Math.min(
        ...itemQuotes.map((q) => {
          const u = Number(q.factory_unit_price || 0);
          const fx = Number(q.fx_rate_to_project || 1);
          const buf = Number(q.fx_buffer_pct || 0);
          return u * fx * (1 + buf / 100);
        })
      );
      goodsCost += bestUnit * Number(b.order_qty || 1);
    });

    const freight = Number(form.freight_cost || 0);
    const customs = Number(form.customs_duty_cost || 0);
    const qc = Number(form.qc_cost || 0);
    const landed = Number((goodsCost + freight + customs + qc).toFixed(2));
    const opex = Number(form.opex_pct || 0);
    const margin = Number(form.margin_pct || 0);
    const subtotal = Number((landed * (1 + (opex + margin) / 100)).toFixed(2));
    const vatRate = Number(form.vat_rate_pct || 0);
    const vatAmt = Number(((subtotal * vatRate) / 100).toFixed(2));
    const total = Number((subtotal + vatAmt).toFixed(2));

    return { goodsCost, landed, subtotal, vatAmt, total, itemCount: projBoq.length };
  }, [boqItems, quotes, form]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje Annectit ponude...');
    const { error } = await supabase.from('client_offers').insert({
      offer_code: form.offer_code.trim(),
      project_id: form.project_id || null,
      version_no: Number(form.version_no) || 1,
      incoterms: form.incoterms,
      currency: form.currency,
      internal_landed_cost: calc.landed,
      opex_pct: Number(form.opex_pct || 0),
      margin_pct: Number(form.margin_pct || 0),
      subtotal_ex_vat: calc.subtotal,
      vat_rate_pct: Number(form.vat_rate_pct || 0),
      vat_amount: calc.vatAmt,
      total_inc_vat: calc.total,
      valid_until: form.valid_until || null,
      delivery_buffer_days: Number(form.delivery_buffer_days || 0),
      factory_scrub_verified: form.factory_scrub_verified,
      status: form.status,
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus('Annectit ponuda uspješno kreirana.');
    setShowForm(false);
    loadData();
  }

  function exportCsv(offer: ClientOffer) {
    const projBoq = boqItems.filter((b) => b.project_id === offer.project_id);
    const rows = [
      ['Annectit Development FZCO - Commercial Offer (Factory Scrubbed)'],
      ['Offer Code', offer.offer_code, 'Incoterms', offer.incoterms || '', 'Currency', offer.currency || ''],
      ['Valid Until', offer.valid_until || '', 'Subtotal EX VAT', String(offer.subtotal_ex_vat ?? 0), 'Total INC VAT', String(offer.total_inc_vat ?? 0)],
      [],
      ['Annectit Item Code', 'Description', 'Qty', 'Unit'],
      ...projBoq.map((b) => [b.annectit_item_code, (b.description || '').replace(/,/g, ' '), String(b.order_qty ?? ''), b.unit || '']),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${offer.offer_code}_Annectit_Offer.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold">Ponude Klijentima (Auto-Kalkulator)</h1>
          <p className="text-sm text-slate-500">Automatski obračun iz fabričkih ponuda, marža i Factory-Scrubbed PDF/CSV izvoz</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? 'Zatvori kalkulator' : '+ Kreiraj Annectit ponudu'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm print:hidden">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input required placeholder="Šifra ponude (npr. OFF-2026-001)" value={form.offer_code} onChange={(e) => setForm({ ...form, offer_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <select required value={form.project_id} onChange={(e) => {
              const p = projects.find((x) => x.id === e.target.value);
              setForm({ ...form, project_id: e.target.value, currency: p?.currency || form.currency, incoterms: p?.incoterms || form.incoterms });
            }} className="border rounded-lg px-3 py-2 text-sm">
              <option value="">-- Izaberi projekat --</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
            </select>
            <input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" step="0.01" placeholder="Transport / Kontejneri" value={form.freight_cost} onChange={(e) => setForm({ ...form, freight_cost: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" step="0.01" placeholder="Carina & Špedicija" value={form.customs_duty_cost} onChange={(e) => setForm({ ...form, customs_duty_cost: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" step="0.01" placeholder="QC / SGS inspekcija" value={form.qc_cost} onChange={(e) => setForm({ ...form, qc_cost: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" step="0.1" placeholder="OPEX %" value={form.opex_pct} onChange={(e) => setForm({ ...form, opex_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" step="0.1" placeholder="Annectit Marža %" value={form.margin_pct} onChange={(e) => setForm({ ...form, margin_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" step="0.1" placeholder="VAT %" value={form.vat_rate_pct} onChange={(e) => setForm({ ...form, vat_rate_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-lg bg-slate-50 border text-sm">
            <div><div className="text-xs text-slate-500">Roba ({calc.itemCount} stavki)</div><div className="font-semibold">{calc.goodsCost.toLocaleString()} {form.currency}</div></div>
            <div><div className="text-xs text-slate-500">Internal Landed Cost</div><div className="font-semibold">{calc.landed.toLocaleString()} {form.currency}</div></div>
            <div><div className="text-xs text-slate-500">Prodajna EX VAT</div><div className="font-bold text-emerald-700">{calc.subtotal.toLocaleString()} {form.currency}</div></div>
            <div><div className="text-xs text-slate-500">Ukupno INC VAT</div><div className="font-bold">{calc.total.toLocaleString()} {form.currency}</div></div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.factory_scrub_verified} onChange={(e) => setForm({ ...form, factory_scrub_verified: e.target.checked })} />
              Factory Scrub Verified (Firewall aktivan)
            </label>
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj Annectit ponudu</button>
          </div>
        </form>
      )}

      {previewOffer && (
        <div className="bg-white p-8 rounded-xl border-2 border-slate-900 space-y-6">
          <div className="flex justify-between items-start border-b pb-4">
            <div>
              <div className="text-2xl font-bold tracking-wide">annectit®</div>
              <div className="text-xs text-slate-600">Annectit Development FZCO · Dubai, UAE · office@annectit.com</div>
            </div>
            <div className="text-right text-sm">
              <div className="font-bold">COMMERCIAL OFFER: {previewOffer.offer_code} (v{previewOffer.version_no || 1})</div>
              <div>Incoterms: {previewOffer.incoterms} · Valid until: {previewOffer.valid_until || '14 days'}</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm bg-slate-50 p-4 rounded-lg">
            <div><span className="text-slate-500">Subtotal EX VAT:</span> <strong>{Number(previewOffer.subtotal_ex_vat || 0).toLocaleString()} {previewOffer.currency}</strong></div>
            <div><span className="text-slate-500">VAT ({previewOffer.vat_rate_pct || 0}%):</span> <strong>{Number(previewOffer.vat_amount || 0).toLocaleString()} {previewOffer.currency}</strong></div>
            <div><span className="text-slate-500">Total INC VAT:</span> <strong>{Number(previewOffer.total_inc_vat || 0).toLocaleString()} {previewOffer.currency}</strong></div>
          </div>
          <div className="flex gap-2 justify-end print:hidden">
            <button onClick={() => window.print()} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm">Štampaj / Sačuvaj PDF</button>
            <button onClick={() => exportCsv(previewOffer)} className="px-4 py-2 rounded-lg border text-sm">Izvezi Excel (CSV)</button>
            <button onClick={() => setPreviewOffer(null)} className="px-4 py-2 rounded-lg border text-sm">Zatvori</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kod / Ver.</th>
              <th className="px-4 py-3">Landed Cost</th>
              <th className="px-4 py-3">EX VAT</th>
              <th className="px-4 py-3">INC VAT</th>
              <th className="px-4 py-3">Marža</th>
              <th className="px-4 py-3">Akcije</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {offers.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Nema ponuda klijentima.</td></tr>
            ) : offers.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{o.offer_code} (v{o.version_no || 1})</td>
                <td className="px-4 py-3">{o.internal_landed_cost ? `${Number(o.internal_landed_cost).toLocaleString()} ${o.currency || ''}` : '-'}</td>
                <td className="px-4 py-3 font-semibold">{o.subtotal_ex_vat ? `${Number(o.subtotal_ex_vat).toLocaleString()} ${o.currency || ''}` : '-'}</td>
                <td className="px-4 py-3">{o.total_inc_vat ? `${Number(o.total_inc_vat).toLocaleString()} ${o.currency || ''}` : '-'}</td>
                <td className="px-4 py-3">{o.margin_pct ? `${o.margin_pct}%` : '-'}</td>
                <td className="px-4 py-3 space-x-2">
                  <button onClick={() => setPreviewOffer(o)} className="text-emerald-700 underline text-xs">PDF Pregled</button>
                  <button onClick={() => exportCsv(o)} className="text-slate-700 underline text-xs">Excel CSV</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
