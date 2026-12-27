'use client';

import { useEffect, useState, FormEvent } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Factory {
  id: string;
  factory_code: string;
  factory_name: string;
  region: string | null;
  country: string | null;
  city: string | null;
  product_division: string | null;
  quality_class: string | null;
  certifications: string | null;
  export_email: string | null;
  phone: string | null;
  status: string | null;
}

export default function FactoriesPage() {
  const supabase = createClient();
  const [factories, setFactories] = useState<Factory[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    factory_code: '',
    factory_name: '',
    region: 'CHINA',
    country: 'China',
    city: '',
    nearest_port: '',
    product_division: '',
    quality_class: 'AAA',
    certifications: 'CE, EN',
    typical_moq: '',
    avg_lead_time_days: '',
    indicative_price_range: '',
    export_email: '',
    contact_person: '',
    phone: '',
    whatsapp: '',
    wechat: '',
    website: '',
  });

  async function loadData() {
    setLoading(true);
    const { data } = await supabase.from('factories').select('*').order('created_at', { ascending: false });
    setFactories(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('Čuvanje...');
    const { error } = await supabase.from('factories').insert({
      ...form,
      avg_lead_time_days: form.avg_lead_time_days ? Number(form.avg_lead_time_days) : null,
      status: 'ACTIVE',
    });
    if (error) {
      setStatus(`Greška: ${error.message}`);
      return;
    }
    setStatus('Fabrika uspješno dodata u registar.');
    setShowForm(false);
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Registar Fabrika (Kina / EU)</h1>
          <p className="text-sm text-slate-500">Direktni proizvođači, sertifikati i kontakti</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          {showForm ? 'Zatvori formu' : '+ Nova fabrika'}
        </button>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input required placeholder="Šifra (npr. FAC-CN-001)" value={form.factory_code} onChange={(e) => setForm({ ...form, factory_code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input required placeholder="Naziv fabrike" value={form.factory_name} onChange={(e) => setForm({ ...form, factory_name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="CHINA">CHINA</option>
            <option value="EUROPE">EUROPE</option>
          </select>
          <input placeholder="Država" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Grad" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Najbliža luka" value={form.nearest_port} onChange={(e) => setForm({ ...form, nearest_port: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Divizija / kategorija" value={form.product_division} onChange={(e) => setForm({ ...form, product_division: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Klasa kvaliteta (AAA)" value={form.quality_class} onChange={(e) => setForm({ ...form, quality_class: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Sertifikati (CE, EN, BS...)" value={form.certifications} onChange={(e) => setForm({ ...form, certifications: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="MOQ" value={form.typical_moq} onChange={(e) => setForm({ ...form, typical_moq: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" placeholder="Lead time (dani)" value={form.avg_lead_time_days} onChange={(e) => setForm({ ...form, avg_lead_time_days: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Indikativna cijena (EXW/FOB)" value={form.indicative_price_range} onChange={(e) => setForm({ ...form, indicative_price_range: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Kontakt osoba" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="email" placeholder="Export Email" value={form.export_email} onChange={(e) => setForm({ ...form, export_email: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="WhatsApp" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="WeChat" value={form.wechat} onChange={(e) => setForm({ ...form, wechat: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
              Sačuvaj fabriku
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
              <th className="px-4 py-3">Region / Država</th>
              <th className="px-4 py-3">Kategorija</th>
              <th className="px-4 py-3">Klasa / Sertifikati</th>
              <th className="px-4 py-3">Kontakt</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Učitavanje...</td></tr>
            ) : factories.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Registar fabrika je prazan.</td></tr>
            ) : factories.map((f) => (
              <tr key={f.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{f.factory_code}</td>
                <td className="px-4 py-3">{f.factory_name}</td>
                <td className="px-4 py-3">{f.region} / {f.country || '-'}</td>
                <td className="px-4 py-3">{f.product_division || '-'}</td>
                <td className="px-4 py-3">{f.quality_class || '-'} · {f.certifications || '-'}</td>
                <td className="px-4 py-3 text-xs">{f.export_email || '-'}<br />{f.phone || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
