// Fokko 토끼(6차 1번 '서서 하품' 확정) — 미루 규칙 벡터 리그. 1024 캔버스, 외곽선 11px, 평면 채색.
// 사양: docs/v4/rabbit/README.md '확정 벡터' (Fable 사양). 상태 9개 SVG + PNG를 만든다.
// 실행: node docs/v4/rabbit/vector/rabbit.mjs  (rsvg-convert 필요)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const C = {
  line: '#49382F', fur: '#FFFAF0', belly: '#F8E6D3', pink: '#F1B3A9', cheek: '#F5BFB8',
  mouth: '#D9756C', tongue: '#F3ABA3', spark: '#F2B84B',
};
const SW = 13; // 전체를 0.86배로 줄여 그리므로 결과 굵기 ≈ 11px(미루 리그와 같음)
const stroke = `stroke="${C.line}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
const f = (n) => Math.round(n * 10) / 10;

// 닫힌 Catmull-Rom → 베지어. 점을 지나는 매끈한 도형.
function smooth(pts, closed = true) {
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + ' Z' : d;
}
const shape = (id, pts, fill, line = true) => `<path id="${id}" d="${smooth(pts)}" fill="${fill}"${line ? ' ' + stroke : ''}/>`;
const ell = (id, cx, cy, rx, ry, fill, line = true, rot = 0) =>
  `<ellipse id="${id}" cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${rot ? ` transform="rotate(${f(rot)} ${f(cx)} ${f(cy)})"` : ''}${line ? ' ' + stroke : ''}/>`;
const open = (id, d) => `<path id="${id}" d="${d}" fill="none" ${stroke}/>`;

// 가운데 선(점들)과 폭으로 굵은 덩어리(귀·팔)를 만든다. 끝은 둥글게.
function limb(center, widths) {
  const L = [], R = [];
  for (let i = 0; i < center.length; i++) {
    const a = center[Math.max(0, i - 1)], b = center[Math.min(center.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    const w = widths[i] / 2;
    L.push([center[i][0] + nx * w, center[i][1] + ny * w]);
    R.push([center[i][0] - nx * w, center[i][1] - ny * w]);
  }
  const e = center.length - 1, tip = center[e], prev = center[e - 1];
  let dx = tip[0] - prev[0], dy = tip[1] - prev[1];
  const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
  // 둥근 끝: 반원 위 세 점
  const w = widths[e] * 0.5, nx = -dy, ny = dx;
  const cap = [90, 45, 0, -45, -90].map((deg) => {
    const r = (deg * Math.PI) / 180;
    return [tip[0] + (dx * Math.cos(r) + nx * Math.sin(r)) * w, tip[1] + (dy * Math.cos(r) + ny * Math.sin(r)) * w];
  });
  return [...L.slice(0, -1), ...cap, ...R.slice(0, -1).reverse()];
}
const rot = ([x, y], [cx, cy], deg) => {
  const r = (deg * Math.PI) / 180, s = Math.sin(r), c = Math.cos(r);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};

// ── 부위 ──
function head(dy = 0) {
  // 아래가 넓은 복숭아형. 최대 폭은 y 560, 볼 털은 바깥으로 뾰족, 턱까지 볼록 곡선 하나.
  const half = [[512, 262], [612, 272], [690, 305], [727, 350], [770, 420], [796, 495], [805, 545], [818, 566], [796, 586], [768, 640], [700, 690], [612, 710], [512, 714]];
  const pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [1024 - x, y])].map(([x, y]) => [x, y + dy]);
  return shape('head_shape', pts, C.fur);
}

function earUp(root, tipAng, bend = 0) {
  // 선 귀: 뿌리에서 위로, 오른쪽으로 tipAng도. bend: 위 35%를 오른쪽으로 꺾는 각도(묻기)
  const L = 280;
  // 가운데 선을 마디마다 조금씩 돌려 한 번에 둥글게 굽힌다(꺾임 자국 없이)
  const K = bend ? [0, 0.33, 0.55, 0.72, 0.87, 1] : [0, 0.33, 0.66, 1];
  const ctr = [root];
  let ang = tipAng;
  for (let i = 1; i < K.length; i++) {
    if (bend && K[i] > 0.6) ang += bend / 3;
    const seg = L * (K[i] - K[i - 1]), r = (ang * Math.PI) / 180, p = ctr[i - 1];
    ctr.push([p[0] + Math.sin(r) * seg, p[1] - Math.cos(r) * seg]);
  }
  const out = limb(ctr, bend ? [190, 194, 190, 182, 170, 156] : [190, 196, 186, 156]);
  const inner = bend ? limb(ctr.slice(0, 4).map((p, i) => [p[0], p[1] - 10 * i]), [100, 116, 104, 86]) : limb(ctr.slice(0, 3).map((p, i) => [p[0], p[1] - 14 * i]), [100, 116, 98]);
  return `<g id="ear_R">${shape('ear_R_shape', out, C.fur)}${shape('ear_R_inner', inner, C.pink, false)}</g>`;
}

function earFold(droop, mirror = false, dy = 0) {
  // 접힌 귀: 머리 뒤 뿌리 → 꼭대기(머리 윗선보다 높게) → 꺾여 바깥 아래로 처짐. mirror면 오른쪽(걱정).
  const tip = [175, 417 + droop];
  const ctr = [[440, 330], [390, 262], [345, 231], [262, 270], [205, 340], tip];
  const out = limb(ctr, [175, 175, 172, 172, 168, 150]);
  const inner = limb(ctr.slice(3).map((p) => [p[0] + 22, p[1] + 14]), [90, 88, 70]);
  const m = ([x, y]) => [mirror ? 1024 - x : x, y + dy];
  const id = mirror ? 'ear_R' : 'ear_L';
  return `<g id="${id}">${shape(id + '_shape', out.map(m), C.fur)}${shape(id + '_inner', inner.map(m), C.pink, false)}</g>`;
}

function body(spread = 0, feet = true) {
  // 어깨 250, 엉덩이 330(y 900). spread: 흐물 단계에서 아래가 퍼지는 폭
  const hip = 165 + spread / 2;
  const L = feet
    ? [[387, 660], [362, 760], [512 - hip, 900], [352, 960], [375, 990], [470, 993], [512, 945]]
    : [[387, 660], [360, 770], [512 - hip + 30, 900], [512 - hip - 6, 965], [512 - hip + 50, 996], [512, 1000]];
  const R = L.slice(0, -1).reverse().map(([x, y]) => [1024 - x, y]);
  return shape('body_shape', [...L, ...R], C.fur);
}

const HAND = { down: [372, 850], open: [338, 828], droop: [380, 872], front: [446, 828], hands: [474, 782], up: [161, 534], raise: [186, 520] };
function arm(side, pose) {
  // 물방울 팔: 윗끝은 머리 밑에 숨고, 바깥선만 볼록. 안쪽 선은 손 근처만 그린다.
  const m = ([x, y]) => [side < 0 ? x : 1024 - x, y];
  const T = [385, 650], H = HAND[pose];
  const vx = H[0] - T[0], vy = H[1] - T[1], len = Math.hypot(vx, vy);
  const ox = -vy / len, oy = vx / len; // 바깥(왼팔 기준 왼쪽)
  const out = [T, [T[0] + vx * 0.5 + ox * 46, T[1] + vy * 0.5 + oy * 46], [H[0] + ox * 34, H[1] + oy * 34], [H[0] + (vx / len) * 34, H[1] + (vy / len) * 34], [H[0] - ox * 32, H[1] - oy * 32], [H[0] - ox * 30 - (vx / len) * 60, H[1] - oy * 30 - (vy / len) * 60]];
  const fill = [...out, [T[0] + vx * 0.4 - ox * 26, T[1] + vy * 0.4 - oy * 26], [T[0] + 20, T[1] - 30]].map(m);
  const id = `arm_${side < 0 ? 'L' : 'R'}`;
  return `<g id="${id}"><path d="${smooth(fill)}" fill="${C.fur}"/><path d="${smooth(out.map(m), false)}" fill="none" ${stroke}/></g>`;
}

const tail = () => `<g id="tail">${ell('tail_shape', 700, 890, 50, 50, C.pink)}</g>`;
const belly = (dy = 0, sx = 1) => ell('belly', 512, 838 + dy, 90 * sx, 108, C.belly, false);

// ── 얼굴 ──
let o_brow = false;
function eye(x, y, kind, openK = 1, droopOut = 0, side = 1) {
  const w = 56;
  if (kind === 'closed') return open('eye', `M${x - 50} ${y - 6} Q${x} ${y + 34} ${x + 50} ${y - 6}`) + open('lash', `M${x + side * 50} ${y - 6} l${side * 14} -10`);
  if (kind === 'dot') {
    const brow = o_brow === 'flat' ? open('brow', `M${x - 25} ${y - 57} L${x + 25} ${y - 57}`) : o_brow ? open('brow', `M${x - side * 26} ${y - 58} L${x + side * 18} ${y - 46}`) : '';
    return ell('eye', x, y + 4, 27, 36 * openK, C.line, false) + brow;
  }
  if (kind === 'smile') return open('eye', `M${x - 45} ${y + 14} Q${x} ${y - 30} ${x + 45} ${y + 14}`);
  // 눈꺼풀 반달: 위 평평한 눈꺼풀 선 + 아래 채운 반타원. 바깥 끝이 droopOut만큼 내려감.
  const h = 44 * openK;
  const lx = x - w / 2, rx = x + w / 2;
  const ly = y + (side < 0 ? droopOut : 0), ry = y + (side > 0 ? droopOut : 0);
  const fill = `<path d="M${lx} ${ly} C${lx} ${ly + h * 1.1} ${rx} ${ry + h * 1.1} ${rx} ${ry} Z" fill="${C.line}"/>`;
  const lid = open('lid', `M${x - 34} ${y + (side < 0 ? droopOut * 1.2 : -2)} L${x + 34} ${y + (side > 0 ? droopOut * 1.2 : -2)}`);
  return fill + lid;
}

function face(o) {
  const ey = 535, dx = 130;
  o_brow = o.brow ?? false;
  const eyes = [-1, 1].map((s) => eye(512 + s * dx, ey, o.eye, o.open ?? 1, o.droopOut ?? 0, s)).join('');
  const cheeks = [-1, 1].map((s) => ell('blush', 512 + s * 170, 600, 36, 28, C.cheek, false)).join('');
  const nose = ell('nose', 512, 552, 17, 11, C.line, false);
  const m = {
    smile: open('mouth', `M494 578 Q512 594 530 578`),
    smileW: open('mouth', `M490 578 Q512 598 534 578`),
    line: open('mouth', `M500 584 L524 584`),
    flat: open('mouth', `M498 586 L526 586`),
    frown: open('mouth', `M497 592 Q512 578 527 592`),
    o: ell('mouth', 512, 592, 13, 13, C.mouth),
    yawn: `<g id="mouth">${ell('mouth_o', 512, 606, 26, 38, C.mouth)}<path d="M491 620 Q512 604 533 620 Q530 640 512 642 Q494 640 491 620 Z" fill="${C.tongue}"/>${ell('mouth_line', 512, 606, 26, 38, 'none')}</g>`,
    open: `<g id="mouth"><path d="M482 578 Q512 580 542 578 Q540 624 512 626 Q484 624 482 578 Z" fill="${C.mouth}" ${stroke}/></g>`,
    none: '',
  }[o.mouth];
  return `<g id="face">${cheeks}${eyes}${nose}${o.mouth === 'none' ? '' : m}</g>`;
}

const tuft = (dy = 0) => open('tuft', `M506 ${264 + dy} Q500 ${236 + dy} 522 ${230 + dy}`);
const spark = (x, y, s) => `<path d="M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z" fill="${C.spark}"/>`;

// ── 상태 ──
function standing(o) {
  const dy = o.headDy ?? 0, tilt = o.tilt ?? 0;
  const earR = o.worryEars ? earFold(o.foldDrop ?? 0, true, dy) : earUp([650, 300 + dy], o.earR ?? 14, o.bend ?? 0);
  const arms = [[-1, o.armL ?? 'down'], [1, o.armR ?? 'down']];
  const isUp = () => false; // 손은 머리 윤곽 밖에 두고 팔은 머리 뒤로
  const back = arms.filter((a) => !isUp(a)), front = arms.filter(isUp);
  return `<g id="root" transform="translate(0 ${-(o.lift ?? 0)})">
${tail()}
${body(o.spread ?? 0, o.feet ?? true)}
${belly(o.spread ? 20 : 0, o.spread ? 1.25 : 1)}
<g transform="rotate(${tilt} 512 600)">${earR}${earFold(o.foldDrop ?? 0, false, dy)}
${back.map(([sd, ps]) => arm(sd, ps)).join('')}
${head(dy)}
${tuft(dy)}
${front.map(([sd, ps]) => arm(sd, ps)).join('')}
<g transform="translate(0 ${dy})">${face(o)}</g></g>
${o.extra ?? ''}
</g>`;
}

function asleep() {
  // 녹음: 바닥 웅덩이 + 감은 눈·볼·누운 귀. 아프거나 썩는 느낌 없이 평온하게.
  const pud = [];
  const N = 44;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const low = Math.sin(t) > 0;
    const wob = low ? 1 + 0.04 * Math.sin(t * 6) : 1; // 아래 가장자리만 둥근 굴곡
    pud.push([512 + Math.cos(t) * 300 * wob, 840 + Math.sin(t) * (low ? 120 : 150)]);
  }
  const ear = (pts, id) => shape(id + '_shape', limb(pts, [120, 114, 104]), C.fur) + shape(id + '_inner', limb(pts.map(([x, y]) => [x, y + 4]), [52, 50, 42]), C.pink, false);
  const z = open('z', 'M770 600 h64 l-64 64 h64 M866 530 h44 l-44 44 h44');
  return `<g id="root">${ear([[330, 760], [230, 800], [140, 850]], 'ear_L')}${ear([[694, 760], [794, 800], [884, 850]], 'ear_R')}${shape('puddle', pud, C.fur)}
${ell('blush', 400, 852, 36, 26, C.cheek, false)}${ell('blush', 624, 852, 36, 26, C.cheek, false)}
${open('eye', 'M382 812 Q422 842 462 812')}${open('eye', 'M562 812 Q602 842 642 812')}${ell('nose', 512, 840, 15, 10, C.line, false)}${z}</g>`;
}

export const STATES = {
  clear: () => standing({ lift: 12, earR: 0, eye: 'dot', mouth: 'smileW', armL: 'open', armR: 'open' }),
  calm: () => standing({ earR: 22, eye: 'dot', open: 0.72, mouth: 'smile' }),
  sleepy: () => standing({ headDy: 15, earR: 30, foldDrop: 20, eye: 'closed', mouth: 'yawn', armL: 'droop', armR: 'droop' }),
  tired: () => standing({ headDy: 40, earR: 62, foldDrop: 40, eye: 'lid', open: 0.28, droopOut: 8, mouth: 'flat', spread: 120, feet: false, armL: 'droop', armR: 'droop' }),
  asleep,
  focus: () => standing({ earR: 0, foldDrop: -40, eye: 'dot', brow: 'flat', mouth: 'line', armL: 'front', armR: 'front' }),
  praise: () => standing({ lift: 20, earR: -8, foldDrop: -20, eye: 'smile', mouth: 'open', armL: 'up', armR: 'up', extra: spark(300, 150, 36) + spark(830, 300, 24) }),
  ask: () => standing({ earR: 0, bend: 60, tilt: 4, eye: 'dot', mouth: 'o', armR: 'raise' }),
  worry: () => standing({ headDy: 10, worryEars: true, foldDrop: 50, eye: 'dot', open: 0.9, brow: true, mouth: 'frown', armL: 'hands', armR: 'hands' }),
};

const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">\n<g transform="translate(512 1004) scale(0.86) translate(-512 -1004)">\n${inner}\n</g>\n</svg>\n`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const here = path.dirname(new URL(import.meta.url).pathname);
  const svgDir = path.join(here, 'states');
  const pngDir = process.argv[2] ?? path.join(here, '../../../../phone/assets/mascot');
  fs.mkdirSync(svgDir, { recursive: true });
  for (const [name, fn] of Object.entries(STATES)) {
    const file = path.join(svgDir, `rabbit-${name}.svg`);
    fs.writeFileSync(file, svg(fn()));
    execFileSync('rsvg-convert', ['-w', '512', '-h', '512', '-o', path.join(pngDir, `rabbit-${name}.png`), file]);
  }
  // 앱 아이콘 후보: 탱탱, 두 귀와 어깨선까지 머리 크롭, 노란 바탕(Fable 제안)
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -150 1104 1104" width="1024" height="1024"><rect x="-40" y="-150" width="1104" height="1104" fill="#F7C948"/><g transform="translate(0 40)">${STATES.clear()}</g></svg>\n`;
  const iconSvg = path.join(svgDir, 'rabbit-icon.svg');
  fs.writeFileSync(iconSvg, icon);
  execFileSync('rsvg-convert', ['-w', '1024', '-h', '1024', '-o', path.join(here, '..', 'rabbit-icon-candidate.png'), iconSvg]);
  console.log('ok', Object.keys(STATES).join(' '));
}
