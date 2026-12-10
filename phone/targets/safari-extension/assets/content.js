// 페이지 주소만 보고(내용은 안 읽음) 쇼츠·릴스·영상 넘김·웹툰 연속을 세서 캐릭터 카드를 띄운다.
(() => {
  const R = globalThis.FokkoRules;
  const KEY = 'fokkoNudge';
  const store = browser.storage.local;
  let lastHref = '';

  async function tick() {
    const page = R.classify(location.href);
    if (location.href === lastHref && !(page && page.kind === 'shorts')) return; // 쇼츠는 머문 시간을 세야 해서 매번
    lastHref = location.href;
    const s = { ...R.fresh(), ...((await store.get(KEY))[KEY] || {}) };
    const fire = R.step(s, page, Date.now());
    await store.set({ [KEY]: s });
    if (fire) show(page ? page.app : 'Fokko', R.LINES[fire]);
  }

  function show(app, line) {
    if (document.getElementById('fokko-card')) return;
    const wrap = document.createElement('div');
    wrap.id = 'fokko-card';
    wrap.innerHTML = `
      <div class="fokko-dim"></div>
      <div class="fokko-sheet" role="dialog" aria-label="Fokko">
        <img class="fokko-mascot" alt="" src="${browser.runtime.getURL('images/mascot.png')}">
        <div class="fokko-app"></div>
        <div class="fokko-line"></div>
        <div class="fokko-row">
          <button class="fokko-soft">계속 볼래</button>
          <button class="fokko-dark">그만할래</button>
        </div>
      </div>`;
    wrap.querySelector('.fokko-app').textContent = `Fokko · ${app}`;
    wrap.querySelector('.fokko-line').textContent = line;
    const close = () => wrap.remove();
    wrap.querySelector('.fokko-soft').onclick = close;
    wrap.querySelector('.fokko-dark').onclick = () => { close(); location.href = 'fokko://'; };
    document.documentElement.appendChild(wrap);
    setTimeout(close, 8000); // 8초 아무 동작 없으면 스스로 내려감
  }

  // 유튜브·인스타는 주소만 바꾸는 앱(SPA)이라 주기적으로 본다
  tick();
  setInterval(tick, 5000);
})();
