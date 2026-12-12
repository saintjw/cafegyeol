import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { mapHtml } from '@/lib/mapHtml';
import type { CafeView } from '@/types/cafe';

/** 웹(로컬 미리보기)용 지도: iframe 안에 Leaflet */
export function CafeMap({ cafes }: { cafes: CafeView[] }) {
  const html = useMemo(() => mapHtml(cafes), [cafes]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      try {
        const msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (msg?.type === 'open') router.push({ pathname: '/cafe/[cafeId]', params: { cafeId: msg.id } });
      } catch {}
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  return <iframe title="카페 지도" srcDoc={html} style={{ border: 0, width: '100%', height: '100%', flex: 1 }} />;
}
