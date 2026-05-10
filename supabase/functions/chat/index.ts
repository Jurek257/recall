import '@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const SYSTEM_PROMPT =
  'You are a helpful personal AI assistant with long-term memory. ' +
  'Be concise, direct and honest. ' +
  'Answer in the same language the user writes in.';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

type AppRole = 'user' | 'assistant';
type GeminiRole = 'user' | 'model';

interface AppMessage {
  id: string;
  text: string;
  role: AppRole;
  timestamp: string;
  model: string;
}

interface GeminiPart {
  text: string;
}

interface GeminiContent {
  role: GeminiRole;
  parts: GeminiPart[];
}

interface GeminiRequestBody {
  system_instruction: { parts: GeminiPart[] };
  contents: GeminiContent[];
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: { code: number; message: string };
}

function toGeminiRole(role: AppRole): GeminiRole {
  return role === 'assistant' ? 'model' : 'user';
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

  // --- JWT verification ---
  // SUPABASE_URL and SUPABASE_ANON_KEY are auto-injected by the Supabase runtime.
  // We create a client that forwards the caller's Authorization header.
  // supabase.auth.getUser() sends the token to Supabase Auth for validation:
  // it checks the JWT signature, expiry, and revocation status server-side.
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

  const userId = user.id;
  // --- end JWT verification ---

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    return json({ error: 'API key not configured' }, 500);
  }

  let messages: AppMessage[];
  let memories: string[] = [];
  try {
    const body = await req.json();
    messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      throw new Error('messages must be a non-empty array');
    }
    if (Array.isArray(body.memories)) {
      memories = body.memories.filter((m: unknown) => typeof m === 'string');
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid request body';
    return json({ error: msg }, 400);
  }

  const systemPrompt = memories.length > 0
    ? `${SYSTEM_PROMPT}\n\nWhat you know about the user:\n${memories.join('\n')}`
    : SYSTEM_PROMPT;

  const geminiBody: GeminiRequestBody = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: messages.map((m) => ({
      role: toGeminiRole(m.role),
      parts: [{ text: m.text }],
    })),
  };

  let geminiRes: Response;
  try {
    geminiRes = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiBody),
    });
  } catch {
    return json({ error: 'Network error reaching Gemini' }, 502);
  }

  const geminiJson: GeminiResponse = await geminiRes.json();

  if (geminiJson.error) {
    return json({ error: `Gemini error: ${geminiJson.error.message}` }, 502);
  }

  const text = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    return json({ error: 'Empty response from Gemini' }, 502);
  }

  // userId included now — will be used for memory queries in Phase 4
  return json({ text, userId }, 200);
});
