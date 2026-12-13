import type { Cafe, CafeView, PickInfo } from '@/types/cafe';
import curatedCafes from './cafes.curated.json';
import links from './curated-links.json';
import franchiseList from './franchises.json';
import generated from './cafes.generated.json';
import manualCafes from './manual.json';
import overrides from './overrides.json';
import picks from './picks.generated.json';
import { sampleCafes } from './samples';
import { themeCounts, themesOf } from './tags';

/**
 * 데이터 합치는 순서
 * 0) cafes.curated.json   : 구글 시트 큐레이션 (npm run curated). 기본 데이터
 * 1) cafes.generated.json : npm run collect:naver 결과 (네이버 검색 API 기본 정보)
 *    → curated-links.json 에서 큐레이션과 같은 곳(matched)·숨길 곳(hidden)은 뺀다
 * 2) manual.json          : 네이버에 없어서 관리자 페이지에서 직접 추가한 카페
 * 3) overrides.json       : 직접 방문해서 채운 메뉴·평가·분류 (id 기준으로 덮어씀)
 * 4) 수집 데이터가 없는 도시는 샘플을 보여 줌
 * 나중에 Supabase로 옮기면 이 파일만 바꾸면 된다.
 */
const manual = overrides as Record<string, Partial<Cafe>>;
const pickData = picks as { attach: Record<string, PickInfo>; added: Cafe[] };
const linkData = links as { matched: Record<string, string>; hidden: string[] };
const replaced = new Set([...Object.keys(linkData.matched), ...linkData.hidden]);
/** 큐레이션 ID → 예전 네이버 ID들 (자동 추천 정보를 이어 붙이려고) */
const formerIds = new Map<string, string[]>();
for (const [naverId, curatedId] of Object.entries(linkData.matched)) {
  formerIds.set(curatedId, [...(formerIds.get(curatedId) ?? []), naverId]);
}
const base: Cafe[] = [
  ...(curatedCafes as Cafe[]),
  ...[...(generated as Cafe[]), ...pickData.added].filter((c) => !replaced.has(c.id)),
  ...(manualCafes as Cafe[]),
];

/** 자동 추천 정보는 빈 칸만 채운다. 직접 입력한 내용(overrides)이 항상 우선 */
function withPick(c: Cafe): Cafe {
  const p = [c.id, ...(formerIds.get(c.id) ?? [])].map((id) => pickData.attach[id]).find(Boolean);
  if (!p) return c;
  const from = new Set<string>();
  const fill = <T,>(mine: T | undefined, auto: T | undefined, empty: (v: T | undefined) => boolean) => {
    if (!empty(mine) || empty(auto)) return mine;
    p.sources.forEach((s) => from.add(s.label));
    return auto;
  };
  const isEmptyArr = (v?: unknown[]) => !v || v.length === 0;
  const next: Cafe = {
    ...c,
    pick: p.sources,
    signature: fill(c.signature, p.signature, isEmptyArr) ?? [],
    menu: fill(c.menu, p.menu, isEmptyArr) ?? [],
    hours: fill(c.hours, p.hours, (v) => !v),
    parking: fill(c.parking, p.parking, (v) => !v),
    telephone: fill(c.telephone, p.telephone, (v) => !v),
    photos: [...(c.photos ?? []), ...(p.photos ?? [])],
  };
  next.infoFrom = [...from];
  return next;
}

const merged: Cafe[] = base.map((c) => {
  const o = manual[c.id];
  const own = o ? { ...c, ...o } : c;
  return withPick(own);
});

const citiesWithData = new Set(merged.map((c) => c.cityId));
const withSamples = [...merged, ...sampleCafes.filter((s) => !citiesWithData.has(s.cityId))];

// ── 프랜차이즈 판단 ───────────────────────────────
export const norm = (s = '') => s.toLowerCase().replace(/[\s·.,()\-_/]/g, '');
const aliases = franchiseList.brands.flatMap((b) => b.aliases.map((a) => ({ alias: norm(a), brand: b.brand })));

export function brandOf(name: string): string | undefined {
  const n = norm(name);
  return aliases.find((a) => n.startsWith(a.alias))?.brand;
}

const toView = (c: Cafe): CafeView => {
  const brand = brandOf(c.name);
  const isFranchise = c.franchise ?? !!brand;
  return { ...c, isFranchise, brand: isFranchise ? brand ?? c.name.split(' ')[0] : undefined, themes: themesOf(c.tags) };
};

/**
 * 프랜차이즈는 전국 수집(상가정보 공공데이터)을 마칠 때까지 '준비 중'.
 * false 인 동안 목록·검색·즐겨찾기 어디에도 나오지 않는다 (데이터는 그대로 둠).
 */
export const FRANCHISE_READY = false;

const all: CafeView[] = withSamples
  .filter((c) => !c.hidden)
  .map(toView)
  .filter((c) => FRANCHISE_READY || !c.isFranchise);

/** 직접 확인 → 큐레이션·추천(관광공사·지자체) → 나머지, 같은 순위는 이름순 */
const rank = (c: CafeView) => (c.status === 'verified' ? 0 : c.curated || c.pick?.length ? 1 : 2);
const order = (a: CafeView, b: CafeView) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'ko');

export const cafesOf = (cityId: string) => all.filter((c) => c.cityId === cityId).sort(order);
export const localCafesOf = (cityId: string) => cafesOf(cityId).filter((c) => !c.isFranchise);
export const franchiseCafesOf = (cityId: string) => cafesOf(cityId).filter((c) => c.isFranchise);
export const cafeById = (id: string) => all.find((c) => c.id === id);
export const allCafes = () => all;

/** 프랜차이즈를 브랜드별로 묶음 (지점 많은 브랜드 먼저) */
export function groupByBrand(cafes: CafeView[]) {
  const m = new Map<string, CafeView[]>();
  for (const c of cafes) {
    const k = c.brand ?? '기타';
    m.set(k, [...(m.get(k) ?? []), c]);
  }
  return [...m.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ko'))
    .map(([title, data]) => ({ title, data }));
}

/** 목록에 있는 대표 태그와 카페 수 (필터 칩용) */
export const themesIn = (cafes: CafeView[]) => themeCounts(cafes);

// ── 검색 ─────────────────────────────────────────
/** 이름·주소(동네)·태그·업종·메뉴로 찾기. 띄어쓰기 무시, 여러 단어는 모두 포함해야 함 */
export function searchCafes(query: string, pool: CafeView[] = all) {
  const words = query.trim().split(/\s+/).map(norm).filter(Boolean);
  if (!words.length) return [];
  return pool
    .map((c) => {
      const name = norm(c.name);
      const hay = [
        name,
        norm(c.roadAddress),
        norm(c.address),
        norm(c.category),
        norm(c.curated?.area),
        norm(c.curated?.mainMenu),
        ...c.tags.map(norm),
        ...c.themes.map(norm),
        ...c.signature.map((m) => norm(m.name)),
        ...c.menu.flatMap((s) => s.items.map((m) => norm(m.name))),
      ].join('|');
      if (!words.every((w) => hay.includes(w))) return null;
      // 이름에 맞으면 위로, 로컬 카페 우선
      const score = (words.some((w) => name.includes(w)) ? 0 : 10) + (c.isFranchise ? 5 : 0) + (c.status === 'verified' ? 0 : 1);
      return { c, score };
    })
    .filter((x): x is { c: CafeView; score: number } => !!x)
    .sort((a, b) => a.score - b.score || a.c.name.localeCompare(b.c.name, 'ko'))
    .map((x) => x.c);
}
