# Recall — AI Chat App with Long-term Memory

## Project Overview
Mobile chat app (React Native + Expo) where AI remembers the user 
across all sessions. Core differentiator: persistent memory layer.

## Tech Stack
- React Native + Expo (TypeScript)
- Supabase (PostgreSQL + pgvector + Auth)
- Google Gemini API (primary model)
- Claude API, OpenAI API (model switcher)

## Architecture
- components/ — reusable UI components
- app/ — screens (Expo Router file-based)
- lib/ — supabase client, api calls, memory logic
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
Phase 1: Building Chat UI (no API yet, mock data only)