'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface BoqItem {
  id: string;
  project_id: string | null;
  annectit_item_code: string;
  client_ref_code: string | null;
  product_group: string | null;
  sourcing_zone: string | null;
  description: string | null;
  unit: string | null;
  boq_qty: number | null;
  order_qty: number | null;
  required_certs: string | null;
  audit_rag: string | null;
  audit_blockers: string | null;
  client_confirmed: boolean | null;
}

interface ProjectOpt {
  id: string;
  project_code: string;
  project_name: string;
}

export default function BoqPage() {
  const supabase = createClient();
  const [items, setItems] = useState<BoqItem[]>([]);
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    project_id: '',
    annectit_item_code: '',
    client_ref_code: '',
    product_group: '',
    sourcing_zone: 'CHINA',
    description: '',
    technical_spec: '',
    unit: 'm2',
    boq_qty: '',
    waste_pct: '5',
    order_qty: '',
    required_certs: 'CE, EN',
    hs_code: '',
    audit_rag: 'AMBER',
    audit_blockers: '',
    audit_errors: '',
    pm_ve_suggestions: '',
    client_confirmed: false,
  });

  async function loadData() {
    const [{ data: bData }, { data: pData }] = await Promise.all([
      supabase.from('boq_items').select('*').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, project_code, project_name').order('created_at', { ascending: false }),
    ]);
    setItems(bData || []);
    setProjects(pData || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje...');
    const boqQty = form.boq_qty ? Number(form.boq_qty) : null;
    const waste = form.waste_pct ? Number(form.waste_pct) : 0;
    const calcOrder = form.order_qty
      ? Number(form.order_qty)
      : boqQty !== null
      ? Number((boqQty * (1 + waste / 100)).toFixed(2))
      : null;

    const { error } = await supabase.from('boq_items').insert({
      project_id: form.project_id || null,
      annectit_item_code: form.annectit_item_code.trim(),
      client_ref_code: form.client_ref_code || null,
      product_group: form.product_group || null,
      sourcing_zone: form.sourcing_zone,
      description: form.description || null,
      technical_spec: form.technical_spec || null,
      unit: form.unit || null,
      boq_qty: boqQty,
      waste_pct: waste,
      order_qty: calcOrder,
      required_certs: form.required_certs || null,
      hs_code: form.hs_code || null,
      audit_rag: form.audit_rag,
      audit_blockers: form.audit_blockers || null,
      audit_errors: form.audit_errors || null,
      pm_ve_suggestions: form.pm_ve_suggestions || null,
      client_confirmed: form.client_confirmed,
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus('BOQ stavka sačuvana.');
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">BOQ & Tehnički Audit</h1>
          <p className="text-sm text-slate-500">Predmjer, RAG statusi, blokeri i VE predlozi</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? 'Zatvori formu' : '+ Nova BOQ stavka'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <select required value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Izaberi projekat --</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.project_name}</option>)}
          </select>
          <input required placeholder="Annectit šifra (npr. ANN-BOQ-001)" value={form.annectit_item_code} onChange={(e) => setForm({ ...form, annectit_item_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Klijent ref. šifra" value={form.client_ref_code} onChange={(e) => setForm({ ...form, client_ref_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Grupa proizvoda" value={form.product_group} onChange={(e) => setForm({ ...form, product_group: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.sourcing_zone} onChange={(e) => setForm({ ...form, sourcing_zone: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="CHINA">CHINA</option>
            <option value="EUROPE">EUROPE</option>
          </select>
          <select value={form.audit_rag} onChange={(e) => setForm({ ...form, audit_rag: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="GREEN">GREEN</option>
            <option value="AMBER">AMBER</option>
            <option value="RED">RED</option>
          </select>
          <input placeholder="Jedinica (m2, kom, set)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder="BOQ količina" value={form.boq_qty} onChange={(e) => setForm({ ...form, boq_qty: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" step="0.1" placeholder="Otpad %" value={form.waste_pct} onChange={(e) => setForm({ ...form, waste_pct: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Sertifikati (CE, EN, BS, WRAS)" value={form.required_certs} onChange={(e) => setForm({ ...form, required_certs: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="HS Code" value={form.hs_code} onChange={(e) => setForm({ ...form, hs_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <label className="flex items-center gap-2 text-sm px-2">
            <input type="checkbox" checked={form.client_confirmed} onChange={(e) => setForm({ ...form, client_confirmed: e.target.checked })} />
            Klijent potvrdio
          </label>
          <input placeholder="Opis stavke" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="md:col-span-3 border rounded-lg px-3 py-2 text-sm" />
          <textarea placeholder="Tehnička specifikacija" value={form.technical_spec} onChange={(e) => setForm({ ...form, technical_spec: e.target.value })} className="md:col-span-3 border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Audit blokeri" value={form.audit_blockers} onChange={(e) => setForm({ ...form, audit_blockers: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Greške u predmjeru" value={form.audit_errors} onChange={(e) => setForm({ ...form, audit_errors: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="PM / VE predlozi" value={form.pm_ve_suggestions} onChange={(e) => setForm({ ...form, pm_ve_suggestions: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj stavku</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kod</th>
              <th className="px-4 py-3">Grupa / Opis</th>
              <th className="px-4 py-3">Zona</th>
              <th className="px-4 py-3">Količina (Order)</th>
              <th className="px-4 py-3">RAG</th>
              <th className="px-4 py-3">Blokeri</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Nema BOQ stavki.</td></tr>
            ) : items.map((i) => (
              <tr key={i.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{i.annectit_item_code}</td>
                <td className="px-4 py-3">{i.product_group || '-'} · {i.description || ''}</td>
                <td className="px-4 py-3">{i.sourcing_zone || '-'}</td>
                <td className="px-4 py-3">{i.order_qty ?? i.boq_qty ?? '-'} {i.unit || ''}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    i.audit_rag === 'RED' ? 'bg-red-100 text-red-700' :
                    i.audit_rag === 'AMBER' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>{i.audit_rag || '-'}</span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{i.audit_blockers || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
