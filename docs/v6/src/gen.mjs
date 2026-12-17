// v6 시안 6장 생성: node docs/v6/src/gen.mjs → docs/v6/src/*.html → docs/v6/screens/*.png
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'screens');
const R = (n) => `../../../phone/assets/mascot/rabbit-${n}.png`;
const QUOTE = '가만히 있으면 걱정만 자란다.<br>움직이는 순간 걱정은 작아진다.';

const ic = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  chart: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  book: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="11" r="3"/><path d="M8 18c1-2 2.5-3 4-3s3 1 4 3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M6 12.5l4 4 8-9"/>',
};
const svg = (k, s = 24, w = 1.9) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`;

const status = `<div class="sb"><b>9:41</b><span>●●● ▮</span></div>`;
const tabs = (on) => `<nav class="tab">${[
  ['home', '오늘'], ['lock', '잠금'], ['chart', '기록'], ['book', '도감'],
].map(([k, t]) => `<div class="t${k === on ? ' on' : ''}">${svg(k, 24, 1.9)}<span>${t}</span></div>`).join('')}</nav>`;
const bars = [38, 62, 18, 44, 92, 70, 54];
const days = ['목', '금', '토', '일', '월', '화', '오늘'];

// ───────── A: 깔끔한 요즘 앱 ─────────
const cssA = `
@import url(https://hangeul.pstatic.net/hangeul_static/css/nanum-square-round.css);
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;overflow:hidden;font-family:Pretendard,sans-serif;color:#2E3850;background:#fff;position:relative;letter-spacing:-.2px}
.sb{height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 28px;font-size:15px}.sb span{font-size:10px;letter-spacing:1px}
.pad{padding:0 24px}
.top{display:flex;justify-content:space-between;align-items:center;height:52px}
.top .d{font-size:15px;font-weight:600;color:#6B7389}
.ibtn{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:#6B7389}
.label{font-size:13px;font-weight:600;color:#8A92A6;margin-bottom:8px}
.tab{position:absolute;left:0;right:0;bottom:0;height:84px;border-top:1px solid #F0F1F5;background:#fff;display:flex;padding:8px 12px 0}
.t{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:600;color:#A6ACBC}.t.on{color:#2E3850}
.cta{height:60px;border-radius:18px;background:#D9707E;color:#fff;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px}
.row{display:flex;align-items:center;justify-content:space-between;padding:18px 0;border-bottom:1px solid #F1F2F6;font-size:16px}
.row .k{color:#6B7389}.row .v{font-weight:700}
.big{font-size:44px;font-weight:800;letter-spacing:-1.5px;line-height:1.1}
.big small{font-size:24px;font-weight:700;letter-spacing:-.5px;margin-left:2px}
`;
const homeA = `${status}<div class="pad">
<div class="top"><span class="d">12월 17일 목요일</span><span class="ibtn">${svg('gear', 22)}</span></div>
<div style="margin-top:20px;display:flex;align-items:flex-end;justify-content:space-between">
 <div style="padding-bottom:18px"><p class="label">오늘 집중</p><p class="big" style="font-size:56px">40<small style="font-size:28px">분</small></p><p style="margin-top:8px;font-size:14px;font-weight:600;color:#8A92A6">3일째 이어서 하는 중</p></div>
 <img src="${R('clear')}" style="width:176px;margin-right:-12px"></div>
<div style="height:1px;background:#F0F1F5;margin-top:4px"></div>
<p style="margin-top:24px;font-size:13px;font-weight:600;color:#8A92A6">오늘의 한마디</p>
<p style="margin-top:6px;font-size:18px;line-height:28px;font-weight:600;color:#3B4660">${QUOTE}</p>
<div style="margin-top:36px;display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-radius:16px;background:#F5F6FA">
 <div><p style="font-size:12px;font-weight:600;color:#8A92A6">지금 할 일</p><p style="font-size:16px;font-weight:600;margin-top:2px">영단어 Day 12 외우기</p></div><span style="color:#A6ACBC">${svg('chev', 20)}</span></div>
<div class="cta" style="margin-top:16px">${svg('play', 18)}집중 시작 · 25분</div>
</div>${tabs('home')}`;

const focusA = `${status}<div class="pad" style="height:797px;display:flex;flex-direction:column">
<div class="top"><span class="d" style="display:flex;gap:6px;align-items:center">${svg('lock', 16, 2)}앱 4개 잠금 중</span><span class="ibtn">${svg('sound', 22)}</span></div>
<div style="margin-top:120px;text-align:center">
 <div style="display:inline-flex;align-items:center;gap:8px;padding:0;font-size:15px;font-weight:600;color:#9A3B50;flex-direction:column"><img src="${R('focus')}" style="width:84px">집중하는 중</div>
 <p style="margin-top:28px;font-size:92px;font-weight:700;letter-spacing:-4px;line-height:1;font-variant-numeric:tabular-nums">24:57</p>
 <p style="margin-top:14px;font-size:18px;font-weight:600;color:#525B72">영단어 Day 12 외우기</p>
 <div style="margin:36px auto 0;width:280px;height:10px;border-radius:5px;background:#F0F1F5"><div style="width:6%;height:10px;border-radius:5px;background:#D9707E"></div></div>
 <p style="margin-top:10px;font-size:13px;color:#8A92A6">25분 중 1분 지남</p>
</div>
<div style="margin-top:auto;margin-bottom:40px">
 <div style="height:56px;border-radius:16px;background:#F5F6FA;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:600">${svg('pen', 18)}딴생각 메모</div>
 <p style="text-align:center;margin-top:18px;font-size:15px;color:#8A92A6">취소 · 8초</p>
</div></div>`;

const recA = `${status}<div class="pad">
<div class="top"><span style="font-size:26px;font-weight:800">기록</span><img src="${R('praise')}" style="width:44px"></div>
<div style="margin-top:12px;display:flex;background:#F3F4F8;border-radius:12px;padding:4px;font-size:14px;font-weight:600">
 <div style="flex:1;text-align:center;padding:8px;color:#8A92A6">화면 시간</div><div style="flex:1;text-align:center;padding:8px;background:#fff;border-radius:9px;box-shadow:0 1px 3px #0000000f">집중</div></div>
<p class="label" style="margin-top:28px">이번 주 집중</p>
<p class="big">8<small>시간</small> 30<small>분</small></p>
<p style="margin-top:8px;font-size:14px;font-weight:600;color:#9A3B50">지난주보다 1시간 10분 더</p>
<div style="margin-top:32px;height:150px;display:flex;align-items:flex-end;gap:14px">${bars.map((h, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px"><div style="width:100%;height:${h * 1.2}px;border-radius:8px;background:${i === 6 ? '#D9707E' : '#E9EBF1'}"></div><span style="font-size:12px;font-weight:600;color:${i === 6 ? '#2E3850' : '#A6ACBC'}">${days[i]}</span></div>`).join('')}</div>
<div style="margin-top:20px">
 <div class="row"><span class="k">하루 평균</span><span class="v">1시간 13분</span></div>
 <div class="row"><span class="k">가장 오래 집중한 날</span><span class="v">월 · 1시간 50분</span></div>
 <div class="row"><span class="k">이번 주 목표</span><span class="v">3번 중 <span style="color:#D9707E">2번</span></span></div>
</div></div>${tabs('chart')}`;

// ───────── B: 말랑한 캐릭터 앱 ─────────
const cssB = `
@import url(https://hangeul.pstatic.net/hangeul_static/css/nanum-square-round.css);
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;overflow:hidden;font-family:NanumSquareRound,Pretendard,sans-serif;color:#33405A;background:#F7F5FB;position:relative}
.eb{font-family:NanumSquareRoundEB,Pretendard,sans-serif}.b{font-family:NanumSquareRoundB,Pretendard,sans-serif}
.sb{height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 28px;font-size:15px;font-family:Pretendard}.sb span{font-size:10px;letter-spacing:1px}
.pad{padding:0 20px}
.chip{display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:99px;background:#fff;box-shadow:0 3px 0 #E4E0EF;font-size:15px}
.btn{height:64px;border-radius:24px;background:#EE8E9C;box-shadow:0 5px 0 #C9667A;color:#fff;font-size:20px;display:flex;align-items:center;justify-content:center;gap:10px}
.card{background:#fff;border-radius:26px;box-shadow:0 4px 0 #E6E2F0;padding:18px 20px}
.tab{position:absolute;left:16px;right:16px;bottom:24px;height:70px;border-radius:28px;background:#fff;box-shadow:0 4px 0 #E4E0EF;display:flex;padding:8px}
.t{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;color:#9BA0B8;border-radius:20px;font-family:NanumSquareRoundB}.t.on{background:#FDE7EB;color:#B24A60}
`;
const homeB = `${status}
<div style="margin:4px 12px 0;height:392px;border-radius:36px;background:#FDE7EB;position:relative">
 <div style="display:flex;justify-content:space-between;align-items:center;padding:18px 20px 0"><span class="b" style="font-size:15px;color:#9A4A5C">12월 17일 목요일</span><span style="width:42px;height:42px;border-radius:50%;background:#fff;display:grid;place-items:center;color:#9A4A5C">${svg('gear', 22, 2.2)}</span></div>
 <div style="margin:14px 20px 0;padding:14px 18px;border-radius:22px;background:#fff;font-size:16px;line-height:25px;color:#33405A" class="b">${QUOTE}</div>
 <div style="position:absolute;left:24px;top:116px;width:14px;height:14px;background:#fff;transform:rotate(45deg)"></div>
 <img src="${R('clear')}" style="position:absolute;left:50%;transform:translateX(-50%);bottom:-6px;width:250px">
</div>
<div class="pad" style="margin-top:24px;display:flex;gap:10px">
 <span class="chip eb" style="color:#B24A60">3일 연속</span><span class="chip b">오늘 <span class="eb">40분</span></span>
</div>
<div class="pad" style="margin-top:18px"><div class="card" style="display:flex;justify-content:space-between;align-items:center"><div><p class="b" style="font-size:13px;color:#8C8FA6">지금 할 일</p><p class="eb" style="font-size:18px;margin-top:4px">영단어 Day 12 외우기</p></div><span style="color:#B7B4C8">${svg('chev', 22, 2.4)}</span></div></div>
<div class="pad" style="margin-top:22px"><div class="btn eb">${svg('play', 20)}집중 시작 · 25분</div></div>
${tabs('home')}`;

const C = 2 * Math.PI * 118;
const focusB = `${status}<div style="position:absolute;inset:0;background:#E9F0FB"></div>
<div style="position:relative">
<div class="pad" style="display:flex;justify-content:space-between;margin-top:8px"><span class="b" style="font-size:14px;display:flex;gap:6px;align-items:center;color:#4E6A92">${svg('lock', 16, 2.2)}앱 4개 잠금</span><span class="chip" style="padding:10px">${svg('sound', 20, 2.2)}</span></div>
<div style="margin:52px auto 0;width:268px;height:268px;position:relative">
 <svg width="268" height="268" style="position:absolute;inset:0;transform:rotate(-90deg)"><circle cx="134" cy="134" r="118" fill="#fff" stroke="#D3E0F4" stroke-width="18"/><circle cx="134" cy="134" r="118" fill="none" stroke="#7FA6DA" stroke-width="18" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * 0.93}"/></svg>
 <img src="${R('focus')}" style="position:absolute;left:40px;top:34px;width:196px">
</div>
<p class="eb" style="text-align:center;margin-top:28px;font-size:68px;letter-spacing:-1px;color:#2F4A72">24:57</p>
<div style="text-align:center;margin-top:10px"><span class="eb" style="font-size:18px">영단어 Day 12 외우기</span></div>

<div class="pad" style="position:absolute;top:690px;left:0;right:0;display:flex;gap:12px">
 <div class="btn eb" style="flex:1;background:#fff;color:#33405A;box-shadow:0 5px 0 #CDD9EC;font-size:17px">${svg('pen', 20, 2.2)}딴생각 메모</div>
 <div class="btn b" style="width:110px;background:#fff;color:#7A8199;box-shadow:0 5px 0 #CDD9EC;font-size:15px">취소 8초</div>
</div></div>`;

const dots = ['월', '화', '수', '목', '금', '토', '일'];
const done = [1, 1, 0, 1, 1, 0, 0];
const recB = `${status}<div class="pad">
<p class="eb" style="font-size:28px;margin-top:10px">기록</p>
<div style="margin-top:14px;border-radius:32px;background:#E3F4EA;padding:20px 20px 22px;display:flex;align-items:center;gap:6px">
 <div style="flex:1"><p class="b" style="font-size:14px;color:#2C6B47">이번 주 집중</p><p class="eb" style="font-size:34px;margin-top:6px;color:#1F5137;letter-spacing:-1px;white-space:nowrap">8시간 30분</p><span class="b" style="display:block;margin-top:10px;font-size:14px;color:#2C6B47">지난주보다 +1시간 10분</span></div>
 <img src="${R('praise')}" style="width:118px">
</div>
<div class="card" style="margin-top:18px">
 <p class="eb" style="font-size:16px">요일별</p>
 <div style="margin-top:16px;height:128px;display:flex;align-items:flex-end;gap:12px">${bars.map((h, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px"><div style="width:100%;height:${h}px;border-radius:12px;background:${i === 6 ? '#EE8E9C' : '#F5D3DA'}"></div><span class="b" style="font-size:12px;color:${i === 6 ? '#B24A60' : '#9BA0B8'}">${days[i]}</span></div>`).join('')}</div>
</div>
<div class="card" style="margin-top:18px">
 <div style="display:flex;justify-content:space-between"><p class="eb" style="font-size:16px">이번 주 목표</p><p class="eb" style="font-size:16px;color:#B24A60">2 / 3번</p></div>
 <div style="margin-top:14px;display:flex;justify-content:space-between">${dots.map((d, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div style="width:36px;height:36px;border-radius:50%;display:grid;place-items:center;${done[i] ? 'background:#EE8E9C;color:#fff;box-shadow:0 3px 0 #C9667A' : 'background:#F1EFF6;color:#F1EFF6'}">${svg('check', 18, 3)}</div><span class="b" style="font-size:12px;color:#9BA0B8">${d}</span></div>`).join('')}</div>
</div></div>${tabs('chart')}`;

const pages = { a1_home: [cssA, homeA], a2_focus: [cssA, focusA], a3_record: [cssA, recA], b1_home: [cssB, homeB], b2_focus: [cssB, focusB], b3_record: [cssB, recB] };
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
for (const [name, [css, body]] of Object.entries(pages)) {
  const file = join(here, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
  execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=4000', '--force-device-scale-factor=2', '--window-size=390,844', `--screenshot=${join(out, name + '.png')}`, `file://${file}`], { stdio: 'ignore' });
  console.log(name);
}
