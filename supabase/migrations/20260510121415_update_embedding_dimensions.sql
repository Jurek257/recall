-- gemini-embedding-001 returns 3072 dimensions
-- IVFFlat is limited to 2000 dims, so we use HNSW which supports more via halfvec

-- Drop the old IVFFlat index and match_memories function
drop index if exists memories_embedding_idx;
drop function if exists public.match_memories(vector(768), uuid, int);

-- Change embedding column to halfvec(3072)
-- halfvec stores 16-bit floats, supports HNSW up to 4000 dims, half the storage of vector
alter table public.memories
  alter column embedding type halfvec(3072)
  using embedding::text::halfvec(3072);

-- HNSW index on halfvec — supports up to 4000 dimensions
create index memories_embedding_idx
  on public.memories
  using hnsw (embedding halfvec_cosine_ops);

-- Recreate match_memories with halfvec(3072)
create or replace function public.match_memories(
  query_embedding halfvec(3072),
  match_user_id   uuid,
  match_count     int default 5
)
returns table (
  id         uuid,
  content    text,
  similarity float
)
language sql stable
as $$
  select
    m.id,
    m.content,
    1 - (m.embedding <=> query_embedding) as similarity
  from public.memories m
  where m.user_id = match_user_id
  order by m.embedding <=> query_embedding
  limit match_count;
$$;
