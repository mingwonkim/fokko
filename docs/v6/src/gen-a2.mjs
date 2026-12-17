// v6 A2 시안 6장: node docs/v6/src/gen-a2.mjs → docs/v6/src/a2/*.html → docs/v6/screens-a2/*.png
// 두 안 공통: 크림 바탕 1 + 강조 1 + 보조(따뜻한 먹색) 1, 숫자 Fraunces, 한마디·제목 고운바탕.
// 빨강 안 시그니처 = '색이 차오르는 토끼'(흐린 토끼가 진행만큼 아래부터 제 색을 찾음).
// 남색 안 시그니처 = '밤 달리기'(집중 화면은 남색 밤, 토끼가 진행 선 위를 달려감).
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = join(here, 'a2');
const out = join(here, '..', 'screens-a2');
mkdirSync(srcDir, { recursive: true });
mkdirSync(out, { recursive: true });
const R = (n) => `../../../../phone/assets/mascot/rabbit-${n}.png`;
const QUOTE = '가만히 있으면 걱정만 자란다.<br>움직이는 순간 걱정은 작아진다.';

const themes = {
  red: { accent: '#A82E3B', soft: '#F2E2DF' },
  navy: { accent: '#1B2342', soft: '#E4E5EC' },
};
const base = { bg: '#FBF8F3', tone: '#F3EEE6', line: '#E7E0D5', ink: '#2B2724', sub: '#7A716A', faint: '#B3AAA0', cream: '#FBF8F3' };

const ic = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  chart: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  book: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="11" r="3"/><path d="M8 18c1-2 2.5-3 4-3s3 1 4 3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
};
const svg = (k, s = 22, w = 1.5) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`;

const css = (t) => `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..600&family=Gowun+Batang:wght@400;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;overflow:hidden;font-family:Pretendard,sans-serif;color:${base.ink};background:${base.bg};position:relative;letter-spacing:-.2px}
.num{font-family:Fraunces,serif;font-optical-sizing:auto;font-variant-numeric:lining-nums tabular-nums;letter-spacing:-1px}
.ser{font-family:'Gowun Batang',serif}
.sb{height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 28px;font-size:15px;font-weight:600}.sb span{font-size:10px;letter-spacing:1px}
.pad{padding:0 26px}
.top{display:flex;justify-content:space-between;align-items:center;height:52px}
.lab{font-size:13px;font-weight:500;color:${base.sub}}
.hr{height:1px;background:${base.line}}
.tab{position:absolute;left:0;right:0;bottom:0;height:84px;border-top:1px solid ${base.line};background:${base.bg};display:flex;padding:10px 12px 0}
.t{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:500;color:${base.faint}}.t.on{color:${t.accent}}
.cta{height:58px;border-radius:16px;background:${t.accent};color:${base.cream};font-size:17px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px;letter-spacing:-.1px}
.row{display:flex;align-items:center;justify-content:space-between;padding:17px 0;border-bottom:1px solid ${base.line};font-size:15px}
.row .k{color:${base.sub}}.row .v{font-weight:600}
.ghost{filter:grayscale(1) opacity(.34)}
`;
const status = (c = base.ink) => `<div class="sb" style="color:${c}"><b>9:41</b><span>●●● ▮</span></div>`;
const tabs = (on) => `<nav class="tab">${[['home', '오늘'], ['lock', '잠금'], ['chart', '기록'], ['book', '도감']]
  .map(([k, t]) => `<div class="t${k === on ? ' on' : ''}">${svg(k, 23, 1.6)}<span>${t}</span></div>`).join('')}</nav>`;
// 시그니처(빨강): 흐린 토끼 위에 같은 토끼를 아래에서 p만큼 잘라 겹침.
const fillRabbit = (name, w, p, extra = '') =>
  `<div style="position:relative;width:${w}px;height:${w}px;${extra}"><img src="${R(name)}" class="ghost" style="position:absolute;inset:0;width:100%"><img src="${R(name)}" style="position:absolute;inset:0;width:100%;-webkit-mask-image:linear-gradient(to top,#000 ${Math.max(p - 5, 0)}%,transparent ${p === 100 ? 100 : p + 5}%)"></div>`;

const home = (t, key) => `${status()}<div class="pad">
<div class="top"><span class="lab" style="font-size:14px">12월 17일 목요일</span><span style="color:${base.sub}">${svg('gear', 22)}</span></div>
<div style="margin-top:30px;display:flex;align-items:flex-end;justify-content:space-between">
 <div style="padding-bottom:22px"><p class="lab">오늘 집중</p><p class="num" style="font-size:76px;line-height:1;font-weight:400;margin-top:8px">40<span class="ser" style="font-size:24px;margin-left:4px;letter-spacing:0">분</span></p>${key === 'red' ? `<div style="margin-top:12px;display:flex;align-items:center;gap:2px">${[100, 100, 0].map((p) => fillRabbit('clear', 30, p)).join('')}<span style="margin-left:6px;font-size:12px;white-space:nowrap;color:${base.sub}">이번 주 3번 중 2번</span></div>` : `<p style="margin-top:12px;font-size:13px;color:${base.sub}">3일째 이어가는 중</p>`}</div>
 <img src="${R('clear')}" style="width:178px;margin-right:-14px">
</div>
${key === 'navy' ? `<div style="position:relative"><div class="hr"></div><div style="position:absolute;left:0;top:-1px;width:66%;height:3px;border-radius:2px;background:${t.accent}"></div><span style="position:absolute;right:0;top:8px;font-size:11px;color:${base.sub}">목표 60분</span></div>` : `<div class="hr"></div>`}
<p class="ser" style="margin-top:26px;font-size:19px;line-height:31px;color:${base.ink}">${QUOTE}</p>
<div style="margin-top:44px;display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-radius:16px;background:${base.tone}">
 <div><p class="lab" style="font-size:12px">지금 할 일</p><p style="font-size:16px;font-weight:600;margin-top:3px">영단어 Day 12 외우기</p></div><span style="color:${base.faint}">${svg('chev', 20)}</span></div>
<div class="cta" style="margin-top:14px">집중 시작<span style="opacity:.55">·</span><span class="num" style="font-size:19px;letter-spacing:0">25</span>분</div>
</div>${tabs('home')}`;

const focusRed = (t) => `${status()}<div class="pad" style="height:797px;display:flex;flex-direction:column">
<div class="top"><span class="lab" style="display:flex;gap:6px;align-items:center">${svg('lock', 15, 1.7)}앱 4개 잠금 중</span><span style="color:${base.sub}">${svg('sound', 22)}</span></div>
<div style="margin-top:44px;display:flex;justify-content:center">${fillRabbit('focus', 250, 38)}</div>
<p class="num" style="text-align:center;margin-top:18px;font-size:88px;line-height:1;font-weight:300;letter-spacing:-3px">15:30</p>
<p style="text-align:center;margin-top:14px;font-size:16px;font-weight:500;color:${base.sub}">영단어 Day 12 외우기</p>
<div style="margin-top:auto;margin-bottom:38px;display:flex;flex-direction:column;align-items:center;gap:18px">
 <div style="width:100%;height:54px;border-radius:16px;border:1px solid ${base.line};display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;font-weight:500">${svg('pen', 17)}딴생각 메모</div>
 <p style="font-size:14px;color:${base.faint}">취소 · 8초</p>
</div></div>`;

const focusNavy = (t) => {
  const p = 0.38, x0 = 26, x1 = 364, x = x0 + (x1 - x0) * p;
  return `<div style="position:absolute;inset:0;background:#232641"></div><div style="position:relative;color:${base.cream}">${status(base.cream)}<div class="pad">
<div class="top" style="opacity:.7"><span style="font-size:13px;display:flex;gap:6px;align-items:center">${svg('lock', 15, 1.7)}앱 4개 잠금 중</span>${svg('sound', 22)}</div>
<p style="margin-top:96px;text-align:center;font-size:13px;letter-spacing:2px;opacity:.6">집중하는 중</p>
<p class="num" style="text-align:center;margin-top:14px;font-size:96px;line-height:1;font-weight:300;letter-spacing:-3px">15:30</p>
<p style="text-align:center;margin-top:16px;font-size:16px;opacity:.8">영단어 Day 12 외우기</p></div>
<div style="position:absolute;top:440px;left:0;right:0;height:190px">
 <img src="${R('focus')}" style="position:absolute;left:${x - 88}px;bottom:0;width:176px">
 <div style="position:absolute;left:${x0}px;right:${390 - x1}px;bottom:10px;height:1px;background:rgba(251,248,243,.25)"></div>
 <div style="position:absolute;left:${x0}px;width:${x - x0}px;bottom:9px;height:3px;border-radius:2px;background:${base.cream}"></div>
 <span class="num" style="position:absolute;left:${x0}px;bottom:-16px;font-size:12px;opacity:.5;letter-spacing:0">0</span><span class="num" style="position:absolute;right:${390 - x1}px;bottom:-16px;font-size:12px;opacity:.5;letter-spacing:0">25분</span>
</div>
<div class="pad" style="position:absolute;top:690px;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:18px">
 <div style="width:100%;height:54px;border-radius:16px;border:1px solid rgba(251,248,243,.3);display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px">${svg('pen', 17)}딴생각 메모</div>
 <p style="font-size:14px;opacity:.5">취소 · 8초</p></div></div>`;
};

const bars = [38, 62, 18, 44, 92, 70, 54];
const days = ['목', '금', '토', '일', '월', '화', '오늘'];
const record = (t, key) => `${status()}<div class="pad">
<div class="top"><span class="ser" style="font-size:26px;font-weight:700">기록</span></div>
<div style="margin-top:6px;display:flex;gap:22px;font-size:15px;border-bottom:1px solid ${base.line}">
 <span style="padding:10px 0;color:${base.faint}">화면 시간</span><span style="padding:10px 0;font-weight:600;border-bottom:2px solid ${t.accent};margin-bottom:-1px">집중</span></div>
<div style="margin-top:26px;display:flex;align-items:flex-end;justify-content:space-between">
 <div><p class="lab">이번 주 집중</p><p class="num" style="font-size:58px;line-height:1;font-weight:400;margin-top:10px">8<span class="ser" style="font-size:20px;margin:0 8px 0 3px;letter-spacing:0">시간</span>30<span class="ser" style="font-size:20px;margin-left:3px;letter-spacing:0">분</span></p>
 <p style="margin-top:10px;font-size:13px;color:${base.sub}">지난주보다 <span style="color:${t.accent};font-weight:600">1시간 10분</span> 더</p></div>
 <img src="${R('yawn')}" style="width:104px;margin-right:-10px;margin-bottom:-4px">
</div>
<div style="margin-top:30px;height:132px;display:flex;align-items:flex-end;justify-content:space-between;border-bottom:1px solid ${base.line}">${bars.map((h, i) =>
  `<div style="width:14px;height:${h * 1.25}px;border-radius:7px 7px 0 0;background:${i === 6 ? t.accent : base.line}"></div>`).join('')}</div>
<div style="display:flex;justify-content:space-between;margin-top:8px">${days.map((d, i) => `<span style="width:14px;display:flex;justify-content:center;font-size:11px;white-space:nowrap;color:${i === 6 ? base.ink : base.faint};font-weight:${i === 6 ? 600 : 400}">${d}</span>`).join('')}</div>
<div style="margin-top:14px">
 <div class="row"><span class="k">하루 평균</span><span class="v">1시간 13분</span></div>
 <div class="row" style="border:0"><span class="k">이번 주 목표 3번</span><span class="v">2번</span></div>
</div>
${key === 'red'
    ? `<div style="display:flex;gap:10px;margin-top:2px">${[100, 100, 0].map((p) => fillRabbit('clear', 64, p)).join('')}</div>`
    : `<div style="position:relative;height:66px;margin-top:4px"><div style="position:absolute;left:0;right:0;bottom:8px;height:1px;background:${base.line}"></div><div style="position:absolute;left:0;width:66%;bottom:7px;height:3px;border-radius:2px;background:${t.accent}"></div>${[33.3, 66.6, 100].map((q) => `<div style="position:absolute;left:calc(${q}% - 1px);bottom:4px;width:1px;height:9px;background:${base.faint}"></div>`).join('')}<img src="${R('focus')}" style="position:absolute;left:calc(66.6% - 40px);bottom:6px;width:76px"></div>`}
</div>${tabs('chart')}`;

const pages = {};
for (const [key, t] of Object.entries(themes)) {
  pages[`${key}_1_home`] = home(t, key);
  pages[`${key}_2_focus`] = key === 'red' ? focusRed(t) : focusNavy(t);
  pages[`${key}_3_record`] = record(t, key);
}
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
for (const [name, body] of Object.entries(pages)) {
  const t = themes[name.split('_')[0]];
  const file = join(srcDir, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>${css(t)}</style></head><body>${body}</body></html>`);
  execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=6000', '--force-device-scale-factor=2', '--window-size=390,844', `--screenshot=${join(out, name + '.png')}`, `file://${file}`], { stdio: 'ignore' });
  console.log(name);
}
