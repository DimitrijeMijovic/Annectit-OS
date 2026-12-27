'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Client {
  id: string;
  client_code: string;
  company_name: string;
  country: string | null;
  city: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  vat_number: string | null;
  payment_terms: string | null;
}

export default function ClientsPage() {
  const supabase = createClient();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    client_code: '',
    company_name: '',
    country: '',
    city: '',
    contact_person: '',
    email: '',
    phone: '',
    vat_number: '',
    payment_terms: '',
    notes: '',
  });

  async function loadData() {
    setLoading(true);
    const { data } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    setClients(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje...');
    const { error } = await supabase.from('clients').insert(form);
    if (error) {
      setStatus(`Greška: ${error.message}`);
      return;
    }
    setStatus('Klijent uspješno dodat.');
    setShowForm(false);
    setForm({
      client_code: '',
      company_name: '',
      country: '',
      city: '',
      contact_person: '',
      email: '',
      phone: '',
      vat_number: '',
      payment_terms: '',
      notes: '',
    });
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Klijenti</h1>
          <p className="text-sm text-slate-500">Evidencija investitora, partnera i uslova plaćanja</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          {showForm ? 'Zatvori formu' : '+ Novi klijent'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input required placeholder="Šifra (npr. CLI-UK-001)" value={form.client_code} onChange={(e) => setForm({ ...form, client_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input required placeholder="Naziv firme" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Država" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Grad" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Kontakt osoba" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="VAT / PIB" value={form.vat_number} onChange={(e) => setForm({ ...form, vat_number: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Uslovi plaćanja" value={form.payment_terms} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <textarea placeholder="Napomene" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="md:col-span-3 border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
              Sačuvaj klijenta
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kod</th>
              <th className="px-4 py-3">Kompanija</th>
              <th className="px-4 py-3">Lokacija</th>
              <th className="px-4 py-3">Kontakt</th>
              <th className="px-4 py-3">Uslovi plaćanja</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Učitavanje...</td></tr>
            ) : clients.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Nema unijetih klijenata.</td></tr>
            ) : clients.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{c.client_code}</td>
                <td className="px-4 py-3">{c.company_name}</td>
                <td className="px-4 py-3">{c.city || '-'}, {c.country || '-'}</td>
                <td className="px-4 py-3 text-xs">{c.contact_person || '-'}<br />{c.email || ''}</td>
                <td className="px-4 py-3">{c.payment_terms || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
