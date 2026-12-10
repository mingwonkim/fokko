// 미루 리그 규칙(1024 캔버스, 외곽 11px = 미루 리그와 같은 굵기, 평면 채색)으로 토끼 2안 SVG 생성
import fs from 'node:fs';
const LINE = '#49382F', FUR = '#FBF8F3', PINK = '#F6D6DA', CHEEK = '#F5B8BE', MOUTH = '#E8959E';
const SW = 11;
const st = `stroke="${LINE}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
const ell = (id, cx, cy, rx, ry, fill, rot = 0, stroke = true) =>
  `<ellipse id="${id}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}${stroke ? ' ' + st : ''}/>`;

// 귀: 바깥 타원 + 안쪽 분홍 (같은 회전)
const ear = (id, cx, cy, rx, ry, rot) =>
  `<g id="${id}">${ell(id + '_outer', cx, cy, rx, ry, FUR, rot)}${ell(id + '_inner', cx, cy + ry * 0.08, rx * 0.5, ry * 0.68, PINK, rot, false)}</g>`;

function rabbit({ ears, tail }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<g id="root">
${tail}
<g id="body">${ell('body_shape', 500, 700, 185, 190, FUR)}</g>
<g id="arm_L">${ell('arm_L_shape', 418, 660, 42, 80, FUR, 8)}</g>
<g id="arm_R">${ell('arm_R_shape', 582, 660, 42, 80, FUR, -8)}</g>
<g id="foot_L">${ell('foot_L_shape', 362, 840, 96, 84, FUR, -10)}${ell('foot_L_pad', 356, 846, 54, 50, PINK, -10, false)}</g>
<g id="foot_R">${ell('foot_R_shape', 638, 840, 96, 84, FUR, 10)}${ell('foot_R_pad', 644, 846, 54, 50, PINK, 10, false)}</g>
${ears}
<g id="head">${ell('head_shape', 500, 420, 225, 185, FUR)}
<g id="blush_L">${ell('blush_L_shape', 372, 480, 36, 23, CHEEK, 0, false)}</g>
<g id="blush_R">${ell('blush_R_shape', 628, 480, 36, 23, CHEEK, 0, false)}</g>
<g id="eye_L">${ell('eye_L_shape', 415, 420, 27, 32, LINE, 0, false)}<circle cx="406" cy="408" r="9" fill="#FFFFFF"/></g>
<g id="eye_R">${ell('eye_R_shape', 585, 420, 27, 32, LINE, 0, false)}<circle cx="576" cy="408" r="9" fill="#FFFFFF"/></g>
<g id="nose">${ell('nose_shape', 500, 452, 13, 9, LINE, 0, false)}</g>
<g id="mouth">${ell('mouth_shape', 500, 492, 15, 19, MOUTH)}</g>
</g>
</g>
</svg>
`;
}

// 원본(5차 5번 분홍 버전): 왼쪽 귀 세움, 오른쪽 귀 옆으로 처짐, 작은 꼬리
const original = rabbit({
  ears: ear('ear_L', 405, 190, 68, 135, -8) + ear('ear_R', 690, 300, 70, 125, 62),
  tail: `<g id="tail">${ell('tail_shape', 690, 790, 42, 40, PINK)}</g>`,
});
// (가) C-soft: 두 귀 V자로 세움, 큰 분홍 꼬리
const cSoft = rabbit({
  ears: ear('ear_L', 395, 185, 66, 140, -16) + ear('ear_R', 605, 185, 66, 140, 16),
  tail: `<g id="tail">${ell('tail_shape', 700, 770, 80, 78, PINK)}</g>`,
});
const out = process.argv[2];
fs.writeFileSync(`${out}/rabbit-vec-original.svg`, original);
fs.writeFileSync(`${out}/rabbit-vec-c-soft.svg`, cSoft);
console.log('ok');
