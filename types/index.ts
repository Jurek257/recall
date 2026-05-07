export type Model = 'gemini' | 'claude' | 'gpt';

export interface Message {
  id: string;
  text: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  model: Model;
}

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  embedding: number[];
  created_at: Date;
}
