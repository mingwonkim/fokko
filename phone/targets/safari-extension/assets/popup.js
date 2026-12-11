// 시험용 빠른 모드: 쇼츠·릴스 3분→20초, 웹툰 3화→2화, 쉬는 시간 1분.
const box = document.getElementById('quick');
const desc = document.getElementById('desc');
const say = (on) => { desc.textContent = on ? '켜짐: 쇼츠·릴스 20초, 웹툰 2화면 카드가 떠요.' : '꺼짐: 쇼츠·릴스 3분, 웹툰 3화면 카드가 떠요.'; };
browser.storage.local.get('fokkoQuick').then((g) => { box.checked = !!g.fokkoQuick; say(box.checked); });
box.addEventListener('change', () => {
  browser.storage.local.set({ fokkoQuick: box.checked, fokkoNudge: null }); // 켜고 끌 때 세던 것도 처음부터
  say(box.checked);
});
