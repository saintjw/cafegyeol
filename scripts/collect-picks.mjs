// 추천 후보 카페 모으기
// 실행: npm run collect:picks
// 1) 한국관광공사 TourAPI(KorService2): 카페/전통찻집의 대표메뉴·메뉴·영업시간·주차·전화·사진(공공누리)
// 2) 지자체 홍보 자료(scripts/data/*-picks.json): 카페 이름·대표메뉴(사실 정보)만
// 우리 카페 목록(네이버 수집)과 이름·주소·거리로 맞추고, 없는 카페는 네이버 지역검색으로 찾아 추가한다.
// 결과: src/data/picks.generated.json  { attach: {카페id: 추천정보}, added: [새 카페] }
// 필요: .env.local 의 TOUR_API_KEY, NAVER_CLIENT_ID, NAVER_CLIENT_SECRET

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
for (const line of fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const { TOUR_API_KEY, NAVER_CLIENT_ID, NAVER_CLIENT_SECRET } = process.env;
if (!TOUR_API_KEY) throw new Error('.env.local 에 TOUR_API_KEY 가 없어요');

// 도시 → 관광공사 시군구 코드 (전북 areaCode 37)
const CITIES = {
  jeonju: { name: '전주', sigungu: '전주시', tourCode: '12' },
  gunsan: { name: '군산', sigungu: '군산시', tourCode: '2' },
  iksan: { name: '익산', sigungu: '익산시', tourCode: '9' },
};
const AREA_CODE = '37';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s = '') => s.toLowerCase().replace(/[\s·.,()\-_/'"&]/g, '');
const clean = (s = '') =>
  s.replace(/<br\s*\/?>/gi, ' / ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s*\/\s*(\/\s*)+/g, ' / ').replace(/\s+/g, ' ').trim();
const splitMenu = (s = '') =>
  clean(s).replace(/\s*등\s*$/, '').split(/\s*[,/·]\s*/).map((x) => x.trim()).filter((x) => x && x !== '-');
const https = (u = '') => u.replace(/^http:\/\//, 'https://');
const dist = (a, b) => {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const street = (addr = '') => addr.match(/[가-힣\d]+(?:로|길)\s*[\d-]+/)?.[0]?.replace(/\s/g, '');

// ── TourAPI ──────────────────────────────────────
async function tour(op, params) {
  const u = `https://apis.data.go.kr/B551011/KorService2/${op}?serviceKey=${TOUR_API_KEY}&MobileOS=ETC&MobileApp=cafegyeol&_type=json&${new URLSearchParams(params)}`;
  const j = await (await fetch(u)).json();
  await sleep(100);
  const it = j.response?.body?.items?.item;
  return Array.isArray(it) ? it : it ? [it] : [];
}

const LICENSE = { Type1: '공공누리 제1유형', Type3: '공공누리 제3유형' };

async function tourPicks(cityId, city) {
  const list = await tour('areaBasedList2', {
    numOfRows: 200, contentTypeId: 39, areaCode: AREA_CODE, sigunguCode: city.tourCode,
    cat1: 'A05', cat2: 'A0502', cat3: 'A05020900',
  });
  const out = [];
  for (const c of list) {
    const intro = (await tour('detailIntro2', { contentId: c.contentid, contentTypeId: 39 }))[0] ?? {};
    const imgs = await tour('detailImage2', { contentId: c.contentid, imageYN: 'Y' });
    const photos = [];
    if (c.firstimage && LICENSE[c.cpyrhtDivCd]) photos.push({ uri: https(c.firstimage), license: LICENSE[c.cpyrhtDivCd] });
    for (const i of imgs) {
      if (photos.length >= 5) break;
      if (LICENSE[i.cpyrhtDivCd] && !photos.some((p) => p.uri === https(i.originimgurl)))
        photos.push({ uri: https(i.originimgurl), license: LICENSE[i.cpyrhtDivCd] });
    }
    const sig = splitMenu(intro.firstmenu);
    const menuItems = splitMenu(intro.treatmenu).filter((m) => !sig.includes(m));
    const hours = clean(intro.opentimefood);
    const rest = clean(intro.restdatefood);
    out.push({
      cityId, name: c.title, address: c.addr1, lat: Number(c.mapy), lng: Number(c.mapx),
      info: {
        sources: [{ type: 'tour', label: '한국관광공사 (대한민국 구석구석)' }],
        signature: sig.map((name) => ({ name })),
        menu: menuItems.length ? [{ title: '메뉴', items: [...sig, ...menuItems].map((name) => ({ name })) }] : [],
        hours: [hours, rest && `휴무: ${rest}`].filter(Boolean).join(' · ') || undefined,
        parking: clean(intro.parkingfood) || undefined,
        telephone: clean(intro.infocenterfood) || c.tel || undefined,
        photos: photos.map((p) => ({ ...p, kind: 'etc', credit: '한국관광공사' })),
      },
    });
  }
  return out;
}

// ── 지자체 홍보 자료 ─────────────────────────────
function cityPicks() {
  const dir = path.join(root, 'scripts/data');
  const out = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('-picks.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const c of d.cafes) {
      out.push({
        cityId: d.cityId, name: c.name, address: c.address,
        info: {
          sources: [{ type: 'city', label: d.source.label, url: d.source.url }],
          signature: c.menu.map((name) => ({ name })),
        },
      });
    }
  }
  return out;
}

// ── 네이버 지역검색 (없는 카페 찾기) ───────────────
async function naverFind(city, name, address) {
  if (!NAVER_CLIENT_ID) return null;
  const u = `https://naverapihub.apigw.ntruss.com/search/v1/local?query=${encodeURIComponent(`${city.name} ${name}`)}&display=5&format=json`;
  const r = await fetch(u, { headers: { 'X-NCP-APIGW-API-KEY-ID': NAVER_CLIENT_ID, 'X-NCP-APIGW-API-KEY': NAVER_CLIENT_SECRET } });
  await sleep(150);
  if (!r.ok) return null;
  const items = (await r.json()).items ?? [];
  const st = street(address);
  const strip = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  const ok = items.filter((it) => (it.roadAddress || it.address || '').includes(city.sigungu));
  const best =
    ok.find((it) => st && street(it.roadAddress) === st) ??
    ok.find((it) => norm(strip(it.title)).includes(norm(name)) || norm(name).includes(norm(strip(it.title))));
  if (!best) return null;
  return {
    name: strip(best.title), category: best.category || undefined, roadAddress: best.roadAddress || undefined,
    address: best.address || undefined, lng: Number(best.mapx) / 1e7, lat: Number(best.mapy) / 1e7,
    website: best.link || undefined,
  };
}

// ── 맞추기 ───────────────────────────────────────
const existing = [
  ...JSON.parse(fs.readFileSync(path.join(root, 'src/data/cafes.generated.json'), 'utf8')),
  ...JSON.parse(fs.readFileSync(path.join(root, 'src/data/manual.json'), 'utf8')),
];

function findExisting(p, pool) {
  const n = norm(p.name);
  const st = street(p.address);
  const same = pool.filter((c) => c.cityId === p.cityId);
  const nameHit = (c) => {
    const cn = norm(c.name);
    return cn === n || (n.length >= 2 && cn.includes(n)) || (cn.length >= 2 && n.includes(cn));
  };
  return (
    same.find((c) => nameHit(c) && st && street(c.roadAddress) === st) ??
    same.find((c) => nameHit(c) && p.lat && c.lat && dist(p, c) < 250) ??
    same.find((c) => st && street(c.roadAddress) === st && p.lat == null && nameHit(c)) ??
    null
  );
}

const mergeInfo = (a, b) => {
  if (!a) return b;
  return {
    sources: [...a.sources, ...b.sources],
    signature: a.signature?.length ? a.signature : b.signature,
    menu: a.menu?.length ? a.menu : b.menu,
    hours: a.hours ?? b.hours,
    parking: a.parking ?? b.parking,
    telephone: a.telephone ?? b.telephone,
    photos: [...(a.photos ?? []), ...(b.photos ?? [])],
  };
};

const all = [];
for (const [cityId, city] of Object.entries(CITIES)) {
  const t = await tourPicks(cityId, city);
  console.log(`${city.name}: 관광공사 카페 ${t.length}곳`);
  all.push(...t);
}
const cp = cityPicks();
console.log(`지자체 자료: ${cp.length}곳`);
all.push(...cp);

const attach = {};
const added = [];
const report = [];
for (const p of all) {
  const city = CITIES[p.cityId];
  let hit = findExisting(p, [...existing, ...added]);
  let how = '목록에 있음';
  if (!hit) {
    const found = await naverFind(city, p.name, p.address);
    if (found) {
      hit = findExisting({ ...p, ...found, name: p.name, address: found.roadAddress ?? p.address }, existing);
      if (!hit) {
        hit = {
          id: `${p.cityId}-p${crypto.createHash('sha1').update(`${found.name}|${found.roadAddress ?? ''}`).digest('hex').slice(0, 9)}`,
          cityId: p.cityId, ...found, source: 'naver', status: 'unvisited', tags: [], signature: [], menu: [],
        };
        added.push(hit);
        how = '네이버에서 찾아 추가';
      } else how = '목록에 있음(네이버로 확인)';
    }
  }
  if (!hit) { report.push(`✗ ${city.name} ${p.name} — 찾지 못함`); continue; }
  attach[hit.id] = mergeInfo(attach[hit.id], p.info);
  report.push(`✓ ${city.name} ${p.name} → ${hit.name} (${how})`);
}

fs.writeFileSync(path.join(root, 'src/data/picks.generated.json'), JSON.stringify({ attach, added }, null, 2) + '\n');
console.log(report.join('\n'));
console.log(`추천 후보 ${Object.keys(attach).length}곳 (새로 추가 ${added.length}곳) → src/data/picks.generated.json`);
