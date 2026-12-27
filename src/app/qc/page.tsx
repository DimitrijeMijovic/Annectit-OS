'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface QcRow {
  id: string;
  po_id: string | null;
  stage: string | null;
  inspector_agency: string | null;
  inspection_date: string | null;
  result: string | null;
  capa_required: boolean | null;
  container_seal_no: string | null;
  irc_signed: boolean | null;
}

interface PoOpt { id: string; po_number: string; }

export default function QcPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<QcRow[]>([]);
  const [pos, setPos] = useState<PoOpt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('');

  const [form, setForm] = useState({
    po_id: '',
    stage: 'PSI',
    inspector_agency: 'SGS',
    inspection_date: '',
    result: 'GREEN',
    capa_required: false,
    capa_notes: '',
    container_seal_no: '',
    irc_signed: false,
  });

  async function loadData() {
    const [{ data: qData }, { data: poData }] = await Promise.all([
      supabase.from('qc_inspections').select('*').order('created_at', { ascending: false }),
      supabase.from('purchase_orders').select('id, po_number'),
    ]);
    setRows(qData || []);
    setPos(poData || []);
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje QC inspekcije...');
    const { error } = await supabase.from('qc_inspections').insert({
      po_id: form.po_id || null,
      stage: form.stage,
      inspector_agency: form.inspector_agency || null,
      inspection_date: form.inspection_date || null,
      result: form.result,
      capa_required: form.capa_required,
      capa_notes: form.capa_notes || null,
      container_seal_no: form.container_seal_no || null,
      irc_signed: form.irc_signed,
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus('QC inspekcija sačuvana.');
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">QC Inspekcije (IQC / IPQC / PSI / CLS)</h1>
          <p className="text-sm text-slate-500">SGS kontrole, CAPA mjere i brojevi kontejnerskih plombi</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          {showForm ? 'Zatvori formu' : '+ Nova QC inspekcija'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <select value={form.po_id} onChange={(e) => setForm({ ...form, po_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Narudžbenica (PO) --</option>
            {pos.map((p) => <option key={p.id} value={p.id}>{p.po_number}</option>)}
          </select>
          <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="IQC">IQC</option>
            <option value="IPQC">IPQC</option>
            <option value="PSI">PSI</option>
            <option value="CLS">CLS</option>
          </select>
          <input placeholder="Agencija (SGS, TUV, Intertek)" value={form.inspector_agency} onChange={(e) => setForm({ ...form, inspector_agency: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={form.inspection_date} onChange={(e) => setForm({ ...form, inspection_date: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="GREEN">GREEN</option>
            <option value="AMBER">AMBER</option>
            <option value="RED">RED</option>
          </select>
          <input placeholder="Broj plombe kontejnera" value={form.container_seal_no} onChange={(e) => setForm({ ...form, container_seal_no: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="CAPA napomene" value={form.capa_notes} onChange={(e) => setForm({ ...form, capa_notes: e.target.value })} className="md:col-span-2 border rounded-lg px-3 py-2 text-sm" />
          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.capa_required} onChange={(e) => setForm({ ...form, capa_required: e.target.checked })} /> CAPA</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.irc_signed} onChange={(e) => setForm({ ...form, irc_signed: e.target.checked })} /> IRC potpisan</label>
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj QC</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Faza</th>
              <th className="px-4 py-3">Agencija</th>
              <th className="px-4 py-3">Datum</th>
              <th className="px-4 py-3">Rezultat</th>
              <th className="px-4 py-3">Plomba / IRC</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Nema QC inspekcija.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{r.stage || '-'}</td>
                <td className="px-4 py-3">{r.inspector_agency || '-'}</td>
                <td className="px-4 py-3">{r.inspection_date || '-'}</td>
                <td className="px-4 py-3">{r.result || '-'}</td>
                <td className="px-4 py-3 text-xs">{r.container_seal_no || '-'} · IRC: {r.irc_signed ? '✓' : '✗'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
