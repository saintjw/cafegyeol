import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { franchiseCafesOf, localCafesOf } from '@/data/cafes';
import { citiesOf, provinces } from '@/data/regions';
import { useFavorites } from '@/lib/favorites';
import { color } from '@/lib/theme';

/** 첫 화면: 도 → 도시 선택 */
export default function RegionScreen() {
  const { ids } = useFavorites();

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.lead}>어느 도시의 카페가 궁금하세요?</Text>

      <Link href="/search" asChild>
        <Pressable style={s.search}>
          <Text style={s.searchText}>⌕  카페 이름, 동네, 메뉴로 찾기</Text>
        </Pressable>
      </Link>

      <Link href="/favorites" asChild>
        <Pressable style={s.favBtn}>
          <Text style={s.favText}>♥ 즐겨찾기 {ids.length}</Text>
        </Pressable>
      </Link>

      {provinces.map((p) => (
        <View key={p.id} style={s.province}>
          <View style={s.provinceHead}>
            <Text style={[s.provinceName, !p.open && s.muted]}>{p.name}</Text>
            {!p.open && <Text style={s.soon}>준비 중</Text>}
          </View>

          {p.open && (
            <View style={s.cityGrid}>
              {citiesOf(p.id).map((c) => (
                <Link key={c.id} href={{ pathname: '/city/[cityId]', params: { cityId: c.id } }} asChild>
                  <Pressable style={({ pressed }) => [s.city, pressed && s.pressed]}>
                    <Text style={s.cityName}>{c.name}</Text>
                    <Text style={s.cityIntro} numberOfLines={2}>{c.intro}</Text>
                    <Text style={s.cityCount}>로컬 {localCafesOf(c.id).length} · 프랜차이즈 {franchiseCafesOf(c.id).length}</Text>
                  </Pressable>
                </Link>
              ))}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 48 },
  lead: { fontSize: 22, fontWeight: '700', color: color.ink, marginBottom: 12 },
  search: {
    backgroundColor: color.card, borderRadius: 12, borderWidth: 1, borderColor: color.line,
    paddingHorizontal: 14, height: 46, justifyContent: 'center', marginBottom: 12,
  },
  searchText: { color: color.sub, fontSize: 15 },
  favBtn: {
    alignSelf: 'flex-start', backgroundColor: color.brandSoft, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 8, marginBottom: 20,
  },
  favText: { color: color.brand, fontWeight: '600' },
  province: { marginBottom: 18 },
  provinceHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  provinceName: { fontSize: 16, fontWeight: '700', color: color.ink },
  muted: { color: color.sub, fontWeight: '500' },
  soon: { fontSize: 12, color: color.sub, borderWidth: 1, borderColor: color.line, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  city: {
    width: '48%', backgroundColor: color.card, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: color.line,
  },
  pressed: { opacity: 0.7 },
  cityName: { fontSize: 18, fontWeight: '700', color: color.brand },
  cityIntro: { fontSize: 13, color: color.sub, marginTop: 4, minHeight: 34 },
  cityCount: { fontSize: 12, color: color.accent, marginTop: 8, fontWeight: '600' },
});
