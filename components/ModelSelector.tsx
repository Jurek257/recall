import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Model } from '../types';

const MODEL_LABELS: Record<Model, string> = {
  gemini: 'Gemini Flash',
  claude: 'Claude',
  gpt: 'GPT-4o',
};

interface ModelSelectorProps {
  selectedModel: Model;
  onPress: () => void;
}

export default function ModelSelector({ selectedModel, onPress }: ModelSelectorProps) {
  return (
    <View style={styles.wrapper}>
      <TouchableOpacity style={styles.pill} onPress={onPress} activeOpacity={0.7}>
        <Text style={styles.label}>{MODEL_LABELS[selectedModel]}</Text>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#0f0f0f',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2a2a2a',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 4,
  },
  label: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '500',
  },
  chevron: {
    color: '#888888',
    fontSize: 18,
    lineHeight: 20,
  },
});
