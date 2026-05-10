import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  used: number;
  limit: number;
  resetInSeconds: number | null;
}

export default function UsageMeter({ used, limit, resetInSeconds }: Props) {
  const pct = used / limit;
  const color = pct >= 1 ? '#ff4444' : pct >= 0.75 ? '#ffaa00' : '#4a9960';

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color }]}>
        {used}/{limit}
        {resetInSeconds !== null && used > 0 ? `  ·  сброс через ${resetInSeconds}с` : '  запросов/мин'}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(pct * 100, 100)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 6,
    gap: 4,
  },
  label: {
    fontSize: 11,
    opacity: 0.7,
  },
  track: {
    height: 2,
    backgroundColor: '#2a2a2a',
    borderRadius: 1,
  },
  fill: {
    height: 2,
    borderRadius: 1,
  },
});
