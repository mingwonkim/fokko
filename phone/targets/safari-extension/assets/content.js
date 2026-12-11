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
    const got = await store.get([KEY, 'fokkoQuick']);
    const quick = !!got.fokkoQuick;
    const s = { ...R.fresh(), ...(got[KEY] || {}) };
    const fire = R.step(s, page, Date.now(), quick);
    // 팝업의 '지금 세는 것' 표시용(주소는 안 남기고 종류·횟수만)
    const last = { kind: page ? page.kind : null, at: Date.now(), shortsSec: s.shortsSince != null ? Math.round((Date.now() - s.shortsSince) / 1000) : 0, episodes: s.episodes, fired: fire };
    await store.set({ [KEY]: s, fokkoLast: last });
    if (fire) show(page ? page.app : 'Fokko', R.line(fire, quick));
  }

  function show(app, line) {
    if (document.getElementById('fokko-card')) return;
    // innerHTML 은 유튜브 등의 Trusted Types 정책에 막힐 수 있어 요소를 직접 만든다
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const wrap = el('div');
    wrap.id = 'fokko-card';
    const sheet = el('div', 'fokko-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Fokko');
    const img = el('img', 'fokko-mascot');
    img.alt = '';
    img.src = browser.runtime.getURL('images/mascot.png');
    const row = el('div', 'fokko-row');
    const soft = el('button', 'fokko-soft', '계속 볼래');
    const dark = el('button', 'fokko-dark', '그만할래');
    row.append(soft, dark);
    sheet.append(img, el('div', 'fokko-app', `Fokko · ${app}`), el('div', 'fokko-line', line), row);
    wrap.append(el('div', 'fokko-dim'), sheet);
    const close = () => wrap.remove();
    soft.onclick = close;
    dark.onclick = () => { close(); location.href = 'fokko://'; };
    document.documentElement.appendChild(wrap);
    setTimeout(close, 8000); // 8초 아무 동작 없으면 스스로 내려감
  }

  // 앱의 'Safari 확장 연결됨' 표시용: 이 페이지에서 확장이 돌았다는 시각만 알린다(주소는 안 보냄)
  browser.runtime.sendMessage({ type: 'alive' }).catch(() => {});

  // 유튜브·인스타는 주소만 바꾸는 앱(SPA)이라 주기적으로 본다
  const safeTick = () => tick().catch((e) => console.warn('[Fokko]', e));
  safeTick();
  setInterval(safeTick, 3000);
})();
