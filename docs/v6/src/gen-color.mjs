// v6 남색판 '색 조금 더' 시안: node docs/v6/src/gen-color.mjs → docs/v6/color/*.png
// 구조는 앱 적용본(docs/v6/app/home·stats)과 같고 색만 다르다. 남색 + 보조색 2개, 넓은 면은 5~8% 틴트만.
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = join(here, 'color');
const out = join(here, '..', 'color');
mkdirSync(srcDir, { recursive: true });
mkdirSync(out, { recursive: true });
const R = (n) => `../../../../phone/assets/mascot/rabbit-${n}.png`;

const base = { bg: '#FBF8F3', tone: '#F4EFE7', line: '#E9E2D7', ink: '#2B2724', sub: '#6B625B', faint: '#A39A90', navy: '#1B2342', cream: '#FBF8F3', bar: '#DCD3C6' };
// 1안 루비·골드: 앱 아이콘 빨강을 작은 강조(미션 선·오늘 막대·숫자 단위), 골드는 연속·목표 표시. 넓은 면은 로즈 6%.
// 2안 세이지·머스터드: 세이지를 진행 선·목표, 머스터드를 연속·오늘 표시. 넓은 면은 세이지 6%·남색 5%.
const themes = {
  ruby: { name: '루비·골드', a: '#A82E3B', b: '#A07A2E', wash: '#F4ECE7', wash2: '#F4EFE7', aSoft: '#F3DEDB' },
  sage: { name: '세이지·머스터드', a: '#4C6A53', b: '#9A6F1E', wash: '#EDF0E8', wash2: '#F4EFE7', aSoft: '#DFE7DC' },
};

const ic = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  chart: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  book: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z"/><path d="M12 5.5V19"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  list: '<path d="M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.8 3.4-5.8 3.9-9.5 2.3 1.4 3.6 3.6 3.6 5.5 1-.7 1.7-1.9 1.9-3 1.9 1.7 3.6 4.4 3.6 7 0 3.4-2.6 6-6.5 6z"/>',
  check: '<path d="M6 12.5l4 4 8-9"/>',
};
const svg = (k, s = 22, w = 1.5) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`;

const css = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..600&family=Gowun+Batang:wght@400;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;overflow:hidden;font-family:Pretendard,sans-serif;color:${base.ink};background:${base.bg};position:relative;letter-spacing:-.2px}
.num{font-family:Fraunces,serif;font-variant-numeric:lining-nums tabular-nums;letter-spacing:-2px;font-weight:400}
.ser{font-family:'Gowun Batang',serif;letter-spacing:0}
.pad{padding:0 26px}
.cap{font-size:13px;color:${base.sub}}
.tab{position:absolute;left:0;right:0;bottom:0;height:84px;border-top:1px solid ${base.line};background:${base.bg};display:flex;padding:8px 12px 0}
.t{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;color:${base.faint}}.t.on{color:${base.navy};font-weight:600}
`;
const status = `<div style="height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 28px;font-size:15px;font-weight:600"><b>9:41</b><span style="font-size:10px">●●● ▮</span></div>`;
const tabs = (on) => `<nav class="tab">${[['home', '오늘'], ['lock', '잠금'], ['chart', '기록'], ['book', '도감']]
  .map(([k, t]) => `<div class="t${k === on ? ' on' : ''}">${svg(k, 23, 1.6)}<span>${t}</span></div>`).join('')}</nav>`;
const runLine = (r, c, rest = base.line) => `<div style="position:relative;height:3px"><div style="position:absolute;left:0;right:0;top:1px;height:1px;background:${rest}"></div><div style="position:absolute;left:0;width:${r * 100}%;height:3px;border-radius:2px;background:${c}"></div></div>`;

const home = (t) => `${status}<div class="pad">
<div style="display:flex;justify-content:space-between;align-items:center;height:48px"><span style="font-size:15px;color:${base.sub}">12월 17일 목요일</span><span style="color:${base.sub}">${svg('gear', 22)}</span></div>
<div style="margin:10px -10px 0;padding:18px 10px 0;border-radius:24px;background:${t.wash}">
 <div style="display:flex;align-items:flex-end;justify-content:space-between;padding:0 6px">
  <div style="padding-bottom:22px"><p class="cap">오늘 집중</p>
   <p style="margin-top:8px;display:flex;align-items:baseline;color:${base.navy}"><span class="num" style="font-size:72px;line-height:1">40</span><span class="ser" style="font-size:22px;margin-left:4px">분</span></p>
   <p class="cap" style="margin-top:10px">폰은 30분 더 쓸 수 있어요</p>
   <p style="margin-top:10px;display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:600;color:${t.b}">${svg('flame', 15, 1.6)}3일째 이어서</p></div>
  <img src="${R('clear')}" style="width:172px;margin-right:-12px">
 </div>
</div>
<div style="margin-top:16px">${runLine(0.28, t.a)}
 <div style="display:flex;justify-content:space-between;margin-top:8px"><span class="cap">집중 덕분에 조금 또렷해졌어.</span><span class="cap">미션 · 폰 <b style="color:${t.a};font-weight:600">2시간 30분</b>만큼</span></div></div>
<p class="cap" style="margin-top:30px">오늘의 한마디</p>
<p class="ser" style="margin-top:8px;font-size:19px;line-height:31px">현관문 손잡이를 잡는다.<br>오늘 저녁 이 문으로 돌아올 나는 할 일을<br>끝낸 사람이다.<br>연다.</p>
<div style="margin-top:30px;display:flex;align-items:center;gap:12px;height:60px;padding:0 16px;border-radius:14px;background:${t.wash2}">
 <span style="color:${base.sub}">${svg('pen', 17)}</span><span style="flex:1;font-size:17px;font-weight:600">영단어 Day 12 외우기</span><span class="cap" style="display:flex;gap:4px;align-items:center">${svg('list', 17)}목록</span></div>
<div style="margin-top:12px;height:64px;border-radius:16px;background:${base.navy};color:${base.cream};display:flex;align-items:center;justify-content:center;gap:10px;font-size:17px;font-weight:600">${svg('play', 16)}집중 시작 · 25분</div>
<p style="margin-top:22px;display:flex;gap:10px;align-items:center;font-size:15px;color:${base.ink}"><span style="color:${base.navy}">${svg('moon', 18)}</span>23:00부터 잠자기 잠금 · 공부 앱은 열려요</p>
</div>${tabs('home')}`;

const bars = [38, 62, 18, 44, 92, 70, 54];
const days = ['목', '금', '토', '일', '월', '화', '오늘'];
const dots = [1, 1, 0, 1, 0, 0, 0];
const stats = (t) => `${status}<div class="pad">
<p class="ser" style="font-size:27px;font-weight:700;margin-top:14px">기록</p>
<div style="margin-top:12px;display:flex;gap:22px;font-size:15px;border-bottom:1px solid ${base.line}">
 <span style="padding:11px 0;color:${base.sub}">화면 시간</span><span style="padding:11px 0;font-weight:600;border-bottom:2px solid ${base.navy};margin-bottom:-1px">집중</span></div>
<div style="margin-top:24px;display:flex;align-items:flex-end;justify-content:space-between">
 <div><p class="cap">이번 주 집중</p>
  <p style="margin-top:8px;display:flex;align-items:baseline;color:${base.navy}"><span class="num" style="font-size:56px;line-height:1">8</span><span class="ser" style="font-size:18px;margin:0 8px 0 3px">시간</span><span class="num" style="font-size:56px;line-height:1">30</span><span class="ser" style="font-size:18px;margin-left:3px">분</span></p>
  <p class="cap" style="margin-top:10px">지난주보다 <b style="color:${t.a};font-weight:600">1시간 10분</b> 더</p></div>
 <div style="width:118px;height:118px;border-radius:50%;background:${t.wash};display:flex;align-items:flex-end;justify-content:center;overflow:hidden;margin-right:-6px"><img src="${R('yawn')}" style="width:112px;margin-bottom:-6px"></div>
</div>
<div style="margin-top:26px;height:140px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 8px;border-bottom:1px solid ${base.line}">${bars.map((h, i) =>
  `<div style="width:14px;height:${h * 1.3}px;border-radius:7px 7px 0 0;background:${i === 6 ? t.a : base.bar};position:relative">${i === 4 ? `<div style="position:absolute;top:-12px;left:4px;width:6px;height:6px;border-radius:3px;background:${t.b}"></div>` : ''}</div>`).join('')}</div>
<div style="display:flex;justify-content:space-between;padding:0 8px;margin-top:8px">${days.map((d, i) => `<span style="width:14px;display:flex;justify-content:center;font-size:11px;white-space:nowrap;color:${i === 6 ? t.a : base.faint};font-weight:${i === 6 ? 600 : 400}">${d}</span>`).join('')}</div>
<div style="margin-top:22px;padding:18px 20px;border-radius:20px;background:${base.tone}">
 <div style="display:flex;justify-content:space-between;align-items:flex-end"><div><p class="cap">이번 주 집중 · 목표 횟수는 −/+ 로</p>
  <p style="margin-top:6px;color:${base.navy}"><span class="num" style="font-size:44px">3</span><span class="ser" style="font-size:16px;color:${base.sub}"> / 3회</span></p></div>
  <span style="font-size:13px;font-weight:600;color:${t.b}">목표 채움</span></div>
 <div style="position:relative;height:58px;margin-top:4px"><img src="${R('focus')}" style="position:absolute;right:-6px;bottom:4px;width:60px">
  <div style="position:absolute;left:0;right:0;bottom:6px">${runLine(1, t.b)}</div></div>
 <div style="margin-top:14px;display:flex;justify-content:space-between">${['월', '화', '수', '목', '금', '토', '일'].map((d, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div style="width:30px;height:30px;border-radius:50%;display:grid;place-items:center;${dots[i] ? `background:${base.navy};color:${base.cream}` : `border:1px solid ${base.line};color:transparent`}">${svg('check', 14, 2)}</div><span style="font-size:12px;color:${base.sub}">${d}</span></div>`).join('')}</div>
</div></div>${tabs('chart')}`;

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
for (const [key, t] of Object.entries(themes)) {
  for (const [scr, fn] of [['home', home], ['stats', stats]]) {
    const name = `${key}_${scr}`;
    const file = join(srcDir, `${name}.html`);
    writeFileSync(file, `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>${css}</style></head><body>${fn(t)}</body></html>`);
    execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=6000', '--force-device-scale-factor=2', '--window-size=390,844', `--screenshot=${join(out, name + '.png')}`, `file://${file}`], { stdio: 'ignore' });
    console.log(name);
  }
}
