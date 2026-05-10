import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ListRenderItemInfo,
  TouchableOpacity,
  Text,
} from 'react-native';
import { KeyboardAwareFlatList } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChatBubble from '../components/ChatBubble';
import ChatInput from '../components/ChatInput';
import TypingIndicator from '../components/TypingIndicator';
import UsageMeter from '../components/UsageMeter';
import { callChat, signOut } from '../lib/supabase';
import { recallMemories, extractFacts, saveMemory } from '../lib/memory';
import { Message } from '../types';

const TYPING_ID = '__typing__';
const RATE_LIMIT = 20;
const WINDOW_MS = 60_000;

const WELCOME_MESSAGE: Message = {
  id: '1',
  role: 'assistant',
  text: "Hey! I'm Recall. I remember everything you tell me across all our conversations. What's on your mind?",
  timestamp: new Date(),
  model: 'gemini',
};

function parseRetrySeconds(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = error.message.match(/retry in (\d+(?:\.\d+)?)s/i);
  return match ? Math.ceil(parseFloat(match[1])) : null;
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [requestTimestamps, setRequestTimestamps] = useState<number[]>([]);
  const [now, setNow] = useState(Date.now());
  const flatListRef = useRef<KeyboardAwareFlatList>(null);
  const { top } = useSafeAreaInsets();

  // Tick every second so countdown updates in real time
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd(true);
    }, 100);
    return () => clearTimeout(timer);
  }, [messages.length]);

  // Rolling 60-second window stats
  const recentTimestamps = requestTimestamps.filter((t) => now - t < WINDOW_MS);
  const used = recentTimestamps.length;
  const resetInSeconds =
    recentTimestamps.length > 0
      ? Math.max(0, Math.ceil((WINDOW_MS - (now - recentTimestamps[0])) / 1000))
      : null;

  function replaceTypingWith(msg: Message): void {
    setMessages((prev) => prev.map((m) => (m.id === TYPING_ID ? msg : m)));
  }

  async function handleSend(text: string): Promise<void> {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: new Date(),
      model: 'gemini',
    };

    const typingIndicator: Message = {
      id: TYPING_ID,
      role: 'assistant',
      text: '...',
      timestamp: new Date(),
      model: 'gemini',
    };

    const history = [...messages, userMessage];
    setMessages((prev) => [...prev, userMessage, typingIndicator]);
    setIsLoading(true);
    setRequestTimestamps((prev) => [...prev, Date.now()]);

    try {
      const memories = await recallMemories(text);
      const responseText = await callChat(history, memories);
      replaceTypingWith({
        id: Date.now().toString(),
        role: 'assistant',
        text: responseText,
        timestamp: new Date(),
        model: 'gemini',
      });

      extractFacts(text).then((facts) => {
        facts.forEach((fact) => saveMemory(fact));
      });
    } catch (e) {
      console.error('[chat] handleSend error:', e);
      const retryIn = parseRetrySeconds(e);
      const errorText = retryIn
        ? `⚠️ Лимит ${RATE_LIMIT} запросов/мин исчерпан. Повторите через ${retryIn}с.`
        : 'Something went wrong. Please try again.';
      replaceTypingWith({
        id: Date.now().toString(),
        role: 'assistant',
        text: errorText,
        timestamp: new Date(),
        model: 'gemini',
      });
    } finally {
      setIsLoading(false);
    }
  }

  function renderMessage({ item }: ListRenderItemInfo<Message>) {
    if (item.id === TYPING_ID) return <TypingIndicator />;
    return <ChatBubble message={item} />;
  }

  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Recall</Text>
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut} activeOpacity={0.6}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <UsageMeter used={used} limit={RATE_LIMIT} resetInSeconds={resetInSeconds} />

      <KeyboardAwareFlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item: Message) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        enableOnAndroid={true}
        extraScrollHeight={20}
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd(false)}
      />
      <ChatInput onSend={handleSend} disabled={isLoading} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    position: 'relative',
  },
  title: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  signOutBtn: {
    position: 'absolute',
    right: 14,
  },
  signOutText: {
    color: '#555555',
    fontSize: 13,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 12,
    paddingBottom: 8,
  },
});
