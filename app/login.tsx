import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signInWithGoogle } from '../lib/supabase';

export default function LoginScreen() {
  const [loading, setLoading] = useState<boolean>(false);
  const { top, bottom } = useSafeAreaInsets();

  async function handleGoogleSignIn(): Promise<void> {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch {
      // User closing the browser counts as a dismissed error — ignore silently.
      // Real errors (network, config) will surface via Supabase session not being set.
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={[styles.root, { paddingTop: top, paddingBottom: Math.max(bottom, 32) }]}>
      <View style={styles.titleSection}>
        <Text style={styles.appName}>Recall</Text>
        <Text style={styles.subtitle}>AI that remembers you</Text>
      </View>

      <View style={styles.buttonSection}>
        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleSignIn}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.googleLabel}>Continue with Google</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.privacyText}>Your conversations are private and secure</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  titleSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 60,
  },
  appName: {
    color: '#ffffff',
    fontSize: 56,
    fontWeight: '700',
    letterSpacing: -1,
    marginBottom: 12,
  },
  subtitle: {
    color: '#666666',
    fontSize: 18,
  },
  buttonSection: {
    paddingBottom: 20,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 16,
    gap: 10,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  privacyText: {
    color: '#3a3a3a',
    fontSize: 13,
    textAlign: 'center',
    paddingBottom: 4,
  },
});
