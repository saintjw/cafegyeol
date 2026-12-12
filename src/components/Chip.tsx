import { Pressable, StyleSheet, Text } from 'react-native';
import { color } from '@/lib/theme';

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.text, on && s.textOn]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: { borderWidth: 1, borderColor: color.line, backgroundColor: color.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipOn: { backgroundColor: color.brand, borderColor: color.brand },
  text: { fontSize: 13, color: color.ink },
  textOn: { color: '#fff', fontWeight: '600' },
});
