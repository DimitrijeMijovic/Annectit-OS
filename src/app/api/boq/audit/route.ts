import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { getAuthenticatedProfile } from '@/lib/rbac';

const AuditRequestSchema = z.object({
  projectCode: z.string().min(3),
  destinationCountry: z.string().min(2),
  mandatoryStandards: z.string().default('CE, EN, ISO'),
  boqText: z.string().min(10),
});

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile || !profile.can_edit_boq_audit) {
    return NextResponse.json({ error: 'Forbidden: BOQ Audit permission required' }, { status: 403 });
  }

  const parsed = AuditRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY not configured on server' }, { status: 500 });
  }

  // Automatska podrska za Vertex AI Express (AQ.) i Google AI Studio (AIza) kljuceve
  const ai = apiKey.startsWith('AQ.')
    ? new GoogleGenAI({ vertexai: true, apiKey })
    : new GoogleGenAI({ apiKey });

  const { projectCode, destinationCountry, mandatoryStandards, boqText } = parsed.data;

  const prompt = `You are the Senior Procurement & Engineering QA Engine for Annectit Development FZCO (Dubai, UAE).
Run G1 Parallel BOQ Audit on project ${projectCode} (Destination: ${destinationCountry}, Mandatory Standards: ${mandatoryStandards}).
Check every item for: missing dimensions/tolerances, IP/IK wet-zone violations, missing WRAS/CE/UKCA/FD30 certs, missing drivers/accessories/substrates, unit mismatches, and missing 5-10% waste/attic stock.
Return STRICT JSON with keys: overall_rag ("RED"|"AMBER"|"GREEN"), critical_blockers (string[]), detected_errors (string[]), pm_ve_suggestions (string[]).

BOQ INPUT:
${boqText}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });

  return NextResponse.json({
    projectCode,
    auditedBy: profile.email,
    result: JSON.parse(response.text || '{}'),
  });
}
