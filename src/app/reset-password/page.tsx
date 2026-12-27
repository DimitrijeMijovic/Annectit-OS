'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useLang, LanguageSwitcher } from '@/lib/i18n';

const supabase = createClient();

export default function ResetPasswordPage() {
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setMsg(tx('Lozinka mora imati najmanje 8 znakova.', 'Password must be at least 8 characters.'));
    if (password !== confirm) return setMsg(tx('Lozinke se ne poklapaju.', 'Passwords do not match.'));
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    setMsg(error ? `${tx('Greška', 'Error')}: ${error.message}` : tx('Lozinka je uspješno promijenjena.', 'Password updated successfully.'));
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <form onSubmit={handleUpdate} className="bg-white border rounded-xl p-6 w-full max-w-md space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">{tx('Nova lozinka · Annectit OS', 'New Password · Annectit OS')}</h1>
          <LanguageSwitcher />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Nova lozinka (min. 8 znakova)', 'New Password (min. 8 chars)')}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Potvrdi novu lozinku', 'Confirm New Password')}</label>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <button type="submit" disabled={loading} className="w-full py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50">
          {loading ? tx('Čuvanje...', 'Saving...') : tx('Sačuvaj novu lozinku', 'Save New Password')}
        </button>
        {msg && <p className="text-xs text-slate-700">{msg}</p>}
      </form>
    </div>
  );
}
