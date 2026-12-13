import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ImageBackground, Pressable, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { CafeCard } from '@/components/CafeCard';
import { CafeMap } from '@/components/CafeMap';
import { Chip } from '@/components/Chip';
import { SearchBox } from '@/components/SearchBox';
import { FRANCHISE_READY, franchiseCafesOf, groupByBrand, localCafesOf, searchCafes, themesIn } from '@/data/cafes';
import { cityPhotos } from '@/data/city-photos.generated';
import { cityById } from '@/data/regions';
import { byReviews } from '@/lib/reviews';
import { color } from '@/lib/theme';

type Kind = 'local' | 'franchise';
type ViewMode = 'list' | 'map';
type Sort = 'pick' | 'reviews';

/** 도시별 카페: 로컬 카페가 기본, 프랜차이즈는 따로 브랜드별로 모아 보기 */
export default function CityScreen() {
  const { cityId } = useLocalSearchParams<{ cityId: string }>();
  const city = cityById(cityId);
  const [kind, setKind] = useState<Kind>('local');
  const [mode, setMode] = useState<ViewMode>('list');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('pick');
  const [tag, setTag] = useState<string | null>(null);

  const local = useMemo(() => localCafesOf(cityId), [cityId]);
  const franchise = useMemo(() => franchiseCafesOf(cityId), [cityId]);
  const pool = kind === 'local' ? local : franchise;
  const themes = useMemo(() => themesIn(pool), [pool]);

  const shown = useMemo(() => {
    let list = query.trim() ? searchCafes(query, pool) : pool;
    if (tag) list = list.filter((c) => c.themes.includes(tag));
    return sort === 'reviews' ? byReviews(list) : list;
  }, [pool, query, tag, sort]);

  if (!city) return <Text style={{ padding: 20 }}>도시를 찾을 수 없어요.</Text>;

  const switchKind = (k: Kind) => {
    setKind(k);
    setTag(null);
  };

  const photo = cityPhotos[city.id];
  const header = (
    <View style={s.top}>
      {photo && (
        <ImageBackground source={photo.source} style={s.hero} imageStyle={s.heroImg} resizeMode="cover">
          <View style={s.heroShade} />
          <Text style={s.heroName}>{city.name}</Text>
          <Text style={s.heroIntro} numberOfLines={1}>{city.intro}</Text>
          <Text style={s.heroCredit} numberOfLines={1}>{photo.title} · 사진 {photo.credit} ({photo.license})</Text>
        </ImageBackground>
      )}
      <View style={s.segment}>
        <Seg label={`로컬 카페 ${local.length}`} on={kind === 'local'} onPress={() => switchKind('local')} />
        <Seg
          label={FRANCHISE_READY ? `프랜차이즈 ${franchise.length}` : '프랜차이즈 준비 중'}
          on={kind === 'franchise'}
          onPress={() => switchKind('franchise')}
        />
      </View>

      {(kind === 'local' || FRANCHISE_READY) && (
      <View style={s.searchRow}>
        <View style={{ flex: 1 }}>
          <SearchBox value={query} onChangeText={setQuery} placeholder={`${city.name}에서 이름·동네·메뉴 검색`} />
        </View>
        <Pressable style={s.modeBtn} onPress={() => setMode(mode === 'list' ? 'map' : 'list')}>
          <Text style={s.modeText}>{mode === 'list' ? '지도' : '목록'}</Text>
        </Pressable>
      </View>
      )}

      {kind === 'local' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          <Chip label="전체" on={!tag} onPress={() => setTag(null)} />
          {themes.map(({ theme, count }) => (
            <Chip key={theme} label={`${theme} ${count}`} on={tag === theme} onPress={() => setTag(tag === theme ? null : theme)} />
          ))}
        </ScrollView>
      )}
      {(kind === 'local' || FRANCHISE_READY) && (
        <View style={s.sortRow}>
          <Text style={s.count}>{query.trim() ? `검색 결과 ${shown.length}곳` : `${shown.length}곳`}</Text>
          <View style={s.sortBtns}>
            <SortBtn label="추천순" on={sort === 'pick'} onPress={() => setSort('pick')} />
            <SortBtn label="리뷰 많은 순" on={sort === 'reviews'} onPress={() => setSort('reviews')} />
          </View>
        </View>
      )}
    </View>
  );

  const empty = <Text style={s.empty}>조건에 맞는 카페가 없어요.</Text>;
  const sep = () => <View style={{ height: 10 }} />;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: `${city.name} 카페` }} />
      {header}

      {kind === 'franchise' && !FRANCHISE_READY ? (
        <View style={s.soon}>
          <Text style={s.soonTitle}>프랜차이즈는 준비 중이에요</Text>
          <Text style={s.soonBody}>
            {city.name}의 프랜차이즈 매장은 위치와 기본 정보만 따로 모아 곧 보여 드릴게요.{'\n'}그동안 로컬 카페를 먼저 둘러보세요.
          </Text>
          <Pressable style={s.soonBtn} onPress={() => switchKind('local')}>
            <Text style={s.soonBtnText}>로컬 카페 보기</Text>
          </Pressable>
        </View>
      ) : mode === 'map' ? (
        <View style={s.mapWrap}>
          <CafeMap cafes={shown} />
        </View>
      ) : kind === 'local' ? (
        <FlatList
          data={shown}
          keyExtractor={(c) => c.id}
          contentContainerStyle={s.list}
          ItemSeparatorComponent={sep}
          ListEmptyComponent={empty}
          renderItem={({ item }) => <CafeCard cafe={item} />}
        />
      ) : (
        <SectionList
          sections={groupByBrand(shown)}
          keyExtractor={(c) => c.id}
          contentContainerStyle={s.list}
          ItemSeparatorComponent={sep}
          ListEmptyComponent={empty}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text style={s.brand}>{section.title} <Text style={s.brandCount}>{section.data.length}곳</Text></Text>
          )}
          renderItem={({ item }) => <CafeCard cafe={item} />}
        />
      )}
    </View>
  );
}

function SortBtn({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6}>
      <Text style={[s.sortText, on && s.sortOn]}>{on ? '✓ ' : ''}{label}</Text>
    </Pressable>
  );
}

function Seg({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.seg, on && s.segOn]}>
      <Text style={[s.segText, on && s.segTextOn]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10, gap: 10 },
  hero: { height: 132, justifyContent: 'flex-end', padding: 14, borderRadius: 14, overflow: 'hidden' },
  heroImg: { borderRadius: 14, width: '100%', height: '100%' },
  heroShade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30, 20, 14, 0.38)' },
  heroName: { color: '#fff', fontSize: 24, fontWeight: '800' },
  heroIntro: { color: '#F6EDE1', fontSize: 13, marginTop: 2, fontWeight: '600' },
  heroCredit: { color: 'rgba(255,255,255,0.75)', fontSize: 10, marginTop: 6 },
  segment: { flexDirection: 'row', backgroundColor: color.brandSoft, borderRadius: 12, padding: 4 },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  segOn: { backgroundColor: color.card },
  segText: { fontSize: 14, color: color.sub, fontWeight: '600' },
  segTextOn: { color: color.brand, fontWeight: '800' },
  searchRow: { flexDirection: 'row', gap: 8 },
  modeBtn: { backgroundColor: color.brand, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
  modeText: { color: '#fff', fontWeight: '700' },
  chips: { gap: 8 },
  count: { fontSize: 13, color: color.sub },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sortBtns: { flexDirection: 'row', gap: 14 },
  sortText: { fontSize: 13, color: color.sub },
  sortOn: { color: color.brand, fontWeight: '800' },
  list: { paddingHorizontal: 16, paddingBottom: 48 },
  mapWrap: { flex: 1, marginHorizontal: 16, marginBottom: 16, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: color.line },
  brand: { fontSize: 16, fontWeight: '800', color: color.ink, marginTop: 14, marginBottom: 8 },
  brandCount: { fontSize: 13, fontWeight: '600', color: color.sub },
  empty: { textAlign: 'center', color: color.sub, marginTop: 40 },
  soon: { marginHorizontal: 16, marginTop: 8, padding: 20, borderRadius: 14, backgroundColor: color.card, borderWidth: 1, borderColor: color.line, alignItems: 'center', gap: 10 },
  soonTitle: { fontSize: 16, fontWeight: '800', color: color.ink },
  soonBody: { fontSize: 14, color: color.sub, textAlign: 'center', lineHeight: 21 },
  soonBtn: { marginTop: 4, backgroundColor: color.brand, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10 },
  soonBtnText: { color: '#fff', fontWeight: '700' },
});
