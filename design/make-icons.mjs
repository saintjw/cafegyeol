// 실행: (scratch 폴더에서 npm i @resvg/resvg-js 후) node make-icons.mjs <출력 폴더>
// 카페결 아이콘 v2: 크림 배경 + 옆에서 본 커피잔 + 김이 올라가는 물결 세 줄('결')
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const OUT = process.argv[2];
const BG = '#F6EDE1'; // 크림
const CUP = '#6B4A35'; // 로스팅 브라운
const STEAM = '#B08562'; // 김 (연한 브라운)

const ox = -18; // 손잡이 포함해서 가운데 맞춤

const art = (cup, steam) => `
  <g transform="translate(${ox} 0)">
    <g fill="none" stroke="${steam}" stroke-width="32" stroke-linecap="round">
      <path d="M 418 425 C 372 385, 464 345, 418 290"/>
      <path d="M 492 425 C 440 375, 544 320, 492 245"/>
      <path d="M 566 425 C 520 385, 612 345, 566 290"/>
    </g>
    <path d="M 650 512 h 34 a 62 62 0 0 1 0 124 h -58" fill="none" stroke="${cup}" stroke-width="36" stroke-linejoin="round"/>
    <path d="M 322 470 H 662 V 560 C 662 650, 600 712, 520 712 H 464 C 384 712, 322 650, 322 560 Z" fill="${cup}"/>
    <rect x="276" y="736" width="432" height="36" rx="18" fill="${cup}"/>
  </g>`;

const svg = (body, bg, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}
  <g transform="translate(512 ${512 - 0}) scale(${scale}) translate(-512 -500)">${body}</g></svg>`;

const render = (s, size, file) => {
  fs.writeFileSync(`${OUT}/${file}`, new Resvg(s, { fitTo: { mode: 'width', value: size } }).render().asPng());
  console.log(file, size);
};

const color = art(CUP, STEAM);
const mono = art('#fff', '#fff');

render(svg(color, BG, 1.1), 1024, 'icon.png');
render(svg(color, null, 0.72), 1024, 'android-icon-foreground.png'); // 적응형 안전영역 안
render(svg('', BG), 512, 'android-icon-background.png');
render(svg(mono, null, 0.72), 432, 'android-icon-monochrome.png');
render(svg(color, null, 1.0), 1024, 'splash-icon.png');
render(svg(color, BG, 1.1), 48, 'favicon.png');
render(svg(color, BG, 1.1), 512, 'playstore-icon-512.png');
