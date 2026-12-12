// 카페결 관리자 페이지 (내 PC 전용)
// 실행: npm run admin  →  http://localhost:8082
// 방문 정보는 src/data/overrides.json, 직접 추가한 카페는 src/data/manual.json 에 저장된다.
// 앱 미리보기(npx expo start)가 켜져 있으면 저장 즉시 화면에 반영된다.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { exportWorkbook, readUpload, computeChanges, applyPatch, norm, today } from './sheet.mjs';

let lastImport = null; // 마지막 엑셀 미리보기 (반영 전 확인용)

const root = path.resolve(import.meta.dirname, '../..');
const PORT = 8082;
const F = {
  generated: path.join(root, 'src/data/cafes.generated.json'),
  manual: path.join(root, 'src/data/manual.json'),
  overrides: path.join(root, 'src/data/overrides.json'),
  franchises: path.join(root, 'src/data/franchises.json'),
  picks: path.join(root, 'src/data/picks.generated.json'),
  regions: path.join(root, 'src/data/regions.ts'),
  page: path.join(import.meta.dirname, 'admin.html'),
};

// .env.local (네이버 키) 읽기
for (const line of fs.existsSync(path.join(root, '.env.local')) ? fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/) : []) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const PHOTO_DIR = path.join(root, 'assets/photos');
const PHOTO_INDEX = path.join(root, 'src/data/photos.generated.ts');

/** assets/photos 안의 파일로 앱이 읽을 require 목록을 다시 만든다 */
function writePhotoIndex() {
  const lines = [];
  if (fs.existsSync(PHOTO_DIR)) {
    for (const id of fs.readdirSync(PHOTO_DIR).sort()) {
      const dir = path.join(PHOTO_DIR, id);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const f of fs.readdirSync(dir).filter((x) => /^\d+\.jpg$/.test(x)).sort((a, b) => parseInt(a) - parseInt(b))) {
        lines.push(`  '${id}/${f}': require('../../assets/photos/${id}/${f}'),`);
      }
      if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
    }
  }
  fs.writeFileSync(PHOTO_INDEX, `// 관리자 페이지가 자동으로 만드는 파일. 직접 고치지 마세요.\nexport const photoSources: Record<string, number> = {\n${lines.join('\n')}${lines.length ? '\n' : ''}};\n`);
}

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJson = (f, data) => {
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, f);
};
const cities = () =>
  [...fs.readFileSync(F.regions, 'utf8').matchAll(/\{ id: '([a-z]+)', provinceId: '[a-z]+', name: '([^']+)'/g)].map((m) => ({ id: m[1], name: m[2] }));

function body(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.setEncoding('utf8');
    req.on('data', (c) => (d += c));
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : null); } catch (e) { reject(e); } });
  });
}
const send = (res, code, data, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof data === 'string' ? data : JSON.stringify(data));
};

async function naverSearch(query) {
  const id = process.env.NAVER_CLIENT_ID, secret = process.env.NAVER_CLIENT_SECRET;
  if (!id || !secret) throw new Error('.env.local 에 네이버 키가 없어요');
  const url = `https://naverapihub.apigw.ntruss.com/search/v1/local?query=${encodeURIComponent(query)}&display=5&format=json`;
  const r = await fetch(url, { headers: { 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret } });
  if (!r.ok) throw new Error(`네이버 검색 실패 ${r.status}`);
  const strip = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  return ((await r.json()).items ?? []).map((it) => ({
    name: strip(it.title), category: it.category, roadAddress: it.roadAddress, address: it.address,
    lng: Number(it.mapx) / 1e7, lat: Number(it.mapy) / 1e7, website: it.link || undefined,
  }));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;
  try {
    if (req.method === 'GET' && p === '/') return send(res, 200, fs.readFileSync(F.page, 'utf8'), 'text/html; charset=utf-8');

    if (req.method === 'GET' && p === '/api/data') {
      return send(res, 200, {
        cafes: [...readJson(F.generated), ...(fs.existsSync(F.picks) ? readJson(F.picks).added : []), ...readJson(F.manual)],
        picks: fs.existsSync(F.picks) ? readJson(F.picks).attach : {},
        overrides: readJson(F.overrides),
        franchises: readJson(F.franchises).brands,
        cities: cities(),
      });
    }

    // 방문 정보 저장 (null 이면 지움)
    let m = p.match(/^\/api\/override\/([\w-]+)$/);
    if (req.method === 'PUT' && m) {
      const data = await body(req);
      const all = readJson(F.overrides);
      if (data && Object.keys(data).length) all[m[1]] = data; else delete all[m[1]];
      writeJson(F.overrides, all);
      return send(res, 200, { ok: true });
    }

    if (req.method === 'GET' && p === '/api/naver') return send(res, 200, await naverSearch(url.searchParams.get('q') ?? ''));

    // 네이버 수집에 없던 카페 직접 추가
    if (req.method === 'POST' && p === '/api/manual') {
      const c = await body(req);
      if (!c?.name || !c?.cityId) return send(res, 400, { error: '이름과 도시는 꼭 필요해요' });
      const list = readJson(F.manual);
      const id = `${c.cityId}-m${crypto.createHash('sha1').update(`${c.name}|${c.roadAddress ?? ''}`).digest('hex').slice(0, 9)}`;
      const exists = [...readJson(F.generated), ...(fs.existsSync(F.picks) ? readJson(F.picks).added : []), ...list].some((x) => x.id === id);
      if (exists) return send(res, 409, { error: '이미 있는 카페예요', id });
      list.push({
        id, cityId: c.cityId, name: c.name, category: c.category, roadAddress: c.roadAddress, address: c.address,
        lat: c.lat || undefined, lng: c.lng || undefined, website: c.website, source: 'manual', status: 'unvisited',
        tags: [], signature: [], menu: [],
      });
      writeJson(F.manual, list);
      return send(res, 200, { ok: true, id });
    }

    m = p.match(/^\/api\/manual\/([\w-]+)$/);
    if (req.method === 'DELETE' && m) {
      writeJson(F.manual, readJson(F.manual).filter((x) => x.id !== m[1]));
      const o = readJson(F.overrides); delete o[m[1]]; writeJson(F.overrides, o);
      return send(res, 200, { ok: true });
    }

    // ── 사진 ──
    m = p.match(/^\/photos\/([\w-]+)\/(\d+\.jpg)$/);
    if (req.method === 'GET' && m) {
      const f = path.join(PHOTO_DIR, m[1], m[2]);
      if (!fs.existsSync(f)) return send(res, 404, 'no');
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(f));
    }

    // 업로드: { data: base64, kind, credit }
    m = p.match(/^\/api\/photo\/([\w-]+)$/);
    if (req.method === 'POST' && m) {
      const id = m[1];
      const { data, kind = 'etc', credit = '직접 촬영' } = await body(req);
      const dir = path.join(PHOTO_DIR, id);
      fs.mkdirSync(dir, { recursive: true });
      const used = fs.readdirSync(dir).map((f) => parseInt(f)).filter(Number.isFinite);
      const file = `${(used.length ? Math.max(...used) : 0) + 1}.jpg`;
      await sharp(Buffer.from(data, 'base64'))
        .rotate() // 휴대폰 사진 방향 맞추기
        .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80, mozjpeg: true })
        .toFile(path.join(dir, file)); // 메타데이터(위치정보 등)는 저장하지 않음
      const all = readJson(F.overrides);
      all[id] = { ...(all[id] ?? {}), photos: [...(all[id]?.photos ?? []), { file, kind, credit }] };
      writeJson(F.overrides, all);
      writePhotoIndex();
      return send(res, 200, { ok: true, photos: all[id].photos });
    }

    // 사진 목록 바꾸기 (순서·종류·출처 수정, 빠진 파일은 삭제)
    if (req.method === 'PUT' && m) {
      const id = m[1];
      const photos = (await body(req)) ?? [];
      const all = readJson(F.overrides);
      const keep = new Set(photos.map((x) => x.file));
      for (const old of all[id]?.photos ?? []) {
        if (!keep.has(old.file)) fs.rmSync(path.join(PHOTO_DIR, id, old.file), { force: true });
      }
      all[id] = { ...(all[id] ?? {}), photos };
      if (!photos.length) delete all[id].photos;
      if (!Object.keys(all[id]).length) delete all[id];
      writeJson(F.overrides, all);
      writePhotoIndex();
      return send(res, 200, { ok: true });
    }

    // ── 엑셀 작업 파일 ──
    if (req.method === 'GET' && p === '/api/export.xlsx') {
      const cityId = url.searchParams.get('city') || undefined;
      const kind = url.searchParams.get('kind') || undefined;
      const { buffer } = await exportWorkbook({ cityId, kind });
      const name = `카페결_작업파일_${cityId ?? '전체'}_${today()}.xlsx`;
      res.writeHead(200, {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="cafegyeol.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}`,
        'Cache-Control': 'no-store',
      });
      return res.end(buffer);
    }

    // 올린 파일 미리보기: { filename, data(base64) }
    if (req.method === 'POST' && p === '/api/import/preview') {
      const { filename, data } = await body(req);
      const rows = await readUpload(Buffer.from(data, 'base64'), filename);
      const result = computeChanges(rows);
      // 새 카페는 네이버에서 미리 찾아 둔다
      for (const c of result.creates) {
        const city = cities().find((x) => x.id === c.cityId);
        try {
          const items = await naverSearch(`${city.name} ${c.name}`);
          const inCity = items.filter((it) => (it.roadAddress || it.address || '').includes(city.name + '시'));
          c.found = inCity.find((it) => norm(it.name).includes(norm(c.name)) || norm(c.name).includes(norm(it.name))) ?? inCity[0] ?? null;
        } catch { c.found = null; }
        if (!c.found) result.errors.push({ row: c.row, name: c.name, msg: '네이버에서 찾지 못했어요 (이름을 정확히 적거나 관리자 페이지에서 직접 추가)' });
      }
      result.creates = result.creates.filter((c) => c.found);
      // 찾은 카페가 이미 목록에 있으면 새로 만들지 않고 그 카페에 넣는다
      const known = [...readJson(F.generated), ...readJson(F.picks).added, ...readJson(F.manual)];
      for (const c of result.creates) {
        const hit = known.find((k) => norm(k.name) === norm(c.found.name) && (k.roadAddress ?? '') === (c.found.roadAddress ?? ''));
        if (hit) c.existingId = hit.id;
      }
      const token = crypto.randomUUID();
      lastImport = { token, ...result, at: Date.now() };
      return send(res, 200, { token, rows: rows.length, ...result });
    }

    // 미리보기한 내용 반영: { token }
    if (req.method === 'POST' && p === '/api/import/apply') {
      const { token } = await body(req);
      if (!lastImport || lastImport.token !== token) return send(res, 409, { error: '미리보기가 바뀌었어요. 파일을 다시 올려 주세요.' });
      const overrides = readJson(F.overrides);
      for (const u of lastImport.updates) applyPatch(overrides, u.id, u.patch);
      const manualList = readJson(F.manual);
      const existingIds = new Set([...readJson(F.generated), ...readJson(F.picks).added, ...manualList].map((x) => x.id));
      let created = 0;
      for (const c of lastImport.creates) {
        const f = c.found;
        if (c.existingId) { if (Object.keys(c.patch).length) applyPatch(overrides, c.existingId, c.patch); continue; }
        const id = `${c.cityId}-m${crypto.createHash('sha1').update(`${f.name}|${f.roadAddress ?? ''}`).digest('hex').slice(0, 9)}`;
        if (!existingIds.has(id)) {
          manualList.push({
            id, cityId: c.cityId, name: f.name, category: f.category, roadAddress: f.roadAddress, address: f.address,
            lat: f.lat, lng: f.lng, website: f.website, source: 'manual', status: 'unvisited', tags: [], signature: [], menu: [],
          });
          existingIds.add(id);
          created++;
        }
        if (Object.keys(c.patch).length) applyPatch(overrides, id, c.patch);
      }
      writeJson(F.manual, manualList);
      writeJson(F.overrides, overrides);
      const n = { updated: lastImport.updates.length, created };
      lastImport = null;
      return send(res, 200, { ok: true, ...n });
    }

    send(res, 404, { error: 'not found' });
  } catch (e) {
    send(res, 500, { error: String(e.message ?? e) });
  }
});

server.listen(PORT, '127.0.0.1', () => console.log(`카페결 관리자: http://localhost:${PORT}`));
