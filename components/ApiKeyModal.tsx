import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { saveApiKey } from '../lib/storage';

interface ApiKeyModalProps {
  visible: boolean;
  onKeySaved: () => void;
}

export default function ApiKeyModal({ visible, onKeySaved }: ApiKeyModalProps) {
  const [key, setKey] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  async function handleSave(): Promise<void> {
    if (!key.trim()) return;
    setSaving(true);
    await saveApiKey(key.trim());
    setSaving(false);
    setKey('');
    onKeySaved();
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Enter Gemini API Key</Text>
          <Text style={styles.subtitle}>
            Get your free key at aistudio.google.com
          </Text>
          <TextInput
            style={styles.input}
            value={key}
            onChangeText={setKey}
            placeholder="AIza..."
            placeholderTextColor="#555555"
            secureTextEntry={true}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            style={[styles.button, (!key.trim() || saving) && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={!key.trim() || saving}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonLabel}>
              {saving ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    gap: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '600',
  },
  subtitle: {
    color: '#888888',
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    backgroundColor: '#2a2a2a',
    color: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#1a2a4a',
  },
  buttonLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
