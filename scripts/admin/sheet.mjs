// 카페결 엑셀 작업 파일: 내보내기 / 올리기(파싱) / 바뀐 내용 계산
// 관리자 서버(server.mjs)와 내보내기 스크립트(export-sheet.mjs)가 같이 쓴다.

import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';

export const root = path.resolve(import.meta.dirname, '../..');
export const FILES = {
  curated: path.join(root, 'src/data/cafes.curated.json'),
  links: path.join(root, 'src/data/curated-links.json'),
  generated: path.join(root, 'src/data/cafes.generated.json'),
  manual: path.join(root, 'src/data/manual.json'),
  overrides: path.join(root, 'src/data/overrides.json'),
  franchises: path.join(root, 'src/data/franchises.json'),
  picks: path.join(root, 'src/data/picks.generated.json'),
  regions: path.join(root, 'src/data/regions.ts'),
};
const readJson = (f, fallback) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback);

export const norm = (s = '') => String(s).toLowerCase().replace(/[\s·.,()\-_/]/g, '');
export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜

/**
 * 앱(src/data/cafes.ts)과 같은 기준의 기본 카페 목록 (manual.json 제외):
 * 큐레이션 + 네이버 수집·추천 추가분 중 큐레이션으로 대체(matched)·숨김(hidden)되지 않은 곳
 */
export function baseCafes() {
  const links = readJson(FILES.links, { matched: {}, hidden: [] });
  const replaced = new Set([...Object.keys(links.matched), ...links.hidden]);
  const picks = readJson(FILES.picks, { attach: {}, added: [] });
  return [
    ...readJson(FILES.curated, []),
    ...[...readJson(FILES.generated, []), ...picks.added].filter((c) => !replaced.has(c.id)),
  ];
}

/** 관리자 서버와 같은 기준으로 현재 데이터 읽기 */
export function loadState() {
  const picks = readJson(FILES.picks, { attach: {}, added: [] });
  const cafes = [...baseCafes(), ...readJson(FILES.manual, [])];
  const cities = [...fs.readFileSync(FILES.regions, 'utf8').matchAll(/\{ id: '([a-z]+)', provinceId: '[a-z]+', name: '([^']+)'/g)]
    .map((m) => ({ id: m[1], name: m[2] }));
  const brands = readJson(FILES.franchises, { brands: [] }).brands;
  const aliases = brands.flatMap((b) => b.aliases.map((a) => ({ a: norm(a), brand: b.brand })));
  const brandOf = (name) => aliases.find((x) => norm(name).startsWith(x.a))?.brand;
  return { cafes, overrides: readJson(FILES.overrides, {}), picks: picks.attach, cities, brandOf };
}

// ── 메뉴 글자 <-> 데이터 ─────────────────────────
// 한 항목: "이름 4500 (메모)"   항목 구분: " / " 또는 줄바꿈   섹션: "[커피]"
export function parseItem(line) {
  let s = line.trim();
  let note, price;
  const nm = s.match(/\(([^)]*)\)\s*$/);
  if (nm) { note = nm[1].trim(); s = s.slice(0, nm.index).trim(); }
  const pm = s.match(/([\d,]+)\s*원?$/);
  if (pm && /\d{3}/.test(pm[1].replace(/,/g, '')) && s.slice(0, pm.index).trim()) {
    price = Number(pm[1].replace(/,/g, ''));
    s = s.slice(0, pm.index).trim();
  }
  const it = { name: s };
  if (price) it.price = price;
  if (note) it.note = note;
  return it;
}
export const itemText = (m) => `${m.name}${m.price ? ' ' + m.price : ''}${m.note ? ' (' + m.note + ')' : ''}`;
const splitItems = (s) => s.split(/\s*(?:\n|\/)\s*/).map((x) => x.trim()).filter(Boolean);

export function parseMenu(text) {
  const out = [];
  const parts = String(text).split(/\[([^\]]+)\]/);
  // parts: [앞부분, 섹션1, 내용1, 섹션2, 내용2 ...]
  if (parts[0].trim()) out.push({ title: '메뉴', items: splitItems(parts[0]).map(parseItem) });
  for (let i = 1; i < parts.length; i += 2) {
    const items = splitItems(parts[i + 1] ?? '').map(parseItem);
    if (items.length) out.push({ title: parts[i].trim(), items });
  }
  return out.filter((s) => s.items.length);
}
export const menuText = (menu = []) => menu.map((s) => `[${s.title}] ` + s.items.map(itemText).join(' / ')).join('\n');

// ── 열 정의 ──────────────────────────────────────
const REF = { fill: 'FFF1E6DA' }; // 참고용(수정해도 반영 안 됨)
const EDIT = { fill: 'FFFFFFFF' };
export const COLUMNS = [
  { key: 'id', header: 'ID (수정 금지)', width: 20, ...REF },
  { key: 'city', header: '도시', width: 7, ...REF },
  { key: 'name', header: '카페명', width: 24, ...REF },
  { key: 'address', header: '주소', width: 34, ...REF },
  { key: 'kindNow', header: '현재 구분', width: 11, ...REF },
  { key: 'naver', header: '네이버 지도', width: 11, ...REF },
  { key: 'site', header: '홈페이지·인스타', width: 13, ...REF },
  { key: 'auto', header: '자동 정보 (관광공사·전주시, 참고)', width: 40, ...REF },
  { key: 'status', header: '상태', width: 10, ...EDIT },
  { key: 'verifiedAt', header: '확인 날짜', width: 12, ...EDIT },
  { key: 'franchise', header: '분류', width: 11, ...EDIT },
  { key: 'hidden', header: '숨김', width: 7, ...EDIT },
  { key: 'tags', header: '태그 (쉼표)', width: 26, ...EDIT },
  { key: 'signature', header: '시그니처 ( / 로 구분)', width: 30, ...EDIT },
  { key: 'menu', header: '메뉴판 ([분류] 이름 가격 / ...)', width: 44, ...EDIT },
  { key: 'hours', header: '영업시간', width: 24, ...EDIT },
  { key: 'parking', header: '주차', width: 16, ...EDIT },
  { key: 'telephone', header: '전화', width: 15, ...EDIT },
  { key: 'taste', header: '맛', width: 6, ...EDIT },
  { key: 'view', header: '뷰', width: 6, ...EDIT },
  { key: 'interior', header: '인테리어', width: 8, ...EDIT },
  { key: 'mood', header: '분위기', width: 7, ...EDIT },
  { key: 'comment', header: '한 줄 평', width: 36, ...EDIT },
];
const HEADER_TO_KEY = Object.fromEntries(COLUMNS.map((c) => [norm(c.header.replace(/\(.*$/, '')), c.key]));
const RATINGS = ['taste', 'view', 'interior', 'mood'];

// ── 내보내기 ────────────────────────────────────
export async function exportWorkbook({ cityId, kind } = {}) {
  const st = loadState();
  const cityName = Object.fromEntries(st.cities.map((c) => [c.id, c.name]));
  const cityOrder = Object.fromEntries(st.cities.map((c, i) => [c.id, i]));

  let rows = st.cafes.map((c) => {
    const o = st.overrides[c.id] ?? {};
    const m = { ...c, ...o };
    const autoBrand = st.brandOf(c.name);
    const isFr = m.franchise ?? !!autoBrand;
    const p = st.picks[c.id];
    return { c, o, m, p, isFr, autoBrand };
  });
  if (cityId) rows = rows.filter((r) => r.c.cityId === cityId);
  if (kind === 'pick') rows = rows.filter((r) => r.p);
  if (kind === 'local') rows = rows.filter((r) => !r.isFr);
  if (kind === 'wait') rows = rows.filter((r) => r.m.status !== 'verified');
  const rank = (r) => (r.m.hidden ? 4 : r.isFr ? 3 : r.m.status === 'verified' ? 0 : r.p ? 1 : 2);
  rows.sort((a, b) => cityOrder[a.c.cityId] - cityOrder[b.c.cityId] || rank(a) - rank(b) || a.c.name.localeCompare(b.c.name, 'ko'));

  const wb = new ExcelJS.Workbook();
  wb.creator = '카페결 관리자';
  const ws = wb.addWorksheet('카페', { views: [{ state: 'frozen', xSplit: 3, ySplit: 1 }] });
  ws.columns = COLUMNS.map((c) => ({ key: c.key, header: c.header, width: c.width }));

  for (const { c, o, m, p, isFr, autoBrand } of rows) {
    const addr = (c.roadAddress ?? c.address ?? '').replace(/^전북특별자치도\s*/, '');
    const auto = p
      ? [
          `[${p.sources.map((s) => s.label.split(' ')[0]).join('·')}]`,
          p.signature?.length && `대표: ${p.signature.map((x) => x.name).join(', ')}`,
          p.hours && `시간: ${p.hours}`,
          p.parking && `주차: ${p.parking}`,
          p.telephone && `전화: ${p.telephone}`,
        ].filter(Boolean).join('\n')
      : '';
    const naverUrl = `https://map.naver.com/p/search/${encodeURIComponent(`${c.name} ${c.roadAddress ?? c.address ?? ''}`.trim())}`;
    const r = ws.addRow({
      id: c.id,
      city: cityName[c.cityId] ?? c.cityId,
      name: c.name,
      address: addr,
      kindNow: [isFr ? `프랜차이즈${autoBrand ? `(${autoBrand})` : ''}` : '로컬', p ? '추천후보' : '', m.hidden ? '숨김' : ''].filter(Boolean).join(' · '),
      naver: { text: '열기', hyperlink: naverUrl },
      site: c.website ? { text: c.website.includes('instagram') ? '인스타' : '홈페이지', hyperlink: c.website } : '',
      auto,
      // 아래는 직접 입력한 값(overrides)만. 자동 정보는 참고 칸에만 보여 준다.
      status: o.status === 'verified' ? '직접확인' : '',
      verifiedAt: o.verifiedAt ?? '',
      franchise: o.franchise === undefined ? '' : o.franchise ? '프랜차이즈' : '로컬',
      hidden: o.hidden ? '예' : '',
      tags: o.tags ? o.tags.join(', ') : '',
      signature: o.signature ? o.signature.map(itemText).join(' / ') : '',
      menu: o.menu ? menuText(o.menu) : '',
      hours: o.hours ?? '',
      parking: o.parking ?? '',
      telephone: o.telephone ?? '',
      taste: o.ratings?.taste || '',
      view: o.ratings?.view || '',
      interior: o.ratings?.interior || '',
      mood: o.ratings?.mood || '',
      comment: o.comment ?? '',
    });
    r.alignment = { vertical: 'top', wrapText: true };
  }

  // 모양: 머리줄, 참고 칸 색, 링크 색, 입력 제한
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  header.height = 34;
  COLUMNS.forEach((col, i) => {
    header.getCell(i + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col.fill === EDIT.fill ? 'FF6B4A35' : 'FF9C8573' } };
  });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };
  const last = ws.rowCount;
  for (let r = 2; r <= last; r++) {
    COLUMNS.forEach((col, i) => {
      const cell = ws.getCell(r, i + 1);
      if (col.fill !== EDIT.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col.fill } };
      if (col.key === 'naver' || col.key === 'site') cell.font = { color: { argb: 'FF1A73E8' }, underline: true };
    });
    const v = (key, formulae, prompt) => {
      ws.getCell(r, COLUMNS.findIndex((c) => c.key === key) + 1).dataValidation = {
        type: 'list', allowBlank: true, formulae, showErrorMessage: true, errorTitle: '목록에서 고르세요', error: prompt,
      };
    };
    v('status', ['"직접확인,방문전"'], '직접확인 또는 방문전');
    v('franchise', ['"자동,로컬,프랜차이즈"'], '자동, 로컬, 프랜차이즈 중 하나');
    v('hidden', ['"예,아니오"'], '예 또는 아니오');
    for (const k of RATINGS) {
      ws.getCell(r, COLUMNS.findIndex((c) => c.key === k) + 1).dataValidation = {
        type: 'decimal', operator: 'between', allowBlank: true, formulae: [0, 5], showErrorMessage: true, errorTitle: '0~5 사이', error: '0~5 사이 숫자 (0.5 단위 추천)',
      };
    }
  }

  // 작성 방법
  const help = wb.addWorksheet('작성 방법');
  help.columns = [{ width: 18 }, { width: 90 }];
  [
    ['카페결 작업 파일', ''],
    ['흰색 칸', '직접 입력하는 칸이에요. 관리자 페이지 → "엑셀 올리기"로 올리면 반영돼요.'],
    ['베이지색 칸', '참고용이에요. 고쳐도 반영되지 않아요. ID는 절대 고치지 마세요.'],
    ['빈 칸', '바꾸지 않아요 (기존 내용 그대로).'],
    ['- (하이픈)', '그 칸의 기존 내용을 지워요.'],
    ['상태', '직접확인 / 방문전. 직접확인인데 확인 날짜가 비어 있으면 올린 날짜로 넣어요.'],
    ['분류', '자동(브랜드 목록으로 판단) / 로컬 / 프랜차이즈'],
    ['숨김', '예 = 앱에서 숨김 (폐업·카페 아님), 아니오 = 다시 보이기'],
    ['태그', '쉼표로 구분: 오션뷰, 루프탑, 디저트맛집 (기존 태그를 통째로 바꿔요)'],
    ['시그니처', '흑임자 라떼 6500 / 바스크 치즈케이크 7000 (시즌 한정)'],
    ['메뉴판', '[커피] 아메리카노 4500 / 카페라떼 5,000원 [디저트] 마들렌 3500  (칸 안 줄바꿈도 돼요: Alt+Enter)'],
    ['맛·뷰·인테리어·분위기', '0~5 숫자 (0.5 단위 추천). 0은 표시 안 함.'],
    ['새 카페 추가', '맨 아래 줄에 ID는 비우고 도시·카페명만 적으면, 올릴 때 네이버에서 찾아 새로 추가해요.'],
    ['사진', '엑셀로는 못 올려요. 관리자 페이지에서 카페를 골라 올려 주세요.'],
    ['구글 시트', '파일 → 다운로드 → Microsoft Excel(.xlsx)로 받아서 올리면 돼요.'],
    ['출처 주의', '직접 확인한 정보·사장님께 받은 정보·공식 자료만 적어 주세요. 네이버 지도 내용을 대량으로 옮겨 적으면 안 돼요.'],
  ].forEach((row, i) => {
    const r = help.addRow(row);
    r.alignment = { vertical: 'top', wrapText: true };
    if (i === 0) r.font = { bold: true, size: 14 };
    else r.getCell(1).font = { bold: true };
  });

  return { buffer: Buffer.from(await wb.xlsx.writeBuffer()), count: rows.length };
}

// ── 올리기: 파일 → 줄 ────────────────────────────
function cellText(v) {
  if (v == null) return '';
  if (v instanceof Date) return new Date(v.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if ('text' in v) return String(v.text ?? '');
    if ('richText' in v) return v.richText.map((t) => t.text).join('');
    if ('result' in v) return cellText(v.result);
    if ('hyperlink' in v) return String(v.hyperlink);
  }
  return String(v).trim();
}

function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); rows.push(row); row = []; cur = '';
    } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

/** xlsx 또는 csv 버퍼 → [{ _row, key: 값 }] */
export async function readUpload(buffer, filename = '') {
  let grid;
  if (/\.csv$/i.test(filename)) {
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buffer); }
    catch { text = new TextDecoder('euc-kr').decode(buffer); } // 한글 엑셀이 저장한 CSV
    grid = parseCsv(text.replace(/^﻿/, ''));
  } else {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const ws = wb.getWorksheet('카페') ?? wb.worksheets[0];
    grid = [];
    ws.eachRow({ includeEmpty: true }, (r, n) => {
      const vals = [];
      for (let i = 1; i <= ws.columnCount; i++) vals.push(cellText(r.getCell(i).value));
      grid[n - 1] = vals;
    });
  }
  const head = (grid[0] ?? []).map((h) => HEADER_TO_KEY[norm(String(h).replace(/\(.*$/, ''))]);
  if (!head.includes('id') || !head.includes('name')) throw new Error('카페결 작업 파일 양식이 아니에요 (ID·카페명 열이 없어요)');
  const out = [];
  for (let i = 1; i < grid.length; i++) {
    const vals = grid[i] ?? [];
    if (!vals.some((v) => String(v ?? '').trim())) continue;
    const row = { _row: i + 1 };
    head.forEach((k, j) => { if (k) row[k] = String(vals[j] ?? '').trim(); });
    out.push(row);
  }
  return out;
}

// ── 바뀐 내용 계산 ──────────────────────────────
const CLEAR = '-';
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * 줄 → { updates: [{id, name, row, patch, diff}], creates: [{row, cityId, name, patch}], errors: [{row, msg}] }
 * patch: { field: 값 | null(지움) }
 */
export function computeChanges(rows, st = loadState()) {
  const byId = new Map(st.cafes.map((c) => [c.id, c]));
  const cityByName = Object.fromEntries(st.cities.map((c) => [c.name, c.id]));
  const updates = [], creates = [], errors = [];

  for (const r of rows) {
    const errs = [];
    const patch = {};
    const set = (field, raw, parse) => {
      if (raw === undefined || raw === '') return;
      if (raw === CLEAR) { patch[field] = null; return; }
      const v = parse ? parse(raw) : raw;
      if (v !== undefined) patch[field] = v;
    };

    set('status', r.status, (v) => {
      const s = v.replace(/\s/g, '');
      if (/^(직접확인|확인|방문완료|완료)$/.test(s)) return 'verified';
      if (/^(방문전|미방문)$/.test(s)) return null;
      errs.push(`상태 "${v}" → 직접확인 또는 방문전`);
    });
    set('verifiedAt', r.verifiedAt, (v) => {
      const m = v.replace(/[./]/g, '-').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      errs.push(`확인 날짜 "${v}" → 2026-12-08 형식`);
    });
    set('franchise', r.franchise, (v) => {
      if (v === '자동') return null;
      if (v === '로컬') return false;
      if (v === '프랜차이즈') return true;
      errs.push(`분류 "${v}" → 자동/로컬/프랜차이즈`);
    });
    set('hidden', r.hidden, (v) => {
      if (/^(예|y|yes|o|숨김|true|1)$/i.test(v)) return true;
      if (/^(아니오|아니요|n|no|x|보이기|false|0)$/i.test(v)) return null;
      errs.push(`숨김 "${v}" → 예/아니오`);
    });
    set('tags', r.tags, (v) => v.split(/[,，]/).map((t) => t.trim().replace(/^#/, '')).filter(Boolean));
    set('signature', r.signature, (v) => splitItems(v).map(parseItem));
    set('menu', r.menu, (v) => {
      const m = parseMenu(v);
      if (!m.length) errs.push('메뉴판을 읽지 못했어요');
      return m;
    });
    for (const k of ['hours', 'parking', 'telephone', 'comment']) set(k, r[k]);

    // 별점: 칸마다 따로. 하나라도 있으면 기존 별점과 합친다
    const rated = {};
    let anyRating = false;
    for (const k of RATINGS) {
      const v = r[k];
      if (v === undefined || v === '') continue;
      anyRating = true;
      if (v === CLEAR) { rated[k] = 0; continue; }
      const n = Number(String(v).replace(',', '.'));
      if (!Number.isFinite(n) || n < 0 || n > 5) errs.push(`${COLUMNS.find((c) => c.key === k).header} "${v}" → 0~5 숫자`);
      else rated[k] = Math.round(n * 2) / 2;
    }

    if (errs.length) { errors.push({ row: r._row, name: r.name, msg: errs.join(', ') }); continue; }

    if (r.id) {
      const cafe = byId.get(r.id);
      if (!cafe) { errors.push({ row: r._row, name: r.name, msg: `ID "${r.id}"인 카페가 없어요` }); continue; }
      const cur = st.overrides[r.id] ?? {};
      if (anyRating) {
        const merged = { taste: 0, view: 0, interior: 0, mood: 0, ...(cur.ratings ?? {}), ...rated };
        patch.ratings = Object.values(merged).some((x) => x > 0) ? merged : null;
      }
      if (patch.status === 'verified' && !cur.verifiedAt && patch.verifiedAt === undefined) patch.verifiedAt = today();
      const diff = [];
      for (const [k, v] of Object.entries(patch)) {
        if (same(cur[k], v === null ? undefined : v)) continue;
        diff.push({ field: k, before: cur[k], after: v });
      }
      if (diff.length) updates.push({ id: r.id, name: cafe.name, row: r._row, patch: Object.fromEntries(diff.map((d) => [d.field, d.after])), diff });
    } else {
      const cityId = cityByName[r.city] ?? (st.cities.some((c) => c.id === r.city) ? r.city : undefined);
      if (!r.name) { errors.push({ row: r._row, name: '', msg: '새 카페는 카페명이 필요해요' }); continue; }
      if (!cityId) { errors.push({ row: r._row, name: r.name, msg: `도시 "${r.city ?? ''}"를 모르겠어요 (${st.cities.map((c) => c.name).join('/')})` }); continue; }
      if (anyRating) patch.ratings = { taste: 0, view: 0, interior: 0, mood: 0, ...rated };
      if (patch.status === 'verified' && !patch.verifiedAt) patch.verifiedAt = today();
      for (const k of Object.keys(patch)) if (patch[k] === null) delete patch[k];
      creates.push({ row: r._row, cityId, name: r.name, patch });
    }
  }
  return { updates, creates, errors };
}

/** 바뀐 내용을 overrides 객체에 적용 (null = 지움) */
export function applyPatch(overrides, id, patch) {
  const next = { ...(overrides[id] ?? {}) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined) delete next[k];
    else next[k] = v;
  }
  if (Object.keys(next).length) overrides[id] = next;
  else delete overrides[id];
}
