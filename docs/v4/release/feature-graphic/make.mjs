// Play 그래픽 이미지(1024×500) 시안. 실행: node docs/v4/release/feature-graphic/make.mjs
// 그림은 기존 자산만 쓴다: 토끼 = docs/v4/rabbit/rabbit-main.png(6차 1번 원본, 배경만 지움), 마당 = phone/src/ui/Yard.tsx 낮 장면.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../../..');
const tmp = mkdtempSync(join(tmpdir(), 'fg-'));

// 토끼: 투명 여백만 잘라 낸다(키우지 않음, 원본 1080px).
const trimmed = join(tmp, 'rabbit.png');
execFileSync('magick', [join(root, 'docs/v4/rabbit/rabbit-main.png'), '-trim', '+repage', trimmed]);
const [rw, rh] = execFileSync('magick', ['identify', '-format', '%w %h', trimmed]).toString().split(' ').map(Number);
const rabbitURI = 'data:image/png;base64,' + readFileSync(trimmed).toString('base64');
/** 발바닥 가운데(cx, footY) 기준으로 높이 h 토끼 */
const rabbit = (cx, footY, h) => {
  const w = (h * rw) / rh;
  return `<image href="${rabbitURI}" x="${cx - w * 0.47}" y="${footY - h}" width="${w}" height="${h}"/>`;
};

const W = 1024, H = 500;
const OL = '#4A3226'; // 마당 그림 외곽선(Yard.tsx)
const SW = 5; // 배경 선 굵기 — 토끼 선(약 6px)과 맞춤(Fable 1차)
const D = { sky: '#BFD9EE', far: '#9DBE95', grass: '#8DB37E', grass2: '#7AA26C', tree: '#6E9A62', trunk: '#9A6B4A', fence: '#FFFFFF', sun: '#FFE7A6' };
const NAVY = '#1B2342'; // 앱 아이콘 남색
const RED = '#A82E3B'; // 앱 아이콘 차분 1
const pastel = { blush: '#FDEEF1', blushEdge: '#F3D3DA' }; // tokens.ts pastel.blush
const FONT = `font-family="Avenir Next" font-weight="700"`;

const tuft = (x, y) => `<path d="M${x} ${y} l7 -16 l7 16 l7 -12 l5 12" fill="none" stroke="${OL}" stroke-width="${SW - 1}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flower = (x, y, c = '#F7B0B5') => `<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="${OL}" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="2.2" fill="${OL}"/>`;
/** 울타리: (x0, base)부터 n칸, s배 */
const fence = (x0, base, n, s = 1) => {
  const right = n * 22 + 6;
  const pk = Array.from({ length: n }, (_, i) => `<path d="M${i * 22} 0 v-34 l8 -9 l8 9 v34 z" fill="${D.fence}" stroke="${OL}" stroke-width="${SW / s}" stroke-linejoin="round"/>`).join('');
  const rails = `M-6 -22 H${right} M-6 -6 H${right}`;
  return `<g transform="translate(${x0} ${base}) scale(${s})"><path d="${rails}" stroke="${OL}" stroke-width="${(SW + 6) / s}" stroke-linecap="round"/><path d="${rails}" stroke="${D.fence}" stroke-width="4" stroke-linecap="round"/>${pk}</g>`;
};
/** 나무: 수관 중심 (x, y), s배 */
const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-30 30 v170" stroke="${OL}" stroke-width="${16 + SW}" stroke-linecap="round"/><path d="M-30 30 v170" stroke="${D.trunk}" stroke-width="11"/>
  <circle cx="0" cy="0" r="62" fill="${D.tree}" stroke="${OL}" stroke-width="${SW / s}"/><circle cx="-64" cy="46" r="34" fill="${D.tree}" stroke="${OL}" stroke-width="${SW / s}"/></g>`;
/** 발밑 그림자: 토끼 발 가운데(cx는 rabbit()과 같은 기준) */
const shadow = (cx, y, fill = '#7FA872') => `<ellipse cx="${cx - 20}" cy="${y}" rx="105" ry="13" fill="${fill}"/>`;

// A · 마당 파노라마: 앱 홈 낮 마당을 가로로 펼침, 왼쪽 하늘에 이름.
const A = `
  <rect width="${W}" height="${H}" fill="${D.sky}"/>
  <circle cx="850" cy="85" r="32" fill="${D.sun}" stroke="${OL}" stroke-width="${SW}"/>
  <path d="M0 360 Q220 318 470 350 T1024 336 V${H} H0Z" fill="${D.far}" stroke="${OL}" stroke-width="${SW}"/>
  ${tree(950, 278, 0.9)}
  ${fence(765, 410, 5, 1.35)}
  <path d="M0 410 Q260 388 520 406 T1024 400 V${H} H0Z" fill="${D.grass}" stroke="${OL}" stroke-width="${SW}"/>
  ${shadow(660, 462)}
  ${tuft(70, 472)}${flower(300, 456, RED)}${flower(905, 466, RED)}
  ${rabbit(660, 470, 400)}
  <text x="88" y="252" ${FONT} font-size="122" fill="${NAVY}" letter-spacing="-2.5">Fokko</text>`;

// B · 파스텔 칸(FILL): 마당 하늘 위 분홍 칸 하나, 토끼가 칸 위로 솟음.
const B = `
  <rect width="${W}" height="${H}" fill="${D.sky}"/>
  <rect x="64" y="174" width="896" height="264" rx="40" fill="${pastel.blushEdge}"/>
  <rect x="64" y="170" width="896" height="264" rx="40" fill="${pastel.blush}"/>
  ${shadow(760, 402, pastel.blushEdge)}
  ${rabbit(760, 410, 380)}
  <text x="120" y="334" ${FONT} font-size="120" fill="${NAVY}" letter-spacing="-2.5">Fokko</text>
  <rect x="126" y="360" width="90" height="10" rx="5" fill="${RED}"/>`;

// C · 빨랫줄 쪽지: 앱 홈처럼 줄에 걸린 흰 쪽지에 이름, 아래 마당에 토끼.
const pin = (x, y) => `<rect x="${x - 7}" y="${y - 16}" width="14" height="34" rx="5" fill="${RED}" stroke="${OL}" stroke-width="3"/>`;
const C = `
  <rect width="${W}" height="${H}" fill="${D.sky}"/>
  <path d="M-10 62 Q512 130 1034 54" fill="none" stroke="${OL}" stroke-width="${SW - 1}"/>
  <g transform="rotate(-2 295 175)">
    <rect x="90" y="86" width="410" height="184" rx="16" fill="#FFFFFF" stroke="${OL}" stroke-width="${SW - 1}"/>
    <text x="295" y="210" text-anchor="middle" ${FONT} font-size="104" fill="${NAVY}" letter-spacing="-2">Fokko</text>
  </g>
  ${pin(150, 88)}${pin(438, 84)}
  <path d="M0 382 Q260 344 520 372 T1024 358 V${H} H0Z" fill="${D.far}" stroke="${OL}" stroke-width="${SW}"/>
  ${tree(130, 348, 0.8)}
  ${fence(820, 428, 5, 1.35)}
  <path d="M0 428 Q300 410 560 424 T1024 418 V${H} H0Z" fill="${D.grass}" stroke="${OL}" stroke-width="${SW}"/>
  ${shadow(700, 466)}
  ${tuft(330, 474)}${flower(200, 462)}${flower(945, 470)}
  ${rabbit(700, 474, 430)}`;

for (const [name, body] of Object.entries({ A, B, C })) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
  const svgPath = join(tmp, `${name}.svg`);
  writeFileSync(svgPath, svg);
  const out = join(here, `feature-graphic-${name}.png`);
  execFileSync('rsvg-convert', ['-w', String(W), '-h', String(H), svgPath, '-o', out]);
  // Play 규격: 24비트 PNG(알파 없음)
  execFileSync('magick', [out, '-background', '#FFFFFF', '-alpha', 'remove', '-alpha', 'off', `PNG24:${out}`]);
  console.log(out);
}
