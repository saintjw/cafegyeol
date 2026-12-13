import type { City, Province } from '@/types/cafe';

// 관리자 페이지(scripts/admin/sheet.mjs)가 이 파일의 도시 줄을 그대로 읽는다.
// 도시 줄 모양 `{ id: '...', provinceId: '...', name: '...'` 은 바꾸지 말 것.
export const provinces: Province[] = [
  { id: 'seoul', name: '서울특별시', open: true },
  { id: 'incheon', name: '인천광역시', open: true },
  { id: 'gyeonggi', name: '경기도', open: true },
  { id: 'gangwon', name: '강원특별자치도', open: true },
  { id: 'daejeon', name: '대전광역시', open: true },
  { id: 'sejong', name: '세종특별자치시', open: true },
  { id: 'chungbuk', name: '충청북도', open: true },
  { id: 'chungnam', name: '충청남도', open: true },
  { id: 'jeonbuk', name: '전북특별자치도', open: true },
  { id: 'gwangju', name: '광주광역시', open: true },
  { id: 'jeonnam', name: '전라남도', open: true },
  { id: 'daegu', name: '대구광역시', open: true },
  { id: 'busan', name: '부산광역시', open: true },
  { id: 'gyeongbuk', name: '경상북도', open: true },
  { id: 'gyeongnam', name: '경상남도', open: false },
  { id: 'jeju', name: '제주특별자치도', open: true },
];

export const cities: City[] = [
  { id: 'seongsu', provinceId: 'seoul', name: '성수동', intro: '연무장길과 서울숲 사이 카페 골목' },
  { id: 'incheon', provinceId: 'incheon', name: '인천', intro: '송도와 개항장·신포동' },
  { id: 'suwon', provinceId: 'gyeonggi', name: '수원', intro: '행궁동과 광교카페거리' },
  { id: 'gangneung', provinceId: 'gangwon', name: '강릉', intro: '초당동과 안목해변 커피거리' },
  { id: 'sokcho', provinceId: 'gangwon', name: '속초', intro: '설악산로와 장사항·영랑해변' },
  { id: 'chuncheon', provinceId: 'gangwon', name: '춘천', intro: '소양강댐과 조운동·명동' },
  { id: 'yangyang', provinceId: 'gangwon', name: '양양', intro: '물치해변과 죽도·인구해변' },
  { id: 'daejeon', provinceId: 'daejeon', name: '대전', intro: '둔산동·도안동·갈마동' },
  { id: 'sejong', provinceId: 'sejong', name: '세종', intro: '금남면과 조치원읍' },
  { id: 'chungju', provinceId: 'chungbuk', name: '충주', intro: '중앙탑면과 연수동' },
  { id: 'cheongju', provinceId: 'chungbuk', name: '청주', intro: '성안길과 오창·산남' },
  { id: 'buyeo', provinceId: 'chungnam', name: '부여', intro: '규암 자온길과 궁남지' },
  { id: 'gongju', provinceId: 'chungnam', name: '공주', intro: '제민천 원도심과 동학사' },
  { id: 'jeonju', provinceId: 'jeonbuk', name: '전주', intro: '한옥마을과 객사, 골목마다 숨은 카페' },
  { id: 'gunsan', provinceId: 'jeonbuk', name: '군산', intro: '근대거리 감성과 바다 뷰 카페' },
  { id: 'iksan', provinceId: 'jeonbuk', name: '익산', intro: '조용한 동네 카페와 교외 대형 카페' },
  { id: 'buan', provinceId: 'jeonbuk', name: '부안', intro: '격포·채석강과 변산 바닷가' },
  { id: 'gochang', provinceId: 'jeonbuk', name: '고창', intro: '고창읍 읍내와 복분자로' },
  { id: 'jeongeup', provinceId: 'jeonbuk', name: '정읍', intro: '쌍화차거리와 내장산 가는 길' },
  { id: 'wanju', provinceId: 'jeonbuk', name: '완주', intro: '혁신도시와 소양면 오성제' },
  { id: 'namwon', provinceId: 'jeonbuk', name: '남원', intro: '광한루 시내와 인월면' },
  { id: 'imsil', provinceId: 'jeonbuk', name: '임실', intro: '임실읍과 옥정호' },
  { id: 'gwangju', provinceId: 'gwangju', name: '광주', intro: '동명동과 양림동' },
  { id: 'yeosu', provinceId: 'jeonnam', name: '여수', intro: '이순신광장 고소동과 화양면' },
  { id: 'daegu', provinceId: 'daegu', name: '대구', intro: '동성로와 동대구역 주변' },
  { id: 'busan', provinceId: 'busan', name: '부산', intro: '전포카페거리와 흰여울문화마을' },
  { id: 'gyeongju', provinceId: 'gyeongbuk', name: '경주', intro: '황리단길과 대릉원' },
  { id: 'jejusi', provinceId: 'jeju', name: '제주시', intro: '노형동과 한림 협재' },
  { id: 'seogwiposi', provinceId: 'jeju', name: '서귀포시', intro: '위미와 성산일출봉' },
];

export const citiesOf = (provinceId: string) => cities.filter((c) => c.provinceId === provinceId);
export const cityById = (id: string) => cities.find((c) => c.id === id);
