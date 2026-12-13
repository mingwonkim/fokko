// 미루 그림체 마당(5차·라이트): 토끼가 화면 폭 대부분을 차지하므로 배경 소품은 가장자리로 줄였다.
const OL = '#4A3226';
const PAL = {
  day:     { sky: '#BFD9EE', far: '#9DBE95', grass: '#8DB37E', grass2: '#7AA26C', tree: '#6E9A62', trunk: '#9A6B4A', fence: '#FFFFFF', sun: '#FFE7A6', night: false },
  evening: { sky: '#FAD4C8', far: '#A9BE8F', grass: '#93A777', grass2: '#7F9467', tree: '#7B8F5F', trunk: '#8E5E43', fence: '#FFF4EE', sun: '#FFD18C', night: false },
  nightlight: { sky: '#C9D2F0', far: '#9FB5A8', grass: '#86AD86', grass2: '#739B76', tree: '#6A9670', trunk: '#8E6A52', fence: '#FFFFFF', sun: '#FFF3C4', night: true, light: true },
  night:   { sky: '#1B2342', far: '#2C3A5C', grass: '#3E5A55', grass2: '#344C49', tree: '#34504A', trunk: '#5E4436', fence: '#8C7B76', sun: '#F4E7C2', night: true },
};
// opts.branch: 나무 가지를 오른쪽으로 길게 뻗음(쪽지 안), opts.posts: 팻말 기둥(팻말 안)
function yardSVG(t, opts = {}, w = 390, h = 620) {
  const p = PAL[t];
  const stars = p.night ? [[30,120],[250,84],[352,96],[368,168],[22,200],[300,60],[210,62],[130,96]].map(([x,y],i)=>p.light?`<circle cx="${x}" cy="${y}" r="${i%3?2.6:3.4}" fill="#FFF3C4" stroke="${OL}" stroke-width="1.5"/>`:`<circle cx="${x}" cy="${y}" r="${i%3?1.8:2.6}" fill="#F4E7C2"/>`).join('') : '';
  const moon = p.night
    ? `<circle cx="262" cy="66" r="17" fill="${p.sun}" stroke="${OL}" stroke-width="3"/><circle cx="271" cy="60" r="14" fill="${p.sky}"/>`
    : `<circle cx="262" cy="66" r="18" fill="${p.sun}" stroke="${OL}" stroke-width="3"/>`;
  const pickets = Array.from({length:3},(_,i)=>{const x=332+i*22;return `<path d="M${x} 492 v-34 l8 -9 l8 9 v34 z" fill="${p.fence}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`}).join('');
  const tufts = [[18,560],[354,566]].map(([x,y])=>`<path d="M${x} ${y} l6 -14 l6 14 l6 -10 l4 10" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const flower = (x,y)=>`<circle cx="${x}" cy="${y}" r="5" fill="#F7B0B5" stroke="${OL}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="1.6" fill="${OL}"/>`;
  const branch = opts.branch ? `<path d="M40 300 Q150 250 300 236" stroke="${OL}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M40 300 Q150 250 300 236" stroke="${p.trunk}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="296" cy="226" r="16" fill="${p.tree}" stroke="${OL}" stroke-width="3"/><circle cx="214" cy="244" r="12" fill="${p.tree}" stroke="${OL}" stroke-width="3"/>` : '';
  const posts = opts.posts ? [70, 320].map(x=>`<path d="M${x} 505 V250" stroke="${OL}" stroke-width="18"/><path d="M${x} 505 V250" stroke="#8A5A3A" stroke-width="12"/>`).join('') : '';
  const postTufts = opts.posts ? [70, 320].map(x=>`<path d="M${x-14} 508 l6 -12 l6 12 l6 -9 l5 9" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('') : '';
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${w}" height="${h}" fill="${p.sky}"/>${stars}${moon}
  <path d="M0 440 Q100 396 200 428 T390 414 V${h} H0Z" fill="${p.far}" stroke="${OL}" stroke-width="3"/>
  <path d="M-20 330 v150" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M-20 330 v150" stroke="${p.trunk}" stroke-width="9"/>
  <circle cx="10" cy="300" r="56" fill="${p.tree}" stroke="${OL}" stroke-width="3"/><circle cx="50" cy="350" r="30" fill="${p.tree}" stroke="${OL}" stroke-width="3"/>
  ${branch}
  <path d="M0 492 Q120 468 230 488 T390 482 V${h} H0Z" fill="${p.grass}" stroke="${OL}" stroke-width="3"/>
  <path d="M326 470 H396 M326 486 H396" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M326 470 H396 M326 486 H396" stroke="${p.fence}" stroke-width="4" stroke-linecap="round"/>${pickets}
  <ellipse cx="196" cy="584" rx="128" ry="22" fill="${p.night?'#5B8A6A':p.grass2}" opacity="${p.night?.5:.7}"/>
  ${posts}${tufts}${postTufts}${flower(330,540)}${flower(60,530)}
</svg>`;
}
module.exports = { yardSVG, PAL, OL };
