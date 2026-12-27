'use client';

import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const { lang: loginLang } = useLang();
  const tx = (sr: string, en: string) => (loginLang === 'en' ? en : sr);
  const [email, setEmail] = useState('dimitrije@annectit.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (signInErr) {
      setError(signInErr.message);
      return;
    }
    router.push('/');
    router.refresh();
  }

  
  async function handleForgotPassword() {
    const targetEmail = (typeof email === 'string' && email.trim()) ? email.trim() : (prompt('Unesite email adresu za reset lozinke:') || '').trim();
    if (!targetEmail) return;
    const { error } = await createClient().auth.resetPasswordForEmail(targetEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    alert(error ? `Greška: ${error.message}` : 'Link za promjenu lozinke je poslat na vaš email.');
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#F8FAFC]">
      <div className="w-full max-w-md bg-white border border-[#111827] rounded-2xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-4 h-1">
          <div className="bg-[#CE1126]" />
          <div className="bg-[#00732F]" />
          <div className="bg-[#E5E7EB]" />
          <div className="bg-[#111827]" />
        </div>

        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <img src="/logos/Annectit_Logo_Dark.svg" alt="Annectit" className="h-8 w-auto" />
            <p className="text-xs uppercase tracking-widest text-slate-500">
              Procurement OS &middot; Dubai, UAE &middot; Server RBAC Active
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Email (annectit.com)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#111827] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]"
                placeholder="dimitrije@annectit.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Password / Lozinka
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#111827] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]"
                placeholder="••••••••••••"
              />
            </div>

            {error && (
              <div className="p-3 text-xs rounded-lg bg-[#FEF2F2] border border-[#EF4444] text-[#991B1B]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#111827] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? 'Provjera pristupa...' : 'Prijava / Sign In'}
            </button>
            <div className="pt-2 text-center">
          <button type="button" onClick={handleForgotPassword} className="text-xs text-slate-600 underline hover:text-slate-900">
            {tx('Zaboravljena lozinka? Pošalji link na email', 'Forgot password? Send reset link to email')}
          </button>
        </div>
      </form>

          <div className="pt-4 border-t border-slate-200 flex gap-2">
            <button
              type="button"
              onClick={() => setEmail('dimitrije@annectit.com')}
              className="flex-1 text-xs py-1.5 px-2 border border-[#111827] rounded-lg hover:bg-slate-50"
            >
              Admin: dimitrije@
            </button>
            <button
              type="button"
              onClick={() => setEmail('lav@annectit.com')}
              className="flex-1 text-xs py-1.5 px-2 border border-[#111827] rounded-lg hover:bg-slate-50"
            >
              Probni PM: lav@
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
