import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CafeThumb } from '@/components/CafeThumb';
import { cityById } from '@/data/regions';
import { useFavorites } from '@/lib/favorites';
import { reviewLabel, reviewTotal } from '@/lib/reviews';
import { color } from '@/lib/theme';
import type { CafeView } from '@/types/cafe';

/** 목록 카드: 썸네일 · 이름 · 상권 · 시그니처 · 리뷰 수 · 대표 태그 (3분 안에 고를 수 있게) */
export function CafeCard({ cafe, showCity }: { cafe: CafeView; showCity?: boolean }) {
  const fav = useFavorites();
  const verified = cafe.status === 'verified';
  const sig = cafe.signature[0]?.name;
  const area = cafe.curated?.area;
  const addr = (cafe.roadAddress ?? cafe.address ?? '').replace(/^전북특별자치도\s*/, '');
  const reviews = reviewTotal(cafe);

  return (
    <Link href={{ pathname: '/cafe/[cafeId]', params: { cafeId: cafe.id } }} asChild>
      <Pressable style={s.card}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <CafeThumb cafe={cafe} size={76} />
          <View style={{ flex: 1 }}>
            <View style={s.row}>
              <Text style={s.name} numberOfLines={1}>{cafe.name}</Text>
              <Pressable hitSlop={10} onPress={() => fav.toggle(cafe.id)}>
                <Text style={[s.heart, fav.has(cafe.id) && s.heartOn]}>{fav.has(cafe.id) ? '♥' : '♡'}</Text>
              </Pressable>
            </View>

            <Text style={s.addr} numberOfLines={1}>
              {showCity ? `${cityById(cafe.cityId)?.name ?? ''} · ` : ''}
              {area ?? addr}
            </Text>

            <View style={[s.row, { marginTop: 6, justifyContent: 'flex-start', gap: 6 }]}>
              {verified && <Text style={[s.badge, s.badgeOk]}>직접 확인</Text>}
              {cafe.isFranchise && <Text style={[s.badge, s.badgeFr]}>프랜차이즈</Text>}
              {!verified && cafe.pick?.length ? <Text style={[s.badge, s.badgePick]}>관광 추천</Text> : null}
              {sig && <Text style={s.sig} numberOfLines={1}>시그니처 · {sig}</Text>}
            </View>

            <View style={[s.row, { marginTop: 6, justifyContent: 'flex-start', gap: 8 }]}>
              {reviews != null && <Text style={s.reviews}>리뷰 {reviewLabel(reviews)}</Text>}
              {(cafe.themes.length > 0 || cafe.tags.length > 0) && (
                <Text style={s.tags} numberOfLines={1}>
                  {(cafe.themes.length ? cafe.themes : cafe.tags).slice(0, 3).map((t) => `#${t}`).join(' ')}
                </Text>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: color.line },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: color.ink, marginRight: 8 },
  heart: { fontSize: 20, color: color.sub },
  heartOn: { color: '#C2453B' },
  addr: { fontSize: 13, color: color.sub, marginTop: 2 },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  badgeOk: { backgroundColor: '#E3F0E8', color: color.ok },
  badgePick: { backgroundColor: '#FBEFD9', color: '#8A5A12' },
  badgeFr: { backgroundColor: '#ECEDEF', color: '#5F6368' },
  sig: { flex: 1, fontSize: 13, color: color.brand },
  reviews: { fontSize: 12, color: color.ink, fontWeight: '700' },
  tags: { flex: 1, fontSize: 12, color: color.accent },
});
