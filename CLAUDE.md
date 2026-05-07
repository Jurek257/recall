# Recall — AI Chat App with Long-term Memory

## Project Overview
Mobile chat app (React Native + Expo) where AI remembers the user 
across all sessions. Core differentiator: persistent memory layer.

## Tech Stack
- React Native + Expo (TypeScript)
- Supabase (PostgreSQL + pgvector + Auth)
- Google Gemini API (primary model)
- Claude API, OpenAI API (model switcher)
- expo-router (file-based navigation)
- react-native-keyboard-aware-scroll-view (keyboard handling)
- expo-navigation-bar (system navbar control)
- expo-secure-store (secure API key storage)

## Architecture
- components/ — reusable UI components
- app/ — screens (Expo Router file-based)
- lib/gemini.ts — Gemini API client
- lib/memory.ts — memory extraction and retrieval (planned)
- lib/supabase.ts — Supabase client (planned)
- types/ — shared TypeScript interfaces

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
- FlatList with mock messages
- KeyboardAwareScrollView working
- ModelSelector cycles Gemini → Claude → GPT-4o

🔄 Phase 2: Gemini API integration (current)
- Connect Gemini Flash API
- Replace mock messages with real responses
- Add loading state
- Secure API key storage via expo-secure-store

⬜ Phase 3: Auth + Supabase
⬜ Phase 4: Long-term memory layer
⬜ Phase 5: Multi-model switcher (Claude, GPT)
⬜ Phase 6: Polish + release