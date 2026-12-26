import { createServerSupabase } from './supabase/server';

export type AppRole = 'admin' | 'pm_restricted' | 'boq_engineer' | 'client_viewer';
export type MailboxAddress = 'office@annectit.com' | 'dimitrije@annectit.com' | 'lav@annectit.com';
export type MessageType =
  | 'factory_rfq' | 'factory_quote' | 'factory_po'
  | 'client_offer' | 'client_rfi' | 'project_update' | 'general';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  assigned_mailbox: MailboxAddress | null;
  is_active: boolean;
  can_view_boq: boolean;
  can_edit_boq_audit: boolean;
  can_view_client_offer: boolean;
  can_view_qc_status: boolean;
  can_access_factories: boolean;
  can_access_factory_quotes: boolean;
  can_access_margins: boolean;
}

export async function getAuthenticatedProfile(): Promise<UserProfile | null> {
  const supabase = await createServerSupabase();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data: profile, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .eq('is_active', true)
    .single();

  if (error || !profile) return null;
  return profile as UserProfile;
}

export function validateMailboxPermission(
  profile: UserProfile,
  mailbox: MailboxAddress,
  messageType: MessageType
): { allowed: boolean; reason?: string } {
  if (profile.role === 'admin') return { allowed: true };
  if (mailbox === 'office@annectit.com' || mailbox === 'dimitrije@annectit.com') {
    return { allowed: false, reason: `RBAC HARD STOP: Mailbox ${mailbox} is strictly restricted to ADMIN.` };
  }
  if (profile.assigned_mailbox !== mailbox) {
    return { allowed: false, reason: `RBAC HARD STOP: User ${profile.email} cannot send from ${mailbox}.` };
  }
  const forbiddenTypes: MessageType[] = ['factory_rfq', 'factory_quote', 'factory_po', 'client_offer'];
  if (forbiddenTypes.includes(messageType)) {
    return { allowed: false, reason: `FIREWALL HARD STOP: Role '${profile.role}' cannot send '${messageType}' messages.` };
  }
  return { allowed: true };
}
