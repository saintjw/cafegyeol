import type { City, Province } from '@/types/cafe';

export const provinces: Province[] = [
  { id: 'jeonbuk', name: '전북특별자치도', open: true },
  { id: 'gyeonggi', name: '경기도', open: false },
  { id: 'gangwon', name: '강원특별자치도', open: false },
  { id: 'chungbuk', name: '충청북도', open: false },
  { id: 'chungnam', name: '충청남도', open: false },
  { id: 'jeonnam', name: '전라남도', open: false },
  { id: 'gyeongbuk', name: '경상북도', open: false },
  { id: 'gyeongnam', name: '경상남도', open: false },
  { id: 'jeju', name: '제주특별자치도', open: false },
];

export const cities: City[] = [
  { id: 'jeonju', provinceId: 'jeonbuk', name: '전주', intro: '한옥마을과 객사, 골목마다 숨은 카페' },
  { id: 'gunsan', provinceId: 'jeonbuk', name: '군산', intro: '근대거리 감성과 바다 뷰 카페' },
  { id: 'iksan', provinceId: 'jeonbuk', name: '익산', intro: '조용한 동네 카페와 교외 대형 카페' },
];

export const citiesOf = (provinceId: string) => cities.filter((c) => c.provinceId === provinceId);
export const cityById = (id: string) => cities.find((c) => c.id === id);
