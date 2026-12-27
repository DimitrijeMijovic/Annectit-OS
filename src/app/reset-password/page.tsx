'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setMsg('Lozinka mora imati najmanje 8 znakova.');
      return;
    }
    if (password !== confirm) {
      setMsg('Lozinke se ne poklapaju.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setMsg(`Greška: ${error.message}`);
    } else {
      setMsg('Lozinka je uspješno promijenjena. Možete se prijaviti.');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <form onSubmit={handleUpdate} className="bg-white border rounded-xl p-6 w-full max-w-md space-y-4 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Nova lozinka · Annectit OS</h1>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Nova lozinka (min. 8 znakova)</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Potvrdi novu lozinku</label>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <button type="submit" disabled={loading} className="w-full py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50">
          {loading ? 'Čuvanje...' : 'Sačuvaj novu lozinku'}
        </button>
        {msg && <p className="text-xs text-slate-700">{msg}</p>}
      </form>
    </div>
  );
}
