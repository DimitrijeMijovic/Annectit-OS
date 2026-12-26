import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/rbac';
import { getConfiguredMailboxes, verifyLoopiaMailbox } from '@/lib/mail/loopia';

export async function GET() {
  const profile = await getAuthenticatedProfile();
  if (!profile || profile.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: ADMIN ONLY' }, { status: 403 });
  }

  const mailboxes = getConfiguredMailboxes();
  const checks = [];
  for (const mb of mailboxes) {
    try {
      checks.push(await verifyLoopiaMailbox(mb));
    } catch (err: unknown) {
      checks.push({
        mailbox: mb,
        smtp: 'ERROR',
        imap: 'ERROR',
        error: err instanceof Error ? err.message : 'Connection failed',
      });
    }
  }

  return NextResponse.json({
    server: process.env.LOOPIA_SMTP_HOST || 'mailcluster.loopia.se',
    configuredCount: mailboxes.length,
    checks,
  });
}
