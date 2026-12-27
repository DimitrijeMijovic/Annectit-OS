'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';
import { UNITS } from '@/lib/options';

interface ProjectOpt {
  id: string;
  project_code: string;
  project_name: string;
}

interface BoqItem {
  id: string;
  project_id: string | null;
  annectit_item_code: string;
  client_ref_code: string | null;
  product_group: string | null;
  sourcing_zone: string | null;
  rag_status: string | null;
  unit: string | null;
  boq_qty: number | null;
  waste_pct: number | null;
  order_qty: number | null;
  required_certs: string | null;
  hs_code: string | null;
  client_confirmed: boolean | null;
  description: string | null;
  tech_spec: string | null;
  audit_blockers: string | null;
  boq_errors: string | null;
  pm_ve_notes: string | null;
}

const emptyForm = {
  project_id: '',
  annectit_item_code: '',
  client_ref_code: '',
  product_group: '',
  sourcing_zone: 'CHINA',
  rag_status: 'AMBER',
  unit: 'm2',
  boq_qty: '',
  waste_pct: '5',
  required_certs: 'CE, EN',
  hs_code: '',
  client_confirmed: false,
  description: '',
  tech_spec: '',
  audit_blockers: '',
  boq_errors: '',
  pm_ve_notes: '',
};

export default function BoqPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [items, setItems] = useState<BoqItem[]>([]);
  const [showForm, setShowForm] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  async function loadData() {
    const [{ data: pData }, { data: bData }] = await Promise.all([
      supabase.from('projects').select('id, project_code, project_name').order('created_at', { ascending: false }),
      supabase.from('boq_items').select('*').order('created_at', { ascending: false }),
    ]);
    setProjects(pData || []);
    setItems(bData || []);
  }

  useEffect(() => { loadData(); }, []);
  function startEdit(it: BoqItem) {
    setEditingId(it.id);
    setShowForm(true);
    setForm({
      project_id: it.project_id || "", annectit_item_code: it.annectit_item_code || "", client_ref_code: it.client_ref_code || "",
      product_group: it.product_group || "", sourcing_zone: it.sourcing_zone || "CHINA", rag_status: it.rag_status || "AMBER",
      unit: it.unit || "m2", boq_qty: it.boq_qty != null ? String(it.boq_qty) : "", waste_pct: it.waste_pct != null ? String(it.waste_pct) : "5",
      required_certs: it.required_certs || "", hs_code: it.hs_code || "", client_confirmed: Boolean(it.client_confirmed),
      description: it.description || "", tech_spec: it.tech_spec || "", audit_blockers: it.audit_blockers || "",
      boq_errors: it.boq_errors || "", pm_ve_notes: it.pm_ve_notes || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function handleDeleteRow(id: string) { if (!window.confirm(tx("Obrisati zapis?", "Delete record?"))) return; await supabase.from("boq_items").delete().eq("id", id); loadData(); }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const qty = Number(form.boq_qty || 0);
    const waste = Number(form.waste_pct || 0);
    const orderQty = Number((qty * (1 + waste / 100)).toFixed(2));

    const payload = {
      project_id: form.project_id || null,
      annectit_item_code: form.annectit_item_code.trim(),
      client_ref_code: form.client_ref_code.trim() || null,
      product_group: form.product_group.trim() || null,
      sourcing_zone: form.sourcing_zone,
      rag_status: form.rag_status,
      unit: form.unit.trim() || 'pcs',
      boq_qty: qty,
      waste_pct: waste,
      order_qty: orderQty,
      required_certs: form.required_certs.trim() || null,
      hs_code: form.hs_code.trim() || null,
      client_confirmed: form.client_confirmed,
      description: form.description.trim() || null,
      tech_spec: form.tech_spec.trim() || null,
      audit_blockers: form.audit_blockers.trim() || null,
      boq_errors: form.boq_errors.trim() || null,
      pm_ve_notes: form.pm_ve_notes.trim() || null,
    };
    const { error } = editingId ? await supabase.from('boq_items').update(payload).eq('id', editingId) : await supabase.from('boq_items').insert(payload);

    if (error) {
      setStatus(`${tx('Greška', 'Error')}: ${error.message}`);
      return;
    }
    setStatus(tx('BOQ stavka uspješno sačuvana.', 'BOQ item saved successfully.'));
    setEditingId(null);
    setForm(emptyForm);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{tx('BOQ & Tehnički Audit', 'BOQ & Technical Audit')}</h1>
          <p className="text-sm text-slate-500">{tx('Predmjer, RAG statusi, blokeri i VE predlozi', 'Bill of Quantities, RAG statuses, blockers, and VE proposals')}</p>
        </div>
        <button type="button" onClick={() => setShowForm((s) => !s)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? tx('Zatvori formu', 'Close Form') : tx('+ Nova BOQ stavka', '+ New BOQ Item')}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Projekat', 'Project')}</label>
              <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="">{tx('-- Izaberi projekat --', '-- Select Project --')}</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Annectit šifra stavke', 'Annectit Item Code')}</label>
              <input required value={form.annectit_item_code} onChange={(e) => setForm({ ...form, annectit_item_code: e.target.value })} placeholder="ANN-BOQ-001" className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Klijent referentna šifra', 'Client Ref. Code')}</label>
              <input value={form.client_ref_code} onChange={(e) => setForm({ ...form, client_ref_code: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Grupa proizvoda', 'Product Group')}</label>
              <input value={form.product_group} onChange={(e) => setForm({ ...form, product_group: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Zona nabavke', 'Sourcing Zone')}</label>
              <select value={form.sourcing_zone} onChange={(e) => setForm({ ...form, sourcing_zone: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="CHINA">CHINA</option>
                <option value="EUROPE">EUROPE</option>
                <option value="LOCAL">LOCAL</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('RAG status', 'RAG Status')}</label>
              <select value={form.rag_status} onChange={(e) => setForm({ ...form, rag_status: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="GREEN">GREEN</option>
                <option value="AMBER">AMBER</option>
                <option value="RED">RED</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Jedinica mjere', 'Unit of Measure')}</label>
              <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">{UNITS.map((u) => <option key={u} value={u}>{u}</option>)}</select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('BOQ količina (iz predmjera)', 'BOQ Quantity')}</label>
              <input type="number" step="0.01" value={form.boq_qty} onChange={(e) => setForm({ ...form, boq_qty: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Otpad / Rezerva (%)', 'Waste / Buffer (%)')}</label>
              <input type="number" step="0.1" value={form.waste_pct} onChange={(e) => setForm({ ...form, waste_pct: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Obavezni sertifikati', 'Required Certificates')}</label>
              <input value={form.required_certs} onChange={(e) => setForm({ ...form, required_certs: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Carinska tarifa (HS Code)', 'Customs HS Code')}</label>
              <input value={form.hs_code} onChange={(e) => setForm({ ...form, hs_code: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="flex flex-col justify-end">
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Potvrda klijenta', 'Client Approval')}</label>
              <label className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.client_confirmed} onChange={(e) => setForm({ ...form, client_confirmed: e.target.checked })} />
                <span>{tx('Klijent potvrdio', 'Client Confirmed')}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Opis stavke', 'Item Description')}</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tehnička specifikacija', 'Technical Specification')}</label>
            <textarea rows={3} value={form.tech_spec} onChange={(e) => setForm({ ...form, tech_spec: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Audit blokeri', 'Audit Blockers')}</label>
              <input value={form.audit_blockers} onChange={(e) => setForm({ ...form, audit_blockers: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Greške u predmjeru', 'BOQ Discrepancies / Errors')}</label>
              <input value={form.boq_errors} onChange={(e) => setForm({ ...form, boq_errors: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('PM / VE predlozi', 'PM / Value Engineering Notes')}</label>
              <input value={form.pm_ve_notes} onChange={(e) => setForm({ ...form, pm_ve_notes: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{editingId ? tx('Sačuvaj izmjene', 'Save Changes') : tx('Sačuvaj stavku', 'Save Item')}</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Kod', 'Code')}</th>
              <th className="px-4 py-3">{tx('Grupa / Opis', 'Group / Description')}</th>
              <th className="px-4 py-3">{tx('Zona', 'Zone')}</th>
              <th className="px-4 py-3">{tx('Količina (Order)', 'Order Qty')}</th>
              <th className="px-4 py-3">RAG</th>
              <th className="px-4 py-3">{tx('Blokeri', 'Blockers')}</th><th className="px-4 py-3 text-right">{tx('Akcija', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">{tx('Nema BOQ stavki.', 'No BOQ items.')}</td></tr>
            ) : items.map((it) => (
              <tr key={it.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-semibold">{it.annectit_item_code}</td>
                <td className="px-4 py-3"><div className="font-medium">{it.product_group || '-'}</div><div className="text-xs text-slate-500">{it.description || '-'}</div></td>
                <td className="px-4 py-3">{it.sourcing_zone || '-'}</td>
                <td className="px-4 py-3">{it.order_qty ?? it.boq_qty ?? '-'} {it.unit || ''}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-bold ${it.rag_status === 'RED' ? 'bg-red-100 text-red-700' : it.rag_status === 'GREEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {it.rag_status || 'AMBER'}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-red-600">{it.audit_blockers || '-'}</td><td className="px-4 py-3 text-right space-x-2"><button type="button" onClick={() => startEdit(it)} className="px-2 py-1 rounded border text-xs font-medium">{tx('Izmijeni', 'Edit')}</button><button type="button" onClick={() => handleDeleteRow(it.id)} className="px-2 py-1 rounded border border-red-200 text-red-600 text-xs font-medium">{tx('Obriši', 'Delete')}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
