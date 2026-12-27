'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';
import { COUNTRIES } from '@/lib/options';

export default function FactoriesPage() {
  const supabase = createClient();
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [factories, setFactories] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    factory_name: '',
    country: 'China',
    city: '',
    product_category: '',
    contact_person: '',
    email: '',
    phone: '',
    wechat_whatsapp: '',
    website: '',
  });

  async function loadData() {
    const { data } = await supabase.from('factories').select('*').order('created_at', { ascending: false });
    setFactories(data || []);
  }

  useEffect(() => { loadData(); }, []);
  function startEdit(f: any) {
    setEditingId(f.id);
    setForm({ factory_name: f.factory_name || "", country: f.country || "", city: f.city || "", product_category: f.product_category || "", contact_person: f.contact_person || "", email: f.email || "", phone: f.phone || "", wechat_whatsapp: f.wechat_whatsapp || "", website: f.website || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function handleDeleteRow(id: string) { if (!window.confirm(tx("Obrisati zapis?", "Delete record?"))) return; await supabase.from("factories").delete().eq("id", id); loadData(); }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      factory_name: form.factory_name.trim(),
      country: form.country.trim() || null,
      city: form.city.trim() || null,
      product_category: form.product_category.trim() || null,
      contact_person: form.contact_person.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      wechat_whatsapp: form.wechat_whatsapp.trim() || null,
      website: form.website.trim() || null,
    };
    const { error } = editingId ? await supabase.from('factories').update(payload).eq('id', editingId) : await supabase.from('factories').insert(payload);
    if (error) { setStatus(`${tx('Greška', 'Error')}: ${error.message}`); return; }
    setStatus(tx('Fabrika dodata u bazu.', 'Factory added to database.'));
    setEditingId(null);
    setForm({ factory_name: '', country: 'China', city: '', product_category: '', contact_person: '', email: '', phone: '', wechat_whatsapp: '', website: '' });
    loadData();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{tx('Fabrike (Kina / EU)', 'Factories (China / EU)')}</h1>
        <p className="text-sm text-slate-500">{tx('Registar verifikovanih proizvođača i kontakata', 'Verified manufacturer directory and contacts')}</p>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Naziv fabrike', 'Factory Name')}</label><input required value={form.factory_name} onChange={(e) => setForm({ ...form, factory_name: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Država', 'Country')}</label><select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm"><option value="">--</option>{COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Grad', 'City')}</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Kategorija proizvoda', 'Product Category')}</label><input value={form.product_category} onChange={(e) => setForm({ ...form, product_category: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Kontakt osoba', 'Contact Person')}</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Telefon', 'Phone')}</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">WeChat / WhatsApp</label><input value={form.wechat_whatsapp} onChange={(e) => setForm({ ...form, wechat_whatsapp: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Web sajt', 'Website')}</label><input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{editingId ? tx('Sačuvaj izmjene', 'Save Changes') : tx('Sačuvaj fabriku', 'Save Factory')}</button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx('Fabrika', 'Factory')}</th>
              <th className="px-4 py-3">{tx('Lokacija', 'Location')}</th>
              <th className="px-4 py-3">{tx('Kategorija', 'Category')}</th>
              <th className="px-4 py-3">{tx('Kontakt', 'Contact')}</th><th className="px-4 py-3 text-right">{tx('Akcija', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {factories.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">{tx('Nema unesenih fabrika.', 'No factories found.')}</td></tr>
            ) : factories.map((f) => (
              <tr key={f.id}>
                <td className="px-4 py-3 font-semibold">{f.factory_name}</td>
                <td className="px-4 py-3">{f.city ? `${f.city}, ` : ''}{f.country || '-'}</td>
                <td className="px-4 py-3">{f.product_category || '-'}</td>
                <td className="px-4 py-3 text-xs">{f.email || '-'} · {f.phone || f.wechat_whatsapp || '-'}</td><td className="px-4 py-3 text-right space-x-2"><button type="button" onClick={() => startEdit(f)} className="px-2 py-1 rounded border text-xs font-medium">{tx('Izmijeni', 'Edit')}</button><button type="button" onClick={() => handleDeleteRow(f.id)} className="px-2 py-1 rounded border border-red-200 text-red-600 text-xs font-medium">{tx('Obriši', 'Delete')}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
