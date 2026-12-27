'use client';

import { useState, FormEvent } from 'react';
import { useLang } from '@/lib/i18n';

export default function MailHubPage() {
  const { lang } = useLang();
  const tx = (sr: string, en: string) => (lang === 'en' ? en : sr);

  const [status, setStatus] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [form, setForm] = useState({ to: '', subject: '', body: '' });

  async function testConnection() {
    setStatus(tx('Provjera Loopia IMAP/SMTP veze...', 'Testing Loopia IMAP/SMTP connection...'));
    const res = await fetch('/api/mail/test-connection');
    const data = await res.json();
    setStatus(res.ok ? tx('Veza sa Loopia serverom je aktivna.', 'Loopia mail connection active.') : `${tx('Greška', 'Error')}: ${data.error || 'Failed'}`);
  }

  async function syncInbox() {
    setStatus(tx('Sinhronizacija pristigle pošte...', 'Syncing inbox...'));
    const res = await fetch('/api/mail/sync', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) { setStatus(`${tx('Greška', 'Error')}: ${data.error || 'Sync failed'}`); return; }
    setMessages(data.messages || []);
    setStatus(tx(`Sinhronizovano poruka: ${(data.messages || []).length}`, `Synced messages: ${(data.messages || []).length}`));
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    setStatus(tx('Slanje poruke...', 'Sending email...'));
    const res = await fetch('/api/mail/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setStatus(`${tx('Greška', 'Error')}: ${data.error || 'Send failed'}`); return; }
    setStatus(tx('Email uspješno poslat.', 'Email sent successfully.'));
    setForm({ to: '', subject: '', body: '' });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Loopia Email Hub</h1>
          <p className="text-sm text-slate-500">{tx('Centralno slanje i prijem RFQ / klijentske pošte (office@annectit.com)', 'Centralized RFQ and client email hub (office@annectit.com)')}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={testConnection} className="px-4 py-2 rounded-lg border bg-white text-sm font-medium">{tx('Testiraj vezu', 'Test Connection')}</button>
          <button type="button" onClick={syncInbox} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">{tx('Sinhronizuj Inbox', 'Sync Inbox')}</button>
        </div>
      </div>

      {status && <div className="p-3 rounded-lg bg-slate-100 border text-sm">{status}</div>}

      <form onSubmit={handleSend} className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="font-semibold text-sm">{tx('Nova poruka', 'Compose Email')}</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Primalac (To)', 'Recipient (To)')}</label><input required type="email" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-medium text-slate-600 mb-1">{tx('Naslov (Subject)', 'Subject')}</label><input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" /></div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">{tx('Tekst poruke', 'Message Body')}</label>
          <textarea required rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">{tx('Pošalji email', 'Send Email')}</button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="p-4 border-b font-semibold text-sm">{tx('Pristigle poruke', 'Inbox Messages')}</div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
            <tr><th className="px-4 py-3">{tx('Od', 'From')}</th><th className="px-4 py-3">{tx('Naslov', 'Subject')}</th><th className="px-4 py-3">{tx('Datum', 'Date')}</th></tr>
          </thead>
          <tbody className="divide-y">
            {messages.length === 0 ? (
              <tr><td colSpan={3} className="px-4 py-6 text-center text-slate-400">{tx('Nema učitanih poruka. Kliknite "Sinhronizuj Inbox".', 'No messages loaded. Click "Sync Inbox".')}</td></tr>
            ) : messages.map((m, i) => (
              <tr key={i}><td className="px-4 py-3">{m.from || '-'}</td><td className="px-4 py-3 font-medium">{m.subject || '-'}</td><td className="px-4 py-3 text-xs">{m.date || '-'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
