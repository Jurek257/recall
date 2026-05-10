import { supabase } from './supabase';

// --- Embedding ---

export async function generateEmbedding(text: string, taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT'): Promise<number[]> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-embedding', {
      body: { text, taskType },
    });
    if (error) {
      // Extract the actual error body so we can see what the function returned
      const body = await (error as { context?: Response }).context?.json().catch(() => null);
      console.error('[memory] generateEmbedding HTTP error body:', JSON.stringify(body));
      throw error;
    }
    return data.embedding as number[];
  } catch (e) {
    console.error('[memory] generateEmbedding failed:', e);
    return [];
  }
}

// --- Fact extraction ---

export async function extractFacts(message: string): Promise<string[]> {
  try {
    const { data, error } = await supabase.functions.invoke('extract-facts', {
      body: { message },
    });
    if (error) {
      const body = await (error as { context?: Response }).context?.json().catch(() => null);
      console.error('[memory] extractFacts HTTP error body:', JSON.stringify(body));
      throw error;
    }
    return data.facts as string[];
  } catch (e) {
    console.error('[memory] extractFacts failed:', e);
    return [];
  }
}

// --- Persist a single fact to the memories table ---

export async function saveMemory(content: string): Promise<void> {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Not authenticated');

    const embedding = await generateEmbedding(content);
    if (embedding.length === 0) throw new Error('Empty embedding — skipping save');

    const { error } = await supabase.from('memories').insert({
      user_id: user.id,
      content,
      embedding,
      model: 'gemini-embedding-001',
    });
    if (error) throw error;
  } catch (e) {
    console.error('[memory] saveMemory failed:', e);
  }
}

// --- Retrieve top-k relevant memories for a query ---

export async function recallMemories(query: string, limit = 5): Promise<string[]> {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Not authenticated');

    const embedding = await generateEmbedding(query, 'RETRIEVAL_QUERY');
    if (embedding.length === 0) return [];

    const { data, error } = await supabase.rpc('match_memories', {
      query_embedding: embedding,
      match_user_id: user.id,
      match_count: limit,
    });
    if (error) throw error;

    return (data as Array<{ content: string }>).map((row) => row.content);
  } catch (e) {
    console.error('[memory] recallMemories failed:', e);
    return [];
  }
}
