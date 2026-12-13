// npm run city-photos 가 만드는 파일. 직접 고치지 마세요.
import type { ImageSourcePropType } from 'react-native';

export type CityPhoto = { source: ImageSourcePropType; title: string; credit: string; license: string };

/** 도시 id → 대표 사진 ('intro' 는 첫 화면) */
export const cityPhotos: Record<string, CityPhoto> = {
  "intro": { source: require('../../assets/cities/intro.jpg'), title: "카페 방림별곡", credit: "한국관광공사", license: "공공누리 제1유형" },
  "seongsu": { source: require('../../assets/cities/seongsu.jpg'), title: "서울숲", credit: "한국관광공사", license: "공공누리 제1유형" },
  "incheon": { source: require('../../assets/cities/incheon.jpg'), title: "월미도", credit: "한국관광공사", license: "공공누리 제1유형" },
  "suwon": { source: require('../../assets/cities/suwon.jpg'), title: "수원 화성", credit: "한국관광공사", license: "공공누리 제1유형" },
  "gangneung": { source: require('../../assets/cities/gangneung.jpg'), title: "강릉 경포대", credit: "한국관광공사", license: "공공누리 제1유형" },
  "sokcho": { source: require('../../assets/cities/sokcho.jpg'), title: "영금정", credit: "한국관광공사", license: "공공누리 제1유형" },
  "chuncheon": { source: require('../../assets/cities/chuncheon.jpg'), title: "소양강스카이워크", credit: "한국관광공사", license: "공공누리 제1유형" },
  "yangyang": { source: require('../../assets/cities/yangyang.jpg'), title: "낙산사", credit: "한국관광공사", license: "공공누리 제1유형" },
  "daejeon": { source: require('../../assets/cities/daejeon.jpg'), title: "한빛탑", credit: "한국관광공사", license: "공공누리 제1유형" },
  "sejong": { source: require('../../assets/cities/sejong.jpg'), title: "국립세종수목원", credit: "한국관광공사", license: "공공누리 제1유형" },
  "chungju": { source: require('../../assets/cities/chungju.jpg'), title: "충주 탄금대", credit: "한국관광공사", license: "공공누리 제1유형" },
  "cheongju": { source: require('../../assets/cities/cheongju.jpg'), title: "청주 상당산성", credit: "한국관광공사", license: "공공누리 제1유형" },
  "buyeo": { source: require('../../assets/cities/buyeo.jpg'), title: "서동공원과 궁남지", credit: "한국관광공사", license: "공공누리 제1유형" },
  "gongju": { source: require('../../assets/cities/gongju.jpg'), title: "공산성 광복루", credit: "한국관광공사", license: "공공누리 제3유형" },
  "jeonju": { source: require('../../assets/cities/jeonju.jpg'), title: "전주 경기전", credit: "한국관광공사", license: "공공누리 제1유형" },
  "gunsan": { source: require('../../assets/cities/gunsan.jpg'), title: "선유도", credit: "한국관광공사", license: "공공누리 제3유형" },
  "iksan": { source: require('../../assets/cities/iksan.jpg'), title: "익산 미륵사지", credit: "한국관광공사", license: "공공누리 제1유형" },
  "buan": { source: require('../../assets/cities/buan.jpg'), title: "채석강", credit: "한국관광공사", license: "공공누리 제1유형" },
  "gochang": { source: require('../../assets/cities/gochang.jpg'), title: "고창읍성", credit: "한국관광공사", license: "공공누리 제1유형" },
  "jeongeup": { source: require('../../assets/cities/jeongeup.jpg'), title: "내장산국립공원", credit: "한국관광공사", license: "공공누리 제1유형" },
  "wanju": { source: require('../../assets/cities/wanju.jpg'), title: "오성한옥마을", credit: "한국관광공사", license: "공공누리 제1유형" },
  "namwon": { source: require('../../assets/cities/namwon.jpg'), title: "광한루원", credit: "한국관광공사", license: "공공누리 제1유형" },
  "imsil": { source: require('../../assets/cities/imsil.jpg'), title: "옥정호 출렁다리 및 붕어섬생태공원", credit: "한국관광공사", license: "공공누리 제1유형" },
  "gwangju": { source: require('../../assets/cities/gwangju.jpg'), title: "광주호 호수생태원", credit: "한국관광공사", license: "공공누리 제1유형" },
  "yeosu": { source: require('../../assets/cities/yeosu.jpg'), title: "돌산공원", credit: "한국관광공사", license: "공공누리 제1유형" },
  "daegu": { source: require('../../assets/cities/daegu.jpg'), title: "이월드 83타워", credit: "한국관광공사", license: "공공누리 제1유형" },
  "busan": { source: require('../../assets/cities/busan.jpg'), title: "광안대교", credit: "한국관광공사", license: "공공누리 제1유형" },
  "gyeongju": { source: require('../../assets/cities/gyeongju.jpg'), title: "경주 동궁과 월지", credit: "한국관광공사", license: "공공누리 제1유형" },
  "jejusi": { source: require('../../assets/cities/jejusi.jpg'), title: "용두암", credit: "한국관광공사", license: "공공누리 제1유형" },
  "seogwiposi": { source: require('../../assets/cities/seogwiposi.jpg'), title: "성산일출봉", credit: "한국관광공사", license: "공공누리 제1유형" },
};
