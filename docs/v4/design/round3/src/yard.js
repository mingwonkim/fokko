// 미루 그림체 마당: 굵은 짙은 갈색 외곽선, 납작한 색, 적은 색 수. 시간대별 팔레트만 바뀐다.
const OL = '#4A3226';
const PAL = {
  day:     { sky: '#BFD9EE', far: '#9DBE95', grass: '#8DB37E', grass2: '#7AA26C', tree: '#6E9A62', trunk: '#9A6B4A', fence: '#E9D3B0', hole: '#5B3A2A', mound: '#B8875F', sun: '#FFE7A6', star: false },
  evening: { sky: '#F2B9A0', far: '#B29A8C', grass: '#93A777', grass2: '#7F9467', tree: '#7B8F5F', trunk: '#8E5E43', fence: '#E6C5A2', hole: '#4E3124', mound: '#A9764F', sun: '#FFD18C', star: false },
  night:   { sky: '#1B2342', far: '#2C3A5C', grass: '#3E5A55', grass2: '#344C49', tree: '#34504A', trunk: '#5E4436', fence: '#8C7B76', hole: '#141A2E', mound: '#5E4436', sun: '#F4E7C2', star: true },
};
function yardSVG(t, w = 390, h = 500) {
  const p = PAL[t];
  const stars = p.star ? [[40,40],[95,90],[150,30],[260,55],[330,110],[300,25],[205,95],[60,130]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.8:2.6}" fill="#F4E7C2"/>`).join('') : '';
  const sun = t === 'night'
    ? `<circle cx="318" cy="72" r="26" fill="${p.sun}" stroke="${OL}" stroke-width="3"/><circle cx="330" cy="64" r="22" fill="${p.sky}"/>`
    : `<circle cx="${t==='day'?318:300}" cy="${t==='day'?70:150}" r="30" fill="${p.sun}" stroke="${OL}" stroke-width="3"/>`;
  const pickets = Array.from({length:5},(_,i)=>{const x=290+i*22;return `<path d="M${x} 300 v-36 l8 -9 l8 9 v36 z" fill="${p.fence}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>`}).join('');
  const lamp = t === 'night' ? `<circle cx="96" cy="292" r="7" fill="#F4E7C2" opacity=".9"/>` : '';
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${w}" height="${h}" fill="${p.sky}"/>${stars}${sun}
  <path d="M0 250 Q90 200 180 238 T390 222 V${h} H0Z" fill="${p.far}" stroke="${OL}" stroke-width="3"/>
  <path d="M0 300 Q120 268 230 296 T390 288 V${h} H0Z" fill="${p.grass}" stroke="${OL}" stroke-width="3"/>
  <!-- 나무 -->
  <path d="M70 300 v-58" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M70 300 v-58" stroke="${p.trunk}" stroke-width="8" stroke-linecap="round"/>
  <circle cx="70" cy="210" r="44" fill="${p.tree}" stroke="${OL}" stroke-width="3"/><circle cx="40" cy="236" r="26" fill="${p.tree}" stroke="${OL}" stroke-width="3"/><circle cx="102" cy="234" r="24" fill="${p.tree}" stroke="${OL}" stroke-width="3"/>
  ${lamp}
  <!-- 울타리 -->
  <path d="M284 274 H396 M284 292 H396" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M284 274 H396 M284 292 H396" stroke="${p.fence}" stroke-width="4" stroke-linecap="round"/>
  ${pickets}
  <!-- 토끼굴 + 빨간 깃발(아이콘 빨강) -->
  <path d="M292 406 Q328 366 370 406 Z" fill="${p.mound}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="331" cy="404" rx="24" ry="11" fill="${p.hole}" stroke="${OL}" stroke-width="3"/>
  <path d="M296 396 v-34" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M296 396 v-34" stroke="${p.trunk}" stroke-width="3" stroke-linecap="round"/>
  <path d="M276 350 L310 340 Q318 346 312 354 Z" fill="#E8955A" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M310 340 l6 -8 M312 343 l9 -3" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="170" cy="430" rx="112" ry="26" fill="${t==='night'?'#5B8A6A':p.grass2}" opacity="${t==='night'?.55:.7}"/>
  <!-- 풀포기 -->
  ${[[30,372],[262,452],[360,450],[220,330]].map(([x,y])=>`<path d="M${x} ${y} l6 -14 l6 14 l6 -10 l4 10" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
  <path d="M0 470 Q195 452 390 470 V${h} H0Z" fill="${p.grass2}"/>
</svg>`;
}
if (typeof module !== 'undefined') module.exports = { yardSVG };
