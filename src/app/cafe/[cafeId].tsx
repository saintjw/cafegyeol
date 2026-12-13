import { Stack, useLocalSearchParams } from 'expo-router';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { cafeById } from '@/data/cafes';
import { useFavorites } from '@/lib/favorites';
import { photoKindLabel, photosOf } from '@/lib/photos';
import { briefPoints } from '@/lib/summary';
import { color, naverMapUrl, won } from '@/lib/theme';
import type { Ratings } from '@/types/cafe';

const ratingLabels: [keyof Ratings, string][] = [
  ['taste', '맛'],
  ['view', '뷰'],
  ['interior', '인테리어'],
  ['mood', '분위기'],
];

/** 카페 상세: 기본 정보 / 시그니처 / 평가 / 메뉴판 */
export default function CafeScreen() {
  const { cafeId } = useLocalSearchParams<{ cafeId: string }>();
  const cafe = cafeById(cafeId);
  const fav = useFavorites();
  const { width } = useWindowDimensions();

  if (!cafe) return <Text style={{ padding: 20 }}>카페를 찾을 수 없어요.</Text>;
  const verified = cafe.status === 'verified';
  const mapUrl = naverMapUrl(cafe.name, cafe.roadAddress ?? cafe.address);
  const site = cafe.website;
  const siteLabel = site?.includes('instagram.com') ? '인스타그램' : '홈페이지';
  const photos = photosOf(cafe);
  const pros = briefPoints(cafe.curated?.reviewPros);
  const cons = briefPoints(cafe.curated?.reviewCons);
  const photoW = Math.min(width, 720) - 40 - (photos.length > 1 ? 40 : 0);

  return (
    <>
      <Stack.Screen options={{ title: cafe.name }} />
      <ScrollView contentContainerStyle={s.wrap}>
        {/* 사진 (직접 촬영·사장님 제공만) */}
        {photos.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={photoW + 10} decelerationRate="fast"
            style={s.photos} contentContainerStyle={{ gap: 10 }}>
            {photos.map((p) => (
              <View key={p.file ?? p.uri} style={{ width: photoW }}>
                <Image source={p.source} style={[s.photo, { width: photoW, height: photoW * 0.68 }]} resizeMode="cover" />
                <Text style={s.photoCap}>
                  {photoKindLabel[p.kind] ? photoKindLabel[p.kind] + ' · ' : ''}사진: {p.credit}{p.license ? ` (${p.license})` : ''}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}

        {/* 기본 정보 */}
        <Text style={s.name}>{cafe.name}</Text>
        {cafe.category && <Text style={s.cat}>{cafe.category}</Text>}
        {cafe.pick?.length && cafe.status !== 'verified' ? (
          <Text style={s.pickBadge}>관광 추천 · {cafe.pick.map((p) => p.label.split(' ')[0]).join(', ')}</Text>
        ) : null}
        <Text style={s.addr}>{cafe.roadAddress ?? cafe.address}</Text>
        {cafe.themes.length > 0 && <Text style={s.tags}>{cafe.themes.map((t) => `#${t}`).join('  ')}</Text>}
        {cafe.tags.length > 0 && <Text style={s.keywords}>{cafe.tags.join(' · ')}</Text>}

        <View style={s.actions}>
          <Pressable style={[s.btn, s.btnMain]} onPress={() => Linking.openURL(mapUrl)}>
            <Text style={s.btnMainText}>네이버 지도 · 사진 보기</Text>
          </Pressable>
          <Pressable style={s.btn} onPress={() => fav.toggle(cafe.id)}>
            <Text style={s.btnText}>{fav.has(cafe.id) ? '♥ 저장됨' : '♡ 저장'}</Text>
          </Pressable>
        </View>
        {site ? (
          <Pressable onPress={() => Linking.openURL(site)}>
            <Text style={s.tel}>↗ {siteLabel} 바로가기</Text>
          </Pressable>
        ) : null}
        {cafe.telephone ? (
          <Pressable onPress={() => Linking.openURL(`tel:${cafe.telephone}`)}>
            <Text style={s.tel}>☎ {cafe.telephone}</Text>
          </Pressable>
        ) : null}

        {/* 리뷰 요약 (시트 큐레이션) */}
        {(pros.length > 0 || cons.length > 0) && (
          <View style={s.summary}>
            <Text style={s.summaryTitle}>한눈에 보기</Text>
            {pros.length > 0 && (
              <View style={s.sumRow}>
                <Text style={[s.sumTag, s.sumGood]}>좋은 점</Text>
                <Text style={s.sumText}>{pros.join(' · ')}</Text>
              </View>
            )}
            {cons.length > 0 && (
              <View style={s.sumRow}>
                <Text style={[s.sumTag, s.sumBad]}>아쉬운 점</Text>
                <Text style={s.sumText}>{cons.join(' · ')}</Text>
              </View>
            )}
            <Text style={s.sumNote}>공개 후기 요약{cafe.curated?.collectedAt ? ` · ${cafe.curated.collectedAt} 기준` : ''}</Text>
          </View>
        )}

        {!verified && (
          <View style={s.notice}>
            <Text style={s.noticeTitle}>아직 방문 전인 카페예요</Text>
            <Text style={s.noticeBody}>
              {cafe.infoFrom?.length
                ? '아래 메뉴·영업시간은 관광 홍보 자료 기준이라 지금과 다를 수 있어요. 맛·뷰·인테리어 평가는 직접 다녀온 뒤 채워질 예정이에요.'
                : '메뉴판과 맛·뷰·인테리어 평가는 직접 다녀온 뒤 채워질 예정이에요.'}
            </Text>
          </View>
        )}

        {/* 시그니처 */}
        {cafe.signature.length > 0 && (
          <Section title="시그니처 메뉴">
            {cafe.signature.map((m) => (
              <View key={m.name} style={s.sigCard}>
                <Text style={s.sigName}>{m.name}</Text>
                <Text style={s.sigPrice}>{won(m.price)}</Text>
                {m.note && <Text style={s.note}>{m.note}</Text>}
              </View>
            ))}
          </Section>
        )}

        {/* 평가 */}
        {cafe.ratings && Object.values(cafe.ratings).some((v) => v > 0) && (
          <Section title="직접 다녀온 평가">
            {ratingLabels.filter(([k]) => cafe.ratings![k] > 0).map(([k, label]) => (
              <View key={k} style={s.rateRow}>
                <Text style={s.rateLabel}>{label}</Text>
                <View style={s.bar}><View style={[s.barFill, { width: `${(cafe.ratings![k] / 5) * 100}%` }]} /></View>
                <Text style={s.rateNum}>{cafe.ratings![k].toFixed(1)}</Text>
              </View>
            ))}
            {cafe.comment && <Text style={s.comment}>“{cafe.comment}”</Text>}
            {cafe.verifiedAt && <Text style={s.note}>마지막 확인 {cafe.verifiedAt}</Text>}
          </Section>
        )}

        {/* 메뉴판 */}
        {cafe.menu.length > 0 && (
          <Section title="메뉴판">
            {cafe.menu.map((sec) => (
              <View key={sec.title} style={{ marginBottom: 12 }}>
                <Text style={s.menuSec}>{sec.title}</Text>
                {sec.items.map((m) => (
                  <View key={m.name} style={s.menuRow}>
                    <Text style={s.menuName}>{m.name}</Text>
                    <Text style={s.menuPrice}>{won(m.price)}</Text>
                  </View>
                ))}
              </View>
            ))}
          </Section>
        )}

        {(cafe.hours || cafe.parking) && (
          <Section title="이용 정보">
            {cafe.hours && <Text style={s.info}>영업시간 · {cafe.hours}</Text>}
            {cafe.parking && <Text style={s.info}>주차 · {cafe.parking}</Text>}
          </Section>
        )}

        {cafe.infoFrom?.length ? (
          <Text style={s.source}>메뉴·이용 정보 출처: {cafe.infoFrom.join(', ')}</Text>
        ) : null}
        {cafe.source === 'naver' && <Text style={[s.source, cafe.infoFrom?.length ? { marginTop: 4 } : null]}>기본 정보 출처: 네이버 검색</Text>}
      </ScrollView>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 56 },
  photos: { marginHorizontal: -20, paddingHorizontal: 20, marginBottom: 16 },
  photo: { borderRadius: 14, backgroundColor: color.line },
  photoCap: { fontSize: 11, color: color.sub, marginTop: 4 },
  name: { fontSize: 24, fontWeight: '800', color: color.ink },
  pickBadge: { alignSelf: 'flex-start', marginTop: 6, fontSize: 12, fontWeight: '700', color: '#8A5A12', backgroundColor: '#FBEFD9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  cat: { fontSize: 13, color: color.accent, marginTop: 4, fontWeight: '600' },
  addr: { fontSize: 14, color: color.sub, marginTop: 6 },
  tags: { fontSize: 13, color: color.accent, marginTop: 8 },
  keywords: { fontSize: 12, color: color.sub, marginTop: 4, lineHeight: 18 },
  summary: { backgroundColor: color.card, borderRadius: 14, borderWidth: 1, borderColor: color.line, padding: 14, marginTop: 16, gap: 8 },
  summaryTitle: { fontSize: 15, fontWeight: '800', color: color.ink },
  sumRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  sumTag: { fontSize: 11, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', marginTop: 1 },
  sumGood: { backgroundColor: '#E3F0E8', color: color.ok },
  sumBad: { backgroundColor: '#F6E8DC', color: '#A35A2A' },
  sumText: { flex: 1, fontSize: 14, color: color.ink, lineHeight: 20 },
  sumNote: { fontSize: 11, color: color.sub },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  btn: { borderWidth: 1, borderColor: color.line, backgroundColor: color.card, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  btnText: { color: color.ink, fontWeight: '600' },
  btnMain: { flex: 1, backgroundColor: '#03C75A', borderColor: '#03C75A', alignItems: 'center' },
  btnMainText: { color: '#fff', fontWeight: '700' },
  tel: { marginTop: 10, color: color.brand },
  notice: { marginTop: 20, backgroundColor: color.brandSoft, borderRadius: 12, padding: 14 },
  noticeTitle: { fontWeight: '700', color: color.brand },
  noticeBody: { marginTop: 4, color: color.sub, fontSize: 13, lineHeight: 19 },
  section: { marginTop: 26 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: color.ink, marginBottom: 12 },
  sigCard: { backgroundColor: color.card, borderRadius: 12, borderWidth: 1, borderColor: color.line, padding: 14, marginBottom: 8 },
  sigName: { fontSize: 16, fontWeight: '700', color: color.brand },
  sigPrice: { fontSize: 14, color: color.ink, marginTop: 2 },
  note: { fontSize: 12, color: color.sub, marginTop: 4 },
  rateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  rateLabel: { width: 64, fontSize: 14, color: color.ink },
  bar: { flex: 1, height: 8, backgroundColor: color.line, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: color.accent },
  rateNum: { width: 36, textAlign: 'right', fontWeight: '700', color: color.ink },
  comment: { marginTop: 8, fontSize: 14, color: color.ink, lineHeight: 20 },
  menuSec: { fontSize: 14, fontWeight: '700', color: color.sub, marginBottom: 6 },
  menuRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: color.line },
  menuName: { fontSize: 15, color: color.ink },
  menuPrice: { fontSize: 15, color: color.ink, fontWeight: '600' },
  info: { fontSize: 14, color: color.ink, marginBottom: 6 },
  source: { marginTop: 32, fontSize: 11, color: color.sub, textAlign: 'center' },
});
