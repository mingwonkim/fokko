// 홈 한 장을 빨강·남색 톤 3가지로: r5 시안(sheet.html) 낮 화면만 뽑아 색을 바꾼다.
const fs = require('fs');
const base = fs.readFileSync(__dirname + '/sheet.html', 'utf8');
const T = {
  A: { name: 'A · 살짝 차분', sub: '지금 색을 한 단계 낮춤. 버튼은 채운 빨강 유지.', ink: '#2E3850', sub2: '#5E6679', red: '#B04F5A', redText: '#B04F5A', btnBg: '#B04F5A', btnFg: '#FFFFFF', btnEdge: '#8C3D47', badge: '#F7E4E6', pin: '#B04F5A', noteLine: '#2E3850', tabOn: '#2E3850', tabOnFg: '#FFFFFF', calm: '#E6E9F2' },
  B: { name: 'B · 더스티 로즈 + 슬레이트 <em style="font-style:normal;font-size:14px;background:#3B4660;color:#fff;border-radius:99px;padding:3px 10px;vertical-align:middle">Fable 추천</em>', sub: '버튼은 장밋빛 면 + 진한 장밋빛 글자. 진한 색은 집게·라벨처럼 작게만.', ink: '#3B4660', sub2: '#667085', red: '#C9707A', redText: '#8A3D49', btnBg: '#EBBFC6', btnFg: '#7A3340', btnEdge: '#D9A6AE', badge: '#F8E6E8', pin: '#C9707A', noteLine: '#C9CFDC', tabOn: '#DDE2EE', tabOnFg: '#2E3850', calm: '#ECEEF4' },
  C: { name: 'C · 연한 코랄 + 회남색', sub: '버튼은 연한 코랄 면 + 진한 코랄 글자. 가장 부드러움.', ink: '#46536B', sub2: '#667085', red: '#E08A7E', redText: '#A24E42', btnBg: '#FBE1DA', btnFg: '#963F34', btnEdge: '#F0C5BA', badge: '#FCEAE5', pin: '#E08A7E', noteLine: '#CBD2DE', tabOn: '#E8ECF2', tabOnFg: '#46536B', calm: '#EEF1F5' },
};
for (const [k, t] of Object.entries(T)) {
  let h = base.replace(/<div class="sheet">[\s\S]*$/, '');
  const phone = base.match(/<div class="phone">[\s\S]*?<\/div><\/div>\s*<\/div>/);
  const body = base.split('<div class="col">')[1]; // 첫 칸 = 낮
  h += `<div class="sheet"><div class="col">${body.replace(/<div class="ttl">[^<]*<\/div><div class="sub">[^<]*<\/div>/, `<div class="ttl">${t.name}</div><div class="sub">${t.sub}</div>`)}</div>`;
  h = h.split('#1B2342').join(t.ink).split('#5B6378').join(t.sub2).split('#FCE8EA').join(t.badge).split('#A82E3B').join(t.redText).split('#7E1F2A').join(t.btnEdge);
  h += `<style>.go{background:${t.btnBg}!important;color:${t.btnFg}!important;box-shadow:0 4px 0 ${t.btnEdge}!important}.play{background:${t.btnFg}!important}.play path{fill:${t.btnBg}!important;stroke:${t.btnBg}!important}
  .pin{background:${t.pin}!important;border-color:${t.ink}!important}.note{border-color:${t.noteLine}!important}.ti.on{background:${t.tabOn}!important;color:${t.tabOnFg}!important}
  .sheet{padding:24px}.col{gap:10px}</style>`;
  fs.writeFileSync(`${__dirname}/tone-${k}.html`, h);
}
console.log('ok');
