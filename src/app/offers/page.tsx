'use client';

import { useEffect, useMemo, useState, ChangeEvent, FormEvent } from 'react';
import * as XLSX from 'xlsx';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';
import { CURRENCIES_TOP10, INCOTERMS_2020 } from '@/lib/options';

interface OfferItem {
  id: string;
  annectitCode: string;
  description: string;
  unit: string;
  qty: number;
  factoryUnitPrice: number;
  cbm: number;
}

interface ClientOffer {
  id: string;
  offer_code: string;
  incoterms: string | null;
  currency: string | null;
  internal_landed_cost: number | null;
  margin_pct: number | null;
  subtotal_ex_vat: number | null;
  vat_rate_pct: number | null;
  vat_amount: number | null;
  total_inc_vat: number | null;
  valid_until: string | null;
}

interface ProjectOpt {
  id: string;
  project_code: string;
  project_name: string;
  currency: string | null;
  incoterms: string | null;
}

function parseNum(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.,-]/g, '').replace(/,/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export default function UnifiedOffersPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [tab, setTab] = useState<'MANUAL' | 'EXCEL' | 'PDF'>('EXCEL');
  const [offers, setOffers] = useState<ClientOffer[]>([]);
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [items, setItems] = useState<OfferItem[]>([]);
  const [status, setStatus] = useState('');
  const [loadingPdf, setLoadingPdf] = useState(false);

  const [form, setForm] = useState({
    offer_code: 'AUTO',
    project_id: '',
    incoterms: 'DDP',
    currency: 'EUR',
    valid_until: '',
    fx_rate: '0.92',
    fx_buffer_pct: '3',
    freight_cost: '0',
    customs_cost: '0',
    qc_cost: '0',
    opex_pct: '5',
    margin_pct: '20',
    vat_rate_pct: '20',
    include_in_budget: true,
  });

  async function loadBase() {
    const [{ data: oData }, { data: pData }] = await Promise.all([
      supabase.from('client_offers').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name, currency, incoterms').order('created_at', { ascending: false }),
    ]);
    setOffers(oData || []);
    setProjects(pData || []);
  }

  useEffect(() => { loadBase(); }, []);

  async function loadFromProject(projectId: string) {
    if (!projectId) return;
    setStatus(tx('Učitavanje BOQ stavki i najnižih fabričkih cijena...', 'Loading BOQ items and lowest factory prices...'));
    const [{ data: bData }, { data: qData }] = await Promise.all([
      supabase.from('boq_items').select('id, annectit_item_code, description, unit, order_qty').eq('project_id', projectId),
      supabase.from('rfq_quotes').select('boq_item_id, factory_unit_price'),
    ]);
    const loaded: OfferItem[] = (bData || []).map((b, i) => {
      const prices = (qData || []).filter((q) => q.boq_item_id === b.id && q.factory_unit_price).map((q) => Number(q.factory_unit_price));
      return {
        id: crypto.randomUUID(),
        annectitCode: b.annectit_item_code || `ANN-${String(i + 1).padStart(3, '0')}`,
        description: b.description || '',
        unit: b.unit || 'pcs',
        qty: Number(b.order_qty || 1),
        factoryUnitPrice: prices.length ? Math.min(...prices) : 0,
        cbm: 0,
      };
    });
    setItems(loaded);
    setStatus(tx(`Učitano ${loaded.length} stavki iz projekta.`, `Loaded ${loaded.length} items from project.`));
  }

  function handleExcelUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target?.result as ArrayBuffer), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
        let hIdx = 0;
        for (let i = 0; i < Math.min(25, rows.length); i++) {
          const line = rows[i].map((c) => String(c).toLowerCase()).join(' ');
          if ((line.includes('desc') || line.includes('product') || line.includes('item') || line.includes('opis')) && (line.includes('price') || line.includes('qty') || line.includes('fob') || line.includes('cijena'))) {
            hIdx = i;
            break;
          }
        }
        const headers = rows[hIdx].map((c) => String(c).toLowerCase());
        const findCol = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));
        const cDesc = findCol(['description', 'product', 'item name', 'name', 'spec', 'opis', 'naziv']);
        const cQty = findCol(['qty', 'quantity', 'kol', 'pcs']);
        const cPrice = findCol(['unit price', 'fob', 'exw', 'price', 'cijena', 'usd', 'rmb']);
        const cUnit = findCol(['unit', 'uom', 'jed']);
        const cCbm = findCol(['cbm', 'volume', 'm3']);

        const parsed: OfferItem[] = [];
        for (let i = hIdx + 1; i < rows.length; i++) {
          const r = rows[i];
          const desc = String(r[cDesc >= 0 ? cDesc : 0] || '').trim();
          const low = desc.toLowerCase();
          if (!desc || low.includes('total') || low.includes('subtotal') || low.includes('bank') || low.includes('deposit')) continue;
          const price = parseNum(r[cPrice >= 0 ? cPrice : 2]);
          const qty = parseNum(r[cQty >= 0 ? cQty : 1]);
          if (price <= 0 && qty <= 0) continue;
          parsed.push({
            id: crypto.randomUUID(),
            annectitCode: `ANN-${String(parsed.length + 1).padStart(3, '0')}`,
            description: desc,
            unit: cUnit >= 0 && r[cUnit] ? String(r[cUnit]).trim() : 'pcs',
            qty: qty > 0 ? qty : 1,
            factoryUnitPrice: price,
            cbm: cCbm >= 0 ? parseNum(r[cCbm]) : 0,
          });
        }
        setItems(parsed);
        setStatus(tx(`Excel učitan (red ${hIdx + 1}): ${parsed.length} stavki. Firewall aktivan.`, `Excel loaded (row ${hIdx + 1}): ${parsed.length} items. Firewall active.`));
      } catch (err) {
        setStatus(tx(`Greška Excel: ${String(err)}`, `Excel error: ${String(err)}`));
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function handlePdfUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingPdf(true);
    setStatus(tx('AI analiza PDF ponude i uklanjanje podataka fabrike...', 'AI analyzing PDF quote and scrubbing factory data...'));
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/offers/parse-pdf', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PDF error');
      const parsed: OfferItem[] = (data.items || []).map((it: Record<string, unknown>, idx: number) => ({
        id: crypto.randomUUID(),
        annectitCode: `ANN-${String(idx + 1).padStart(3, '0')}`,
        description: String(it.description || `Item ${idx + 1}`),
        unit: String(it.unit || 'pcs'),
        qty: parseNum(it.qty) || 1,
        factoryUnitPrice: parseNum(it.factoryUnitPrice),
        cbm: parseNum(it.cbm),
      }));
      setItems(parsed);
      setStatus(tx(`PDF obrađen: ${parsed.length} stavki. Podaci fabrike uklonjeni.`, `PDF parsed: ${parsed.length} items. Factory data scrubbed.`));
    } catch (err) {
      setStatus(tx(`Greška PDF: ${String(err)}`, `PDF error: ${String(err)}`));
    } finally {
      setLoadingPdf(false);
    }
  }

  const calc = useMemo(() => {
    const fx = Number(form.fx_rate || 1);
    const fxBuf = Number(form.fx_buffer_pct || 0);
    const extra = Number(form.freight_cost || 0) + Number(form.customs_cost || 0) + Number(form.qc_cost || 0);
    const markup = 1 + (Number(form.opex_pct || 0) + Number(form.margin_pct || 0)) / 100;
    const baseLines = items.map((it) => {
      const effUnit = it.factoryUnitPrice * fx * (1 + fxBuf / 100);
      return { ...it, effUnit, baseTotal: effUnit * it.qty };
    });
    const goodsCost = baseLines.reduce((s, x) => s + x.baseTotal, 0);
    const landedCost = Number((goodsCost + extra).toFixed(2));
    const factor = goodsCost > 0 ? (landedCost / goodsCost) * markup : markup;
    const lines = baseLines.map((x) => {
      const sellUnit = Number((x.effUnit * factor).toFixed(2));
      return { ...x, sellUnit, sellTotal: Number((sellUnit * x.qty).toFixed(2)) };
    });
    const subtotal = Number(lines.reduce((s, x) => s + x.sellTotal, 0).toFixed(2));
    const vatAmt = Number(((subtotal * Number(form.vat_rate_pct || 0)) / 100).toFixed(2));
    return {
      lines,
      goodsCost,
      landedCost,
      subtotal,
      vatAmt,
      total: Number((subtotal + vatAmt).toFixed(2)),
      totalCbm: Number(items.reduce((s, x) => s + x.cbm, 0).toFixed(2)),
    };
  }, [items, form]);

  function addEmptyRow() {
    setItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), annectitCode: `ANN-${String(prev.length + 1).padStart(3, '0')}`, description: '', unit: 'pcs', qty: 1, factoryUnitPrice: 0, cbm: 0 },
    ]);
  }

  function updateRow(id: string, field: keyof OfferItem, value: string | number) {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }

  function removeRow(id: string) {
    setItems((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleSaveOffer(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) { setStatus(tx('Dodajte bar jednu stavku.', 'Add at least one item.')); return; }
    setStatus(tx('Čuvanje Annectit ponude...', 'Saving Annectit offer...'));
    const { error } = await supabase.from('client_offers').insert({
      offer_code: form.offer_code.trim(),
      project_id: form.project_id || null,
      version_no: 1,
      incoterms: form.incoterms,
      currency: form.currency,
      internal_landed_cost: calc.landedCost,
      opex_pct: Number(form.opex_pct || 0),
      margin_pct: Number(form.margin_pct || 0),
      subtotal_ex_vat: calc.subtotal,
      vat_rate_pct: Number(form.vat_rate_pct || 0),
      vat_amount: calc.vatAmt,
      total_inc_vat: calc.total,
      valid_until: form.valid_until || null,
      delivery_buffer_days: 14,
      factory_scrub_verified: true,
      items_json: items,
      include_in_budget: form.include_in_budget,
      status: 'DRAFT',
    });
    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setStatus(tx('Annectit ponuda sačuvana u bazu.', 'Annectit offer saved to database.'));
    loadBase();
  }

  function exportCleanExcel() {
    const aoa: (string | number)[][] = [
      [tx('ANNECTIT DEVELOPMENT FZCO · DUBAI, UAE · KOMERCIJALNA PONUDA', 'ANNECTIT DEVELOPMENT FZCO · DUBAI, UAE · COMMERCIAL OFFER')],
      [tx('Šifra ponude:', 'Offer Code:'), form.offer_code, 'Incoterms:', form.incoterms, tx('Valuta:', 'Currency:'), form.currency],
      [tx('Važi do:', 'Valid Until:'), form.valid_until || tx('14 dana', '14 days'), 'Email:', 'office@annectit.com'],
      [],
      [tx('Annectit Šifra', 'Annectit Code'), tx('Opis', 'Description'), tx('Kol.', 'Qty'), tx('Jed.', 'Unit'), `${tx('Jed. cijena', 'Unit Price')} (${form.currency})`, `${tx('Ukupno bez PDV', 'Total EX VAT')} (${form.currency})`],
      ...calc.lines.map((l) => [l.annectitCode, l.description, l.qty, l.unit, l.sellUnit, l.sellTotal]),
      [],
      ['', '', '', '', tx('Ukupno bez PDV', 'Subtotal EX VAT'), calc.subtotal],
      ['', '', '', '', `${tx('PDV', 'VAT')} (${form.vat_rate_pct}%)`, calc.vatAmt],
      ['', '', '', '', tx('UKUPNO SA PDV', 'TOTAL INC VAT'), calc.total],
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'Annectit Offer');
    XLSX.writeFile(wb, `${form.offer_code}_Annectit_Offer_${lang.toUpperCase()}.xlsx`);
  }

  
  async function loadProjectBoq() {
    if (!form.project_id) {
      setStatus(tx("Prvo izaberite projekat iz padajućeg menija.", "Please select a project from the dropdown first."));
      return;
    }
    const { data, error } = await supabase.from("boq_items").select("*").eq("project_id", form.project_id).order("created_at", { ascending: true });
    if (error) { setStatus(`${tx("Greška", "Error")}: ${error.message}`); return; }
    if (!data || data.length === 0) {
      setStatus(tx("Izabrani projekat nema unesenih BOQ stavki.", "Selected project has no BOQ items."));
      return;
    }
    const mapped = data.map((b: any) => ({
      code: b.annectit_item_code || "",
      description: b.description || "",
      qty: Number(b.order_qty || b.boq_qty || 1),
      unit: b.unit || "kom",
      factory_price: 0,
      cbm: 0,
    }));
    setItems((prev: any[]) => [...prev, ...mapped]);
    setStatus(tx(`Učitano ${mapped.length} stavki iz BOQ-a projekta.`, `Loaded ${mapped.length} items from project BOQ.`));
  }

  function addManualOfferRow() {
    setItems((prev: any[]) => [...prev, { code: "", description: "", qty: 1, unit: "kom", factory_price: 0, cbm: 0 }]);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold">{tx('Ponude Klijentima (Ručno · Excel · PDF)', 'Client Offers (Manual · Excel · PDF)')}</h1>
          <p className="text-sm text-slate-500">{tx('Jedinstveni generator Annectit ponuda sa Firewall zaštitom', 'Unified Annectit offer generator with Factory Firewall protection')}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCleanExcel} disabled={items.length === 0} className="px-4 py-2 rounded-lg border bg-white text-sm font-medium disabled:opacity-40">{tx('Preuzmi Excel (.xlsx)', 'Export Excel (.xlsx)')}</button>
          <button type="button" onClick={() => window.print()} disabled={items.length === 0} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-40">{tx('Štampaj / PDF', 'Print / PDF')}</button>
        </div>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm print:hidden">{status}</div>}

      <form onSubmit={handleSaveOffer} className="bg-white p-5 rounded-xl border border-slate-200 space-y-5 print:hidden">
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b">
          <button type="button" onClick={addManualOfferRow} className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
            {tx("+ Dodaj stavku ručno", "+ Add Item Manually")}
          </button>
          <button type="button" onClick={loadProjectBoq} disabled={!form.project_id} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium disabled:opacity-40">
            {tx("+ Učitaj iz BOQ-a projekta", "+ Load from Project BOQ")}
          </button>
          <label className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium cursor-pointer">
            {tx("+ Uvezi fabrički Excel (.xlsx / .csv)", "+ Import Factory Excel (.xlsx / .csv)")}
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelUpload} className="hidden" />
          </label>
          <label className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium cursor-pointer">
            {loadingPdf ? tx("Obrada PDF-a...", "Parsing PDF...") : tx("+ Uvezi fabrički PDF (AI)", "+ Import Factory PDF (AI)")}
            <input type="file" accept=".pdf" onChange={handlePdfUpload} disabled={loadingPdf} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Šifra ponude', 'Offer Code')}</label><input readOnly value={form.offer_code === 'AUTO' ? `OFF-${new Date().getFullYear()}-AUTO` : form.offer_code} className="w-full border rounded-lg px-3 py-2 text-sm bg-slate-50 font-mono text-slate-600" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Projekat', 'Project')}</label><select value={form.project_id} onChange={(e) => { const p = projects.find((x) => x.id === e.target.value); setForm({ ...form, project_id: e.target.value, currency: p?.currency || form.currency, incoterms: p?.incoterms || form.incoterms }); }} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">{tx('-- Opciono --', '-- Optional --')}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}</select></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Valuta ponude', 'Offer Currency')}</label><select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">{CURRENCIES_TOP10.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Važi do', 'Valid Until')}</label><input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('FX kurs (USD → EUR)', 'FX Rate (USD → EUR)')}</label><input type="number" step="0.0001" value={form.fx_rate} onChange={(e) => setForm({ ...form, fx_rate: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('FX Buffer (%)', 'FX Buffer (%)')}</label><input type="number" step="0.1" value={form.fx_buffer_pct} onChange={(e) => setForm({ ...form, fx_buffer_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Transport / Freight', 'Freight Cost')} ({form.currency})</label><input type="number" step="0.01" value={form.freight_cost} onChange={(e) => setForm({ ...form, freight_cost: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Carina i špedicija', 'Customs & Brokerage')} ({form.currency})</label><input type="number" step="0.01" value={form.customs_cost} onChange={(e) => setForm({ ...form, customs_cost: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('QC / SGS inspekcija', 'QC / SGS Inspection')} ({form.currency})</label><input type="number" step="0.01" value={form.qc_cost} onChange={(e) => setForm({ ...form, qc_cost: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">OPEX (%)</label><input type="number" step="0.1" value={form.opex_pct} onChange={(e) => setForm({ ...form, opex_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Annectit marža (%)', 'Annectit Margin (%)')}</label><input type="number" step="0.1" value={form.margin_pct} onChange={(e) => setForm({ ...form, margin_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('PDV / VAT (%)', 'VAT (%)')}</label><input type="number" step="0.1" value={form.vat_rate_pct} onChange={(e) => setForm({ ...form, vat_rate_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
        </div>

        {items.length > 0 && (
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                <tr><th className="p-2">{tx('Šifra', 'Code')}</th><th className="p-2">{tx('Opis (bez fabrike)', 'Description (Firewall Clean)')}</th><th className="p-2 w-20">{tx('Kol.', 'Qty')}</th><th className="p-2 w-16">{tx('Jed.', 'Unit')}</th><th className="p-2 w-28">{tx('Fab. cijena', 'Factory Price')}</th><th className="p-2 w-20">CBM</th><th className="p-2 w-8"></th></tr>
              </thead>
              <tbody className="divide-y">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="p-1.5 font-mono">{it.annectitCode}</td>
                    <td className="p-1.5"><input value={it.description} onChange={(e) => updateRow(it.id, 'description', e.target.value)} className="w-full border rounded px-2 py-1" /></td>
                    <td className="p-1.5"><input type="number" value={it.qty} onChange={(e) => updateRow(it.id, 'qty', Number(e.target.value))} className="w-full border rounded px-2 py-1" /></td>
                    <td className="p-1.5"><input value={it.unit} onChange={(e) => updateRow(it.id, 'unit', e.target.value)} className="w-full border rounded px-2 py-1" /></td>
                    <td className="p-1.5"><input type="number" step="0.01" value={it.factoryUnitPrice} onChange={(e) => updateRow(it.id, 'factoryUnitPrice', Number(e.target.value))} className="w-full border rounded px-2 py-1" /></td>
                    <td className="p-1.5"><input type="number" step="0.01" value={it.cbm} onChange={(e) => updateRow(it.id, 'cbm', Number(e.target.value))} className="w-full border rounded px-2 py-1" /></td>
                    <td className="p-1.5 text-center"><button type="button" onClick={() => removeRow(it.id)} className="text-red-600 font-bold">×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4 rounded-lg bg-slate-50 border text-sm">
          <div><div className="text-xs text-slate-500">{tx('Fabrika (FX+Buf)', 'Factory (FX+Buf)')}</div><div className="font-semibold">{calc.goodsCost.toLocaleString()} {form.currency}</div></div>
          <div><div className="text-xs text-slate-500">Landed Cost</div><div className="font-semibold">{calc.landedCost.toLocaleString()} {form.currency}</div></div>
          <div><div className="text-xs text-slate-500">{tx('Ukupno CBM', 'Total CBM')}</div><div className="font-semibold">{calc.totalCbm} m³</div></div>
          <div><div className="text-xs text-slate-500">{tx('Annectit bez PDV', 'Annectit EX VAT')}</div><div className="font-bold text-emerald-700">{calc.subtotal.toLocaleString()} {form.currency}</div></div>
          <div><div className="text-xs text-slate-500">{tx('Annectit sa PDV', 'Annectit INC VAT')}</div><div className="font-bold">{calc.total.toLocaleString()} {form.currency}</div></div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.include_in_budget} onChange={(e) => setForm({ ...form, include_in_budget: e.target.checked })} />
            <span>{tx("Uključi ovu ponudu u budžet projekta", "Include this offer in project budget")}</span>
          </label>
          <button type="submit" disabled={items.length === 0} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium disabled:opacity-40">{tx('Sačuvaj Annectit ponudu', 'Save Annectit Offer')}</button>
        </div>
      </form>

      {calc.lines.length > 0 && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <div className="flex justify-between items-start border-b pb-4">
            <div><div className="text-2xl font-bold">annectit®</div><div className="text-xs text-slate-600">Annectit Development FZCO · Dubai, UAE · office@annectit.com</div></div>
            <div className="text-right text-sm"><div className="font-bold">{tx('KOMERCIJALNA PONUDA', 'COMMERCIAL OFFER')}: {form.offer_code}</div><div>Incoterms: {form.incoterms} · {tx('Valuta', 'Currency')}: {form.currency} · {tx('Važi', 'Valid')}: {form.valid_until || tx('14 dana', '14 days')}</div></div>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
              <tr><th className="px-3 py-2">{tx('Šifra', 'Code')}</th><th className="px-3 py-2">{tx('Opis', 'Description')}</th><th className="px-3 py-2 text-right">{tx('Kol.', 'Qty')}</th><th className="px-3 py-2">{tx('Jed.', 'Unit')}</th><th className="px-3 py-2 text-right">{tx('Jed. cijena', 'Unit Price')}</th><th className="px-3 py-2 text-right">{tx('Ukupno bez PDV', 'Total EX VAT')}</th></tr>
            </thead>
            <tbody className="divide-y">
              {calc.lines.map((l) => (
                <tr key={l.id}><td className="px-3 py-2 font-medium">{l.annectitCode}</td><td className="px-3 py-2">{l.description}</td><td className="px-3 py-2 text-right">{l.qty}</td><td className="px-3 py-2">{l.unit}</td><td className="px-3 py-2 text-right">{l.sellUnit.toLocaleString()}</td><td className="px-3 py-2 text-right font-medium">{l.sellTotal.toLocaleString()}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end pt-3 border-t text-sm">
            <div className="w-64 space-y-1">
              <div className="flex justify-between"><span>{tx('Ukupno bez PDV', 'Subtotal EX VAT')}:</span><strong>{calc.subtotal.toLocaleString()} {form.currency}</strong></div>
              <div className="flex justify-between"><span>{tx('PDV', 'VAT')} ({form.vat_rate_pct}%):</span><strong>{calc.vatAmt.toLocaleString()} {form.currency}</strong></div>
              <div className="flex justify-between text-base border-t pt-1"><span>{tx('Ukupno sa PDV', 'Total INC VAT')}:</span><strong>{calc.total.toLocaleString()} {form.currency}</strong></div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:hidden">
        <div className="p-4 border-b font-semibold text-sm">{tx('Arhiva sačuvanih ponuda', 'Saved Offers Archive')}</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="px-4 py-2">{tx('Šifra', 'Code')}</th><th className="px-4 py-2">Landed Cost</th><th className="px-4 py-2">{tx('Bez PDV', 'EX VAT')}</th><th className="px-4 py-2">{tx('Sa PDV', 'INC VAT')}</th><th className="px-4 py-2">{tx('Marža', 'Margin')}</th><th className="px-4 py-2 text-right">{tx('Akcija', 'Action')}</th></tr>
          </thead>
          <tbody className="divide-y">
            {offers.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-5 text-center text-slate-400">{tx('Nema sačuvanih ponuda.', 'No saved offers.')}</td></tr>
            ) : offers.map((o) => (
              <tr key={o.id}><td className="px-4 py-2 font-medium">{o.offer_code}</td><td className="px-4 py-2">{o.internal_landed_cost?.toLocaleString() ?? '-'} {o.currency || ''}</td><td className="px-4 py-2 font-semibold">{o.subtotal_ex_vat?.toLocaleString() ?? '-'} {o.currency || ''}</td><td className="px-4 py-2">{o.total_inc_vat?.toLocaleString() ?? '-'} {o.currency || ''}</td><td className="px-4 py-2">{o.margin_pct ? `${o.margin_pct}%` : '-'}</td><td className="px-4 py-2 text-right"><button type="button" onClick={() => { setItems(Array.isArray((o as any).items_json) ? (o as any).items_json : []); setForm((f) => ({ ...f, offer_code: o.offer_code, currency: o.currency || f.currency, incoterms: o.incoterms || f.incoterms, margin_pct: String(o.margin_pct ?? f.margin_pct) })); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="px-2.5 py-1 rounded border text-xs font-medium">{tx('Učitaj', 'Load')}</button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
