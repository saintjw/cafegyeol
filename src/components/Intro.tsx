import { ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cityPhotos } from '@/data/city-photos.generated';
import { color } from '@/lib/theme';

/** 앱 첫 화면: 사진 한 장 + 앱 소개 + 시작 버튼 */
export function Intro({ cafeCount, cityCount, onStart }: { cafeCount: number; cityCount: number; onStart: () => void }) {
  const insets = useSafeAreaInsets();
  const photo = cityPhotos.intro;

  return (
    <ImageBackground source={photo.source} style={s.bg} imageStyle={s.bgImg} resizeMode="cover">
      <View style={s.shade} />
      <View style={[s.body, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 24 }]}>
        <View>
          <Text style={s.kicker}>LOCAL CAFE GUIDE</Text>
          <Text style={s.title}>카페결</Text>
          <Text style={s.lead}>도시의 결을 닮은{'\n'}로컬 카페를 찾아서</Text>
        </View>

        <View style={{ gap: 14 }}>
          <Text style={s.stat}>
            {cityCount}개 도시 · 로컬 카페 {cafeCount.toLocaleString('ko-KR')}곳
          </Text>
          <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={onStart}>
            <Text style={s.btnText}>카페 찾으러 가기</Text>
          </Pressable>
          <Text style={s.credit}>
            사진: {photo.credit} ({photo.title}) · {photo.license}
          </Text>
        </View>
      </View>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: color.brand },
  bgImg: { width: '100%', height: '100%' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30, 20, 14, 0.52)' },
  body: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 28 },
  kicker: { color: '#F1E6DA', fontSize: 12, letterSpacing: 3, fontWeight: '700' },
  title: { color: '#fff', fontSize: 52, fontWeight: '800', marginTop: 10 },
  lead: { color: '#F6EDE1', fontSize: 20, lineHeight: 30, marginTop: 12, fontWeight: '600' },
  stat: { color: '#F1E6DA', fontSize: 14, fontWeight: '600' },
  btn: { backgroundColor: '#fff', borderRadius: 14, height: 54, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: color.brand, fontSize: 17, fontWeight: '800' },
  credit: { color: 'rgba(255,255,255,0.7)', fontSize: 11 },
});
