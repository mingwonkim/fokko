// 4차 홈 시안: A 마당 + 토끼 더 크게 + 귀여운 칸 + 오늘의 한마디 3안(팻말·쪽지·넘기는 말풍선)
const fs = require('fs'); const { yardSVG, OL } = require('./yard.js');
const PICK = process.env.PICK || ''; // Fable이 고른 안 번호(1~3) — 뱃지 표시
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
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
};
const svg = (k, s = 22, c = 'currentColor', sw = 2.4) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`;
const tabs = () => `<div class="tab">${[['sun', '오늘'], ['lock', '잠금'], ['chart', '기록'], ['book', '도감']].map(([k, t], i) => `<div class="ti ${i ? '' : 'on'}">${svg(k, 22)}<span>${t}</span></div>`).join('')}</div>`;
const badge = (k, bg) => `<div class="badge" style="background:${bg}">${svg(k, 20, OL, 2.4)}</div>`;
const bottom = () => `<div class="sheet4">
  <div class="cells">
    <div class="cell">${badge('hour', '#F7B0B5')}<div><div class="cl">남은 시간</div><div class="cn">30<small>분</small></div></div></div>
    <div class="cell">${badge('leaf', '#BFE0B4')}<div><div class="cl">오늘 집중</div><div class="cn">40<small>분</small></div></div></div>
  </div>
  <div class="go"><span class="play"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 2.5l8 4.5-8 4.5z" fill="#A82E3B" stroke="#A82E3B" stroke-width="1.5" stroke-linejoin="round"/></svg></span>집중 시작 · 25분</div>
</div>${tabs()}`;
const hdr = () => `<div class="hdr"><span>12월 13일 일요일</span><span class="gearb">${svg('gear', 20, '#F4F5FA', 2.2)}</span></div>`;
const rabbit = (src = 'rabbit-clear.png') => `<img class="rab spring" src="${src}">`;

const quotes = {
  1: { name: '① 나무 팻말', sub: '마당에 박힌 팻말에 한마디. 토끼가 팻말 앞에 선다.', yard: { posts: true },
    el: `<div class="board pop"><i class="nail l"></i><i class="nail r"></i><i class="nail l bt"></i><i class="nail r bt"></i><div class="ql wood">오늘의 한마디</div><div class="qt">${Q}</div></div>` },
  2: { name: '② 빨랫줄 쪽지', sub: '마당 빨랫줄에 집게로 걸린 종이 쪽지. 날마다 새 쪽지로 바뀜.', yard: {},
    el: `<svg class="line" width="390" height="60" viewBox="0 0 390 60"><path d="M-5 30 Q195 58 395 24" fill="none" stroke="${OL}" stroke-width="3"/></svg>
      <div class="note pop"><i class="pin pa"></i><i class="pin pb"></i><div class="ql paper">오늘의 한마디</div><div class="qt">${Q}</div></div>` },
  3: { name: '③ 넘기는 말풍선', sub: '토끼가 직접 말해 주는 말풍선. 옆으로 넘기면 다음 한마디.', yard: {},
    el: `<div class="deck pop"><div class="back b2"></div><div class="back b1"></div>
      <div class="bubble"><div class="slide s1"><div class="ql bub">오늘의 한마디</div><div class="qt">${Q}</div></div><div class="slide s2"><div class="ql bub">다음 한마디</div><div class="qt">${Q2}</div></div>
      <div class="dots"><i class="on"></i><i></i><i></i><span>넘겨 보기 ›</span></div></div></div>` },
};
const phone = (n) => `<div class="col"><div class="ttl">${quotes[n].name}${PICK == n ? ' <em>Fable 추천</em>' : ''}</div><div class="sub">${quotes[n].sub}</div>
  <div class="phone q${n}">${yardSVG('night', quotes[n].yard)}${hdr()}${quotes[n].el}<div class="shadow"></div>${rabbit()}${bottom()}</div></div>`;

const toggle = (on) => `<div class="tg ${on ? 'tgon' : ''}"><i></i></div>`;
const bars = [50, 80, 35, 95, 60, 72, 40];
const sampler = `<div class="col"><div class="ttl">칸 견본</div><div class="sub">다른 화면에 쓸 칸 모양. 굵은 갈색 테두리·아래 두께·큰 숫자·둥근 아이콘.</div>
<div class="samp">
  <div class="card"><div class="ch">이번 주 집중</div><div class="big">4<small>시간</small> 10<small>분</small></div>
    <div class="bars">${bars.map((h, i) => `<div class="bcol"><div class="b ${i == 6 ? 'today' : ''}" style="height:${h}%"></div><span>${'월화수목금토일'[i]}</span></div>`).join('')}</div></div>
  <div class="card rows">
    <div class="srow">${badge('bell', '#FFE7A6')}<span>말리는 카드 알림</span>${toggle(true)}</div>
    <div class="srow">${badge('moon', '#C9CDE0')}<span>잠자기 전 잠금</span>${toggle(false)}</div>
    <div class="srow">${badge('lock', '#F7B0B5')}<span>하루 한계</span><b>3시간 ›</b></div>
  </div>
  <div class="tiles">${[['rabbit-praise.png', '칭찬'], ['rabbit-focus.png', '집중 달리기'], ['rabbit-ask.png', '묻기']].map(([s, t]) => `<div class="tile"><img src="${s}"><span>${t}</span></div>`).join('')}</div>
  <div class="btns"><div class="b2nd">나중에</div><div class="b1st">잠그기</div></div>
</div></div>`;

const css = `
*{box-sizing:border-box}body{margin:0;background:#0C0F1A;font-family:-apple-system,"Apple SD Gothic Neo",sans-serif;color:#F4F5FA;word-break:keep-all}
.sheet{display:flex;gap:44px;padding:44px 48px;align-items:flex-start}
.col{display:flex;flex-direction:column;gap:14px;width:390px}.ttl{font-size:28px;font-weight:800}.ttl em{font-style:normal;font-size:15px;background:#A82E3B;border-radius:999px;padding:4px 12px;vertical-align:middle;margin-left:6px}
.sub{font-size:16px;color:#AEB4CC;line-height:1.45;min-height:46px}
.phone{position:relative;width:390px;height:844px;border-radius:44px;overflow:hidden;box-shadow:0 0 0 8px #232838;background:#141A2E}
.phone>svg:first-child{position:absolute;left:0;top:0}
.hdr{position:absolute;left:24px;right:20px;top:54px;display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;color:#F4F5FA;z-index:3}
.gearb{width:36px;height:36px;border-radius:50%;background:#2C3A5C;border:2.5px solid ${OL};display:flex;align-items:center;justify-content:center}
.rab{position:absolute;left:28px;top:262px;width:330px;z-index:2}
.shadow{position:absolute;left:88px;top:566px;width:230px;height:26px;border-radius:50%;background:#0E1A1A;opacity:.35;z-index:1}
.ql{font-size:12px;font-weight:800;letter-spacing:.04em;margin-bottom:6px}
.qt{font-size:21px;line-height:29px;font-weight:800;letter-spacing:-.4px}
.board{position:absolute;left:16px;right:16px;top:94px;z-index:3;background:#F3D9AC;border:3px solid ${OL};border-radius:16px;box-shadow:0 5px 0 ${OL};padding:16px 22px 18px;color:#3A2418;box-shadow:0 5px 0 ${OL},inset 0 -6px 0 #E2BF86}
.wood{color:#A82E3B;font-weight:800;font-size:13px}.nail{position:absolute;top:9px;width:7px;height:7px;border-radius:50%;background:#8A5A3A}.nail.l{left:9px}.nail.r{right:9px}.nail.bt{top:auto;bottom:12px}.grain{position:absolute;inset:0;z-index:0}.board .qt,.board .ql{position:relative}.q1 .qt{font-size:22px;line-height:32px}.q1 .rab{top:234px;z-index:3}.q1 .shadow{top:552px}.q1 .board{z-index:2}
.line{position:absolute;left:0;top:78px;z-index:3}
.note{position:absolute;left:22px;right:22px;top:100px;z-index:3;background:#FFF8EA;border:3px solid ${OL};border-radius:6px 6px 6px 22px;box-shadow:0 5px 0 ${OL};padding:18px 20px 16px;color:#2B2238;transform:rotate(-1.6deg)}
.paper{color:#A82E3B}.pin{position:absolute;top:-16px;width:12px;height:28px;border-radius:4px;background:#E9D3B0;border:2.5px solid ${OL}}.pin.pa{left:46px}.pin.pb{right:46px}
.deck{position:absolute;left:16px;right:16px;top:94px;height:168px;z-index:3}
.back{position:absolute;inset:0;border:3px solid ${OL};border-radius:26px}.b1{background:#F3E6D6;transform:translate(8px,6px) rotate(2deg)}.b2{background:#E6D3BC;transform:translate(14px,10px) rotate(4deg)}
.bubble{position:absolute;inset:0;background:#fff;border:3px solid ${OL};border-radius:26px;box-shadow:0 5px 0 ${OL};padding:14px 20px;color:#2B2238;overflow:hidden}
.bubble:after{content:"";position:absolute;left:170px;bottom:-14px;width:22px;height:22px;background:#fff;border-right:3px solid ${OL};border-bottom:3px solid ${OL};transform:rotate(45deg)}
.deck:after{content:"";position:absolute;left:173px;bottom:-12px;width:22px;height:22px;background:#fff;border-right:3px solid ${OL};border-bottom:3px solid ${OL};transform:rotate(45deg);z-index:2}
.slide{position:absolute;left:20px;right:20px;top:14px}.s2{transform:translateX(120%)}.bub{color:#A82E3B}
.dots{position:absolute;left:20px;right:18px;bottom:10px;display:flex;align-items:center;gap:6px}.dots i{width:7px;height:7px;border-radius:50%;background:#D8CBB8}.dots i.on{background:#A82E3B;width:18px;border-radius:4px}.dots span{margin-left:auto;font-size:12px;font-weight:700;color:#8A7462}
.sheet4{position:absolute;left:0;right:0;top:588px;bottom:0;background:#141A2E;border-radius:30px 30px 0 0;padding:16px 18px 0;z-index:4;border-top:3px solid ${OL}}
.cells{display:flex;gap:10px}
.cell{flex:1;height:64px;background:#FFF6E6;border:3px solid ${OL};border-radius:22px;box-shadow:0 4px 0 ${OL};display:flex;align-items:center;gap:10px;padding:0 12px;color:#2B2238}
.badge{width:38px;height:38px;border-radius:50%;border:2.5px solid ${OL};display:flex;align-items:center;justify-content:center;flex:none}
.cl{font-size:12px;font-weight:700;color:#6B5A50}.cn{font-size:26px;font-weight:900;line-height:28px;letter-spacing:-.5px}.cn small{font-size:15px;font-weight:800;margin-left:1px}
.go{margin-top:12px;height:56px;border-radius:22px;background:#A82E3B;border:3px solid ${OL};box-shadow:0 4px 0 ${OL};display:flex;align-items:center;justify-content:center;gap:10px;font-size:18px;font-weight:800;color:#fff}
.play{width:28px;height:28px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;padding-left:2px}
.tab{position:absolute;left:16px;right:16px;bottom:20px;height:62px;border-radius:31px;background:#FFF6E6;border:3px solid ${OL};box-shadow:0 2px 0 ${OL};display:flex;align-items:center;padding:0 6px;z-index:5}
.ti{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:11px;font-weight:800;color:#8A7462}
.ti.on{flex:1.25;flex-direction:row;gap:6px;height:44px;border-radius:22px;background:#1B2342;color:#FFF6E6;justify-content:center;font-size:14px}
.samp{display:flex;flex-direction:column;gap:16px;background:#141A2E;border-radius:32px;padding:20px 18px;box-shadow:0 0 0 8px #232838}
.card{background:#FFF6E6;border:3px solid ${OL};border-radius:24px;box-shadow:0 5px 0 ${OL};padding:16px 18px;color:#2B2238}
.ch{font-size:13px;font-weight:800;color:#6B5A50}.big{font-size:34px;font-weight:900;letter-spacing:-.8px}.big small{font-size:17px;font-weight:800;margin:0 2px}
.bars{display:flex;gap:8px;height:96px;align-items:flex-end;margin-top:8px}.bcol{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
.b{width:100%;background:#1B2342;border:2.5px solid ${OL};border-radius:10px}.b.today{background:#A82E3B}.bcol span{font-size:11px;font-weight:700;color:#7A6A5E}
.rows{padding:6px 16px}.srow{display:flex;align-items:center;gap:12px;height:58px;font-size:16px;font-weight:700}.srow+.srow{border-top:2px dashed #E3D2BA}.srow span{flex:1}.srow b{font-size:15px;color:#A82E3B}
.tg{width:52px;height:30px;border-radius:15px;background:#D8CBB8;border:2.5px solid ${OL};position:relative}.tg i{position:absolute;left:2px;top:2px;width:21px;height:21px;border-radius:50%;background:#fff;border:2.5px solid ${OL}}.tgon{background:#A82E3B}.tgon i{left:24px}
.tiles{display:flex;gap:10px}.tile{flex:1;background:#FFF6E6;border:3px solid ${OL};border-radius:22px;box-shadow:0 4px 0 ${OL};display:flex;flex-direction:column;align-items:center;padding:8px 4px 8px;color:#2B2238;font-size:12px;font-weight:800}.tile img{width:84px;height:84px}
.btns{display:flex;gap:10px}.btns div{flex:1;height:52px;border-radius:20px;border:3px solid ${OL};box-shadow:0 4px 0 ${OL};display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800}
.b2nd{background:#FFF6E6;color:#2B2238}.b1st{background:#A82E3B;color:#fff}
@keyframes boing{0%{transform:translateY(40px) scale(.6,.6);opacity:0}35%{transform:translateY(-14px) scale(1.06,.94);opacity:1}55%{transform:translateY(4px) scale(.96,1.04)}72%{transform:translateY(-4px) scale(1.02,.98)}86%{transform:translateY(1px) scale(.99,1.01)}100%{transform:none}}
.spring{transform-origin:50% 100%;animation:boing .9s cubic-bezier(.2,.8,.3,1.2) both .2s}
@keyframes pop{0%{transform:translateY(-18px) scale(.92);opacity:0}60%{transform:translateY(3px) scale(1.02);opacity:1}100%{transform:none}}
.pop{animation:pop .6s cubic-bezier(.2,.9,.3,1.2) both .7s}.note.pop{animation-name:popn}
@keyframes popn{0%{transform:translateY(-18px) rotate(-6deg);opacity:0}60%{transform:translateY(3px) rotate(1deg);opacity:1}100%{transform:rotate(-1.6deg)}}
@keyframes up{from{transform:translateY(60px)}to{transform:none}}.sheet4{animation:up .6s cubic-bezier(.2,.9,.3,1.15) both}
body.swipe .s1{transition:transform .5s cubic-bezier(.3,.8,.3,1);transform:translateX(-120%)}body.swipe .s2{transition:transform .5s cubic-bezier(.3,.8,.3,1);transform:none}
body.swipe .dots i.on{width:7px;background:#D8CBB8}body.swipe .dots i:nth-child(2){width:18px;border-radius:4px;background:#A82E3B}
`;
const html = `<!doctype html><meta charset=utf-8><style>${css}</style><div class="sheet">${phone(1)}${phone(2)}${phone(3)}${sampler}</div>`;
fs.writeFileSync(__dirname + '/sheet.html', html);
console.log('ok');
