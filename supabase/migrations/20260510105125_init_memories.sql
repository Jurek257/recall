-- Enable pgvector extension
create extension if not exists vector with schema public;

-- Memories table
create table public.memories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  content    text not null,
  embedding  vector(768) not null,
  model      text not null default 'gemini-text-embedding-004',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- IVFFlat index for fast approximate nearest-neighbour search
-- lists=100 is a reasonable default for up to ~1M rows
create index memories_embedding_idx
  on public.memories
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

-- Function: return top-k memories for a user ordered by cosine similarity
create or replace function public.match_memories(
  query_embedding vector(768),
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

-- Row Level Security
alter table public.memories enable row level security;

create policy "Users can manage their own memories"
  on public.memories
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
