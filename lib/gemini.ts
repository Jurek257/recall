import { Message } from '../types';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

const SYSTEM_PROMPT =
  'You are a helpful personal AI assistant. ' +
  'Be concise, direct and honest. ' +
  'Answer in the same language the user writes in.';

// Gemini uses "model" instead of "assistant" for AI turns.
type GeminiRole = 'user' | 'model';

interface GeminiPart {
  text: string;
}

interface GeminiContent {
  role: GeminiRole;
  parts: GeminiPart[];
}

interface GeminiRequest {
  system_instruction: { parts: GeminiPart[] };
  contents: GeminiContent[];
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code: number;
    message: string;
  };
}

function toGeminiRole(role: Message['role']): GeminiRole {
  return role === 'assistant' ? 'model' : 'user';
}

export async function sendMessage(
  messages: Message[],
  apiKey: string,
): Promise<string> {
  const body: GeminiRequest = {
    system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: messages.map((m) => ({
      role: toGeminiRole(m.role),
      parts: [{ text: m.text }],
    })),
  };

  let response: Response;
  try {
    response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Network error — check your internet connection.');
  }

  const json: GeminiResponse = await response.json();

  if (json.error) {
    // 400 = bad request, 403 = invalid/missing key
    if (json.error.code === 403 || json.error.code === 400) {
      throw new Error('Invalid API key. Please check and re-enter it.');
    }
    throw new Error(`Gemini error: ${json.error.message}`);
  }

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty response from Gemini.');
  }

  return text;
}
