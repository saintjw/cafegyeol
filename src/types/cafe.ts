/** 카페결 데이터 구조. supabase/schema.sql 과 맞춰 둔다. */

export type ProvinceId =
  | 'seoul' | 'incheon' | 'gyeonggi' | 'gangwon' | 'daejeon' | 'sejong' | 'chungbuk' | 'chungnam'
  | 'jeonbuk' | 'gwangju' | 'jeonnam' | 'daegu' | 'busan' | 'gyeongbuk' | 'gyeongnam' | 'jeju';

export type Province = {
  id: ProvinceId;
  name: string;
  /** 앱에서 열려 있는 도(道)인지. false면 "준비 중" */
  open: boolean;
};

export type City = {
  id: string; // 'jeonju' 처럼 영문 소문자
  provinceId: ProvinceId;
  name: string;
  intro: string;
};

export type MenuItem = {
  name: string;
  price?: number; // 원
  note?: string; // "ICE only", "시즌 한정" 등
};

export type MenuSection = {
  title: string; // 커피, 논커피, 디저트 …
  items: MenuItem[];
};

/** 1~5점. 직접 방문해서 매긴다. */
export type Ratings = {
  taste: number;
  view: number;
  interior: number;
  mood: number;
};

export type PhotoKind = 'exterior' | 'interior' | 'view' | 'signature' | 'menu' | 'etc';

/** 직접 찍었거나 사장님께 허락받은 사진만. 파일은 assets/photos/<카페id>/ */
export type CafePhoto = {
  file?: string; // 내 사진: assets/photos/<카페id>/1.jpg
  uri?: string; // 외부 사진 (관광공사 공공누리 등)
  kind: PhotoKind;
  credit: string; // '직접 촬영', '사장님 제공', '한국관광공사' 등
  license?: string; // '공공누리 제3유형' 등
};

/** 추천 후보가 된 출처 (관광공사, 지자체 홍보 자료) */
export type PickSource = { type: 'tour' | 'city'; label: string; url?: string };

/** scripts/collect-picks.mjs 가 만드는 자동 정보 */
export type PickInfo = {
  sources: PickSource[];
  signature?: MenuItem[];
  menu?: MenuSection[];
  hours?: string;
  parking?: string;
  telephone?: string;
  photos?: CafePhoto[];
};

/** 구글 시트 큐레이션(scripts/curated)에서 온 정보. 앱 화면용으로 줄인 것 */
export type CuratedInfo = {
  masterId: string; // 시트 마스터 ID (전북-군산-GS-001)
  provinceId: ProvinceId;
  area?: string; // 상권
  closedDays?: string;
  mainMenu?: string;
  signatureEstimated?: boolean; // 시그니처가 공식 표기가 아니라 추정
  priceRange?: string;
  reviewPros?: string; // 리뷰 요약: 장점
  reviewCons?: string; // 리뷰 요약: 아쉬운 점
  naverVisitorReviews?: number;
  naverVisitorReviewsLowerBound?: boolean; // '1,276 이상' 같은 하한 표기
  naverBlogReviews?: number;
  naverBlogReviewsLowerBound?: boolean;
  naverReviewAt?: string; // 리뷰수 기준/조회일
  sourceUrl?: string;
  collectedAt?: string;
  checkBeforeVisit?: boolean; // 출처마다 정보가 달라 방문 전 확인 필요
};

export type CafeStatus =
  | 'unvisited' // 네이버 검색 API로 가져온 기본 정보만 있음
  | 'verified'; // 직접 다녀와서 메뉴·평가를 채움

export type Cafe = {
  id: string;
  cityId: string;
  name: string;
  category?: string; // 네이버 업종 (카페,디저트 등)
  roadAddress?: string;
  address?: string;
  lat?: number;
  lng?: number;
  telephone?: string;
  website?: string; // 카페 홈페이지·인스타 (네이버 검색 결과의 link)
  source: 'naver' | 'manual' | 'sample';
  status: CafeStatus;
  tags: string[];

  // 아래는 방문 후 채우는 정보
  signature: MenuItem[];
  menu: MenuSection[];
  ratings?: Ratings;
  comment?: string;
  hours?: string;
  parking?: string;
  verifiedAt?: string; // YYYY-MM-DD
  photos?: CafePhoto[];

  // 분류 (관리자 페이지에서 직접 바꿀 수 있음)
  /** true = 프랜차이즈로 지정, false = 로컬로 지정, 없으면 브랜드 목록으로 자동 판단 */
  franchise?: boolean;
  /** 폐업·카페 아님 등으로 앱에서 숨김 */
  hidden?: boolean;
  /** 추천 후보 출처 (자동) */
  pick?: PickSource[];
  /** 시그니처·메뉴 등을 자동 정보에서 가져왔으면 그 출처 */
  infoFrom?: string[];
  /** 구글 시트 큐레이션 정보 (큐레이션 카페만) */
  curated?: CuratedInfo;
};

/** 앱이 실제로 쓰는 모양: 프랜차이즈 판단 결과가 붙어 있다 */
export type CafeView = Cafe & {
  isFranchise: boolean;
  /** 대표 태그 (src/data/tags.ts 규칙으로 tags 를 묶은 것) — 필터·카드용 */
  themes: string[];
  brand?: string;
};
