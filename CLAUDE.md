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
- lib/memory.ts — memory extraction and retrieval (planned)
- lib/storage.ts — SecureStore helpers (installed, not used)
- supabase/functions/chat/ — Edge Function: receives messages → calls Gemini → returns response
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
  created_at: Date
}
The fix is a Supabase dashboard config change — no code needed.

Go to Supabase Dashboard → Authentication → URL Configuration and add these two entries to Redirect URLs:


exp://**
recall://**
Also change the Site URL from localhost:3000 to recall:// (or leave it as-is and just ensure the redirect URLs above are added — the redirect URLs list takes priority).

The root cause: makeRedirectUri({ scheme: 'recall' }) produces exp://192.168.x.x:8081/-- when running in Expo Go. Supabase validates redirect URIs against its allowlist and rejected that URL, so it fell back to the Site URL (localhost:3000). Adding exp://** covers any Expo Go device/IP combination.

After saving those changes in the dashboard, try signing in again — the browser should redirect back to the app instead of hitting localhost.
## Memory Pipeline
1. User sends message
2. Extract facts via LLM → save to Supabase memories table
3. On next message → similarity search → inject top-5 into system prompt
4. LLM responds with full user context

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

🔄 Phase 3: Auth + Supabase (current)
- Google OAuth login
- Save message history to DB per user
- Row Level Security — users see only their data

⬜ Phase 4: Long-term memory layer
⬜ Phase 5: Multi-model switcher (Claude, GPT)
⬜ Phase 6: Polish + release