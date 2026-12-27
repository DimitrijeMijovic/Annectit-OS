'use client';

import { useEffect, useMemo, useState, ChangeEvent, FormEvent } from 'react';
import * as XLSX from 'xlsx';
import { createClient } from '@/lib/supabase/client';

interface ImportedItem {
  annectitCode: string;
  description: string;
  unit: string;
  qty: number;
  factoryUnitPrice: number;
  cbm: number;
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

function pickField(row: Record<string, unknown>, keys: string[]): unknown {
  const entries = Object.entries(row);
  for (const k of keys) {
    const found = entries.find(([col]) => col.toLowerCase().includes(k));
    if (found && found[1] !== undefined && found[1] !== '') return found[1];
  }
  return '';
}

export default function ExcelOfferImportPage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [items, setItems] = useState<ImportedItem[]>([]);
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    offer_code: 'OFF-2026-001',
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
  });

  useEffect(() => {
    supabase
      .from('projects')
      .select('id, project_code, project_name, currency, incoterms')
      .order('created_at', { ascending: false })
      .then(({ data }) => setProjects(data || []));
  }, []);

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setStatus('Učitavanje Excel fajla...');

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

        const parsed: ImportedItem[] = rows
          .map((row, idx) => {
            const desc = String(
              pickField(row, ['description', 'product', 'item name', 'name', 'spec', 'model', 'opis', 'naziv'])
            ).trim();
            const qty = parseNum(pickField(row, ['qty', 'quantity', 'kol', 'pcs', 'amount']));
            const price = parseNum(pickField(row, ['unit price', 'fob', 'exw', 'price', 'cijena', 'cena', 'usd', 'rmb']));
            const unit = String(pickField(row, ['unit', 'uom', 'jed']) || 'pcs').trim();
            const cbm = parseNum(pickField(row, ['cbm', 'volume', 'm3']));

            if (!desc && price <= 0) return null;
            return {
              annectitCode: `ANN-${String(idx + 1).padStart(3, '0')}`,
              description: desc || `Stavka ${idx + 1}`,
              unit,
              qty: qty > 0 ? qty : 1,
              factoryUnitPrice: price,
              cbm,
            };
          })
          .filter((x): x is ImportedItem => x !== null);

        setItems(parsed);
        setStatus(`Učitano ${parsed.length} stavki. Podaci o fabrici su uklonjeni (Firewall).`);
      } catch (err) {
        setStatus(`Greška pri čitanju fajla: ${String(err)}`);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  const calc = useMemo(() => {
    const fx = Number(form.fx_rate || 1);
    const fxBuf = Number(form.fx_buffer_pct || 0);
    const extra = Number(form.freight_cost || 0) + Number(form.customs_cost || 0) + Number(form.qc_cost || 0);
    const markup = 1 + (Number(form
git add src/app/offers/import/page.tsx && git commit -m "Add clear labels to all Excel offer import fields" && git push
cat << 'EOF' > src/app/offers/import/page.tsx
'use client';

import { useEffect, useMemo, useState, ChangeEvent, FormEvent } from 'react';
import * as XLSX from 'xlsx';
import { createClient } from '@/lib/supabase/client';

interface ImportedItem {
  annectitCode: string;
  description: string;
  unit: string;
  qty: number;
  factoryUnitPrice: number;
  cbm: number;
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

function pickField(row: Record<string, unknown>, keys: string[]): unknown {
  const entries = Object.entries(row);
  for (const k of keys) {
    const found = entries.find(([col]) => col.toLowerCase().includes(k));
    if (found && found[1] !== undefined && found[1] !== '') return found[1];
  }
  return '';
}

export default function ExcelOfferImportPage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [items, setItems] = useState<ImportedItem[]>([]);
  const [fileName, setFileName] = useState('');
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    offer_code: 'OFF-2026-001',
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
  });

  useEffect(() => {
    supabase
      .from('projects')
      .select('id, project_code, project_name, currency, incoterms')
      .order('created_at', { ascending: false })
      .then(({ data }) => setProjects(data || []));
  }, []);

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setStatus('Učitavanje Excel fajla...');

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

        const parsed: ImportedItem[] = rows
          .map((row, idx) => {
            const desc = String(
              pickField(row, ['description', 'product', 'item name', 'name', 'spec', 'model', 'opis', 'naziv'])
            ).trim();
            const qty = parseNum(pickField(row, ['qty', 'quantity', 'kol', 'pcs', 'amount']));
            const price = parseNum(pickField(row, ['unit price', 'fob', 'exw', 'price', 'cijena', 'cena', 'usd', 'rmb']));
            const unit = String(pickField(row, ['unit', 'uom', 'jed']) || 'pcs').trim();
            const cbm = parseNum(pickField(row, ['cbm', 'volume', 'm3']));

            if (!desc && price <= 0) return null;
            return {
              annectitCode: `ANN-${String(idx + 1).padStart(3, '0')}`,
              description: desc || `Stavka ${idx + 1}`,
              unit,
              qty: qty > 0 ? qty : 1,
              factoryUnitPrice: price,
              cbm,
            };
          })
          .filter((x): x is ImportedItem => x !== null);

        setItems(parsed);
        setStatus(`Učitano ${parsed.length} stavki. Podaci o fabrici su uklonjeni (Firewall).`);
      } catch (err) {
        setStatus(`Greška pri čitanju fajla: ${String(err)}`);
      }
    };
    reader.readAsArrayBuffer(file);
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
      const sellTotal = Number((sellUnit * x.qty).toFixed(2));
      return { ...x, sellUnit, sellTotal };
    });

    const subtotal = Number(lines.reduce((s, x) => s + x.sellTotal, 0).toFixed(2));
    const vatAmt = Number(((subtotal * Number(form.vat_rate_pct || 0)) / 100).toFixed(2));
    const total = Number((subtotal + vatAmt).toFixed(2));
    const totalCbm = Number(items.reduce((s, x) => s + x.cbm, 0).toFixed(2));

    return { lines, goodsCost, landedCost, subtotal, vatAmt, total, totalCbm };
  }, [items, form]);

  async function handleSaveOffer(e: FormEvent) {
    e.preventDefault();
    if (items.length === 0) {
      setStatus('Prvo učitajte Excel fajl sa stavkama.');
      return;
    }
    setStatus('Čuvanje Annectit ponude u bazu...');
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
      status: 'DRAFT',
    });
    if (error) {
      setStatus(`Greška pri čuvanju: ${error.message}`);
      return;
    }
    setStatus('Ponuda je sačuvana u Supabase (client_offers) i spremna za izvoz.');
  }

  function exportCleanExcel() {
    const aoa: (string | number)[][] = [
      ['ANECTIT DEVELOPMENT FZCO · DUBAI, UAE · COMMERCIAL OFFER'],
      ['Offer Code:', form.offer_code, 'Incoterms:', form.incoterms, 'Currency:', form.currency],
      ['Valid Until:', form.valid_until || '14 days', 'Email:', 'office@annectit.com'],
      [],
      ['Annectit Code', 'Description', 'Qty', 'Unit', `Unit Price (${form.currency})`, `Total EX VAT (${form.currency})`],
      ...calc.lines.map((l) => [l.annectitCode, l.description, l.qty, l.unit, l.sellUnit, l.sellTotal]),
      [],
      ['', '', '', '', 'Subtotal EX VAT', calc.subtotal],
      ['', '', '', '', `VAT (${form.vat_rate_pct}%)`, calc.vatAmt],
      ['', '', '', '', 'TOTAL INC VAT', calc.total],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Annectit Offer');
    XLSX.writeFile(wb, `${form.offer_code}_Annectit_Offer.xlsx`);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold">Excel Import (Kina) → Annectit Ponuda</h1>
          <p className="text-sm text-slate-500">Učitaj fabrički .xlsx/.csv, automatski ukloni podatke fabrike i generiši ponudu</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCleanExcel} disabled={items.length === 0} className="px-4 py-2 rounded-lg border bg-white text-sm font-medium disabled:opacity-40">
            Preuzmi Annectit Excel (.xlsx)
          </button>
          <button type="button" onClick={() => window.print()} disabled={items.length === 0} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-40">
            Štampaj / PDF
          </button>
        </div>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm print:hidden">{status}</div>}

      <form onSubmit={handleSaveOffer} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center gap-4 pb-3 border-b">
          <label className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium cursor-pointer">
            + Izaberi Excel ponudu (.xlsx / .csv)
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
          </label>
          <span className="text-xs text-slate-500">{fileName || 'Nije izabran fajl'}</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Šifra ponude</label>
            <input required value={form.offer_code} onChange={(e) => setForm({ ...form, offer_code: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Projekat</label>
            <select value={form.project_id} onChange={(e) => {
              const p = projects.find((x) => x.id === e.target.value);
              setForm({ ...form, project_id: e.target.value, currency: p?.currency || form.currency, incoterms: p?.incoterms || form.incoterms });
            }} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="">-- Opciono --</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Valuta ponude</label>
            <input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Važi do</label>
            <input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">FX kurs (npr. USD → EUR)</label>
            <input type="number" step="0.0001" value={form.fx_rate} onChange={(e) => setForm({ ...form, fx_rate: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">FX Buffer (%)</label>
            <input type="number" step="0.1" value={form.fx_buffer_pct} onChange={(e) => setForm({ ...form, fx_buffer_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Transport / Freight ({form.currency})</label>
            <input type="number" step="0.01" value={form.freight_cost} onChange={(e) => setForm({ ...form, freight_cost: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Carina i špedicija ({form.currency})</label>
            <input type="number" step="0.01" value={form.customs_cost} onChange={(e) => setForm({ ...form, customs_cost: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">QC / SGS inspekcija ({form.currency})</label>
            <input type="number" step="0.01" value={form.qc_cost} onChange={(e) => setForm({ ...form, qc_cost: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">OPEX (%)</label>
            <input type="number" step="0.1" value={form.opex_pct} onChange={(e) => setForm({ ...form, opex_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Annectit marža (%)</label>
            <input type="number" step="0.1" value={form.margin_pct} onChange={(e) => setForm({ ...form, margin_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">VAT / PDV (%)</label>
            <input type="number" step="0.1" value={form.vat_rate_pct} onChange={(e) => setForm({ ...form, vat_rate_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-4 rounded-lg bg-slate-50 border text-sm">
          <div><div className="text-xs text-slate-500">Fabrika (FX+Buf)</div><div className="font-semibold">{calc.goodsCost.toLocaleString()} {form.currency}</div></div>
          <div><div className="text-xs text-slate-500">Landed Cost</div><div className="font-semibold">{calc.landedCost.toLocaleString()} {form.currency}</div></div>
          <div><div className="text-xs text-slate-500">Ukupno CBM</div><div className="font-semibold">{calc.totalCbm} m³</div></div>
          <div><div className="text-xs text-slate-500">Annectit EX VAT</div><div className="font-bold text-emerald-700">{calc.subtotal.toLocaleString()} {form.currency}</div></div>
          <div><div className="text-xs text-slate-500">Annectit INC VAT</div><div className="font-bold">{calc.total.toLocaleString()} {form.currency}</div></div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={items.length === 0} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium disabled:opacity-40">
            Sačuvaj Annectit ponudu u bazu
          </button>
        </div>
      </form>

      {calc.lines.length > 0 && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
          <div className="flex justify-between items-start border-b pb-4">
            <div>
              <div className="text-2xl font-bold">annectit®</div>
              <div className="text-xs text-slate-600">Annectit Development FZCO · Dubai, UAE · office@annectit.com</div>
            </div>
            <div className="text-right text-sm">
              <div className="font-bold">COMMERCIAL OFFER: {form.offer_code}</div>
              <div>Incoterms: {form.incoterms} · Currency: {form.currency} · Valid: {form.valid_until || '14 days'}</div>
            </div>
          </div>

          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Code</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2 text-right">Unit Price</th>
                <th className="px-3 py-2 text-right">Total EX VAT</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {calc.lines.map((l) => (
                <tr key={l.annectitCode}>
                  <td className="px-3 py-2 font-medium">{l.annectitCode}</td>
                  <td className="px-3 py-2">{l.description}</td>
                  <td className="px-3 py-2 text-right">{l.qty}</td>
                  <td className="px-3 py-2">{l.unit}</td>
                  <td className="px-3 py-2 text-right">{l.sellUnit.toLocaleString()}</td>
                  <td className="px-3 py-2 text-right font-medium">{l.sellTotal.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end pt-3 border-t text-sm">
            <div className="w-64 space-y-1">
              <div className="flex justify-between"><span>Subtotal EX VAT:</span><strong>{calc.subtotal.toLocaleString()} {form.currency}</strong></div>
              <div className="flex justify-between"><span>VAT ({form.vat_rate_pct}%):</span><strong>{calc.vatAmt.toLocaleString()} {form.currency}</strong></div>
              <div className="flex justify-between text-base border-t pt-1"><span>Total INC VAT:</span><strong>{calc.total.toLocaleString()} {form.currency}</strong></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
