import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function checkProjectQaApproved(reqUrl: string): Promise<NextResponse | null> {
  try {
    const url = new URL(reqUrl);
    const parts = url.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('projects');
    const projectId = idx > -1 ? parts[idx + 1] : null;
    if (!projectId) return null;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !serviceKey) return null;

    const sb = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data } = await sb.from('projects').select('qa_status').eq('id', projectId).single();
    if (data && data.qa_status !== 'APPROVED') {
      return NextResponse.json(
        { error: 'HARD-STOP: Factory RFQ je blokiran dok QA kontrolor ne postavi status na APPROVED.' },
        { status: 403 }
      );
    }
  } catch (e) {
    console.error('QA Hard-Stop check error:', e);
  }
  return null;
}

export async function attachQaCrossCheck<T>(payload: T): Promise<T> {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !payload || typeof payload !== 'object' || (payload as any).error || (payload as any).qa_cross_check) {
      return payload;
    }

    const prompt = `You are an Independent Senior QA Auditor (Maker-Checker Tier 2) for Annectit Development FZCO.
Audit the following Tier-1 AI Technical Audit JSON for omissions or errors:
1. Missing or inconsistent units of measure (m2, m3, kom, set, kg, ml).
2. Missing mandatory destination certificates (CE, EN, BS, WRAS, PAS24, UKCA, FSC).
3. Unflagged BOQ quantity/specification gaps or hidden commercial risks.
Return ONLY valid JSON: { "verified": boolean, "confidence_score": number, "missed_items": string[], "unit_or_spec_warnings": string[], "cert_gaps": string[], "qa_recommendation": "APPROVE" | "REVIEW_REQUIRED" | "REJECT" }.
Tier-1 Audit JSON:
${JSON.stringify(payload).slice(0, 18000)}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) {
      (payload as any).qa_cross_check = JSON.parse(text);
    }
  } catch (e) {
    console.error('Tier-2 AI Cross-Check error:', e);
  }
  return payload;
}
