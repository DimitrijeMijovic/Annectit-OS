'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Project {
  id: string;
  project_code: string;
  project_name: string;
  destination_country: string | null;
  destination_port: string | null;
  site_delivery_deadline: string | null;
  incoterms: string | null;
  currency: string | null;
  current_gate: string | null;
  overall_rag: string | null;
  target_budget_ex_vat: number | null;
}

interface Client {
  id: string;
  company_name: string;
}

export default function ProjectsPage() {
  const supabase = createClient();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    project_code: '',
    project_name: '',
    client_id: '',
    destination_country: '',
    destination_port: '',
    site_delivery_deadline: '',
    incoterms: 'DDP',
    currency: 'EUR',
    mandatory_standards: 'CE, EN',
    current_gate: 'G0',
    overall_rag: 'GREEN',
    target_budget_ex_vat: '',
  });

  async function loadData() {
    setLoading(true);
    const [{ data: projData }, { data: cliData }] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('clients').select('id, company_name').order('company_name'),
    ]);
    setProjects(projData || []);
    setClients(cliData || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje...');
    const payload: Record<string, unknown> = {
      project_code: form.project_code.trim(),
      project_name: form.project_name.trim(),
      destination_country: form.destination_country || null,
      destination_port: form.destination_port || null,
      site_delivery_deadline: form.site_delivery_deadline || null,
      incoterms: form.incoterms || null,
      currency: form.currency || 'EUR',
      mandatory_standards: form.mandatory_standards || null,
      current_gate: form.current_gate,
      overall_rag: form.overall_rag,
      target_budget_ex_vat: form.target_budget_ex_vat
        ? Number(form.target_budget_ex_vat)
        : null,
    };
    if (form.client_id) payload.client_id = form.client_id;

    const { error } = await supabase.from('projects').insert(payload);
    if (error) {
      setStatus(`Greška: ${error.message}`);
      return;
    }
    setStatus('Projekat uspješno sačuvan.');
    setForm({
      project_code: '',
      project_name: '',
      client_id: '',
      destination_country: '',
      destination_port: '',
      site_delivery_deadline: '',
      incoterms: 'DDP',
      currency: 'EUR',
      mandatory_standards: 'CE, EN',
      current_gate: 'G0',
      overall_rag: 'GREEN',
      target_budget_ex_vat: '',
    });
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projekti (G0–G7)</h1>
          <p className="text-sm text-slate-500">Upravljanje projektima, gate-ovima i budžetima</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          {showForm ? 'Zatvori formu' : '+ Novi projekat'}
        </button>
      </div>

      {status && (
        <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input required placeholder="Šifra (npr. ANN-2026-002)" value={form.project_code} onChange={(e) => setForm({ ...form, project_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input required placeholder="Naziv projekta" value={form.project_name} onChange={(e) => setForm({ ...form, project_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">-- Klijent (opciono) --</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.company_name}</option>
            ))}
          </select>
          <input placeholder="Zemlja destinacije" value={form.destination_country} onChange={(e) => setForm({ ...form, destination_country: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Luka destinacije" value={form.destination_port} onChange={(e) => setForm({ ...form, destination_port: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="date" value={form.site_delivery_deadline} onChange={(e) => setForm({ ...form, site_delivery_deadline: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.incoterms} onChange={(e) => setForm({ ...form, incoterms: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="EXW">EXW</option>
            <option value="FOB">FOB</option>
            <option value="CIF">CIF</option>
            <option value="DAP">DAP</option>
            <option value="DDP">DDP</option>
          </select>
          <select value={form.current_gate} onChange={(e) => setForm({ ...form, current_gate: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            {['G0','G1','G2','G3','G4','G5','G6','G7'].map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select value={form.overall_rag} onChange={(e) => setForm({ ...form, overall_rag: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="GREEN">GREEN</option>
            <option value="AMBER">AMBER</option>
            <option value="RED">RED</option>
          </select>
          <input type="number" step="0.01" placeholder="Budžet EX VAT" value={form.target_budget_ex_vat} onChange={(e) => setForm({ ...form, target_budget_ex_vat: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Valuta (EUR/USD/GBP)" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Standardi (CE, EN, BS, WRAS)" value={form.mandatory_standards} onChange={(e) => setForm({ ...form, mandatory_standards: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
              Sačuvaj projekat
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kod</th>
              <th className="px-4 py-3">Naziv</th>
              <th className="px-4 py-3">Destinacija</th>
              <th className="px-4 py-3">Incoterms</th>
              <th className="px-4 py-3">Gate</th>
              <th className="px-4 py-3">RAG</th>
              <th className="px-4 py-3 text-right">Budžet (EX VAT)</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">Učitavanje...</td></tr>
            ) : projects.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">Nema unijetih projekata.</td></tr>
            ) : projects.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{p.project_code}</td>
                <td className="px-4 py-3">{p.project_name}</td>
                <td className="px-4 py-3">{p.destination_country || '-'}</td>
                <td className="px-4 py-3">{p.incoterms || '-'}</td>
                <td className="px-4 py-3">{p.current_gate || '-'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    p.overall_rag === 'RED' ? 'bg-red-100 text-red-700' :
                    p.overall_rag === 'AMBER' ? 'bg-amber-100 text-amber-700' :
                    'bg-emerald-100 text-emerald-700'
                  }`}>
                    {p.overall_rag || '-'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {p.target_budget_ex_vat ? `${Number(p.target_budget_ex_vat).toLocaleString()} ${p.currency || ''}` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
