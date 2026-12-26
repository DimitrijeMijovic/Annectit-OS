'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LogoutButton() {
  const router = useRouter();
  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }
  return (
    <button
      onClick={handleLogout}
      className="px-3 py-1.5 text-xs font-semibold border border-[#111827] rounded-lg bg-white hover:bg-slate-50"
    >
      Odjava / Sign Out
    </button>
  );
}
