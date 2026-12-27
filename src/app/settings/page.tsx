'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/lib/i18n';

const supabase = createClient();

export default function SettingsPage() {
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({ email: '', full_name: '', password: '', role: 'procurement' });
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function getToken() {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || '';
  }

  async function loadUsers() {
    const token = await getToken();
    const res = await fetch('/api/admin/users', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 403) {
      setAuthorized(false);
      return;
    }
    const json = await res.json();
    setAuthorized(true);
    setUsers(json.users || []);
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    const token = await getToken();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setMsg(`Greška: ${json.error}`);
    } else {
      setForm({ email: '', full_name: '', password: '', role: 'procurement' });
      setMsg('Korisnik je kreiran.');
      loadUsers();
    }
  }

  async function updateUser(user_id: string, payload: Record<string, any>) {
    const token = await getToken();
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id, ...payload }),
    });
    const json = await res.json();
    if (!res.ok) setMsg(`Greška: ${json.error}`);
    else {
      setMsg('Izmjena sačuvana.');
      loadUsers();
    }
  }

  async function deleteUser(user_id: string, email: string) {
    if (!confirm(`Trajno obrisati korisnika ${email}?`)) return;
    const token = await getToken();
    const res = await fetch('/api/admin/users', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id }),
    });
    const json = await res.json();
    if (!res.ok) setMsg(`Greška: ${json.error}`);
    else {
      setMsg('Korisnik obrisan.');
      loadUsers();
    }
  }

  if (authorized === null) return <div className="p-6 text-sm text-slate-500">Provjera prava pristupa...</div>;
  if (authorized === false) return <div className="p-6 text-sm text-red-600 font-medium">Pristup odbijen. Podešavanja su dostupna samo administratoru.</div>;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{tx(tx('Podešavanja · Admin Security Panel', 'Settings · Admin Security Panel'), 'Settings · Admin Security Panel')}</h1>
          <p className="text-xs text-slate-500">{tx(tx('Upravljanje korisnicima, ulogama, lozinkama i blokadom naloga', 'Manage users, roles, passwords, and account suspension'), 'Manage users, roles, passwords, and account suspension')}</p>
        </div>
        <a href="/" className="px-3 py-1.5 rounded-lg border text-xs font-medium">{tx(tx('Nazad', 'Back'), 'Back')}</a>
      </div>

      <form onSubmit={handleCreate} className="bg-white border rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Ime i prezime', 'Full Name'), 'Full Name')}</label>
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Lozinka (min. 8)', 'Password (min. 8)'), 'Password (min. 8)')}</label>
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx(tx('Uloga', 'Role'), 'Role')}</label>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm">
            <option value="admin">Admin</option>
            <option value="procurement">Procurement</option>
            <option value="qa_controller">{tx(tx('QA Kontrolor', 'QA Controller'), 'QA Controller')}</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="py-2 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50">
          {loading ? tx('Kreiranje...', 'Creating...') : tx('+ Dodaj korisnika', '+ Add User')}
        </button>
      </form>

      {msg && <div className="text-xs px-3 py-2 rounded-lg bg-slate-100 text-slate-800">{msg}</div>}

      <div className="bg-white border rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{tx(tx('Korisnik', 'User'), 'User')}</th>
              <th className="px-4 py-3">{tx(tx('Uloga', 'Role'), 'Role')}</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">{tx(tx('Akcije', 'Actions'), 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u.user_id}>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{u.full_name || '-'}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => updateUser(u.user_id, { role: e.target.value })}
                    className="border rounded px-2 py-1 text-xs"
                  >
                    <option value="admin">Admin</option>
                    <option value="procurement">Procurement</option>
                    <option value="qa_controller">{tx(tx('QA Kontrolor', 'QA Controller'), 'QA Controller')}</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    {u.active ? tx('Aktivan', 'Active') : tx('Blokiran', 'Blocked')}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      const pw = prompt(`Unesite novu lozinku za ${u.email} (min. 8 znakova):`);
                      if (pw) updateUser(u.user_id, { password: pw });
                    }}
                    className="px-2.5 py-1 rounded border text-xs"
                  >
                    Lozinka
                  </button>
                  <button
                    type="button"
                    onClick={() => updateUser(u.user_id, { active: !u.active })}
                    className="px-2.5 py-1 rounded border text-xs"
                  >
                    {u.active ? tx('Blokiraj', 'Block') : tx('Odblokiraj', 'Unblock')}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteUser(u.user_id, u.email)}
                    className="px-2.5 py-1 rounded border border-red-200 text-red-700 text-xs"
                  >
                    Obriši
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
