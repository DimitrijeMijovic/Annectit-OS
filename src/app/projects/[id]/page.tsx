'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';

const GATES = ['G0', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'] as const;

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [project, setProject] = useState<Record<string, unknown> | null>(null);
  const [savedGate, setSavedGate] = useState('G0');
  const [currentGate, setCurrentGate] = useState('G0');
  const [tier1, setTier1] = useState('AMBER');
  const [tier2, setTier2] = useState('AMBER');
  const [tier3, setTier3] = useState('AMBER');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!id) return;
    supabase.from('projects').select('*').eq('id', id).single().then(({ data }) => {
      if (!data) return;
      setProject(data);
      setSavedGate(data.current_gate || 'G0');
      setCurrentGate(data.current_gate || 'G0');
      setTier1(data.tier1_technical_status || 'AMBER');
      setTier2(data.tier2_commercial_status || 'AMBER');
      setTier3(data.tier3_qc_logistics_status || 'AMBER');
    });
  }, [id]);

  const hasRed = tier1 === 'RED' || tier2 === 'RED' || tier3 === 'RED';
  const overallRag = hasRed ? 'RED' : (tier1 === 'GREEN' && tier2 === 'GREEN' && tier3 === 'GREEN' ? 'GREEN' : 'AMBER');
  const isAdvancing = GATES.indexOf(currentGate as typeof GATES[number]) > GATES.indexOf(savedGate as typeof GATES[number]);
  const hardStopBlocked = hasRed && isAdvancing;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (hardStopBlocked) {
      setStatus(tx('RAG HARD-STOP: Prelazak u naredni Gate je blokiran dok postoji RED status.', 'RAG HARD-STOP: Advancing to the next Gate is blocked while any RED status exists.'));
      return;
    }
    const { error } = await supabase.from('projects').update({
      current_gate: currentGate,
      tier1_technical_status: tier1,
      tier2_commercial_status: tier2,
      tier3_qc_logistics_status: tier3,
      overall_rag: overallRag,
    }).eq('id', id);

    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setSavedGate(currentGate);
    setStatus(tx('Stage-Gate i Tier statusi uspješno sačuvani.', 'Stage-Gate and Tier statuses saved successfully.'));
  }

  if (!project) return <div className="p-6 text-sm text-slate-500">{tx('Učitavanje projekta...', 'Loading project...')}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link href="/projects" className="text-xs text-emerald-700 hover:underline">{tx('← Nazad na projekte', '← Back to Projects')}</Link>
          <h1 className="text-2xl font-bold mt-1">{String(project.project_code)} · {String(project.project_name)}</h1>
          <p className="text-sm text-slate-500">{String(project.destination_country || '-')} · {String(project.incoterms || 'DDP')} · {String(project.currency || 'EUR')}</p>
        </div>
        <span className={`px-3 py-1 rounded-lg text-sm font-bold ${overallRag === 'RED' ? 'bg-red-100 text-red-700' : overallRag === 'GREEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          RAG: {overallRag}
        </span>
      </div>

      <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
        {GATES.map((g, idx) => {
          const curIdx = GATES.indexOf(savedGate as typeof GATES[number]);
          const active = g === savedGate;
          const done = idx < curIdx;
          return (
            <div key={g} className={`p-2.5 rounded-lg border text-center text-xs font-bold ${active ? 'bg-slate-900 text-white border-slate-900' : done ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-400'}`}>
              {g}
            </div>
          );
        })}
      </div>

      {hasRed && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
          {tx('RAG HARD-STOP AKTIVAN: Najmanje jedan kontrolni nivo je RED. Prelazak na viši Stage-Gate je tehnički zaključan.', 'RAG HARD-STOP ACTIVE: At least one control tier is RED. Advancing to a higher Stage-Gate is locked.')}
        </div>
      )}

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSave} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Aktivni Stage-Gate', 'Active Stage-Gate')}</label>
            <select value={currentGate} onChange={(e) => setCurrentGate(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
              {GATES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tier 1 · Tehnički QA', 'Tier 1 · Technical QA')}</label>
            <select value={tier1} onChange={(e) => setTier1(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="GREEN">GREEN</option><option value="AMBER">AMBER</option><option value="RED">RED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tier 2 · Komercijala / Firewall', 'Tier 2 · Commercial / Firewall')}</label>
            <select value={tier2} onChange={(e) => setTier2(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="GREEN">GREEN</option><option value="AMBER">AMBER</option><option value="RED">RED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tier 3 · QC / Logistika', 'Tier 3 · QC / Logistics')}</label>
            <select value={tier3} onChange={(e) => setTier3(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
              <option value="GREEN">GREEN</option><option value="AMBER">AMBER</option><option value="RED">RED</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={hardStopBlocked} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium disabled:opacity-40">
            {tx('Sačuvaj Stage-Gate status', 'Save Stage-Gate Status')}
          </button>
        </div>
      </form>
    </div>
  );
}
