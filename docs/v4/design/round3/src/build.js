const fs = require('fs'); const { yardSVG } = require('./yard.js');
const OL = '#4A3226';
const tabs = (dark) => `<div class="tab ${dark ? 'tabd' : 'tabl'}">${['오늘', '잠금', '기록', '도감'].map((t, i) => `<div class="ti ${i ? '' : 'on'}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${[
  '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
  '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'][i]}</svg><span>${t}</span></div>`).join('')}</div>`;
const quote = '하루 길이는 모두 같다.<br>차이는 폰을 엎어 둔 시간에서 난다.<br>그 시간을 오늘 내가 가져간다.';
function phoneA(t, rabbit, say, small) {
  return `<div class="phone A ${small ? 'small' : ''}">
    <div class="scene">${yardSVG(t)}
      <div class="hdr"><span style="color:${t === 'night' ? '#F4F5FA' : '#2B2238'}">12월 13일 일요일</span><span class="gear" style="color:${t === 'night' ? '#F4F5FA' : '#2B2238'}">⚙︎</span></div>
      <div class="bub" style="left:120px;top:196px">${say}</div>
      <img class="rab spring" src="${rabbit}" style="left:46px;top:206px;width:250px">
    </div>
    <div class="sheetA">
      <div class="lab">오늘의 한마디</div>
      <div class="q">${quote}</div>
      <div class="row"><b>30분</b><span>남음 · 한계 3시간</span></div>
      <div class="bar"><i style="width:17%"></i></div>
      <div class="btn red">▶&nbsp; 집중 시작 · 25분</div>
    </div>${tabs(true)}</div>`;
}
const carrot = `<svg width="54" height="54" viewBox="0 0 54 54"><path d="M14 40 L36 18 Q44 22 40 30 Z" fill="#F2A35E" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M36 18 l6 -10 M38 20 l10 -4 M36 18 l2 -12" stroke="${OL}" stroke-width="3" stroke-linecap="round"/><path d="M36 18 l6 -10 M38 20 l10 -4" stroke="#8DB37E" stroke-width="1"/><path d="M22 32 l4 3 M28 26 l4 3" stroke="${OL}" stroke-width="2.5" stroke-linecap="round"/></svg>`;
const star = (c) => `<svg width="30" height="30" viewBox="0 0 30 30"><path d="M15 3 l3.5 7.5 8 1 -6 5.5 1.6 8 -7.1 -4 -7.1 4 1.6 -8 -6 -5.5 8 -1z" fill="${c}" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
const mug = `<svg width="46" height="46" viewBox="0 0 46 46"><path d="M10 16 h20 v16 a6 6 0 0 1 -6 6 h-8 a6 6 0 0 1 -6 -6z" fill="#FFFFFF" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M30 20 h4 a5 5 0 0 1 0 10 h-4" fill="none" stroke="${OL}" stroke-width="3"/><path d="M14 10 q3 -4 0 -7 M22 10 q3 -4 0 -7" stroke="${OL}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M16 26 h8" stroke="#F2A8B4" stroke-width="5" stroke-linecap="round"/></svg>`;
function phoneB() {
  return `<div class="phone B">
    <div class="hdr"><span style="color:#2B2238">12월 13일 일요일</span><span class="gear" style="color:#2B2238">⚙︎</span></div>
    <div class="stageB">
      <div class="blob"></div>
      <div class="prop big" style="left:22px;top:200px">${carrot}</div>
      <div class="prop big" style="right:24px;top:206px">${mug}</div>
      <div class="bubB">탱탱! 오늘 좋다</div>
      <img class="rab spring" src="rabbit-clear.png" style="left:85px;top:34px;width:220px">
    </div>
    <div class="cardB">
      <div class="lab pink">오늘의 한마디</div>
      <div class="q qB">${quote}</div>
    </div>
    <div class="pills"><div class="pill"><b>30분</b> 남음</div><div class="pill">미션 <b>40분</b> / 2시간 30분</div></div>
    <div class="btn red pillbtn">▶&nbsp; 집중 시작 · 25분</div>
    ${tabs(false)}</div>`;
}
const css = `
*{box-sizing:border-box}body{margin:0;background:#0C0F1A;font-family:-apple-system,"Apple SD Gothic Neo",sans-serif;color:#F4F5FA;word-break:keep-all}
.sheet{display:flex;gap:56px;padding:48px 56px;align-items:flex-start}
.col{display:flex;flex-direction:column;gap:18px}.ttl{font-size:30px;font-weight:700}.sub{font-size:17px;color:#AEB4CC;max-width:390px;line-height:1.45}
.phone{position:relative;width:390px;height:844px;border-radius:44px;overflow:hidden;box-shadow:0 0 0 8px #232838}
.A{background:#141A2E}.scene{position:absolute;left:0;top:0;width:390px;height:500px}
.hdr{position:absolute;left:24px;right:24px;top:58px;display:flex;justify-content:space-between;font-size:15px;font-weight:600;z-index:3}.gear{font-size:22px}
.rab{position:absolute;z-index:2}
.bub{position:absolute;z-index:3;background:#fff;color:#2B2238;border:3px solid ${OL};border-radius:18px;padding:8px 14px;font-size:15px;font-weight:700;transform:translate(60px,-40px)}
.bub:after{content:"";position:absolute;left:22px;bottom:-12px;width:14px;height:14px;background:#fff;border-right:3px solid ${OL};border-bottom:3px solid ${OL};transform:rotate(45deg)}
.sheetA{position:absolute;left:0;right:0;top:478px;bottom:83px;background:#141A2E;border-radius:28px 28px 0 0;padding:22px 24px 0;display:flex;flex-direction:column;gap:8px;z-index:4}
.lab{font-size:12px;font-weight:700;letter-spacing:.06em;color:#C9CDE0}.pink{color:#8E5A63}
.q{font-size:20px;line-height:28px;font-weight:700;letter-spacing:-.3px;margin-bottom:6px}
.row{display:flex;align-items:baseline;gap:8px}.row b{font-size:26px}.row span{font-size:14px;color:#AEB4CC}
.bar{height:6px;border-radius:3px;background:#232B4A;overflow:hidden}.bar i{display:block;height:100%;background:#F4F5FA;border-radius:3px}
.btn{height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;margin-top:8px}.red{background:#A82E3B;color:#fff}
.tab{position:absolute;left:0;right:0;bottom:0;height:83px;display:flex;padding:8px 12px 0}.ti{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:600}
.tabd{background:#141A2E;border-top:1px solid #2A3252}.tabd .ti{color:#6F7796}.tabd .on{color:#F4F5FA}
.tabl{left:16px;right:16px;bottom:22px;height:66px;border-radius:33px;background:#fff;box-shadow:0 6px 20px rgba(43,34,56,.12);padding:10px 8px}.tabl .ti{color:#A99BB0}.tabl .on{color:#1B2342}
.B{background:#FBF4EA;color:#1B2342}.stageB{position:absolute;left:0;right:0;top:92px;height:300px}
.blob{position:absolute;left:55px;top:40px;width:280px;height:250px;border-radius:50% 50% 46% 54%/55% 52% 48% 45%;background:#1B2140;border:3px solid #4A3226}
.prop{position:absolute;z-index:3}.big svg{width:66px;height:66px}
.bubB{position:absolute;right:26px;top:6px;z-index:4;background:#fff;border:3px solid ${OL};border-radius:20px;padding:8px 14px;font-size:15px;font-weight:700}
.bubB:after{content:"";position:absolute;left:18px;bottom:-12px;width:14px;height:14px;background:#fff;border-right:3px solid ${OL};border-bottom:3px solid ${OL};transform:rotate(45deg)}
.cardB{position:absolute;left:20px;right:20px;top:410px;background:#fff;border-radius:28px;padding:20px 22px;box-shadow:0 4px 16px rgba(43,34,56,.08)}
.qB{color:#2B2238;font-size:19px;line-height:28px;margin:8px 0 0}
.pills{position:absolute;left:20px;right:20px;top:578px;display:flex;gap:8px}.pill{background:#F3E6D6;border-radius:999px;padding:10px 14px;font-size:14px;color:#4A3F57}.pill b{color:#1B2342}
.pillbtn{position:absolute;left:20px;right:20px;top:640px;border-radius:28px;box-shadow:0 4px 0 #7E1F2A}
.small{width:220px;height:476px;border-radius:28px}.small>*{transform-origin:0 0}
.thumbs{display:flex;gap:14px}.thumb{width:122px;height:150px;border-radius:18px;overflow:hidden;position:relative;box-shadow:0 0 0 4px #232838}
.thumb svg{position:absolute;left:-160px;top:-150px}.thumb img{position:absolute;width:96px;left:14px;top:36px}.thumb span{position:absolute;left:8px;bottom:6px;font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 2px #0008}
@keyframes boing{0%{transform:translateY(40px) scale(.6,.6);opacity:0}35%{transform:translateY(-14px) scale(1.06,.94);opacity:1}55%{transform:translateY(4px) scale(.96,1.04)}72%{transform:translateY(-4px) scale(1.02,.98)}86%{transform:translateY(1px) scale(.99,1.01)}100%{transform:none}}
.spring{animation:boing .9s cubic-bezier(.2,.8,.3,1.2) both .2s}
@keyframes up{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}.sheetA,.cardB{animation:up .6s cubic-bezier(.2,.9,.3,1.15) both}
`;
const thumb = (t, r, n) => `<div class="thumb">${yardSVG(t)}<img src="${r}"><span>${n}</span></div>`;
const html = `<!doctype html><meta charset=utf-8><style>${css}</style><div class="sheet">
<div class="col"><div class="ttl">A · 마당</div><div class="sub">토끼가 사는 작은 마당이 주인공. 시간대·토끼 상태에 따라 마당이 바뀌고, 한마디·남은 시간은 마당 위 카드로.</div>${phoneA('night', 'rabbit-clear.png', '탱탱! 오늘 좋다')}
<div class="thumbs">${thumb('day', 'rabbit-focus.png', '낮 · 집중 달리기')}${thumb('evening', 'rabbit-dizzy.png', '저녁 · 뱅글')}${thumb('night', 'rabbit-yawn.png', '밤 · 졸림')}</div></div>
<div class="col"><div class="ttl">B · 귀엽게</div><div class="sub">지금 구조 그대로, 토끼를 가운데 크게. 따뜻한 크림 바탕에 아이콘 남색 둥근 무대·말풍선·소품, 버튼은 둥근 빨강.</div>${phoneB()}</div>
</div>`;
fs.writeFileSync(__dirname + '/sheet.html', html);
console.log('ok');
