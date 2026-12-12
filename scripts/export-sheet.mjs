// 엑셀 작업 파일 만들기: npm run sheet:export [-- --city gunsan --kind pick --out 경로]
import fs from 'node:fs';
import { exportWorkbook, today } from './admin/sheet.mjs';

const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : undefined; };
const cityId = arg('city'), kind = arg('kind');
const out = arg('out') ?? `카페결_작업파일_${cityId ?? '전체'}_${today()}.xlsx`;
const { buffer, count } = await exportWorkbook({ cityId, kind });
fs.writeFileSync(out, buffer);
console.log(`${out} (${count}곳)`);
