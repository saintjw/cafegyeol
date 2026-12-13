import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { cityById } from '@/data/regions';
import { useFavorites } from '@/lib/favorites';
import { photosOf } from '@/lib/photos';
import { color } from '@/lib/theme';
import type { CafeView } from '@/types/cafe';

export function CafeCard({ cafe, showCity }: { cafe: CafeView; showCity?: boolean }) {
  const fav = useFavorites();
  const verified = cafe.status === 'verified';
  const sig = cafe.signature[0]?.name;
  const addr = cafe.roadAddress ?? cafe.address ?? '';
  const thumb = photosOf(cafe)[0];

  return (
    <Link href={{ pathname: '/cafe/[cafeId]', params: { cafeId: cafe.id } }} asChild>
      <Pressable style={({ pressed }) => [s.card, pressed && { opacity: 0.75 }]}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
        {thumb && <Image source={thumb.source} style={s.thumb} />}
        <View style={{ flex: 1 }}>
        <View style={s.row}>
          <Text style={s.name} numberOfLines={1}>{cafe.name}</Text>
          <Pressable hitSlop={10} onPress={() => fav.toggle(cafe.id)}>
            <Text style={[s.heart, fav.has(cafe.id) && s.heartOn]}>{fav.has(cafe.id) ? '♥' : '♡'}</Text>
          </Pressable>
        </View>

        <Text style={s.addr} numberOfLines={1}>
          {showCity ? `${cityById(cafe.cityId)?.name ?? ''} · ` : ''}
          {addr.replace(/^전북특별자치도\s*/, '')}
        </Text>

        <View style={[s.row, { marginTop: 8, justifyContent: 'flex-start', gap: 6 }]}>
          <Text style={[s.badge, verified ? s.badgeOk : s.badgeWait]}>{verified ? '직접 확인' : '방문 전'}</Text>
          {cafe.isFranchise && <Text style={[s.badge, s.badgeFr]}>프랜차이즈</Text>}
          {!verified && cafe.pick?.length ? <Text style={[s.badge, s.badgePick]}>관광 추천</Text> : null}
          {sig && <Text style={s.sig} numberOfLines={1}>시그니처 · {sig}</Text>}
        </View>

        {(cafe.themes.length > 0 || cafe.tags.length > 0) && (
          <Text style={s.tags} numberOfLines={1}>
            {(cafe.themes.length ? cafe.themes : cafe.tags).slice(0, 3).map((t) => `#${t}`).join(' ')}
          </Text>
        )}
        </View>
        </View>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  thumb: { width: 76, height: 76, borderRadius: 10, backgroundColor: color.line },
  card: { backgroundColor: color.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: color.line },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: color.ink, marginRight: 8 },
  heart: { fontSize: 20, color: color.sub },
  heartOn: { color: '#C2453B' },
  addr: { fontSize: 13, color: color.sub, marginTop: 3 },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  badgeOk: { backgroundColor: '#E3F0E8', color: color.ok },
  badgeWait: { backgroundColor: color.brandSoft, color: color.sub },
  badgePick: { backgroundColor: '#FBEFD9', color: '#8A5A12' },
  badgeFr: { backgroundColor: '#ECEDEF', color: '#5F6368' },
  sig: { flex: 1, fontSize: 13, color: color.brand },
  tags: { fontSize: 12, color: color.accent, marginTop: 6 },
});
