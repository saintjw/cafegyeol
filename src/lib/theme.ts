export const color = {
  bg: '#FAF6F1',
  card: '#FFFFFF',
  ink: '#2B211B',
  sub: '#7A6A5E',
  line: '#E8DED3',
  brand: '#6B4A35', // 로스팅 원두 브라운
  brandSoft: '#F1E6DA',
  accent: '#C9853F',
  ok: '#3F7D58',
};

export const won = (n?: number) => (n == null ? '' : `${n.toLocaleString('ko-KR')}원`);

export const naverMapUrl = (name: string, address?: string) =>
  `https://map.naver.com/p/search/${encodeURIComponent(`${name} ${address ?? ''}`.trim())}`;
