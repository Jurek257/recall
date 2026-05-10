import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  error?: { code: number; message: string };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function parseFactsFromText(raw: string): string[] {
  // Strip markdown code fences if Gemini wraps the JSON
  const cleaned = raw.replace(/```(?:json)?/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === 'string');
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return json({ error: 'Missing Authorization header' }, 401);
  }

  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    },
  );

  const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
  if (authError || !user) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    return json({ error: 'API key not configured' }, 500);
  }

  let message: string;
  try {
    const body = await req.json();
    if (typeof body.message !== 'string' || body.message.trim() === '') {
      throw new Error('message must be a non-empty string');
    }
    message = body.message;
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid request body';
    return json({ error: msg }, 400);
  }

  const prompt =
    `Extract facts about the user from this message. ` +
    `Return only a JSON array of short strings in the same language as the message. ` +
    `Only clear personal facts (name, age, job, location, preferences, relationships, etc.). ` +
    `If there are no personal facts — return []. ` +
    `Message: ${message}`;

  let geminiRes: Response;
  try {
    geminiRes = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
    });
  } catch {
    return json({ error: 'Network error reaching Gemini' }, 502);
  }

  const data: GeminiResponse = await geminiRes.json();

  if (data.error) {
    return json({ error: `Gemini error: ${data.error.message}` }, 502);
  }

  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';

  let facts: string[];
  try {
    facts = parseFactsFromText(raw);
  } catch {
    facts = [];
  }

  return json({ facts }, 200);
});
