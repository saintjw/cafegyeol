import { Stack, useLocalSearchParams } from 'expo-router';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { CafeThumb } from '@/components/CafeThumb';
import { cafeById } from '@/data/cafes';
import { cityById } from '@/data/regions';
import { useFavorites } from '@/lib/favorites';
import { photoKindLabel, photosOf } from '@/lib/photos';
import { reviewLabel } from '@/lib/reviews';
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
  const city = cityById(cafe.cityId);
  const visitors = cafe.curated?.naverVisitorReviews;
  const blogs = cafe.curated?.naverBlogReviews;
  const closedDays = cafe.curated?.closedDays;
  const priceRange = cafe.curated?.priceRange;
  const pros = briefPoints(cafe.curated?.reviewPros);
  const cons = briefPoints(cafe.curated?.reviewCons);
  const photoW = Math.min(width, 720) - 40 - (photos.length > 1 ? 40 : 0);

  return (
    <>
      <Stack.Screen options={{ title: cafe.name }} />
      <ScrollView contentContainerStyle={s.wrap}>
        {/* 썸네일: 사진이 있으면 사진(직접 촬영·사장님 제공·공공누리), 없으면 그림 썸네일 */}
        {photos.length > 0 ? (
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
        ) : (
          <View style={{ marginBottom: 16 }}>
            <CafeThumb cafe={cafe} height={150} showLabel />
          </View>
        )}

        {/* 이름 · 상권 */}
        <Text style={s.name}>{cafe.name}</Text>
        <Text style={s.area}>{[city?.name, cafe.curated?.area].filter(Boolean).join(' · ')}</Text>
        <Text style={s.addr}>{cafe.roadAddress ?? cafe.address}</Text>
        {cafe.pick?.length && !verified ? (
          <Text style={s.pickBadge}>관광 추천 · {cafe.pick.map((p) => p.label.split(' ')[0]).join(', ')}</Text>
        ) : null}
        {cafe.themes.length > 0 && <Text style={s.tags}>{cafe.themes.map((t) => `#${t}`).join('  ')}</Text>}

        {/* 왜 좋은지: 리뷰 요약 */}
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

        {/* 갈지 정할 때 필요한 것: 영업시간 · 휴무일 · 리뷰 수 */}
        {(cafe.hours || closedDays || visitors != null || blogs != null) && (
          <View style={s.quick}>
            {cafe.hours && <InfoRow label="영업시간" value={cafe.hours} />}
            {closedDays && <InfoRow label="휴무일" value={closedDays} />}
            {(visitors != null || blogs != null) && (
              <InfoRow
                label="리뷰"
                value={[
                  visitors != null ? `방문자 ${reviewLabel(visitors, cafe.curated?.naverVisitorReviewsLowerBound)}` : '',
                  blogs != null ? `블로그 ${reviewLabel(blogs, cafe.curated?.naverBlogReviewsLowerBound)}` : '',
                ].filter(Boolean).join(' · ') + (cafe.curated?.naverReviewAt ? `  (네이버, ${cafe.curated.naverReviewAt} 기준)` : ' (네이버)')}
              />
            )}
          </View>
        )}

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

        {(priceRange || cafe.parking) && (
          <Section title="이용 정보">
            {priceRange && <InfoRow label="가격대" value={priceRange} />}
            {cafe.parking && <InfoRow label="주차" value={cafe.parking} />}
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

/** 이용 정보 한 줄: 왼쪽 항목 이름, 오른쪽 내용 (긴 내용은 줄바꿈) */
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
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
  addr: { fontSize: 14, color: color.sub, marginTop: 6 },
  tags: { fontSize: 13, color: color.accent, marginTop: 8 },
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
  infoRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  infoLabel: { width: 56, fontSize: 13, color: color.sub, fontWeight: '600', lineHeight: 20 },
  infoValue: { flex: 1, fontSize: 14, color: color.ink, lineHeight: 20 },
  area: { fontSize: 14, color: color.brand, fontWeight: '700', marginTop: 6 },
  quick: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderColor: color.line },
  source: { marginTop: 32, fontSize: 11, color: color.sub, textAlign: 'center' },
});
