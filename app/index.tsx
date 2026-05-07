import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ListRenderItemInfo,
} from 'react-native';
import { KeyboardAwareFlatList } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ChatBubble from '../components/ChatBubble';
import ChatInput from '../components/ChatInput';
import ModelSelector from '../components/ModelSelector';
import ApiKeyModal from '../components/ApiKeyModal';
import { sendMessage as callGemini } from '../lib/gemini';
import { getApiKey } from '../lib/storage';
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
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const flatListRef = useRef<KeyboardAwareFlatList>(null);
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    getApiKey().then((key) => {
      if (key) {
        setApiKey(key);
      } else {
        setShowModal(true);
      }
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd(true);
    }, 100);
    return () => clearTimeout(timer);
  }, [messages.length]);

  function addMessage(msg: Message): void {
    setMessages((prev) => [...prev, msg]);
  }

  function replaceTypingWith(msg: Message): void {
    setMessages((prev) =>
      prev.map((m) => (m.id === TYPING_ID ? msg : m)),
    );
  }

  async function handleSend(text: string): Promise<void> {
    if (!apiKey) {
      setShowModal(true);
      return;
    }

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

    addMessage(userMessage);
    setIsLoading(true);
    // Add typing indicator after user message is in state
    setMessages((prev) => [...prev, typingIndicator]);

    // Build history to send: all messages including new user message, minus typing
    const history = [...messages, userMessage];

    try {
      const responseText = await callGemini(history, apiKey);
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

  function handleKeySaved(): void {
    setShowModal(false);
    getApiKey().then((key) => setApiKey(key));
  }

  function renderMessage({ item }: ListRenderItemInfo<Message>) {
    return <ChatBubble message={item} />;
  }

  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <ModelSelector selectedModel={selectedModel} onPress={handleModelPress} />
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
      <ApiKeyModal visible={showModal} onKeySaved={handleKeySaved} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 12,
    paddingBottom: 8,
  },
});
