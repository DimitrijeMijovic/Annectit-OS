export const maxDuration = 60;
import { attachQaCrossCheck } from '@/lib/securityGuards';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: projectId } = await params;
    const { lang = 'sr' } = await req.json().catch(() => ({ lang: 'sr' }));

    const geminiKey = process.env.GEMINI_API_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!geminiKey) return NextResponse.json({ error: 'Nedostaje GEMINI_API_KEY u Vercel Environment Variables.' }, { status: 500 });
    if (!supabaseUrl || !serviceKey) return NextResponse.json({ error: 'Nedostaje SUPABASE_SERVICE_ROLE_KEY u Vercel Environment Variables.' }, { status: 500 });

    const supabase = createClient(supabaseUrl, serviceKey);

    const [{ data: project }, { data: docs }] = await Promise.all([
      supabase.from('projects').select('*').eq('id', projectId).single(),
      supabase.from('project_documents').select('*').eq('project_id', projectId).order('created_at', { ascending: true }),
    ]);

    if (!project) return NextResponse.json({ error: 'Projekat nije pronađen.' }, { status: 404 });
    if (!docs || docs.length === 0) return NextResponse.json({ error: 'Prvo učitajte bar jedan projektni dokument.' }, { status: 400 });

    const parts: any[] = [];
    const textSummaries: string[] = [];
  let pdfCount = 0;
  let totalPdfBytes = 0;
    const archivedDwgs: string[] = [];

    for (const doc of docs) {
      const ext = (doc.file_ext || '').toLowerCase();
      if (ext === 'dwg' || ext === 'dxf') {
        archivedDwgs.push(doc.file_name);
        continue;
      }

      const { data: blob, error: dlErr } = await supabase.storage.from('project-docs').download(doc.file_path);
      if (dlErr || !blob) continue;
      const buf = Buffer.from(await blob.arrayBuffer());

      if (ext === 'pdf') {
        parts.push({ inline_data: { mime_type: 'application/pdf', data: buf.toString('base64') } });
        textSummaries.push(`[PDF ATTACHED: ${doc.file_name} (${doc.doc_type})]`);
      } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
        const wb = XLSX.read(buf, { type: 'buffer' });
        const csvText = wb.SheetNames.map((n) => `--- Sheet: ${n} ---\n${XLSX.utils.sheet_to_csv(wb.Sheets[n])}`).join('\n');
        textSummaries.push(`[EXCEL: ${doc.file_name} (${doc.doc_type})]\n${csvText.slice(0, 8000)}`);
      } else if (ext === 'docx') {
        const res = await mammoth.extractRawText({ buffer: buf });
        textSummaries.push(`[WORD: ${doc.file_name} (${doc.doc_type})]\n${res.value.slice(0, 8000)}`);
      }
    }

    const outLang = lang === 'en' ? 'English' : 'Serbian/Montenegrin (Latin script)';
    const prompt = `You are a Senior Construction Procurement & Engineering Due Diligence Auditor for Annectit Development FZCO (Dubai, UAE).
Analyze the project metadata and all attached documents thoroughly. Write all text values in ${outLang}.

PROJECT METADATA:
- Code: ${project.project_code}
- Name: ${project.project_name}
- Destination: ${project.destination_country || 'Not specified'}
- Incoterms: ${project.incoterms || 'DDP'}
- Currency: ${project.currency || 'EUR'}
- Target Budget: ${project.target_budget || 'Not specified'}
- Archived CAD files (Option 1 - audit via accompanying PDF exports): ${archivedDwgs.length ? archivedDwgs.join(', ') : 'None'}

EXTRACTED DOCUMENT CONTENT:
${textSummaries.join('\n\n').slice(0, 100000)}

Return ONLY valid JSON matching this exact schema:
{
  "readiness_score": 0-100,
  "executive_summary": "Detailed due diligence summary covering project scope, technical readiness, commercial viability, and critical gaps.",
  "scope_breakdown": [
    { "package": "e.g. Lighting / Sanitary / Joinery", "summary": "Key items and quantities", "estimated_zone": "CHINA / EUROPE / MIXED" }
  ],
  "compliance_gaps": [
    { "standard": "CE / EN / BS / WRAS / PAS24 / Fire Rating", "status": "MISSING / PARTIAL / OK", "details": "Specific gap" }
  ],
  "boq_errors": [
    { "reference": "Row/Item/Drawing ref", "error_type": "Quantity mismatch / Missing spec / Unit error / Contradiction", "description": "Exact technical error found" }
  ],
  "risks": [
    { "category": "Technical / Commercial / Logistics / Timeline", "severity": "RED / AMBER / GREEN", "description": "Risk details and mitigation" }
  ],
  "rfis": [
    { "severity": "RED / AMBER / GREEN", "category": "Dimensions / Material / Quantity / Certificate / Standard", "issue_description": "Exact missing info or error", "impact": "Cost / Lead Time / Quality / Customs", "client_question": "Professional question ready to send to client/architect" }
  ]
}`;

    parts.unshift({ text: prompt });

    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    const aiData = await aiRes.json();
    const rawText = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) { const apiErr = aiData?.error?.message || aiData?.candidates?.[0]?.finishReason || `HTTP ${aiRes.status}`; return NextResponse.json({ error: `Gemini API: ${apiErr}` }, { status: 500 }); }

    const parsed = JSON.parse(rawText);

    const { count } = await supabase.from('project_audit_reports').select('id', { count: 'exact', head: true }).eq('project_id', projectId);

    const { data: savedReport, error: repErr } = await supabase
      .from('project_audit_reports')
      .insert({
        project_id: projectId,
        version_no: (count || 0) + 1,
        readiness_score: Number(parsed.readiness_score || 0),
        executive_summary: parsed.executive_summary || '',
        scope_json: parsed.scope_breakdown || [],
        compliance_json: parsed.compliance_gaps || [],
        boq_errors_json: parsed.boq_errors || [],
        risks_json: parsed.risks || [],
      })
      .select('*')
      .single();

    if (repErr) return NextResponse.json({ error: repErr.message }, { status: 500 });

    const rfis = Array.isArray(parsed.rfis) ? parsed.rfis : [];
    if (rfis.length > 0) {
      const rfiRows = rfis.map((r: any, idx: number) => ({
        project_id: projectId,
        rfi_code: `RFI-${String(idx + 1).padStart(3, '0')}`,
        severity: ['RED', 'AMBER', 'GREEN'].includes(r.severity) ? r.severity : 'AMBER',
        category: r.category || 'Technical',
        issue_description: r.issue_description || '',
        impact: r.impact || '',
        client_question: r.client_question || '',
        status: 'OPEN',
      }));
      await supabase.from('project_rfis').insert(rfiRows);
    }

    const hasRedRfi = rfis.some((r: any) => r.severity === 'RED');
    if (hasRedRfi) {
      await supabase
        .from('projects')
        .update({ tier1_technical_status: 'RED', overall_rag: 'RED' })
        .eq('id', projectId);
    }

    return NextResponse.json(await attachQaCrossCheck({ report: savedReport, rfiCount: rfis.length, hasRedRfi }));
  } catch (err) {
    return NextResponse.json({ error: `Greška AI Audita: ${String(err)}` }, { status: 500 });
  }
}
