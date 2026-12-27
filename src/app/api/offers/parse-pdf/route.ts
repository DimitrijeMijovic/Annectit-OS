import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Nedostaje GEMINI_API_KEY u Vercel Environment Variables.' }, { status: 500 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'PDF fajl nije poslat.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');

    const prompt = `Extract all product line items from this supplier quotation PDF.
RULES:
- Ignore supplier company name, logo, address, contacts, bank details, and total/subtotal rows.
- Return ONLY a valid JSON array of objects with exact keys:
  "description" (string, clean technical spec without factory name),
  "unit" (string, e.g. pcs, m2, set),
  "qty" (number),
  "factoryUnitPrice" (number),
  "cbm" (number, 0 if not listed).
- Do not include markdown fences or extra text.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: 'application/pdf', data: base64 } },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const parsed = JSON.parse(rawText);
    const items = Array.isArray(parsed) ? parsed : [];

    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json({ error: `Greška pri parsiranju PDF-a: ${String(err)}` }, { status: 500 });
  }
}
