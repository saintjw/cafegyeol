import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { FavoritesProvider } from '@/lib/favorites';
import { color } from '@/lib/theme';

// 웹 미리보기: 한국어 페이지로 표시해 크롬 자동 번역이 글자를 바꾸지 않게
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.lang = 'ko';
  document.documentElement.classList.add('notranslate');
  document.documentElement.setAttribute('translate', 'no');
}

export default function RootLayout() {
  return (
    <FavoritesProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: color.bg },
          headerTintColor: color.ink,
          headerShadowVisible: false,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: color.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: '카페결' }} />
        <Stack.Screen name="city/[cityId]" options={{ title: '' }} />
        <Stack.Screen name="cafe/[cafeId]" options={{ title: '' }} />
        <Stack.Screen name="favorites" options={{ title: '즐겨찾기' }} />
        <Stack.Screen name="search" options={{ title: '카페 찾기' }} />
      </Stack>
    </FavoritesProvider>
  );
}
