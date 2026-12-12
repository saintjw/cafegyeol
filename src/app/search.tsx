import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { CafeCard } from '@/components/CafeCard';
import { SearchBox } from '@/components/SearchBox';
import { searchCafes } from '@/data/cafes';
import { color } from '@/lib/theme';

/** 전체 도시 검색. 로컬 카페가 먼저, 프랜차이즈는 뒤로 */
export default function SearchScreen() {
  const [q, setQ] = useState('');
  const results = useMemo(() => searchCafes(q), [q]);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.top}>
        <SearchBox value={q} onChangeText={setQ} autoFocus placeholder="예) 한옥마을, 군산 베이커리, 라떼" />
        {q.trim() ? <Text style={s.count}>{results.length}곳</Text> : null}
      </View>
      <FlatList
        data={results.slice(0, 200)}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <Text style={s.empty}>{q.trim() ? '찾는 카페가 없어요.' : '카페 이름, 동네, 메뉴, 태그로 찾을 수 있어요.'}</Text>
        }
        renderItem={({ item }) => <CafeCard cafe={item} showCity />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10, gap: 8 },
  count: { fontSize: 13, color: color.sub },
  list: { paddingHorizontal: 16, paddingBottom: 48 },
  empty: { textAlign: 'center', color: color.sub, marginTop: 40, lineHeight: 20 },
});
