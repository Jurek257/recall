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
import { Message, Model } from '../types';

const MOCK_MESSAGES: Message[] = [
  {
    id: '1',
    role: 'assistant',
    text: 'Hey! I\'m Recall. I remember everything you tell me across all our conversations. What\'s on your mind?',
    timestamp: new Date('2026-05-07T09:00:00'),
    model: 'gemini',
  },
  {
    id: '2',
    role: 'user',
    text: 'I\'m building a React Native app and trying to understand KeyboardAvoidingView.',
    timestamp: new Date('2026-05-07T09:01:00'),
    model: 'gemini',
  },
  {
    id: '3',
    role: 'assistant',
    text: 'Great topic! KeyboardAvoidingView adjusts its children\'s position when the software keyboard appears. On iOS you use behavior="padding" and on Android behavior="height". The tricky part is accounting for safe area insets.',
    timestamp: new Date('2026-05-07T09:01:30'),
    model: 'gemini',
  },
  {
    id: '4',
    role: 'user',
    text: 'That makes sense. So the input bar needs to be inside the KeyboardAvoidingView?',
    timestamp: new Date('2026-05-07T09:02:00'),
    model: 'gemini',
  },
];

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>(MOCK_MESSAGES);
  const [selectedModel, setSelectedModel] = useState<Model>('gemini');
  const flatListRef = useRef<KeyboardAwareFlatList>(null);
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    // Scroll to bottom whenever a new message is added
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToEnd(true);
    }, 100);
    return () => clearTimeout(timer);
  }, [messages.length]);

  function handleSend(text: string): void {
    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: new Date(),
      model: selectedModel,
    };
    setMessages((prev) => [...prev, newMessage]);
  }

  function handleModelPress(): void {
    // Cycle through models for now — real picker comes in Phase 2
    const order: Model[] = ['gemini', 'claude', 'gpt'];
    setSelectedModel((prev) => {
      const next = (order.indexOf(prev) + 1) % order.length;
      return order[next];
    });
  }

  function renderMessage({ item }: ListRenderItemInfo<Message>) {
    return <ChatBubble message={item} />;
  }

  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <ModelSelector selectedModel={selectedModel} onPress={handleModelPress} />
      {/*
        KeyboardAwareFlatList replaces both KeyboardAvoidingView and FlatList.
        - enableOnAndroid: must be true, it's opt-in and false by default
        - extraScrollHeight: buffer above keyboard so input isn't flush against it
        - keyboardShouldPersistTaps="handled": taps on bubbles dismiss keyboard
          without eating the tap event (needed for future message interactions)
      */}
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
      <ChatInput onSend={handleSend} />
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
