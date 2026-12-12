import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { color } from '@/lib/theme';

type Props = {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
};

export function SearchBox({ value, onChangeText, placeholder = '카페 이름, 동네, 메뉴로 찾기', autoFocus }: Props) {
  return (
    <View style={s.box}>
      <Text style={s.icon}>⌕</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.sub}
        style={s.input}
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCorrect={false}
      />
      {value ? (
        <Pressable hitSlop={10} onPress={() => onChangeText('')}>
          <Text style={s.clear}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: color.card, borderRadius: 12,
    borderWidth: 1, borderColor: color.line, paddingHorizontal: 12, height: 44,
  },
  icon: { fontSize: 18, color: color.sub, marginRight: 6 },
  input: { flex: 1, fontSize: 15, color: color.ink, paddingVertical: 0 },
  clear: { fontSize: 14, color: color.sub, paddingLeft: 8 },
});
