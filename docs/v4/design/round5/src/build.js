// 5차 홈 시안 A3(라이트): 낮 마당 기본 + 흰 빨랫줄 쪽지 + 흰 칸
const fs = require('fs'); const { yardSVG, OL } = require('./yard.js');
const Q = ['하루 길이는 모두 같다.', '차이는 폰을 엎어 둔 시간에서 난다.', '그 시간을 오늘 내가 가져간다.'].join('<br>');
const Q2 = ['멈춘 손이 하루를 지킨다.', '오늘 한 번 더 엎어 두자.'].join('<br>');
const ic = {
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  chart: '<rect x="4" y="12" width="4" height="8" rx="2"/><rect x="10" y="5" width="4" height="15" rx="2"/><rect x="16" y="9" width="4" height="11" rx="2"/>',
  book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A2.5 2.5 0 0 1 7.5 18H19"/>',
  hour: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  leaf: '<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19l8-8"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
};
const svg = (k, s = 22, c = 'currentColor', sw = 2.4) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`;
const tabs = () => `<div class="tab">${[['sun', '오늘'], ['lock', '잠금'], ['chart', '기록'], ['book', '도감']].map(([k, t], i) => `<div class="ti ${i ? '' : 'on'}">${svg(k, 22)}<span>${t}</span></div>`).join('')}</div>`;
const NAVY = '#1B2342', RED = '#A82E3B', INK = '#1B2342', SUBINK = '#5B6378';
const badge = (k, bg, fg) => `<div class="badge" style="background:${bg}">${svg(k, 20, fg, 2.4)}</div>`;
const bottom = () => `<div class="sheet5">
  <div class="cells">
    <div class="cell">${badge('hour', '#FCE8EA', RED)}<div><div class="cl">남은 시간</div><div class="cn">30<small>분</small></div></div></div>
    <div class="cell">${badge('leaf', '#E2F2EA', '#1F6B47')}<div><div class="cl">오늘 집중</div><div class="cn">40<small>분</small></div></div></div>
  </div>
  <div class="go"><span class="play"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 2.5l8 4.5-8 4.5z" fill="${RED}" stroke="${RED}" stroke-width="1.5" stroke-linejoin="round"/></svg></span>집중 시작 · 25분</div>
</div>${tabs()}`;
const hdr = (t) => { const c = t === 'night' ? '#F4F5FA' : INK; return `<div class="hdr" style="color:${c}"><span>12월 13일 일요일</span><span class="gearb">${svg('gear', 20, INK, 2.2)}</span></div>`; };
const note = () => `<svg class="line" width="390" height="60" viewBox="0 0 390 60"><path d="M-5 30 Q195 58 395 24" fill="none" stroke="${OL}" stroke-width="3"/></svg>
  <div class="note pop"><i class="pin pa"></i><i class="pin pb"></i><div class="ql">오늘의 한마디</div><div class="qt">${Q}</div></div>`;
const scenes = {
  day: { name: '낮 · 기본', sub: '라이트 모드 기본 화면. 밝은 낮 마당 + 흰 쪽지 + 흰 칸.', rab: 'rabbit-clear.png' },
  evening: { name: '저녁 (시간대 연출)', sub: '오후 6시 이후 하늘만 옅은 노을로. 칸·글자는 그대로 라이트.', rab: 'rabbit-dizzy.png' },
  night: { name: '밤 (짙은 하늘)', sub: '처음 안. 하늘 70%가 진남색이라 라이트 모드와 따로 놀아 뺌.', rab: 'rabbit-yawn.png' },
  nightlight: { name: '밤 (밝은 밤하늘)', sub: '밤 9시 이후 연보라 하늘에 달·별만. 칸·글자는 그대로 라이트.', rab: 'rabbit-yawn.png' },
};
const VERDICT = { evening: ['ok', 'Fable: 유지'], nightlight: ['ok', 'Fable: 유지'], night: ['no', 'Fable: 빼기'] };
const phone = (t) => `<div class="col"><div class="ttl">${scenes[t].name}${VERDICT[t] ? ` <em class="${VERDICT[t][0]}">${VERDICT[t][1]}</em>` : ''}</div><div class="sub">${scenes[t].sub}</div>
  <div class="phone">${yardSVG(t)}${hdr(t)}${note()}<div class="shadow"></div><img class="rab spring" src="${scenes[t].rab}">${bottom()}</div></div>`;
const toggle = (on) => `<div class="tg ${on ? 'tgon' : ''}"><i></i></div>`;
const bars = [50, 80, 35, 95, 60, 72, 40];
const sampler = `<div class="col"><div class="ttl">칸 견본 (라이트)</div><div class="sub">흰 바탕 반듯한 라운드 사각형, 살짝 두께, 큰 숫자, 둥근 아이콘. 남색은 글자, 빨강은 집중 포인트.</div>
<div class="samp">
  <div class="card"><div class="ch">이번 주 집중</div><div class="big">4<small>시간</small> 10<small>분</small></div>
    <div class="bars">${bars.map((h, i) => `<div class="bcol"><div class="b ${i == 6 ? 'today' : ''}" style="height:${h}%"></div><span>${'월화수목금토일'[i]}</span></div>`).join('')}</div></div>
  <div class="card rows">
    <div class="srow">${badge('bell', '#FFF1CC', '#8A5A00')}<span>말리는 카드 알림</span>${toggle(true)}</div>
    <div class="srow">${badge('moon', '#E6E9F7', NAVY)}<span>잠자기 전 잠금</span>${toggle(false)}</div>
    <div class="srow">${badge('lock', '#FCE8EA', RED)}<span>하루 한계</span><b>3시간 ›</b></div>
  </div>
  <div class="tiles">${[['rabbit-praise.png', '칭찬'], ['rabbit-focus.png', '집중 달리기'], ['rabbit-ask.png', '묻기']].map(([s, t]) => `<div class="tile"><img src="${s}"><span>${t}</span></div>`).join('')}</div>
  <div class="btns"><div class="b2nd">나중에</div><div class="b1st">잠그기</div></div>
</div></div>`;
const css = `
*{box-sizing:border-box}body{margin:0;background:#E9ECF3;font-family:-apple-system,"Apple SD Gothic Neo",sans-serif;color:${INK};word-break:keep-all}
.sheet{display:flex;gap:44px;padding:44px 48px;align-items:flex-start}.sheet.small{padding-top:0;zoom:.5}
.col{display:flex;flex-direction:column;gap:14px;width:390px}.ttl{font-size:28px;font-weight:800}.ttl em{font-style:normal;font-size:15px;color:#fff;border-radius:999px;padding:4px 12px;vertical-align:middle;margin-left:6px}.ttl em.ok{background:${NAVY}}.ttl em.no{background:#8A90A6}
.sub{font-size:16px;color:${SUBINK};line-height:1.45;min-height:46px}
.phone{position:relative;width:390px;height:844px;border-radius:44px;overflow:hidden;box-shadow:0 0 0 8px #fff,0 18px 40px rgba(27,35,66,.18);background:#F6F7FB}
.phone>svg:first-child{position:absolute;left:0;top:0}
.hdr{position:absolute;left:24px;right:20px;top:54px;display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:700;z-index:3}
.gearb{width:38px;height:38px;border-radius:50%;background:#fff;box-shadow:0 2px 0 #DDE1EC,0 4px 10px rgba(27,35,66,.12);display:flex;align-items:center;justify-content:center}
.rab{position:absolute;left:28px;top:262px;width:330px;z-index:2}
.shadow{position:absolute;left:88px;top:566px;width:230px;height:26px;border-radius:50%;background:#1B2A1A;opacity:.18;z-index:1}
.line{position:absolute;left:0;top:78px;z-index:3}
.note{position:absolute;left:20px;right:20px;top:100px;z-index:3;background:#fff;border:2px solid ${NAVY};border-radius:14px;box-shadow:0 3px 0 rgba(27,35,66,.2),0 6px 12px rgba(27,35,66,.08);padding:18px 20px 18px;transform:rotate(-1deg)}
.note .ql{font-size:13px;font-weight:800;color:${RED};margin-bottom:6px;letter-spacing:.02em}.note .qt{font-size:22px;line-height:32px;font-weight:800;letter-spacing:-.4px;color:${INK}}
.pin{position:absolute;top:-16px;width:12px;height:28px;border-radius:4px;background:${RED};border:2px solid ${NAVY}}.pin.pa{left:46px}.pin.pb{right:46px}
.sheet5{position:absolute;left:0;right:0;top:588px;bottom:0;background:#F6F7FB;border-radius:28px 28px 0 0;padding:16px 18px 0;z-index:4;box-shadow:0 -6px 18px rgba(27,35,66,.10)}
.cells{display:flex;gap:10px}
.cell{flex:1;height:66px;background:#fff;border:1.5px solid #E3E6EF;border-radius:20px;box-shadow:0 3px 0 #DDE1EC;display:flex;align-items:center;gap:10px;padding:0 12px}
.badge{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
.cl{font-size:13px;font-weight:700;color:${SUBINK}}.cn{font-size:28px;font-weight:900;line-height:30px;letter-spacing:-.6px;color:${INK}}.cn small{font-size:15px;font-weight:800;margin-left:1px}
.go{margin-top:12px;height:56px;border-radius:18px;background:${RED};box-shadow:0 4px 0 #7E1F2A;display:flex;align-items:center;justify-content:center;gap:10px;font-size:18px;font-weight:800;color:#fff}
.play{width:28px;height:28px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;padding-left:2px}
.tab{position:absolute;left:16px;right:16px;bottom:20px;height:62px;border-radius:31px;background:#fff;border:1.5px solid #E3E6EF;box-shadow:0 2px 0 #DDE1EC,0 8px 20px rgba(27,35,66,.08);display:flex;align-items:center;padding:0 6px;z-index:5}
.ti{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:12px;font-weight:800;color:${SUBINK}}
.ti.on{flex:1.25;flex-direction:row;gap:6px;height:44px;border-radius:22px;background:${NAVY};color:#fff;justify-content:center;font-size:14px}
.samp{display:flex;flex-direction:column;gap:16px;background:#F6F7FB;border-radius:32px;padding:20px 18px;box-shadow:0 0 0 8px #fff,0 18px 40px rgba(27,35,66,.18)}
.card{background:#fff;border:1.5px solid #E3E6EF;border-radius:22px;box-shadow:0 3px 0 #DDE1EC;padding:16px 18px}
.ch{font-size:13px;font-weight:800;color:${SUBINK}}.big{font-size:34px;font-weight:900;letter-spacing:-.8px}.big small{font-size:17px;font-weight:800;margin:0 2px}
.bars{display:flex;gap:8px;height:96px;align-items:flex-end;margin-top:8px}.bcol{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
.b{width:100%;background:#8592C6;border-radius:8px}.b.today{background:${RED}}.bcol span{font-size:11px;font-weight:700;color:${SUBINK}}
.rows{padding:6px 16px}.srow{display:flex;align-items:center;gap:12px;height:58px;font-size:16px;font-weight:700}.srow+.srow{border-top:1.5px solid #EEF0F5}.srow span{flex:1}.srow b{font-size:15px;color:${RED}}
.tg{width:52px;height:30px;border-radius:15px;background:#8E97B3;position:relative}.tg i{position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(27,35,66,.3)}.tgon{background:${RED}}.tgon i{left:25px}
.tiles{display:flex;gap:10px}.tile{flex:1;background:#fff;border:1.5px solid #E3E6EF;border-radius:20px;box-shadow:0 3px 0 #DDE1EC;display:flex;flex-direction:column;align-items:center;padding:8px 4px;font-size:12px;font-weight:800}.tile img{width:84px;height:84px}
.btns{display:flex;gap:10px}.btns div{flex:1;height:52px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800}
.b2nd{background:#fff;border:1.5px solid #E3E6EF;box-shadow:0 3px 0 #DDE1EC;color:${INK}}.b1st{background:${RED};box-shadow:0 4px 0 #7E1F2A;color:#fff}
@keyframes boing{0%{transform:translateY(40px) scale(.6,.6);opacity:0}35%{transform:translateY(-14px) scale(1.06,.94);opacity:1}55%{transform:translateY(4px) scale(.96,1.04)}72%{transform:translateY(-4px) scale(1.02,.98)}86%{transform:translateY(1px) scale(.99,1.01)}100%{transform:none}}
.spring{transform-origin:50% 100%;animation:boing .9s cubic-bezier(.2,.8,.3,1.2) both .2s}
@keyframes popn{0%{transform:translateY(-18px) rotate(-6deg);opacity:0}60%{transform:translateY(3px) rotate(1deg);opacity:1}100%{transform:rotate(-1deg)}}
.pop{animation:popn .6s cubic-bezier(.2,.9,.3,1.2) both .7s}
@keyframes up{from{transform:translateY(60px)}to{transform:none}}.sheet5{animation:up .6s cubic-bezier(.2,.9,.3,1.15) both}
`;
const html = `<!doctype html><meta charset=utf-8><style>${css}</style><div class="sheet">${phone('day')}${phone('evening')}${phone('nightlight')}${sampler}</div><div class="sheet small">${phone('night')}</div>`;
fs.writeFileSync(__dirname + '/sheet.html', html);
console.log('ok');
