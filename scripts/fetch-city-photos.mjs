// 도시 대표 사진 받기: scripts/data/city-photos.json → assets/cities/<도시id>.jpg + src/data/city-photos.generated.ts
// 실행: npm run city-photos
//
// 사진은 한국관광공사 TourAPI 공개 이미지(공공누리 제1유형·제3유형)만 쓴다.
// 제3유형은 '변경 금지'라서 받은 파일을 자르거나 줄이지 않고 그대로 저장한다 (화면에서만 맞춰 보여 줌).
// 사진을 바꾸려면 city-photos.json 의 uri 를 바꾸고 해당 jpg 를 지운 뒤 다시 실행.

import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const list = JSON.parse(fs.readFileSync(path.join(root, 'scripts/data/city-photos.json'), 'utf8'));
const dir = path.join(root, 'assets/cities');
fs.mkdirSync(dir, { recursive: true });

for (const [id, p] of Object.entries(list)) {
  const file = path.join(dir, `${id}.jpg`);
  if (fs.existsSync(file)) continue;
  const res = await fetch(p.uri);
  if (!res.ok) throw new Error(`${id}: ${res.status} ${p.uri}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  console.log('받음', id, p.title);
}

/** '수원 화성 [유네스코 세계유산]' → '수원 화성' */
const shortTitle = (t) => t.replace(/\s*[[(（].*?[\])）]/g, '').trim();
const lines = Object.entries(list).map(
  ([id, p]) =>
    `  ${JSON.stringify(id)}: { source: require('../../assets/cities/${id}.jpg'), title: ${JSON.stringify(shortTitle(p.title))}, credit: ${JSON.stringify(p.credit)}, license: ${JSON.stringify(p.license)} },`,
);
fs.writeFileSync(
  path.join(root, 'src/data/city-photos.generated.ts'),
  `// npm run city-photos 가 만드는 파일. 직접 고치지 마세요.
import type { ImageSourcePropType } from 'react-native';

export type CityPhoto = { source: ImageSourcePropType; title: string; credit: string; license: string };

/** 도시 id → 대표 사진 ('intro' 는 첫 화면) */
export const cityPhotos: Record<string, CityPhoto> = {
${lines.join('\n')}
};
`,
);
console.log(`사진 ${Object.keys(list).length}장, src/data/city-photos.generated.ts 저장`);
