import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedProfile, validateMailboxPermission } from '@/lib/rbac';
import { runFirewallCheck, sendViaLoopiaSmtp } from '@/lib/mail/loopia';
import { createAdminSupabase } from '@/lib/supabase/admin';

const SendMailSchema = z.object({
  mailbox: z.enum(['office@annectit.com', 'dimitrije@annectit.com', 'lav@annectit.com']),
  messageType: z.enum([
    'factory_rfq', 'factory_quote', 'factory_po',
    'client_offer', 'client_rfi', 'project_update', 'general',
  ]),
  to: z.array(z.string().email()).min(1),
  cc: z.array(z.string().email()).optional(),
  subject: z.string().min(3).max(250),
  bodyText: z.string().min(5),
  projectId: z.string().uuid().optional(),
  rfqId: z.string().uuid().optional(),
  factoryId: z.string().uuid().optional(),
  humanApproved: z.literal(true),
  attachments: z
    .array(
      z.object({
        filename: z.string().min(1),
        contentBase64: z.string().min(1),
        contentType: z.string().optional(),
      })
    )
    .optional(),
});

export async function POST(request: Request) {
  try {
    const profile = await getAuthenticatedProfile();
    if (!profile) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = SendMailSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 });
    }

    const data = parsed.data;

    const perm = validateMailboxPermission(profile, data.mailbox, data.messageType);
    if (!perm.allowed) {
      return NextResponse.json({ error: perm.reason }, { status: 403 });
    }

    const adminDb = createAdminSupabase();

    if (profile.role !== 'admin') {
      const { data: matchedFactories } = await adminDb
        .from('factories')
        .select('export_email')
        .in('export_email', data.to.map((e) => e.toLowerCase()));

      if (matchedFactories && matchedFactories.length > 0) {
        return NextResponse.json(
          { error: 'FIREWALL HARD STOP: Restricted accounts cannot email registered factories.' },
          { status: 403 }
        );
      }

      if (data.projectId) {
        const { data: membership } = await adminDb
          .from('project_members')
          .select('id')
          .eq('project_id', data.projectId)
          .eq('user_id', profile.id)
          .maybeSingle();

        if (!membership) {
          return NextResponse.json(
            { error: 'RBAC HARD STOP: User is not assigned to this project.' },
            { status: 403 }
          );
        }
      }
    }

    const forbiddenTokens: string[] = [];
    if (data.messageType === 'factory_rfq' || data.messageType === 'factory_po') {
      if (data.projectId) {
        const { data: proj } = await adminDb
          .from('projects')
          .select('project_name, clients(company_name)')
          .eq('id', data.projectId)
          .maybeSingle();
        if (proj?.project_name) forbiddenTokens.push(proj.project_name);
        const rawClients = (proj as { clients?: { company_name?: string } | Array<{ company_name?: string }> } | null)?.clients;
        const clientObj = Array.isArray(rawClients) ? rawClients[0] : rawClients;
        if (clientObj?.company_name) forbiddenTokens.push(clientObj.company_name);
      }
    } else if (data.messageType === 'client_offer' || data.messageType === 'client_rfi') {
      const { data: factories } = await adminDb.from('factories').select('factory_name, factory_code').limit(300);
      for (const f of factories || []) {
        if (f.factory_name) forbiddenTokens.push(f.factory_name);
        if (f.factory_code) forbiddenTokens.push(f.factory_code);
      }
    }

    const fw = runFirewallCheck({
      messageType: data.messageType,
      subject: data.subject,
      bodyText: data.bodyText,
      forbiddenTokens,
    });

    if (!fw.passed) {
      return NextResponse.json(
        { error: 'COMMERCIAL FIREWALL BLOCKED DISPATCH', leakedTokens: fw.leakedTokens },
        { status: 422 }
      );
    }

    const smtpResult = await sendViaLoopiaSmtp({
      mailbox: data.mailbox,
      to: data.to,
      cc: data.cc,
      subject: data.subject,
      bodyText: data.bodyText,
      attachments: data.attachments,
    });

    await adminDb.from('email_messages').insert({
      mailbox: data.mailbox,
      direction: 'outbound_sent',
      message_type: data.messageType,
      project_id: data.projectId || null,
      rfq_id: data.rfqId || null,
      factory_id: data.factoryId || null,
      external_message_id: smtpResult.messageId,
      from_address: data.mailbox,
      to_addresses: data.to.join(', '),
      subject: data.subject,
      body_text: data.bodyText,
      firewall_verified: true,
      approved_by: profile.email,
      sent_at: new Date().toISOString(),
    });

    await adminDb.from('audit_trail').insert({
      actor_email: profile.email,
      actor_role: profile.role,
      action: 'MAIL_SENT_LOOPIA',
      entity_type: 'email_messages',
      entity_id: smtpResult.messageId,
      details: { mailbox: data.mailbox, to: data.to, messageType: data.messageType, subject: data.subject },
    });

    return NextResponse.json({
      status: 'sent',
      mailbox: data.mailbox,
      messageId: smtpResult.messageId,
      firewallVerified: true,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'SMTP dispatch failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
