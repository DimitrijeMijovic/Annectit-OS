'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface EmailMsg {
  id: string;
  mailbox: string;
  direction: string;
  from_address: string | null;
  subject: string | null;
  received_at: string | null;
  matched_project_code: string | null;
}

export default function MailPage() {
  const supabase = createClient();
  const [messages, setMessages] = useState<EmailMsg[]>([]);
  const [status, setStatus] = useState('');

  async function loadMessages() {
    const { data } = await supabase
      .from('email_messages')
      .select('id, mailbox, direction, from_address, subject, received_at, matched_project_code')
      .order('created_at', { ascending: false })
      .limit(50);
    setMessages(data || []);
  }

  useEffect(() => {
    loadMessages();
  }, []);

  async function runEndpoint(path: string, label: string) {
    setStatus(`Pokrećem ${label}...`);
    try {
      const res = await fetch(path);
      const text = await res.text();
      setStatus(`${label} (${res.status}): ${text.slice(0, 300)}`);
      loadMessages();
    } catch (err) {
      setStatus(`Greška: ${String(err)}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Loopia Email Hub</h1>
          <p className="text-sm text-slate-500">mailcluster.loopia.se · SMTP:465 / IMAP:993</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => runEndpoint('/api/mail/test-connection', 'Test konekcije')}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium hover:bg-slate-50"
          >
            Test konekcije
          </button>
          <button
            onClick={() => runEndpoint('/api/mail/sync', 'Sinhronizacija')}
            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            Sinhronizuj mejlove
          </button>
        </div>
      </div>

      {status && (
        <div className="p-3 rounded-lg bg-slate-100 border text-xs font-mono break-all">{status}</div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Mailbox</th>
              <th className="px-4 py-3">Smjer</th>
              <th className="px-4 py-3">Od</th>
              <th className="px-4 py-3">Naslov</th>
              <th className="px-4 py-3">Projekat</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {messages.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Nema sinhronizovanih poruka.</td></tr>
            ) : messages.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{m.mailbox}</td>
                <td className="px-4 py-3">{m.direction}</td>
                <td className="px-4 py-3">{m.from_address || '-'}</td>
                <td className="px-4 py-3">{m.subject || '(bez naslova)'}</td>
                <td className="px-4 py-3">{m.matched_project_code || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
