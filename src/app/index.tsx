import { Link, Stack } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Intro } from '@/components/Intro';
import { allCafes, franchiseCafesOf, localCafesOf } from '@/data/cafes';
import { cityPhotos } from '@/data/city-photos.generated';
import { cities, citiesOf, provinces } from '@/data/regions';
import { useFavorites } from '@/lib/favorites';
import { color } from '@/lib/theme';

/** 앱을 켤 때 한 번만 소개 화면을 보여 준다 (뒤로 와도 다시 안 뜸) */
let introSeen = false;

/** 첫 화면: 소개 → 도 → 도시 선택 */
export default function RegionScreen() {
  const { ids } = useFavorites();
  const [showIntro, setShowIntro] = useState(!introSeen);

  if (showIntro) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <Intro
          cafeCount={allCafes().filter((c) => !c.isFranchise).length}
          cityCount={cities.length}
          onStart={() => { introSeen = true; setShowIntro(false); }}
        />
      </>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Stack.Screen options={{ headerShown: true }} />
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
                  <Pressable style={s.city}>
                    {cityPhotos[c.id] && <Image source={cityPhotos[c.id].source} style={s.cityPhoto} resizeMode="cover" />}
                    <View style={s.cityBody}>
                      <Text style={s.cityName}>{c.name}</Text>
                      <Text style={s.cityIntro} numberOfLines={2}>{c.intro}</Text>
                      <Text style={s.cityCount}>
                        로컬 {localCafesOf(c.id).length}
                        {franchiseCafesOf(c.id).length ? ` · 프랜차이즈 ${franchiseCafesOf(c.id).length}` : ''}
                      </Text>
                    </View>
                  </Pressable>
                </Link>
              ))}
            </View>
          )}
        </View>
      ))}

      <Text style={s.credit}>도시 사진: 한국관광공사 (공공누리 제1·3유형)</Text>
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
    width: '48%', backgroundColor: color.card, borderRadius: 14, overflow: 'hidden',
    borderWidth: 1, borderColor: color.line,
  },
  cityPhoto: { width: '100%', height: 100, backgroundColor: color.line },
  cityBody: { padding: 12 },
  credit: { fontSize: 11, color: color.sub, marginTop: 8, textAlign: 'center' },
  cityName: { fontSize: 18, fontWeight: '700', color: color.brand },
  cityIntro: { fontSize: 13, color: color.sub, marginTop: 4, minHeight: 34 },
  cityCount: { fontSize: 12, color: color.accent, marginTop: 8, fontWeight: '600' },
});
