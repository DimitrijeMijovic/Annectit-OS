import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import type { MailboxAddress, MessageType } from '../rbac';

export interface MailboxCredentials {
  mailbox: MailboxAddress;
  user: string;
  pass: string;
}

export function getLoopiaConfig() {
  return {
    smtpHost: process.env.LOOPIA_SMTP_HOST || 'mailcluster.loopia.se',
    smtpPort: Number(process.env.LOOPIA_SMTP_PORT || 465),
    smtpSecure: (process.env.LOOPIA_SMTP_SECURE ?? 'true') === 'true',
    imapHost: process.env.LOOPIA_IMAP_HOST || 'mailcluster.loopia.se',
    imapPort: Number(process.env.LOOPIA_IMAP_PORT || 993),
    imapSecure: (process.env.LOOPIA_IMAP_SECURE ?? 'true') === 'true',
  };
}

export function getMailboxCredentials(mailbox: MailboxAddress): MailboxCredentials {
  const map: Record<MailboxAddress, { user?: string; pass?: string }> = {
    'office@annectit.com': {
      user: process.env.LOOPIA_OFFICE_USER || 'office@annectit.com',
      pass: process.env.LOOPIA_OFFICE_PASS,
    },
    'dimitrije@annectit.com': {
      user: process.env.LOOPIA_DIMITRIJE_USER || 'dimitrije@annectit.com',
      pass: process.env.LOOPIA_DIMITRIJE_PASS,
    },
    'lav@annectit.com': {
      user: process.env.LOOPIA_LAV_USER || 'lav@annectit.com',
      pass: process.env.LOOPIA_LAV_PASS,
    },
  };

  const entry = map[mailbox];
  if (!entry?.user || !entry?.pass) {
    throw new Error(`Missing Loopia credentials in environment for ${mailbox}`);
  }
  return { mailbox, user: entry.user, pass: entry.pass };
}

export function getConfiguredMailboxes(): MailboxAddress[] {
  const all: MailboxAddress[] = ['office@annectit.com', 'dimitrije@annectit.com', 'lav@annectit.com'];
  return all.filter((mb) => {
    try {
      getMailboxCredentials(mb);
      return true;
    } catch {
      return false;
    }
  });
}

export function runFirewallCheck(params: {
  messageType: MessageType;
  subject: string;
  bodyText: string;
  forbiddenTokens: string[];
}): { passed: boolean; leakedTokens: string[] } {
  const haystack = `${params.subject}\n${params.bodyText}`.toLowerCase();
  const leakedTokens = params.forbiddenTokens
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && haystack.includes(t.toLowerCase()));

  return { passed: leakedTokens.length === 0, leakedTokens };
}

export function buildAnnectitSignatureHtml(
  senderName: string,
  senderEmail: MailboxAddress,
  roleTitle: string
): string {
  return `
<div style="margin-top:24px;padding-top:14px;border-top:1px solid #111827;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111827;">
  <div style="display:flex;height:3px;width:160px;margin-bottom:10px;">
    <span style="flex:1;background:#CE1126;"></span>
    <span style="flex:1;background:#00732F;"></span>
    <span style="flex:1;background:#E5E7EB;"></span>
    <span style="flex:1;background:#111827;"></span>
  </div>
  <strong style="font-size:13px;">${senderName}</strong> &middot; <span style="color:#4B5563;">${roleTitle}</span><br/>
  <strong>Annectit Development FZCO</strong> &middot; Dubai, United Arab Emirates<br/>
  Email: <a href="mailto:${senderEmail}" style="color:#111827;">${senderEmail}</a> |
  Tel/WhatsApp: +971 54 287 8882 / +382 67 022 220<br/>
  <span style="font-size:10px;color:#6B7280;">Confidential &middot; Annectit Procurement OS &middot; Commercial Firewall Protected</span>
</div>`;
}

export async function sendViaLoopiaSmtp(params: {
  mailbox: MailboxAddress;
  to: string[];
  cc?: string[];
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  attachments?: Array<{ filename: string; contentBase64: string; contentType?: string }>;
}) {
  const cfg = getLoopiaConfig();
  const creds = getMailboxCredentials(params.mailbox);

  const transporter = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpSecure,
    auth: { user: creds.user, pass: creds.pass },
    tls: { minVersion: 'TLSv1.2' },
  });

  const senderMap: Record<MailboxAddress, { name: string; title: string }> = {
    'office@annectit.com': { name: 'Annectit Procurement Desk', title: 'Global Sourcing & QC' },
    'dimitrije@annectit.com': { name: 'Dimitrije Mijovic', title: 'Managing Director & Senior Procurement PM' },
    'lav@annectit.com': { name: 'Lav Mijovic', title: 'Project Coordinator' },
  };
  const sender = senderMap[params.mailbox];

  const html =
    params.bodyHtml ||
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#111827;white-space:pre-wrap;">${params.bodyText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')}</div>${buildAnnectitSignatureHtml(sender.name, params.mailbox, sender.title)}`;

  const info = await transporter.sendMail({
    from: `"${sender.name} | Annectit" <${creds.user}>`,
    to: params.to.join(', '),
    cc: params.cc?.length ? params.cc.join(', ') : undefined,
    subject: params.subject,
    text: params.bodyText,
    html,
    attachments: (params.attachments || []).map((att) => ({
      filename: att.filename,
      content: Buffer.from(att.contentBase64, 'base64'),
      contentType: att.contentType,
    })),
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
  };
}

export interface SyncedInboundMessage {
  mailbox: MailboxAddress;
  externalMessageId: string;
  fromAddress: string;
  toAddresses: string;
  subject: string;
  bodyText: string;
  receivedAt: string;
  matchedRfqCode: string | null;
  matchedProjectCode: string | null;
  attachments: Array<{ filename: string; contentType: string; size: number }>;
}

export async function fetchUnseenViaLoopiaImap(
  mailbox: MailboxAddress,
  maxMessages = 25
): Promise<SyncedInboundMessage[]> {
  const cfg = getLoopiaConfig();
  const creds = getMailboxCredentials(mailbox);

  const client = new ImapFlow({
    host: cfg.imapHost,
    port: cfg.imapPort,
    secure: cfg.imapSecure,
    auth: { user: creds.user, pass: creds.pass },
    logger: false,
  });

  const results: SyncedInboundMessage[] = [];
  await client.connect();

  const lock = await client.getMailboxLock('INBOX');
  try {
    const searchRes = await client.search({ seen: false });
    const uids = Array.isArray(searchRes) ? searchRes : [];
    const targetUids = uids.slice(-maxMessages);

    for (const uid of targetUids) {
      const msg = await client.fetchOne(uid, { source: true, envelope: true, internalDate: true });
      if (!msg || !msg.source) continue;

      const parsed = await simpleParser(msg.source);
      const subject = parsed.subject || '(No Subject)';
      const bodyText = (parsed.text || '').slice(0, 20000);
      const searchBlob = `${subject} ${bodyText}`;

      const rfqMatch = searchBlob.match(/RFQ-\d{4}-\d{3,4}(?:-[A-Z]{2})?/i);
      const projMatch = searchBlob.match(/ANN-\d{4}-\d{3,4}/i);

      results.push({
        mailbox,
        externalMessageId: parsed.messageId || `loopia-${mailbox}-${uid}`,
        fromAddress: parsed.from?.value?.[0]?.address || 'unknown@sender',
        toAddresses: parsed.to
          ? (Array.isArray(parsed.to) ? parsed.to : [parsed.to])
              .flatMap((t) => t.value.map((v) => v.address))
              .filter(Boolean)
              .join(', ')
          : mailbox,
        subject,
        bodyText,
        receivedAt: (parsed.date || new Date()).toISOString(),
        matchedRfqCode: rfqMatch ? rfqMatch[0].toUpperCase() : null,
        matchedProjectCode: projMatch ? projMatch[0].toUpperCase() : null,
        attachments: (parsed.attachments || []).map((a) => ({
          filename: a.filename || 'attachment',
          contentType: a.contentType || 'application/octet-stream',
          size: a.size || 0,
        })),
      });

      await client.messageFlagsAdd(uid, ['\\Seen']);
    }
  } finally {
    lock.release();
    await client.logout();
  }

  return results;
}

export async function verifyLoopiaMailbox(mailbox: MailboxAddress) {
  const cfg = getLoopiaConfig();
  const creds = getMailboxCredentials(mailbox);

  const transporter = nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.smtpSecure,
    auth: { user: creds.user, pass: creds.pass },
  });
  await transporter.verify();

  const imap = new ImapFlow({
    host: cfg.imapHost,
    port: cfg.imapPort,
    secure: cfg.imapSecure,
    auth: { user: creds.user, pass: creds.pass },
    logger: false,
  });
  await imap.connect();
  await imap.logout();

  return { mailbox, smtp: 'OK', imap: 'OK', host: cfg.smtpHost };
}
