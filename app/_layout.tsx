import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'android') {
      // Hide the system navbar entirely for full-screen immersive mode.
      // setBehaviorAsync("overlay-swipe"): swiping up from the bottom edge
      // shows the navbar temporarily as an overlay, then it hides again.
      NavigationBar.setVisibilityAsync('hidden');
      NavigationBar.setBehaviorAsync('overlay-swipe');
    }
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0f0f' }}>
      <StatusBar style="light" translucent={true} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0f0f0f' },
          navigationBarColor: '#0f0f0f',
          navigationBarHidden: true,
        }}
      />
    </View>
  );
}
