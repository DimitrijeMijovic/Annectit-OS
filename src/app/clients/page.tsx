'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';
import { COUNTRIES } from '@/lib/options';

export default function ClientsPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [clients, setClients] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    company_name: '',
    country: '',
    contact_person: '',
    email: '',
    phone: '',
    vat_number: '',
  });

  async function loadData() {
    const { data } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    setClients(data || []);
  }

  useEffect(() => { loadData(); }, []);
  function startEdit(c: any) {
    setEditingId(c.id);
    setForm({ company_name: c.company_name || "", country: c.country || "", contact_person: c.contact_person || "", email: c.email || "", phone: c.phone || "", vat_number: c.vat_number || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function handleDeleteRow(id: string) { if (!window.confirm(tx("Obrisati zapis?", "Delete record?"))) return; await supabase.from("clients").delete().eq("id", id); loadData(); }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      company_name: form.company_name.trim(),
      country: form.country.trim() || null,
      contact_person: form.contact_person.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      vat_number: form.vat_number.trim() || null,
    };
    const { error } = editingId ? await supabase.from('clients').update(payload).eq('id', editingId) : await supabase.from('clients').insert(payload);
    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setStatus(tx('Klijent dodat u bazu.', 'Client added to database.'));
    setEditingId(null);
    setForm({ company_name: '', country: '', contact_person: '', email: '', phone: '', vat_number: '' });
    loadData();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('Klijenti', 'Clients')}</h1>
        <p className="text-sm text-slate-500">{tx('Registar klijenata (zaštićeno Firewall-om od fabrika)', 'Client directory (Firewall-protected from factories)')}</p>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Naziv kompanije / klijenta', 'Company / Client Name')}</label><input required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Država', 'Country')}</label><select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">--</option>{COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Kontakt osoba', 'Contact Person')}</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Telefon', 'Phone')}</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('PIB / VAT broj', 'VAT / Tax ID')}</label><input value={form.vat_number} onChange={(e) => setForm({ ...form, vat_number: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{editingId ? tx('Sačuvaj izmjene', 'Save Changes') : tx('Sačuvaj klijenta', 'Save Client')}</button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Kompanija', 'Company')}</th>
              <th className="px-4 py-3">{tx('Država', 'Country')}</th>
              <th className="px-4 py-3">{tx('Kontakt osoba', 'Contact Person')}</th>
              <th className="px-4 py-3">Email / Tel</th><th className="px-4 py-3 text-right">{tx('Akcija', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {clients.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">{tx('Nema unesenih klijenata.', 'No clients found.')}</td></tr>
            ) : clients.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-semibold">{c.company_name}</td>
                <td className="px-4 py-3">{c.country || '-'}</td>
                <td className="px-4 py-3">{c.contact_person || '-'}</td>
                <td className="px-4 py-3 text-xs">{c.email || '-'} · {c.phone || '-'}</td><td className="px-4 py-3 text-right space-x-2"><button type="button" onClick={() => startEdit(c)} className="px-2 py-1 rounded border text-xs font-medium">{tx('Izmijeni', 'Edit')}</button><button type="button" onClick={() => handleDeleteRow(c.id)} className="px-2 py-1 rounded border border-red-200 text-red-600 text-xs font-medium">{tx('Obriši', 'Delete')}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
