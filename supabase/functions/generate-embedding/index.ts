import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EMBEDDING_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

interface EmbedResponse {
  embedding?: { values: number[] };
  error?: { code: number; message: string };
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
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

  let text: string;
  let taskType = 'RETRIEVAL_DOCUMENT';
  try {
    const body = await req.json();
    if (typeof body.text !== 'string' || body.text.trim() === '') {
      throw new Error('text must be a non-empty string');
    }
    text = body.text;
    if (body.taskType === 'RETRIEVAL_QUERY') taskType = 'RETRIEVAL_QUERY';
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid request body';
    return json({ error: msg }, 400);
  }

  let geminiRes: Response;
  try {
    geminiRes = await fetch(`${EMBEDDING_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/gemini-embedding-001',
        content: { parts: [{ text }] },
        task_type: taskType,
      }),
    });
  } catch {
    return json({ error: 'Network error reaching Gemini' }, 502);
  }

  const data: EmbedResponse = await geminiRes.json();

  if (data.error) {
    return json({ error: `Gemini error: ${data.error.message}` }, 502);
  }

  if (!data.embedding?.values) {
    return json({ error: 'Empty embedding response from Gemini' }, 502);
  }

  return json({ embedding: data.embedding.values }, 200);
});
