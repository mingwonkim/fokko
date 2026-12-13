// 시험용 빠른 모드: 쇼츠·릴스 3분→20초, 웹툰 3화→2화, 쉬는 시간 1분.
const box = document.getElementById('quick');
const desc = document.getElementById('desc');
const say = (on) => { desc.textContent = on ? '켜짐: 쇼츠·릴스 20초, 웹툰 2화면 카드가 떠요.' : '꺼짐: 쇼츠·릴스 3분, 웹툰 3화면 카드가 떠요.'; };
browser.storage.local.get('fokkoQuick').then((g) => { box.checked = !!g.fokkoQuick; say(box.checked); });
box.addEventListener('change', () => {
  browser.storage.local.set({ fokkoQuick: box.checked, fokkoNudge: null }); // 켜고 끌 때 세던 것도 처음부터
  say(box.checked);
});

// 확장이 페이지에서 실제로 세고 있는지 보여 준다(문제 확인용)
const now = document.getElementById('now');
browser.storage.local.get('fokkoLast').then(({ fokkoLast: l }) => {
  if (!l) { now.textContent = '아직 유튜브·인스타·웹툰 페이지에서 한 번도 돌지 않았어요.'; return; }
  const ago = Math.round((Date.now() - l.at) / 1000);
  const what = l.kind === 'shorts' ? `쇼츠·릴스 ${l.shortsSec}초째` : l.kind === 'episode' ? `웹툰 ${l.episodes}화째` : l.kind === 'video' ? '유튜브 영상' : '세지 않는 화면';
  now.textContent = `마지막 확인 ${ago}초 전 · ${what}${l.fired ? ' · 카드 띄움' : ''}`;
});

// Safari 말려 주기는 Fokko 플러스 — 아니면 카드가 안 뜨는 이유를 알린다
browser.storage.local.get('fokkoPlus').then(({ fokkoPlus }) => {
  if (!fokkoPlus) document.getElementById('plus').textContent = 'Safari에서 말려 주기는 Fokko 플러스예요. Fokko 앱에서 7일 무료로 켜 보세요.';
});
