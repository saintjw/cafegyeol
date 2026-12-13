// 큐레이션 데이터(cafes.curated.json)와 예전 네이버 수집 데이터를 맞춰 본다.
// 실행: npm run curated  (변환 뒤 자동 실행)  /  미리 보기만: node scripts/curated/merge-curated.mjs --dry
//
// 1) 같은 도시에서 이름(+좌표 300m 이내)이 맞는 네이버 카페 → 큐레이션 카페로 대체
// 2) 그 네이버 카페에 직접 입력해 둔 정보(overrides.json)를 큐레이션 ID로 옮긴다
//    - 방문 인증(verified)한 곳: 직접 입력이 전부 우선
//    - 나머지: 태그는 합치고, 코멘트·주차·사진은 옮기고, 시그니처·메뉴·영업시간·전화는 큐레이션에 없을 때만
// 3) 큐레이션에 없는 네이버 카페는 프랜차이즈 탭용(프랜차이즈)이거나 직접 입력이 있으면 남기고 나머지는 숨김
// 결과: src/data/curated-links.json { matched: {네이버ID: 큐레이션ID}, hidden: [네이버ID] }
// 처음 실행할 때 overrides.json 원본을 scripts/curated/backup/ 에 남긴다.

import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const F = {
  curated: path.join(root, 'src/data/cafes.curated.json'),
  generated: path.join(root, 'src/data/cafes.generated.json'),
  manual: path.join(root, 'src/data/manual.json'),
  picks: path.join(root, 'src/data/picks.generated.json'),
  overrides: path.join(root, 'src/data/overrides.json'),
  franchises: path.join(root, 'src/data/franchises.json'),
  links: path.join(root, 'src/data/curated-links.json'),
  backup: path.join(import.meta.dirname, 'backup/overrides.before-curated.json'),
};
const dry = process.argv.includes('--dry');
const readJson = (f, fallback) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback);
const writeJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');

const norm = (s = '') => String(s).toLowerCase().replace(/[\s·.,()\-_/'"&]/g, '');
/** 비교용 이름: 지점 표기·'카페' 같은 흔한 말을 뗀다 */
const key = (s = '') => norm(s).replace(/(본점|1호점|직영점|cafe|coffee|카페|커피)/g, '') || norm(s);
const meters = (a, b) => {
  const r = Math.PI / 180;
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371e3;
};
const hasXY = (c) => typeof c.lat === 'number' && typeof c.lng === 'number';

const curated = readJson(F.curated, []);
const picks = readJson(F.picks, { attach: {}, added: [] });
const naver = [...readJson(F.generated, []), ...picks.added, ...readJson(F.manual, [])];
const overrides = readJson(F.overrides, {});
const aliases = readJson(F.franchises, { brands: [] }).brands.flatMap((b) => b.aliases.map(norm));
const isFranchise = (c) => overrides[c.id]?.franchise ?? c.franchise ?? aliases.some((a) => norm(c.name).startsWith(a));

const byCity = new Map();
for (const c of curated) byCity.set(c.cityId, [...(byCity.get(c.cityId) ?? []), c]);

function findMatch(n) {
  const pool = byCity.get(n.cityId) ?? [];
  const nk = key(n.name);
  const near = (c) => !hasXY(n) || !hasXY(c) || meters(n, c) < 300;
  const same = pool.filter((c) => key(c.name) === nk && near(c));
  if (same.length === 1) return same[0];
  // 한쪽 이름이 다른 쪽을 포함 (예: '풍년제과 본점' / 'PNB 풍년제과 본점'): 좌표가 둘 다 있고 가까울 때만.
  // 겹치는 이름이 길수록(4자 이상) 출처마다 좌표가 조금 달라도 같은 곳으로 본다.
  const part = pool.filter((c) => {
    const ck = key(c.name);
    const overlap = Math.min(ck.length, nk.length);
    const limit = overlap >= 4 ? 500 : 150;
    return overlap >= 2 && (ck.includes(nk) || nk.includes(ck)) && hasXY(n) && hasXY(c) && meters(n, c) < limit;
  });
  return part.length === 1 ? part[0] : undefined;
}

const USER_FIELDS = ['status', 'verifiedAt', 'ratings', 'comment', 'parking', 'photos', 'signature', 'menu', 'hours', 'telephone'];
const hasUserContent = (o) => !!o && USER_FIELDS.some((f) => o[f] !== undefined && !(Array.isArray(o[f]) && !o[f].length));
const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);

const matched = {};
const hidden = [];
const keptForContent = [];
let moved = 0;
for (const n of naver) {
  if (!byCity.has(n.cityId)) continue; // 큐레이션이 아직 없는 도시는 그대로
  const c = findMatch(n);
  if (c) {
    matched[n.id] = c.id;
    const o = overrides[n.id];
    if (o && !overrides[c.id]) {
      let next;
      if (o.status === 'verified') next = { ...o };
      else {
        next = {};
        for (const [k, v] of Object.entries(o)) {
          if (['signature', 'menu', 'hours', 'telephone'].includes(k) && !empty(c[k])) continue;
          next[k] = v;
        }
      }
      if (o.tags) next.tags = [...new Set([...(c.tags ?? []), ...o.tags])];
      overrides[c.id] = next;
      moved++;
    }
    if (o && overrides[c.id]) delete overrides[n.id];
    continue;
  }
  if (isFranchise(n)) continue; // 프랜차이즈 탭에 남김
  if (hasUserContent(overrides[n.id])) { keptForContent.push(n); continue; }
  hidden.push(n.id);
}

console.log(`네이버 카페 ${naver.length}곳 중 큐레이션과 짝 ${Object.keys(matched).length}곳, 직접 입력이 있어 남김 ${keptForContent.length}곳, 숨김 ${hidden.length}곳`);
console.log(`직접 입력 정보 옮김 ${moved}건`);
if (keptForContent.length) console.log('  남긴 곳:', keptForContent.map((c) => `${c.name}(${c.id})`).join(', '));

if (dry) {
  console.log('(--dry: 파일은 바꾸지 않음)');
} else {
  if (!fs.existsSync(F.backup)) {
    fs.mkdirSync(path.dirname(F.backup), { recursive: true });
    fs.copyFileSync(F.overrides, F.backup);
    console.log(`overrides.json 원본 백업: ${path.relative(root, F.backup)}`);
  }
  writeJson(F.overrides, overrides);
  writeJson(F.links, { matched, hidden });
  console.log(`저장: ${path.relative(root, F.links)}`);
}
