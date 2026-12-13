import { Image, StyleSheet, Text, View } from 'react-native';
import { photosOf } from '@/lib/photos';
import type { CafeView } from '@/types/cafe';

/**
 * 카페 썸네일. 앱에 들어 있는 사진(직접 촬영·사장님 제공·관광공사 공공누리)이 있으면 그 사진,
 * 없으면 대표 태그로 색과 아이콘을 정한 '그림 썸네일'을 그린다.
 * (시트의 사진 URL은 권리 미확인이라 쓰지 않는다)
 */
const LOOK: Record<string, { icon: string; bg: string; fg: string }> = {
  오션뷰: { icon: '🌊', bg: '#DCEBF2', fg: '#2F6A86' },
  '호수·강뷰': { icon: '🛶', bg: '#DDEDEA', fg: '#2F6F66' },
  '산·숲뷰': { icon: '🌲', bg: '#E1EDDC', fg: '#3F6B35' },
  '논밭·시골': { icon: '🌾', bg: '#F1EBD5', fg: '#7A6526' },
  '노을·전망': { icon: '🌇', bg: '#F7E3D6', fg: '#9A4F2A' },
  야경: { icon: '🌃', bg: '#DFE1EE', fg: '#3D4677' },
  루프탑: { icon: '🏙️', bg: '#E4E6EE', fg: '#454E6E' },
  정원: { icon: '🌿', bg: '#E3EFDD', fg: '#3E6B33' },
  '한옥·고택': { icon: '🏯', bg: '#EFE6DA', fg: '#6E4F31' },
  '개조 건물': { icon: '🏚️', bg: '#ECE4DC', fg: '#6B5444' },
  '갤러리·문화공간': { icon: '🖼️', bg: '#ECE6F0', fg: '#5E4A72' },
  대형카페: { icon: '🏛️', bg: '#EDE7DF', fg: '#6B5A48' },
  베이커리: { icon: '🥐', bg: '#F6E9D6', fg: '#8A5A1E' },
  디저트: { icon: '🍰', bg: '#F7E4E4', fg: '#8E4450' },
  브런치: { icon: '🥪', bg: '#F3ECD8', fg: '#7A6226' },
  '로스터리·스페셜티': { icon: '☕', bg: '#EDE0D4', fg: '#6B4A35' },
  '전통차·찻집': { icon: '🍵', bg: '#E6EDDA', fg: '#566B2F' },
  빙수: { icon: '🍧', bg: '#E5EEF6', fg: '#3E6487' },
};
const DEFAULT = { icon: '☕', bg: '#F1E6DA', fg: '#6B4A35' };

export function lookOf(cafe: CafeView) {
  const theme = cafe.themes.find((t) => LOOK[t]);
  return { ...(theme ? LOOK[theme] : DEFAULT), theme };
}

export function CafeThumb({ cafe, size, height, showLabel }: { cafe: CafeView; size?: number; height?: number; showLabel?: boolean }) {
  const photo = photosOf(cafe)[0];
  const w = size ?? '100%';
  const h = height ?? size ?? 76;
  if (photo) return <Image source={photo.source} style={[s.box, { width: w, height: h }]} resizeMode="cover" />;

  const look = lookOf(cafe);
  return (
    <View style={[s.box, s.center, { width: w, height: h, backgroundColor: look.bg }]}>
      <Text style={{ fontSize: Math.round(h * 0.42) }}>{look.icon}</Text>
      {showLabel && look.theme ? <Text style={[s.label, { color: look.fg }]}>{look.theme}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: 12, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '700', marginTop: 4 },
});
