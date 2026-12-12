import { FlatList, StyleSheet, Text, View } from 'react-native';
import { CafeCard } from '@/components/CafeCard';
import { cafeById } from '@/data/cafes';
import { useFavorites } from '@/lib/favorites';
import { color } from '@/lib/theme';
import type { CafeView } from '@/types/cafe';

export default function FavoritesScreen() {
  const { ids } = useFavorites();
  const cafes = ids.map(cafeById).filter((c): c is CafeView => !!c);

  return (
    <FlatList
      data={cafes}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      ListEmptyComponent={<Text style={s.empty}>카페 카드의 ♡를 눌러 저장해 보세요.</Text>}
      renderItem={({ item }) => <CafeCard cafe={item} />}
    />
  );
}

const s = StyleSheet.create({ empty: { textAlign: 'center', color: color.sub, marginTop: 60 } });
