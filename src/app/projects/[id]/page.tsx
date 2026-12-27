'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface ProjectDetail {
  id: string;
  project_code: string;
  project_name: string;
  destination_country: string | null;
  destination_port: string | null;
  incoterms: string | null;
  currency: string | null;
  current_gate: string | null;
  tier1_technical_status: string | null;
  tier2_commercial_status: string | null;
  tier3_qc_logistics_status: string | null;
  overall_rag: string | null;
  target_budget_ex_vat: number | null;
  mandatory_standards: string | null;
}

interface Member {
  id: string;
  user_id: string;
  created_at: string | null;
}

const GATES = ['G0', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'];
const RAGS = ['GREEN', 'AMBER', 'RED'];

export default function ProjectDetailPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const supabase = createClient();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [status, setStatus] = useState('');
  const [newUserId, setNewUserId] = useState('');

  async function loadData() {
    if (!id) return;
    const [{ data: pData }, { data: mData }] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).single(),
      supabase.from('project_members').select('*').eq('project_id', id),
    ]);
    setProject(pData || null);
    setMembers(mData || []);
  }

  useEffect(() => { loadData(); }, [id]);

  async function handleSaveControls(e: FormEvent) {
    e.preventDefault();
    if (!project) return;
    const hasRed =
      project.tier1_technical_status === 'RED' ||
      project.tier2_commercial_status === 'RED' ||
      project.tier3_qc_logistics_status === 'RED';
    const nextOverallRag = hasRed ? 'RED' : project.overall_rag;

    const { error } = await supabase
      .from('projects')
      .update({
        current_gate: project.current_gate,
        tier1_technical_status: project.tier1_technical_status,
        tier2_commercial_status: project.tier2_commercial_status,
        tier3_qc_logistics_status: project.tier3_qc_logistics_status,
        overall_rag: nextOverallRag,
      })
      .eq('id', project.id);

    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setStatus(hasRed ? 'Sačuvano (RAG Hard-Stop: Overall RAG = RED).' : 'Kontrole i Stage-Gate ažurirani.');
    loadData();
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!newUserId.trim()) return;
    const { error } = await supabase.from('project_members').insert({
      project_id: id,
      user_id: newUserId.trim(),
    });
    if (error) { setStatus(`Greška: ${error.message}`); return; }
    setNewUserId('');
    loadData();
  }

  if (!project) return <div className="p-6 text-sm text-slate-500">Učitavanje projekta...</div>;

  const isHardStop =
    project.tier1_technical_status === 'RED' ||
    project.tier2_commercial_status === 'RED' ||
    project.tier3_qc_logistics_status === 'RED' ||
    project.overall_rag === 'RED';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/projects" className="text-xs text-slate-500 underline">← Nazad na projekte</Link>
          <h1 className="text-2xl font-bold mt-1">{project.project_code} · {project.project_name}</h1>
          <p className="text-sm text-slate-500">
            {project.destination_country || '-'} ({project.destination_port || '-'}) · {project.incoterms || '-'} · {project.mandatory_standards || '-'}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Budžet (EX VAT)</div>
          <div className="text-lg font-bold">
            {project.target_budget_ex_vat ? `${Number(project.target_budget_ex_vat).toLocaleString()} ${project.currency || ''}` : '-'}
          </div>
        </div>
      </div>

      {isHardStop && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-sm font-medium">
          RAG HARD-STOP AKTIVAN: Prelazak u sljedeći Gate je blokiran dok se RED statusi ne riješe.
        </div>
      )}

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSaveControls} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <h2 className="font-semibold text-base">3-Tier Kontrola & Stage-Gate (G0–G7)</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Current Gate</label>
            <select value={project.current_gate || 'G0'} onChange={(e) => setProject({ ...project, current_gate: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {GATES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Tier 1 · Technical QA</label>
            <select value={project.tier1_technical_status || 'AMBER'} onChange={(e) => setProject({ ...project, tier1_technical_status: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {RAGS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Tier 2 · Commercial</label>
            <select value={project.tier2_commercial_status || 'AMBER'} onChange={(e) => setProject({ ...project, tier2_commercial_status: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {RAGS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Tier 3 · QC / Logistics</label>
            <select value={project.tier3_qc_logistics_status || 'AMBER'} onChange={(e) => setProject({ ...project, tier3_qc_logistics_status: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {RAGS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Overall RAG</label>
            <select value={project.overall_rag || 'AMBER'} onChange={(e) => setProject({ ...project, overall_rag: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
              {RAGS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">Sačuvaj kontrole</button>
        </div>
      </form>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <h2 className="font-semibold text-base">Članovi projekta (RBAC)</h2>
        <form onSubmit={handleAddMember} className="flex gap-2">
          <input placeholder="User UUID (iz Supabase Auth)" value={newUserId} onChange={(e) => setNewUserId(e.target.value)} className="flex-1 border rounded-lg px-3 py-2 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">Dodaj člana</button>
        </form>
        <ul className="divide-y text-sm">
          {members.length === 0 ? (
            <li className="py-2 text-slate-400">Nema dodijeljenih članova.</li>
          ) : members.map((m) => (
            <li key={m.id} className="py-2 flex justify-between">
              <span className="font-mono text-xs">{m.user_id}</span>
              <span className="text-xs text-slate-500">{m.created_at ? new Date(m.created_at).toLocaleDateString() : '-'}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
