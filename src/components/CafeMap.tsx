import { router } from 'expo-router';
import { useMemo } from 'react';
import { WebView } from 'react-native-webview';
import { mapHtml } from '@/lib/mapHtml';
import type { CafeView } from '@/types/cafe';

/** 앱(안드로이드)용 지도: WebView 안에 Leaflet */
export function CafeMap({ cafes }: { cafes: CafeView[] }) {
  const html = useMemo(() => mapHtml(cafes), [cafes]);
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://saintjw.dev/cafegyeol/' }}
      style={{ flex: 1 }}
      onMessage={(e) => {
        try {
          const msg = JSON.parse(e.nativeEvent.data);
          if (msg.type === 'open') router.push({ pathname: '/cafe/[cafeId]', params: { cafeId: msg.id } });
        } catch {}
      }}
    />
  );
}
