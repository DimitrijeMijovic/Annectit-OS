import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function verifyAdmin(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;

  const admin = getAdminClient();
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return null;

  const { data: roleRow } = await admin
    .from('user_roles')
    .select('role, active')
    .eq('user_id', user.id)
    .single();

  if (!roleRow || roleRow.role !== 'admin' || !roleRow.active) return null;
  return { user, admin };
}

export async function GET(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: 'Zabranjen pristup (samo Admin).' }, { status: 403 });

  const { data, error } = await ctx.admin
    .from('user_roles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data || [] });
}

export async function POST(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: 'Zabranjen pristup (samo Admin).' }, { status: 403 });

  const { email, password, full_name, role } = await req.json();
  if (!email || !password || password.length < 8) {
    return NextResponse.json({ error: 'Email i lozinka (min. 8 znakova) su obavezni.' }, { status: 400 });
  }

  const { data: created, error: createErr } = await ctx.admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createErr || !created.user) {
    return NextResponse.json({ error: createErr?.message || 'Greška pri kreiranju korisnika.' }, { status: 400 });
  }

  const { error: roleErr } = await ctx.admin.from('user_roles').upsert({
    user_id: created.user.id,
    email,
    full_name: full_name || '',
    role: role || 'viewer',
    active: true,
  });
  if (roleErr) return NextResponse.json({ error: roleErr.message }, { status: 500 });

  return NextResponse.json({ ok: true, user_id: created.user.id });
}

export async function PATCH(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: 'Zabranjen pristup (samo Admin).' }, { status: 403 });

  const { user_id, password, role, active } = await req.json();
  if (!user_id) return NextResponse.json({ error: 'Nedostaje user_id.' }, { status: 400 });

  if (password) {
    if (password.length < 8) return NextResponse.json({ error: 'Lozinka mora imati najmanje 8 znakova.' }, { status: 400 });
    const { error } = await ctx.admin.auth.admin.updateUserById(user_id, { password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (typeof active === 'boolean') {
    await ctx.admin.auth.admin.updateUserById(user_id, {
      ban_duration: active ? 'none' : '876000h',
    });
  }

  const updates: Record<string, any> = {};
  if (role) updates.role = role;
  if (typeof active === 'boolean') updates.active = active;

  if (Object.keys(updates).length > 0) {
    const { error } = await ctx.admin.from('user_roles').update(updates).eq('user_id', user_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const ctx = await verifyAdmin(req);
  if (!ctx) return NextResponse.json({ error: 'Zabranjen pristup (samo Admin).' }, { status: 403 });

  const { user_id } = await req.json();
  if (!user_id) return NextResponse.json({ error: 'Nedostaje user_id.' }, { status: 400 });
  if (user_id === ctx.user.id) {
    return NextResponse.json({ error: 'Ne možete obrisati sopstveni admin nalog.' }, { status: 400 });
  }

  const { error } = await ctx.admin.auth.admin.deleteUser(user_id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
