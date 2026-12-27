import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(_req: Request, {
    // HARD-STOP: Blokada Factory RFQ dok QA kontrolor ne odobri projekat
    const { data: projQa } = await supabase.from("projects").select("qa_status").eq("id", id).single();
    if (projQa && projQa.qa_status !== 'APPROVED') {
      return NextResponse.json(
        { error: "HARD-STOP: Factory RFQ je blokiran dok QA kontrolor ne postavi status na APPROVED." },
        { status: 403 }
      );
    }
 params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: rep } = await supabase
      .from('project_audit_reports')
      .select('scope_json')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const scopes = Array.isArray(rep?.scope_json) ? rep.scope_json : [];
    if (scopes.length === 0) {
      return NextResponse.json({ error: 'Nema stavki u Audit Reportu.' }, { status: 400 });
    }

    const rows = scopes.map((s: any, idx: number) => ({
      project_id: projectId,
      annectit_item_code: `ANN-BOQ-${String(idx + 1).padStart(3, '0')}`,
      product_group: s.package || 'General',
      description: s.summary || s.package || 'Item',
      sourcing_zone: s.estimated_zone === 'EUROPE' ? 'EUROPE' : 'CHINA',
      unit: 'lot',
      boq_qty: 1,
      waste_pct: 5,
      order_qty: 1.05,
      rag_status: 'AMBER',
    }));

    const { error } = await supabase.from('boq_items').insert(rows);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ inserted: rows.length, items: rows });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
