import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/rbac';
import { fetchUnseenViaLoopiaImap, getConfiguredMailboxes } from '@/lib/mail/loopia';
import { createAdminSupabase } from '@/lib/supabase/admin';

async function runSync(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronValid = process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`;

  if (!cronValid) {
    const profile = await getAuthenticatedProfile();
    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin or CRON_SECRET required' }, { status: 403 });
    }
  }

  const adminDb = createAdminSupabase();
  const mailboxes = getConfiguredMailboxes();
  const summary: Record<string, { fetched: number; inserted: number; error?: string }> = {};

  for (const mailbox of mailboxes) {
    try {
      const messages = await fetchUnseenViaLoopiaImap(mailbox, 25);
      let inserted = 0;

      for (const msg of messages) {
        let projectId: string | null = null;
        let rfqId: string | null = null;
        let factoryId: string | null = null;
        let messageType: 'factory_quote' | 'client_rfi' | 'project_update' | 'general' = 'general';

        if (msg.matchedProjectCode) {
          const { data: proj } = await adminDb
            .from('projects')
            .select('id')
            .eq('project_code', msg.matchedProjectCode)
            .maybeSingle();
          projectId = proj?.id || null;
        }

        if (mailbox !== 'lav@annectit.com') {
          if (msg.matchedRfqCode) {
            const { data: rfq } = await adminDb
              .from('rfqs')
              .select('id, project_id, factory_id')
              .eq('rfq_code', msg.matchedRfqCode)
              .maybeSingle();
            if (rfq) {
              rfqId = rfq.id;
              projectId = projectId || rfq.project_id;
              factoryId = rfq.factory_id;
              messageType = 'factory_quote';
            }
          }
          if (!factoryId) {
            const { data: fac } = await adminDb
              .from('factories')
              .select('id')
              .ilike('export_email', msg.fromAddress)
              .maybeSingle();
            if (fac) {
              factoryId = fac.id;
              messageType = 'factory_quote';
            }
          }
        } else {
          messageType = projectId ? 'project_update' : 'client_rfi';
        }

        const { error } = await adminDb.from('email_messages').upsert(
          {
            mailbox,
            direction: 'inbound',
            message_type: messageType,
            project_id: projectId,
            rfq_id: rfqId,
            factory_id: factoryId,
            external_message_id: msg.externalMessageId,
            from_address: msg.fromAddress,
            to_addresses: msg.toAddresses,
            subject: msg.subject,
            body_text: msg.bodyText,
            attachments: msg.attachments,
            matched_rfq_code: msg.matchedRfqCode,
            matched_project_code: msg.matchedProjectCode,
            received_at: msg.receivedAt,
          },
          { onConflict: 'external_message_id', ignoreDuplicates: true }
        );

        if (!error) inserted += 1;
      }

      summary[mailbox] = { fetched: messages.length, inserted };
    } catch (err: unknown) {
      summary[mailbox] = {
        fetched: 0,
        inserted: 0,
        error: err instanceof Error ? err.message : 'IMAP sync error',
      };
    }
  }

  return NextResponse.json({
    syncedAt: new Date().toISOString(),
    mailHost: process.env.LOOPIA_IMAP_HOST || 'mailcluster.loopia.se',
    summary,
  });
}

export async function GET(request: Request) {
  return runSync(request);
}

export async function POST(request: Request) {
  return runSync(request);
}
