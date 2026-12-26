import { redirect } from 'next/navigation';
import { getAuthenticatedProfile } from '@/lib/rbac';
import { createServerSupabase } from '@/lib/supabase/server';
import LogoutButton from '@/components/LogoutButton';

export default async function DashboardPage() {
  const profile = await getAuthenticatedProfile();
  if (!profile) redirect('/login');

  const supabase = await createServerSupabase();
  const isAdmin = profile.role === 'admin';

  const { data: projects } = isAdmin
    ? await supabase
        .from('projects')
        .select('id, project_code, project_name, current_gate, overall_rag, destination_country, incoterms, currency, target_budget_ex_vat')
        .order('created_at', { ascending: false })
    : await supabase.from('v_restricted_projects').select('*');

  const { count: factoryCount } = isAdmin
    ? await supabase.from('factories').select('id', { count: 'exact', head: true })
    : { count: null };

  const { data: recentEmails } = await supabase
    .from('email_messages')
    .select('id, mailbox, direction, message_type, from_address, subject, created_at')
    .order('created_at', { ascending: false })
    .limit(10);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <header className="bg-white border border-[#111827] rounded-2xl overflow-hidden">
        <div className="grid grid-cols-4 h-1">
          <div className="bg-[#CE1126]" />
          <div className="bg-[#00732F]" />
          <div className="bg-[#E5E7EB]" />
          <div className="bg-[#111827]" />
        </div>
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src="/logos/Annectit_Logo_Dark.svg" alt="Annectit" className="h-7 w-auto" />
            <div className="text-xs text-slate-600">
              <div className="font-semibold text-[#111827]">Annectit Procurement OS &middot; Production</div>
              <div>Annectit Development FZCO &middot; Dubai, UAE &middot; Loopia Mail Connected</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                isAdmin
                  ? 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]'
                  : 'bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]'
              }`}
            >
              {profile.full_name} ({profile.email}) &middot; {profile.role.toUpperCase()}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      {!isAdmin && (
        <div className="p-4 rounded-2xl bg-[#FFFBEB] border border-[#F59E0B] text-[#92400E] text-xs font-medium">
          COMMERCIAL FIREWALL ACTIVE (Server RLS): Baza fabrika, fabričke ponude, RFQ-ovi, Landed Cost, OpEx i marže su potpuno zaključani na nivou baze podataka za nalog {profile.email}.
        </div>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#111827] rounded-2xl p-5">
          <div className="text-xs uppercase text-slate-500 font-semibold">Dodijeljeni Projekti</div>
          <div className="text-3xl font-bold mt-1">{projects?.length ?? 0}</div>
        </div>

        <div className="bg-white border border-[#111827] rounded-2xl p-5">
          <div className="text-xs uppercase text-slate-500 font-semibold">Registar Fabrika (Kina / EU)</div>
          <div className="text-3xl font-bold mt-1">
            {isAdmin ? (factoryCount ?? 0) : <span className="text-sm text-[#991B1B]">ADMIN ONLY (ZAKLJUČANO)</span>}
          </div>
        </div>

        <div className="bg-white border border-[#111827] rounded-2xl p-5">
          <div className="text-xs uppercase text-slate-500 font-semibold">Loopia Mailbox Pristup</div>
          <div className="text-sm font-semibold mt-2">
            {isAdmin ? 'office@, dimitrije@, lav@' : profile.assigned_mailbox || 'Nije dodijeljen'}
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#111827] rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider">Baza Projekata (G0–G7)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#111827] text-slate-600">
                <th className="py-2 pr-4">Project Code</th>
                <th className="py-2 pr-4">Destination</th>
                <th className="py-2 pr-4">Incoterms</th>
                <th className="py-2 pr-4">Gate</th>
                <th className="py-2 pr-4">RAG</th>
                {isAdmin && <th className="py-2 text-right">Budget (EX VAT)</th>}
              </tr>
            </thead>
            <tbody>
              {(projects || []).map((p: Record<string, unknown>) => (
                <tr key={String(p.id)} className="border-b border-slate-200">
                  <td className="py-2.5 pr-4 font-semibold">{String(p.project_code)}</td>
                  <td className="py-2.5 pr-4">{String(p.destination_country)}</td>
                  <td className="py-2.5 pr-4">{String(p.incoterms)}</td>
                  <td className="py-2.5 pr-4 font-semibold">{String(p.current_gate)}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold border ${
                        p.overall_rag === 'GREEN'
                          ? 'bg-[#ECFDF5] text-[#065F46] border-[#10B981]'
                          : p.overall_rag === 'RED'
                          ? 'bg-[#FEF2F2] text-[#991B1B] border-[#EF4444]'
                          : 'bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]'
                      }`}
                    >
                      {String(p.overall_rag)}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-2.5 text-right font-mono">
                      {p.target_budget_ex_vat ? `${Number(p.target_budget_ex_vat).toLocaleString()} ${p.currency}` : '-'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-[#111827] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider">Loopia Email Hub (mailcluster.loopia.se)</h2>
          <span className="text-xs text-slate-500">SMTP:465 / IMAP:993</span>
        </div>
        {recentEmails && recentEmails.length > 0 ? (
          <ul className="divide-y divide-slate-200 text-xs">
            {recentEmails.map((m: Record<string, unknown>) => (
              <li key={String(m.id)} className="py-2 flex justify-between gap-4">
                <div>
                  <span className="font-semibold">[{String(m.mailbox)}]</span> {String(m.subject)}
                  <span className="text-slate-500"> &mdash; {String(m.from_address)}</span>
                </div>
                <span className="uppercase text-[11px] font-semibold text-slate-600">{String(m.message_type)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">
            Nema sinhronizovanih poruka. Nakon unosa Loopia kredencijala u Vercel, pokrenite /api/mail/test-connection i /api/mail/sync.
          </p>
        )}
      </section>
    </div>
  );
}
