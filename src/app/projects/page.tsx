'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';

const supabase = createClient();

const COUNTRIES = [
  { label: 'United Kingdom', code: 'UK' },
  { label: 'Montenegro', code: 'ME' },
  { label: 'Serbia', code: 'RS' },
  { label: 'Poland', code: 'PL' },
  { label: 'Greece', code: 'GR' },
  { label: 'UAE', code: 'AE' },
  { label: 'Germany', code: 'DE' },
  { label: 'Croatia', code: 'HR' },
  { label: 'Other', code: 'INT' },
];

const PROJECT_TYPES = [
  'Hospitality / Hotel',
  'Residential',
  'Commercial / Fit-Out',
  'Infrastructure',
  'Industrial / Commodities',
];

const INCOTERMS = ['DDP', 'DAP', 'CIF', 'FOB', 'EXW', 'FCA'];
const CURRENCIES = ['EUR', 'GBP', 'USD', 'AED'];

function ragBadge(rag?: string | null) {
  if (rag === 'GREEN') return 'bg-emerald-100 text-emerald-800';
  if (rag === 'AMBER') return 'bg-amber-100 text-amber-800';
  if (rag === 'RED') return 'bg-red-100 text-red-800';
  return 'bg-slate-100 text-slate-600';
}

export default function ProjectsPage() {
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [destination, setDestination] = useState('United Kingdom');
  const [projectType, setProjectType] = useState('Hospitality / Hotel');
  const [incoterms, setIncoterms] = useState('DDP');
  const [currency, setCurrency] = useState('EUR');
  const [targetDeliveryDate, setTargetDeliveryDate] = useState('');
  const [projectManager, setProjectManager] = useState('Dimitrije Mijović');
  const [notes, setNotes] = useState('');
  const [editingCode, setEditingCode] = useState('');
  const [editingBudget, setEditingBudget] = useState<number | null>(null);

  const countryCode = COUNTRIES.find((c) => c.label === destination)?.code || 'INT';
  const year = new Date().getFullYear();
  const autoCodePreview = editingId ? editingCode : `ANN-${year}-${countryCode}-AUTO`;

  async function loadProjects() {
    setLoading(true);
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(`Greška pri učitavanju: ${error.message}`);
    } else {
      setProjects(data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function resetForm() {
    setEditingId(null);
    setEditingCode('');
    setEditingBudget(null);
    setName('');
    setDestination('United Kingdom');
    setProjectType('Hospitality / Hotel');
    setIncoterms('DDP');
    setCurrency('EUR');
    setTargetDeliveryDate('');
    setProjectManager('Dimitrije Mijović');
    setNotes('');
  }

  function startEdit(p: any) {
    setEditingId(p.id);
    setEditingCode(p.project_code || '');
    setEditingBudget(p.estimated_value ?? null);
    setName(p.project_name || '');
    setDestination(p.destination_country || 'United Kingdom');
    setProjectType(p.project_type || 'Hospitality / Hotel');
    setIncoterms(p.incoterms || 'DDP');
    setCurrency(p.currency || 'EUR');
    setTargetDeliveryDate(p.target_delivery_date ? String(p.target_delivery_date).slice(0, 10) : '');
    setProjectManager(p.project_manager || 'Dimitrije Mijović');
    setNotes(p.notes || '');
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Naziv projekta je obavezan.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    const payload: Record<string, any> = {
      project_name: name.trim(),
      destination_country: destination,
      project_type: projectType,
      incoterms,
      currency,
      target_delivery_date: targetDeliveryDate || null,
      project_manager: projectManager.trim() || null,
      notes: notes.trim() || null,
    };

    if (editingId) {
      const { error } = await supabase.from('projects').update(payload).eq('id', editingId);
      if (error) {
        setErrorMsg(`Greška: ${error.message}`);
      } else {
        resetForm();
        await loadProjects();
      }
    } else {
      const seq = String(projects.length + 1).padStart(3, '0');
      payload.project_code = `ANN-${year}-${countryCode}-${seq}`;
      payload.current_gate = 'G0';

      const { error } = await supabase.from('projects').insert(payload);
      if (error) {
        setErrorMsg(`Greška: ${error.message}`);
      } else {
        resetForm();
        await loadProjects();
      }
    }

    setSaving(false);
  }

  async function handleDelete(id: string, code: string) {
    if (!confirm(`Obrisati projekat ${code}?`)) return;
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) setErrorMsg(`Greška pri brisanju: ${error.message}`);
    else await loadProjects();
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{tx(tx('Projekti (G0–G7)', 'Projects (G0–G7)'), 'Projects (G0–G7)')}</h1>
        <p className="text-sm text-slate-500">{tx(tx('Upravljanje projektima, Stage-Gate fazama i RAG kontrolama', 'Project management, Stage-Gate workflow, and RAG controls'), 'Project management, Stage-Gate workflow, and RAG controls')}</p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? `Izmjena projekta (${editingCode})` : tx('Novi projekat', 'New Project')}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-500 hover:text-slate-900 underline"
            >
              Otkaži izmjenu
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Šifra projekta (automatski)', 'Project Code (auto)'), 'Project Code (auto)')}</label>
            <input
              type="text"
              readOnly
              value={autoCodePreview}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-700 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Naziv projekta *', 'Project Name *'), 'Project Name *')}</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="npr. NUMA Hotel London — FF&E"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Destinacija (država)', 'Destination (Country)'), 'Destination (Country)')}</label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.label}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Tip projekta', 'Project Type'), 'Project Type')}</label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Incoterms (2020)</label>
            <select
              value={incoterms}
              onChange={(e) => setIncoterms(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {INCOTERMS.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Valuta', 'Currency'), 'Currency')}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Ciljni rok isporuke', 'Target Delivery Date'), 'Target Delivery Date')}</label>
            <input
              type="date"
              value={targetDeliveryDate}
              onChange={(e) => setTargetDeliveryDate(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Projektni menadžer', 'Project Manager'), 'Project Manager')}</label>
            <input
              type="text"
              value={projectManager}
              onChange={(e) => setProjectManager(e.target.value)}
              placeholder="Ime i prezime"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Vrijednost projekta (automatski)', 'Project Value (auto)'), 'Project Value (auto)')}</label>
            <input
              type="text"
              readOnly
              value={editingBudget ? `${Number(editingBudget).toLocaleString()} ${currency}` : tx('Iz čekiranih ponuda', 'From selected offers')}
              title="Automatski obračun iz čekiranih ponuda u radnom prostoru projekta"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500 cursor-not-allowed"
            />
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Napomene / ključni zahtjevi (opciono)', 'Notes / Key Requirements (optional)'), 'Notes / Key Requirements (optional)')}</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="npr. UKCA/BS 5852 sertifikati, SGS inspekcija, mock-up soba..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap disabled:opacity-50"
          >
            {saving ? tx('Čuvanje...', 'Saving...') : editingId ? tx('Sačuvaj izmjene', 'Save Changes') : tx('+ Kreiraj projekat', '+ Create Project')}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">{tx(tx('Šifra', 'Code'), 'Code')}</th>
              <th className="px-4 py-3">{tx(tx('Naziv', 'Name'), 'Name')}</th>
              <th className="px-4 py-3">{tx(tx('Destinacija', 'Destination'), 'Destination')}</th>
              <th className="px-4 py-3">{tx(tx('Budžet (iz ponuda · info)', 'Budget (from offers · info)'), 'Budget (from offers · info)')}</th>
              <th className="px-4 py-3">Gate</th>
              <th className="px-4 py-3">RAG</th>
              <th className="px-4 py-3 text-right">{tx(tx('Akcije', 'Actions'), 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">{tx(tx('Učitavanje projekata...', 'Loading projects...'), 'Loading projects...')}</td>
              </tr>
            ) : projects.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">{tx(tx('Nema unesenih projekata.', 'No projects yet.'), 'No projects yet.')}</td>
              </tr>
            ) : (
              projects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{p.project_code}</td>
                  <td className="px-4 py-3">
                    <Link href={`/projects/${p.id}`} className="font-medium text-slate-900 hover:text-emerald-700">
                      {p.project_name}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {[p.project_type, p.project_manager, p.target_delivery_date ? `Rok: ${String(p.target_delivery_date).slice(0, 10)}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {p.destination_country || '-'}
                    <div className="text-xs text-slate-400">{p.incoterms || 'DDP'} · {p.currency || 'EUR'}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-800">
                    {p.estimated_value ? `${Number(p.estimated_value).toLocaleString()} ${p.currency || 'EUR'}` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold">
                      {p.current_gate || 'G0'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ragBadge(p.overall_rag)}`}>
                      {p.overall_rag || 'PENDING'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <Link
                      href={`/projects/${p.id}`}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium"
                    >
                      Otvori
                    </Link>
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-xs"
                    >
                      Izmijeni
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id, p.project_code)}
                      className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-xs"
                    >
                      Obriši
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
