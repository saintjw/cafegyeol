import type { Cafe } from '@/types/cafe';

/**
 * 화면 확인용 샘플. 실제 카페가 아니다.
 * cafes.generated.json(네이버 수집 결과)이 채워지면 그 도시는 샘플 대신 실제 데이터를 쓴다.
 */
const base = { source: 'sample' as const, signature: [], menu: [] };

export const sampleCafes: Cafe[] = [
  {
    ...base,
    id: 'sample-jeonju-1',
    cityId: 'jeonju',
    name: '샘플 카페 (방문 완료 예시)',
    category: '카페,디저트',
    roadAddress: '전북특별자치도 전주시 (예시 주소)',
    status: 'verified',
    tags: ['한옥뷰', '디저트맛집', '조용한'],
    signature: [
      { name: '흑임자 크림 라떼', price: 6500, note: '대표 메뉴' },
      { name: '쑥 바스크 치즈케이크', price: 7000 },
    ],
    menu: [
      {
        title: '커피',
        items: [
          { name: '아메리카노', price: 4500 },
          { name: '카페라떼', price: 5000 },
          { name: '흑임자 크림 라떼', price: 6500 },
        ],
      },
      { title: '디저트', items: [{ name: '쑥 바스크 치즈케이크', price: 7000 }] },
    ],
    ratings: { taste: 4.5, view: 4, interior: 5, mood: 4.5 },
    comment: '방문 후 이렇게 한 줄 평이 들어갑니다.',
    hours: '매일 11:00–21:00 (예시)',
    parking: '인근 공영주차장 (예시)',
    verifiedAt: '2026-12-06',
  },
  {
    ...base,
    id: 'sample-jeonju-2',
    cityId: 'jeonju',
    name: '샘플 카페 (방문 전 예시)',
    category: '카페',
    roadAddress: '전북특별자치도 전주시 (예시 주소)',
    status: 'unvisited',
    tags: [],
  },
  {
    ...base,
    id: 'sample-gunsan-1',
    cityId: 'gunsan',
    name: '샘플 카페 군산',
    category: '카페',
    roadAddress: '전북특별자치도 군산시 (예시 주소)',
    status: 'unvisited',
    tags: [],
  },
  {
    ...base,
    id: 'sample-iksan-1',
    cityId: 'iksan',
    name: '샘플 카페 익산',
    category: '카페',
    roadAddress: '전북특별자치도 익산시 (예시 주소)',
    status: 'unvisited',
    tags: [],
  },
];
