# Recall — AI Chat App with Long-term Memory

## Project Overview
Mobile chat app (React Native + Expo) where AI remembers the user 
across all sessions. Core differentiator: persistent memory layer.

## Tech Stack
- React Native + Expo (TypeScript)
- Supabase (PostgreSQL + pgvector + Auth)
- Google Gemini 2.5 Flash API (primary model)
- Claude API, OpenAI API (model switcher — planned)
- expo-router (file-based navigation)
- react-native-keyboard-aware-scroll-view (keyboard handling)
- expo-navigation-bar (system navbar control)
- expo-secure-store (installed, not used — removed in favour of server-side key)

## Architecture
- components/ — reusable UI components
- app/ — screens (Expo Router file-based)
- lib/gemini.ts — Gemini API client (direct, not used in production)
- lib/supabase.ts — Supabase client + callChat() function
- lib/memory.ts — memory extraction and retrieval (in progress)
- lib/storage.ts — SecureStore helpers (installed, not used)
- supabase/functions/chat/ — Edge Function: receives messages → calls Gemini → returns response
- supabase/functions/generate-embedding/ — Edge Function: text → vector(768) via Gemini text-embedding-004
- supabase/functions/extract-facts/ — Edge Function: message → string[] of user facts via Gemini
- types/ — shared TypeScript interfaces

## Infrastructure
- Supabase project: xzsrxcrnasgisinrycmt
- Edge Function URL: https://xzsrxcrnasgisinrycmt.supabase.co/functions/v1/chat
- Gemini key stored in Supabase Secrets as GEMINI_API_KEY
- App reads EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY from .env.local

## Core Types
interface Message {
  id: string
  text: string
  role: 'user' | 'assistant'
  timestamp: Date
  model: 'gemini' | 'claude' | 'gpt'
}

interface Memory {
  id: string
  user_id: string
  content: string
  embedding: number[]
  model: string
  created_at: Date
}

## Memory Pipeline
1. User sends message
2. Similarity search in memories table → inject top-5 into system prompt
3. LLM responds with full user context
4. Async (non-blocking): extract facts from message → generate embeddings → save to memories table

## Database
- Table: memories (id, user_id, content, embedding vector(768), model, created_at, updated_at)
- Function: match_memories(query_embedding, user_id, match_count) → returns top-k by cosine similarity
- RLS enabled: users see only their own memories
- Index: ivfflat on embedding column for fast similarity search

## Code Style
- Always TypeScript, no any
- Functional components only
- Explain every decision in comments
- Small focused components (max 100 lines)

## Current Status
✅ Phase 1: Chat UI complete
- Dark theme (#0f0f0f)
- ChatBubble, ChatInput, ModelSelector components
- FlatList with real messages
- KeyboardAwareScrollView working
- ModelSelector cycles Gemini → Claude → GPT-4o

✅ Phase 2: Gemini API integration complete
- Supabase Edge Function deployed (gemini-2.5-flash)
- Real AI responses in chat
- Loading state with ... typing indicator
- Error handling (network errors shown as assistant bubble)
- API key secure on server, not in app

✅ Phase 3: Auth + Supabase complete
- Google OAuth login
- Message history saved to DB per user
- Row Level Security — users see only their data

🔄 Phase 4: Long-term memory layer (current)
- memories table + pgvector created ✅
- generate-embedding Edge Function deployed ✅
- extract-facts Edge Function deployed ✅
- lib/memory.ts client wrapper — in progress
- Inject memories into chat system prompt — pending
- Async fact extraction after each message — pending

⬜ Phase 5: Multi-model switcher (Claude, GPT)
⬜ Phase 6: Polish + release