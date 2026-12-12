// 네이버 검색 API(지역 검색)로 군산·전주·익산 카페 기본 정보를 모은다.
// 실행: npm run collect:naver
// 필요: 프로젝트 루트의 .env.local 에 (NAVER API HUB 앱의 Client ID/Secret)
//   NAVER_CLIENT_ID=...
//   NAVER_CLIENT_SECRET=...
// 결과: data/raw/naver-<도시>.json (원본), src/data/cafes.generated.json (앱이 읽는 파일)
// 네이버 플레이스 화면을 긁지 않는다. 공식 API가 주는 상호·업종·주소·좌표·링크만 쓴다.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');

function loadEnv() {
  const f = path.join(root, '.env.local');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv();

const { NAVER_CLIENT_ID: id, NAVER_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) {
  console.error('.env.local 에 NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 을 넣어 주세요.');
  process.exit(1);
}

// 도시별 검색 동네. 지역 검색은 한 번에 최대 5곳이라 동네·키워드를 바꿔 여러 번 찌른다.
const CITIES = {
  jeonju: {
    name: '전주', sigungu: '전주시',
    areas: ['한옥마을', '객사', '전북대', '서신동', '효자동', '중화산동', '삼천동', '평화동', '송천동', '에코시티',
      '혁신도시', '인후동', '아중리', '덕진동', '우아동', '서부신시가지', '남부시장', '풍남동', '교동', '진북동'],
  },
  gunsan: {
    name: '군산', sigungu: '군산시',
    areas: ['월명동', '영화동', '신창동', '근대거리', '은파', '나운동', '수송동', '조촌동', '미장동', '디오션시티',
      '경암동', '지곡동', '비응도', '새만금', '선유도', '신시도', '옥구', '소룡동'],
  },
  iksan: {
    name: '익산', sigungu: '익산시',
    areas: ['영등동', '부송동', '모현동', '어양동', '신동', '원광대', '중앙동', '마동', '익산역', '배산',
      '금마', '왕궁', '함열', '황등', '오산면', '송학동'],
  },
};
const KEYWORDS = ['카페', '디저트 카페', '베이커리 카페', '대형 카페'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

// 2026-07-31부터 검색 API 신규 발급은 NAVER API HUB(네이버 클라우드)로만 된다.
// HUB 키가 기본. 예전 개발자센터 키를 쓰려면 .env.local 에 NAVER_API=legacy
const legacy = process.env.NAVER_API === 'legacy';
const endpoint = legacy
  ? 'https://openapi.naver.com/v1/search/local.json'
  : 'https://naverapihub.apigw.ntruss.com/search/v1/local';
const authHeaders = legacy
  ? { 'X-Naver-Client-Id': id, 'X-Naver-Client-Secret': secret }
  : { 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret };

async function search(query) {
  const url = `${endpoint}?query=${encodeURIComponent(query)}&display=5&start=1&sort=random${legacy ? '' : '&format=json'}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: authHeaders });
    if (res.status === 429) { await sleep(1500 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return (await res.json()).items ?? [];
  }
  return [];
}

const EXCLUDE = /키즈카페|스터디카페|애견카페|고양이카페|만화카페|보드카페|룸카페|PC방/;
const isCafe = (it) => /카페|커피|디저트|베이커리|제과|찻집/.test(it.category ?? '') && !EXCLUDE.test(it.category ?? '');

// 네이버 업종 → 시작용 태그. 오션뷰·한옥뷰 같은 태그는 직접 다녀와서 붙인다.
const CATEGORY_TAGS = [
  [/베이커리|베이글|도넛|제과/, '베이커리'],
  [/케이크/, '케이크'],
  [/브런치/, '브런치'],
  [/갤러리/, '갤러리카페'],
  [/차$|찻집/, '찻집'],
  [/아이스크림|빙수/, '빙수·젤라또'],
  [/테이크아웃/, '테이크아웃'],
  [/과일|주스/, '주스'],
];
const tagsFor = (category = '') => CATEGORY_TAGS.filter(([re]) => re.test(category)).map(([, t]) => t);
const toCoord = (v) => {
  const n = Number(v);
  if (!n) return undefined;
  return n > 1000 ? n / 1e7 : n; // 현재 API는 WGS84 좌표 × 10^7 정수
};
const makeId = (cityId, name, addr) =>
  `${cityId}-${crypto.createHash('sha1').update(`${name}|${addr}`).digest('hex').slice(0, 10)}`;

const out = [];
fs.mkdirSync(path.join(root, 'data/raw'), { recursive: true });

for (const [cityId, city] of Object.entries(CITIES)) {
  const seen = new Map();
  let calls = 0;
  for (const area of city.areas) {
    for (const kw of KEYWORDS) {
      const items = await search(`${city.name} ${area} ${kw}`);
      calls++;
      for (const it of items) {
        const name = strip(it.title);
        const addr = it.roadAddress || it.address;
        if (!isCafe(it) || !addr?.includes(city.sigungu)) continue; // 다른 도시 결과 제외
        const key = `${name}|${addr}`;
        if (!seen.has(key)) seen.set(key, { ...it, title: name });
      }
      await sleep(120); // 초당 10회 이하
    }
  }
  const raw = [...seen.values()];
  fs.writeFileSync(path.join(root, `data/raw/naver-${cityId}.json`), JSON.stringify(raw, null, 2));
  console.log(`${city.name}: 검색 ${calls}회 → 카페 ${raw.length}곳`);

  for (const it of raw) {
    out.push({
      id: makeId(cityId, it.title, it.roadAddress || it.address),
      cityId,
      name: it.title,
      category: it.category || undefined,
      roadAddress: it.roadAddress || undefined,
      address: it.address || undefined,
      lng: toCoord(it.mapx),
      lat: toCoord(it.mapy),
      telephone: it.telephone || undefined,
      website: it.link || undefined,
      source: 'naver',
      status: 'unvisited',
      tags: tagsFor(it.category),
      signature: [],
      menu: [],
    });
  }
}

fs.writeFileSync(path.join(root, 'src/data/cafes.generated.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`총 ${out.length}곳 → src/data/cafes.generated.json`);
