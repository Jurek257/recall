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
import ModelSelector from '../components/ModelSelector';
import TypingIndicator from '../components/TypingIndicator';
import { callChat, signOut } from '../lib/supabase';
import { Message, Model } from '../types';

const TYPING_ID = '__typing__';

const WELCOME_MESSAGE: Message = {
  id: '1',
  role: 'assistant',
  text: "Hey! I'm Recall. I remember everything you tell me across all our conversations. What's on your mind?",
  timestamp: new Date(),
  model: 'gemini',
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [selectedModel, setSelectedModel] = useState<Model>('gemini');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const flatListRef = useRef<KeyboardAwareFlatList>(null);
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd(true);
    }, 100);
    return () => clearTimeout(timer);
  }, [messages.length]);

  function replaceTypingWith(msg: Message): void {
    setMessages((prev) => prev.map((m) => (m.id === TYPING_ID ? msg : m)));
  }

  async function handleSend(text: string): Promise<void> {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: new Date(),
      model: selectedModel,
    };

    const typingIndicator: Message = {
      id: TYPING_ID,
      role: 'assistant',
      text: '...',
      timestamp: new Date(),
      model: selectedModel,
    };

    const history = [...messages, userMessage];
    setMessages((prev) => [...prev, userMessage, typingIndicator]);
    setIsLoading(true);

    try {
      const responseText = await callChat(history);
      replaceTypingWith({
        id: Date.now().toString(),
        role: 'assistant',
        text: responseText,
        timestamp: new Date(),
        model: selectedModel,
      });
    } catch {
      replaceTypingWith({
        id: Date.now().toString(),
        role: 'assistant',
        text: 'Something went wrong. Please try again.',
        timestamp: new Date(),
        model: selectedModel,
      });
    } finally {
      setIsLoading(false);
    }
  }

  function handleModelPress(): void {
    const order: Model[] = ['gemini', 'claude', 'gpt'];
    setSelectedModel((prev) => {
      const next = (order.indexOf(prev) + 1) % order.length;
      return order[next];
    });
  }

  function renderMessage({ item }: ListRenderItemInfo<Message>) {
    if (item.id === TYPING_ID) return <TypingIndicator />;
    return <ChatBubble message={item} />;
  }

  return (
    <View style={[styles.root, { paddingTop: top }]}>
      {/* Header row: ModelSelector centered, sign-out button pinned top-right */}
      <View style={styles.header}>
        <ModelSelector selectedModel={selectedModel} onPress={handleModelPress} />
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut} activeOpacity={0.6}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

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
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd(false)
        }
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
    position: 'relative',
  },
  signOutBtn: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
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
