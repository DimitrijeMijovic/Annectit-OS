'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

type Props = {
  projectId: string;
  project: any;
  onRefresh?: () => void;
};

const GATES = [
  { code: 'G0', label: 'G0 · Upit i registracija' },
  { code: 'G1', label: 'G1 · Tehnički Audit & RFI' },
  { code: 'G2', label: 'G2 · QA Verifikacija BOQ-a (Hard-Stop)' },
  { code: 'G3', label: 'G3 · Fabrički RFQ & poređenje' },
  { code: 'G4', label: 'G4 · Annectit ponuda klijentu' },
  { code: 'G5', label: 'G5 · Narudžbenica (PO) & depozit' },
  { code: 'G6', label: 'G6 · Proizvodnja & QC (IQC/IPQC/PSI)' },
  { code: 'G7', label: 'G7 · Utovar (CLS), isporuka & zatvaranje' },
];

export default function ProjectWorkspaceTabs({ projectId, project, onRefresh }: Props) {
  const { lang: wtLang } = useLang();
  const tx = (sr: string, en: string) => (wtLang === 'en' ? en : sr);
  const [tab, setTab] = useState<'offers' | 'rfqs' | 'orders' | 'qc' | 'qa'>('offers');
  const [offers, setOffers] = useState<any[]>([]);
  const [rfqs, setRfqs] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [qcs, setQcs] = useState<any[]>([]);
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);

  const [qaForm, setQaForm] = useState({
    project_type: project?.project_type || 'Commercial / Hospitality',
    target_delivery_date: project?.target_delivery_date || '',
    project_manager: project?.project_manager || '',
    notes: project?.notes || '',
    qa_status: project?.qa_status || 'PENDING',
    qa_verified_by: project?.qa_verified_by || '',
    qa_notes: project?.qa_notes || '',
  });
  const [savingQa, setSavingQa] = useState(false);
  const [msg, setMsg] = useState('');

  async function loadRelated() {
    const [o, r, p, q] = await Promise.all([
      supabase.from('client_offers').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      supabase.from('rfqs').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      supabase.from('purchase_orders').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      supabase.from('qc_inspections').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
    ]);
    setOffers(o.data || []);
    setRfqs(r.data || []);
    setOrders(p.data || []);
    setQcs(q.data || []);
  }

  useEffect(() => {
    if (projectId) loadRelated();
  }, [projectId]);

  async function saveQaAndMeta() {
    setSavingQa(true);
    setMsg('');
    const { error } = await supabase
      .from('projects')
      .update({
        project_type: qaForm.project_type || null,
        target_delivery_date: qaForm.target_delivery_date || null,
        project_manager: qaForm.project_manager || null,
        notes: qaForm.notes || null,
        qa_status: qaForm.qa_status,
        qa_verified_by: qaForm.qa_verified_by || null,
        qa_verified_at: qaForm.qa_status === 'APPROVED' ? new Date().toISOString() : null,
        qa_notes: qaForm.qa_notes || null,
      })
      .eq('id', projectId);
    setSavingQa(false);
    if (error) {
      setMsg(`Greška: ${error.message}`);
    } else {
      setMsg('Sačuvano.');
      onRefresh?.();
    }
  }

  
  async function toggleOfferBudget(offer: any) {
    const nextVal = !offer.include_in_budget;
    const { error } = await supabase
      .from("client_offers")
      .update({ include_in_budget: nextVal })
      .eq("id", offer.id);
    if (error) {
      setMsg(`Greška: ${error.message}`);
      return;
    }
    const updatedOffers = offers.map((o) =>
      o.id === offer.id ? { ...o, include_in_budget: nextVal } : o
    );
    setOffers(updatedOffers);
    const total = updatedOffers
      .filter((o) => o.include_in_budget)
      .reduce((acc, o) => acc + Number(o.total_net || o.client_price_net || 0), 0);
    await supabase.from("projects").update({ estimated_value: total }).eq("id", projectId);
    onRefresh?.();
  }

  const checkedOffersTotal = offers
    .filter((o) => o.include_in_budget)
    .reduce((acc, o) => acc + Number(o.total_net || o.client_price_net || 0), 0);

  const qaBadge =
    qaForm.qa_status === 'APPROVED'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : qaForm.qa_status === 'REJECTED'
      ? 'bg-red-100 text-red-800 border-red-200'
      : 'bg-amber-100 text-amber-800 border-amber-200';

  return (
    <div className="mt-6 bg-white border rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTab('offers')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'offers' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            Ponude klijentu ({offers.length})
          </button>
          <button type="button" onClick={() => setTab('qa')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'qa' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            QA Kontrolor & Detalji
          </button>
          <button type="button" onClick={() => setTab('rfqs')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'rfqs' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            Fabrički RFQ ({rfqs.length})
          </button>
          <button type="button" onClick={() => setTab('orders')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'orders' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            Narudžbenice PO ({orders.length})
          </button>
          <button type="button" onClick={() => setTab('qc')} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'qc' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            QC / Logistika ({qcs.length})
          </button>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${qaBadge}`}>
          QA Kontrola: {qaForm.qa_status}
        </span>
      </div>

      {/* TAB: PONUDE */}
      {tab === 'offers' && (
        <div className="overflow-x-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border rounded-lg px-3 py-2 text-xs">
            <span className="text-slate-600">Vrijednost projekta (zbir čekiranih ponuda bez PDV):</span>
            <strong className="text-sm text-emerald-700 font-mono">{checkedOffersTotal.toLocaleString()} EUR</strong>
          </div>
          {offers.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">Nema kreiranih ponuda za ovaj projekat.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2 w-10">U zbir</th>
                  <th className="px-3 py-2">Šifra ponude</th>
                  <th className="px-3 py-2">Valuta</th>
                  <th className="px-3 py-2">Bez PDV</th>
                  <th className="px-3 py-2">Sa PDV</th>
                  <th className="px-3 py-2">Marža</th>
                  <th className="px-3 py-2 text-right">Pregled</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {offers.map((o) => (
                  <tr key={o.id} onClick={() => setSelectedOffer(o)} className="hover:bg-slate-50 cursor-pointer">
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={!!o.include_in_budget}
                        onChange={() => toggleOfferBudget(o)}
                        className="w-4 h-4 accent-emerald-600 cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2 font-mono font-medium text-slate-900">{o.offer_code}</td>
                    <td className="px-3 py-2">{o.currency || 'EUR'}</td>
                    <td className="px-3 py-2">{Number(o.total_net || o.client_price_net || 0).toLocaleString()}</td>
                    <td className="px-3 py-2 font-semibold">{Number(o.total_gross || o.client_price_gross || 0).toLocaleString()}</td>
                    <td className="px-3 py-2">{o.margin_pct ? `${o.margin_pct}%` : '-'}</td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSelectedOffer(o); }} className="px-2.5 py-1 rounded border text-xs font-medium bg-white">
                        Otvori ponudu
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB: QA KONTROLOR & DETALJI */}
      {tab === 'qa' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tip projekta</label>
              <input value={qaForm.project_type} onChange={(e) => setQaForm({ ...qaForm, project_type: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ciljani rok isporuke</label>
              <input type="date" value={qaForm.target_delivery_date} onChange={(e) => setQaForm({ ...qaForm, target_delivery_date: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Odgovorni menadžer</label>
              <input value={qaForm.project_manager} onChange={(e) => setQaForm({ ...qaForm, project_manager: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Status QA kontrole (Drugi kontrolor)</label>
              <select value={qaForm.qa_status} onChange={(e) => setQaForm({ ...qaForm, qa_status: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="PENDING">PENDING — Čeka provjeru kontrolora</option>
                <option value="APPROVED">APPROVED — Odobreno za RFQ i Ponudu</option>
                <option value="REJECTED">REJECTED — Vraćeno na doradu (Hard-Stop)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ime QA kontrolora</label>
              <input value={qaForm.qa_verified_by} onChange={(e) => setQaForm({ ...qaForm, qa_verified_by: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Bilješke QA kontrolora</label>
              <input value={qaForm.qa_notes} onChange={(e) => setQaForm({ ...qaForm, qa_notes: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="bg-slate-50 border rounded-lg p-3">
            <div className="text-xs font-semibold text-slate-700 mb-2">Stage-Gate kontrolne tačke (G0–G7)</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-600">
              {GATES.map((g) => (
                <div key={g.code} className={project?.stage_gate === g.code ? 'font-bold text-slate-900' : ''}>
                  • {g.label}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button type="button" onClick={saveQaAndMeta} disabled={savingQa} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50">
              {savingQa ? 'Čuvanje...' : 'Sačuvaj QA kontrolu i detalje'}
            </button>
            {msg && <span className="text-xs text-slate-600">{msg}</span>}
          </div>
        </div>
      )}

      {/* TAB: RFQ */}
      {tab === 'rfqs' && (
        <div className="text-sm">
          {rfqs.length === 0 ? <p className="text-slate-500 py-4">Nema povezanih RFQ zahtjeva.</p> : (
            <ul className="divide-y">
              {rfqs.map((r) => (
                <li key={r.id} className="py-2 flex justify-between">
                  <span className="font-mono">{r.rfq_code || r.id.slice(0, 8)}</span>
                  <span className="text-slate-600">{r.status || 'OPEN'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="text-sm">
          {orders.length === 0 ? <p className="text-slate-500 py-4">Nema povezanih narudžbenica (PO).</p> : (
            <ul className="divide-y">
              {orders.map((p) => (
                <li key={p.id} className="py-2 flex justify-between">
                  <span className="font-mono font-medium">{p.po_number}</span>
                  <span className="text-slate-600">{p.status || 'DRAFT'} · {p.currency || 'USD'} {p.total_amount || 0}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* TAB: QC */}
      {tab === 'qc' && (
        <div className="text-sm">
          {qcs.length === 0 ? <p className="text-slate-500 py-4">Nema povezanih QC inspekcija.</p> : (
            <ul className="divide-y">
              {qcs.map((q) => (
                <li key={q.id} className="py-2 flex justify-between">
                  <span className="font-medium">{q.inspection_type || 'PSI'}</span>
                  <span className="text-slate-600">{q.result || 'PENDING'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ELEKTRONSKI PREGLED PONUDE (MODAL + PDF/ŠTAMPA) */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <div className="text-xs uppercase text-slate-500">Annectit Development FZCO · Elektronska ponuda</div>
                <h3 className="text-lg font-bold font-mono">{selectedOffer.offer_code}</h3>
              </div>
              <div className="flex gap-2 print:hidden">
                <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium">
                  Štampaj / PDF
                </button>
                <button type="button" onClick={() => setSelectedOffer(null)} className="px-3 py-1.5 rounded-lg border text-xs font-medium">
                  Zatvori
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg">
              <div><span className="text-slate-500 block">Valuta</span><strong>{selectedOffer.currency || 'EUR'}</strong></div>
              <div><span className="text-slate-500 block">Incoterms</span><strong>{selectedOffer.incoterms || 'DDP'}</strong></div>
              <div><span className="text-slate-500 block">Ukupno bez PDV</span><strong>{Number(selectedOffer.total_net || selectedOffer.client_price_net || 0).toLocaleString()}</strong></div>
              <div><span className="text-slate-500 block">Ukupno sa PDV</span><strong>{Number(selectedOffer.total_gross || selectedOffer.client_price_gross || 0).toLocaleString()}</strong></div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="p-2 border">#</th>
                    <th className="p-2 border">Šifra</th>
                    <th className="p-2 border">Opis stavke</th>
                    <th className="p-2 border">Kol.</th>
                    <th className="p-2 border">Jed.</th>
                    <th className="p-2 border text-right">Cijena</th>
                    <th className="px-2 py-2 text-right">Ukupno (EUR)</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(selectedOffer.items_json) && selectedOffer.items_json.length > 0 ? (
                    selectedOffer.items_json.map((it: any, idx: number) => (
                      <tr key={idx} className="border-t">
                        <td className="p-2 border">{idx + 1}</td>
                        <td className="p-2 border font-mono">{it.code || '-'}</td>
                        <td className="p-2 border">{it.description || '-'}</td>
                        <td className="p-2 border">{it.qty ?? '-'}</td>
                        <td className="p-2 border">{it.unit || '-'}</td>
                        <td className="p-2 border text-right">{it.client_unit_price ?? it.factory_price ?? '-'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-slate-500">Nema sačuvanih stavki u items_json za ovu ponudu.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            
            <div className="mt-4 pt-3 border-t text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800 uppercase">{tx('Komercijalni uslovi i kontrola kvaliteta', 'Commercial Terms & Quality Control')}</div>
              <div>{tx('• Kvalitet: First Class (AAA) fabrička proizvodnja, usklađeno sa CE, EN, BS i UKCA standardima.', '• Quality: First Class (AAA) factory production, compliant with CE, EN, BS, and UKCA standards.')}</div>
              <div>{tx('• Inspekcija: Nezavisna pre-shipment SGS inspekcija prije utovara sa foto-izvještajem kontejnera (CLS).', '• Inspection: Independent pre-shipment SGS inspection prior to loading with Container Loading Supervision (CLS) photo report.')}</div>
              <div>{tx('• Firewall zaštita: Sve stavke su standardizovane pod Annectit šiframa bez otkrivanja izvornih fabrika.', '• Firewall Protection: All items are standardized under Annectit codes without disclosing origin factories.')}</div>
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
