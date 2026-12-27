'use client';

import { useEffect, useState, ChangeEvent, FormEvent } from 'react';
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

  const [tab, setTab] = useState<'DOCS' | 'REPORT' | 'RFI' | 'OFFERS' | 'GATES'>('DOCS');
  const [project, setProject] = useState<any>(null);
  const [docs, setDocs] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  const [rfis, setRfis] = useState<any[]>([]);
  const [projectOffers, setProjectOffers] = useState<any[]>([]);
  const [docType, setDocType] = useState('BOQ');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [status, setStatus] = useState('');

  const [savedGate, setSavedGate] = useState('G0');
  const [currentGate, setCurrentGate] = useState('G0');
  const [tier1, setTier1] = useState('AMBER');
  const [tier2, setTier2] = useState('AMBER');
  const [tier3, setTier3] = useState('AMBER');

  async function loadAll() {
    if (!id) return;
    const [p, d, rep, rfi, off] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).single(),
      supabase.from('project_documents').select('*').eq('project_id', id).order('created_at', { ascending: false }),
      supabase.from('project_audit_reports').select('*').eq('project_id', id).order('created_at', { ascending: false }).limit(1),
      supabase.from('project_rfis').select('*').eq('project_id', id).order('created_at', { ascending: true }),
      supabase.from('client_offers').select('*').eq('project_id', id).order('created_at', { ascending: false }),
    ]);
    if (p.data) {
      setProject(p.data);
      setSavedGate(p.data.current_gate || 'G0');
      setCurrentGate(p.data.current_gate || 'G0');
      setTier1(p.data.tier1_technical_status || 'AMBER');
      setTier2(p.data.tier2_commercial_status || 'AMBER');
      setTier3(p.data.tier3_qc_logistics_status || 'AMBER');
    }
    setDocs(d.data || []);
    setReport(rep.data?.[0] || null);
    setRfis(rfi.data || []);
    setProjectOffers(off.data || []);
  }

  useEffect(() => { loadAll(); }, [id]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0 || !id) return;
    setUploading(true);
    setStatus(tx('Slanje dokumentacije u Supabase Storage...', 'Uploading documents to Supabase Storage...'));
    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${id}/${Date.now()}_${safeName}`;
        const { error: upErr } = await supabase.storage.from('project-docs').upload(path, file);
        if (upErr) throw new Error(upErr.message);
        await supabase.from('project_documents').insert({
          project_id: id,
          file_name: file.name,
          file_path: path,
          file_ext: ext,
          file_size: file.size,
          doc_type: docType,
        });
      }
      setStatus(tx('Dokumentacija uspješno učitana.', 'Documents uploaded successfully.'));
      loadAll();
    } catch (err) {
      setStatus(`${tx('Greška pri upload-u', 'Upload error')}: ${String(err)}`);
    } finally {
      setUploading(false);
    }
  }

  async function runAiAudit() {
    setAnalyzing(true);
    setStatus(tx('AI vrši Due Diligence i tehnički audit dokumentacije...', 'AI running Due Diligence and technical audit...'));
    try {
      const res = await fetch(`/api/projects/${id}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Audit failed');
      setStatus(tx(`Audit završen! Pronađeno RFI stavki: ${data.rfiCount}.`, `Audit complete! RFIs generated: ${data.rfiCount}.`));
      await loadAll();
      setTab('REPORT');
    } catch (err) {
      setStatus(`${tx('Greška', 'Error')}: ${String(err)}`);
    } finally {
      setAnalyzing(false);
    }
  }

  async function toggleOfferInBudget(o: any) {
    const next = o.include_in_budget === false ? true : false;
    await supabase.from("client_offers").update({ include_in_budget: next }).eq("id", o.id);
    loadAll();
  }
  const infoBudget = projectOffers.filter((o) => o.include_in_budget !== false).reduce((sum, o) => sum + Number(o.subtotal_ex_vat || 0), 0);

  async function downloadDoc(d: any) {
    const { data, error } = await supabase.storage.from("project-docs").createSignedUrl(d.file_path, 60);
    if (error || !data?.signedUrl) { setStatus(tx("Greška pri preuzimanju.", "Download error.")); return; }
    window.open(data.signedUrl, "_blank");
  }
  async function deleteDoc(d: any) {
    if (!window.confirm(tx(`Obrisati dokument ${d.file_name}?`, `Delete document ${d.file_name}?`))) return;
    await supabase.storage.from("project-docs").remove([d.file_path]);
    await supabase.from("project_documents").delete().eq("id", d.id);
    loadAll();
  }

  async function toggleRfiResolved(rfi: any) {
    const next = rfi.status === 'RESOLVED' ? 'OPEN' : 'RESOLVED';
    await supabase.from('project_rfis').update({ status: next }).eq('id', rfi.id);
    loadAll();
  }

  const openRedRfis = rfis.filter((r) => r.severity === 'RED' && r.status !== 'RESOLVED').length;
  const hasRed = tier1 === 'RED' || tier2 === 'RED' || tier3 === 'RED' || openRedRfis > 0;
  const overallRag = hasRed ? 'RED' : (tier1 === 'GREEN' && tier2 === 'GREEN' && tier3 === 'GREEN' ? 'GREEN' : 'AMBER');
  const isAdvancing = GATES.indexOf(currentGate as any) > GATES.indexOf(savedGate as any);
  const hardStopBlocked = hasRed && isAdvancing;

  async function handleSaveGate(e: FormEvent) {
    e.preventDefault();
    if (hardStopBlocked) {
      setStatus(tx('RAG HARD-STOP: Prelazak u naredni Gate je blokiran dok postoje RED statusi ili otvoreni RED RFI zahtjevi.', 'RAG HARD-STOP: Advancing Gate is blocked while RED statuses or open RED RFIs exist.'));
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
    if (currentGate !== savedGate) {
      await supabase.from('gate_approvals').insert({ project_id: id, from_gate: savedGate, to_gate: currentGate });
    }
    setSavedGate(currentGate);
    setStatus(tx('Stage-Gate status sačuvan.', 'Stage-Gate status saved.'));
  }

  if (!project) return <div className="p-6 text-sm text-slate-500">{tx('Učitavanje projekta...', 'Loading project...')}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
        <div>
          <Link href="/projects" className="text-xs text-emerald-700 hover:underline">{tx('← Nazad na projekte', '← Back to Projects')}</Link>
          <h1 className="text-2xl font-bold mt-1">{project.project_code} · {project.project_name}</h1>
          <p className="text-sm text-slate-500">{project.destination_country || "-"} · {project.incoterms || "DDP"} · {project.currency || "EUR"} · <span className="font-semibold text-emerald-700">{tx("Budžet (info iz ponuda)", "Budget (info from offers)")}: {infoBudget.toLocaleString()} {project.currency || "EUR"}</span></p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={runAiAudit} disabled={analyzing || docs.length === 0} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium disabled:opacity-40">
            {analyzing ? tx('AI Audit u toku...', 'Running AI Audit...') : tx('Pokreni AI Due Diligence Audit', 'Run AI Due Diligence Audit')}
          </button>
          <button type="button" onClick={() => window.print()} disabled={!report} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-40">
            {tx('Štampaj / PDF Report', 'Print / PDF Report')}
          </button>
        </div>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm print:hidden">{status}</div>}

      <div className="flex gap-2 border-b pb-3 print:hidden">
        {(['DOCS', 'REPORT', 'RFI', 'OFFERS', 'GATES'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {t === 'DOCS' ? `${tx('Dokumentacija', 'Documents')} (${docs.length})` : t === 'REPORT' ? tx('Due Diligence Report', 'Due Diligence Report') : t === 'RFI' ? `${tx('RFI & Nedostaci', 'RFI & Gaps')} (${rfis.length})` : t === 'OFFERS' ? `${tx('Ponude & Budžet', 'Offers & Budget')} (${projectOffers.length})` : tx('Stage-Gate (G0–G7)', 'Stage-Gate (G0–G7)')}
          </button>
        ))}
      </div>

      {tab === 'DOCS' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tip dokumentacije', 'Document Type')}</label>
              <select value={docType} onChange={(e) => setDocType(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="BOQ">{tx('BOQ / Predmjer (Excel / PDF)', 'BOQ / Bill of Quantities')}</option>
                <option value="DRAWING">{tx('Crteži (DWG arhiva + PDF izvoz)', 'Drawings (DWG archive + PDF export)')}</option>
                <option value="SPEC">{tx('Tehnički opis / Specifikacija (Word / PDF)', 'Technical Specification (Word / PDF)')}</option>
                <option value="OTHER">{tx('Ostala dokumentacija', 'Other Documentation')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Učitaj fajlove (DWG, PDF, Excel, Word)', 'Upload Files (DWG, PDF, Excel, Word)')}</label>
              <label className="block text-center px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium cursor-pointer">
                {uploading ? tx('Slanje...', 'Uploading...') : tx('+ Izaberi fajlove', '+ Select Files')}
                <input type="file" multiple accept=".pdf,.xlsx,.xls,.csv,.docx,.dwg,.dxf" onChange={handleFileUpload} disabled={uploading} className="hidden" />
              </label>
            </div>
          </div>
          <p className="text-xs text-slate-500">{tx('Napomena za DWG: .dwg fajl se čuva u privatnoj arhivi; za tehnički audit crteža priložite i njegov PDF izvoz.', 'DWG Note: .dwg files are stored in the private archive; attach a PDF export for AI technical audit.')}</p>
          <table className="w-full text-sm text-left border-t">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-3 py-2">{tx('Naziv fajla', 'File Name')}</th><th className="px-3 py-2">{tx('Tip', 'Type')}</th><th className="px-3 py-2">{tx('Format', 'Format')}</th><th className="px-3 py-2 text-right">{tx('Akcije', 'Actions')}</th></tr>
            </thead>
            <tbody className="divide-y">
              {docs.length === 0 ? (
                <tr><td colSpan={3} className="px-3 py-5 text-center text-slate-400">{tx('Nema učitanih dokumenata.', 'No documents uploaded.')}</td></tr>
              ) : docs.map((d) => (
                <tr key={d.id}><td className="px-3 py-2 font-medium">{d.file_name}</td><td className="px-3 py-2">{d.doc_type}</td><td className="px-3 py-2 uppercase text-xs font-mono">{d.file_ext}</td><td className="px-3 py-2 text-right space-x-2"><button type="button" onClick={() => downloadDoc(d)} className="px-2 py-1 rounded border text-xs font-medium">{tx('Preuzmi', 'Download')}</button><button type="button" onClick={() => deleteDoc(d)} className="px-2 py-1 rounded border border-red-200 text-red-600 text-xs font-medium">{tx('Obriši', 'Delete')}</button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'REPORT' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-5">
          {!report ? (
            <div className="text-sm text-slate-500">{tx('Audit izvještaj još nije generisan. Učitajte dokumenta i kliknite "Pokreni AI Due Diligence Audit".', 'No audit report generated yet. Upload documents and click "Run AI Due Diligence Audit".')}</div>
          ) : (
            <>
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <div className="text-xl font-bold">annectit® · {tx('PROJEKTNI AUDIT & DUE DILIGENCE REPORT', 'PROJECT AUDIT & DUE DILIGENCE REPORT')}</div>
                  <div className="text-xs text-slate-500">{project.project_code} · {project.project_name} · v{report.version_no}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">{tx('Spremnost projekta', 'Project Readiness')}</div>
                  <div className="text-2xl font-bold text-emerald-700">{report.readiness_score}/100</div>
                </div>
              </div>
              <div>
                <h2 className="font-bold text-sm mb-1">{tx('1. Izvršni sažetak (Executive Summary)', '1. Executive Summary')}</h2>
                <p className="text-sm text-slate-700 whitespace-pre-line">{report.executive_summary}</p>
              </div>
              <div>
                <h2 className="font-bold text-sm mb-2">{tx('2. Greške u predmjerima (BOQ) i dokumentaciji', '2. BOQ & Documentation Errors')}</h2>
                <div className="space-y-2">
                  {(report.boq_errors_json || []).map((err: any, i: number) => (
                    <div key={i} className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm">
                      <span className="font-bold text-red-700">[{err.reference}] {err.error_type}:</span> {err.description}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="font-bold text-sm mb-2">{tx('3. Usklađenost sa standardima (CE / EN / BS / WRAS / PAS24)', '3. Standards Compliance')}</h2>
                <div className="space-y-1 text-sm">
                  {(report.compliance_json || []).map((c: any, i: number) => (
                    <div key={i} className="p-2 border rounded flex justify-between">
                      <span><strong>{c.standard}</strong> — {c.details}</span>
                      <span className="font-bold text-xs">{c.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="font-bold text-sm mb-2">{tx('4. Registar rizika', '4. Risk Register')}</h2>
                <div className="space-y-1 text-sm">
                  {(report.risks_json || []).map((r: any, i: number) => (
                    <div key={i} className="p-2 border rounded"><strong>[{r.severity}] {r.category}:</strong> {r.description}</div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'RFI' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">RFI</th>
                <th className="px-3 py-2">{tx('Rizik', 'Severity')}</th>
                <th className="px-3 py-2">{tx('Nedostatak / Greška', 'Issue / Gap')}</th>
                <th className="px-3 py-2">{tx('Pitanje za klijenta', 'Client Question')}</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rfis.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">{tx('Nema RFI stavki.', 'No RFIs found.')}</td></tr>
              ) : rfis.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-mono font-semibold">{r.rfi_code}</td>
                  <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded text-xs font-bold ${r.severity === 'RED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{r.severity}</span></td>
                  <td className="px-3 py-2">{r.issue_description}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{r.client_question}</td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => toggleRfiResolved(r)} className={`px-2.5 py-1 rounded text-xs font-medium ${r.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-900 text-white'}`}>
                      {r.status === 'RESOLVED' ? tx('Riješeno', 'Resolved') : tx('Označi riješeno', 'Mark Resolved')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "OFFERS" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto print:hidden">
          <div className="p-4 border-b flex justify-between items-center text-sm">
            <span className="font-semibold">{tx("Povezane ponude projekta", "Linked Project Offers")}</span>
            <span className="font-bold text-emerald-700">{tx("Ukupno u budžetu (EX VAT)", "Total in Budget (EX VAT)")}: {infoBudget.toLocaleString()} {project.currency || "EUR"}</span>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-2">{tx("Šifra ponude", "Offer Code")}</th><th className="px-4 py-2">{tx("Bez PDV", "EX VAT")}</th><th className="px-4 py-2">{tx("Sa PDV", "INC VAT")}</th><th className="px-4 py-2">{tx("U budžetu", "In Budget")}</th></tr>
            </thead>
            <tbody className="divide-y">
              {projectOffers.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">{tx("Nema povezanih ponuda.", "No linked offers.")}</td></tr>
              ) : projectOffers.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-2 font-mono font-semibold">{o.offer_code}</td>
                  <td className="px-4 py-2 font-semibold">{o.subtotal_ex_vat?.toLocaleString() ?? "-"} {o.currency || ""}</td>
                  <td className="px-4 py-2">{o.total_inc_vat?.toLocaleString() ?? "-"} {o.currency || ""}</td>
                  <td className="px-4 py-2">
                    <button type="button" onClick={() => toggleOfferInBudget(o)} className={`px-2.5 py-1 rounded text-xs font-medium ${o.include_in_budget !== false ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {o.include_in_budget !== false ? tx("U budžetu", "Included") : tx("Isključeno", "Excluded")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'GATES' && (
        <form onSubmit={handleSaveGate} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4 print:hidden">
          {hasRed && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
              {tx(`RAG HARD-STOP AKTIVAN (Otvorenih RED RFI: ${openRedRfis}). Prelazak u naredni Gate je blokiran.`, `RAG HARD-STOP ACTIVE (Open RED RFIs: ${openRedRfis}). Advancing Gate is locked.`)}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Aktivni Stage-Gate', 'Active Stage-Gate')}</label><select value={currentGate} onChange={(e) => setCurrentGate(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">{GATES.map((g) => <option key={g} value={g}>{g}</option>)}</select></div>
            <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tier 1 · Tehnički QA', 'Tier 1 · Technical QA')}</label><select value={tier1} onChange={(e) => setTier1(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="GREEN">GREEN</option><option value="AMBER">AMBER</option><option value="RED">RED</option></select></div>
            <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tier 2 · Komercijala / Firewall', 'Tier 2 · Commercial / Firewall')}</label><select value={tier2} onChange={(e) => setTier2(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="GREEN">GREEN</option><option value="AMBER">AMBER</option><option value="RED">RED</option></select></div>
            <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tier 3 · QC / Logistika', 'Tier 3 · QC / Logistics')}</label><select value={tier3} onChange={(e) => setTier3(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="GREEN">GREEN</option><option value="AMBER">AMBER</option><option value="RED">RED</option></select></div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={hardStopBlocked} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium disabled:opacity-40">{tx('Sačuvaj Stage-Gate status', 'Save Stage-Gate Status')}</button>
          </div>
        </form>
      )}
    </div>
  );
}
