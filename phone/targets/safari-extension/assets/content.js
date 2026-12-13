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
    const got = await store.get([KEY, 'fokkoQuick', 'fokkoPlus']);
    const quick = !!got.fokkoQuick;
    const s = { ...R.fresh(), ...(got[KEY] || {}) };
    const fire = R.step(s, page, Date.now(), quick);
    // 팝업의 '지금 세는 것' 표시용(주소는 안 남기고 종류·횟수만)
    const last = { kind: page ? page.kind : null, at: Date.now(), shortsSec: s.shortsSince != null ? Math.round((Date.now() - s.shortsSince) / 1000) : 0, episodes: s.episodes, fired: fire };
    await store.set({ [KEY]: s, fokkoLast: last });
    if (fire && got.fokkoPlus) show(page ? page.app : 'Fokko', R.line(fire, quick), fire); // Safari 말려 주기는 Fokko 플러스
  }

  // 화면 가운데 큰 카드. 떠 있는 동안 영상은 멈추고 페이지 스크롤도 막는다('계속 볼래'면 다시 재생).
  function show(app, line, kind) {
    if (document.getElementById('fokko-card')) return;
    // innerHTML 은 유튜브 등의 Trusted Types 정책에 막힐 수 있어 요소를 직접 만든다
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const wrap = el('div');
    wrap.id = 'fokko-card';
    const sheet = el('div', 'fokko-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Fokko');
    const img = el('img', 'fokko-mascot');
    img.alt = '';
    img.src = browser.runtime.getURL(kind === 'webtoon' ? 'images/rabbit-ask.png' : 'images/rabbit-worry.png');
    const stop = el('button', 'fokko-dark', '그만할래');
    const keep = el('button', 'fokko-soft', '계속 볼래');
    const col = el('div', 'fokko-col');
    col.append(stop, keep);
    const text = el('div', 'fokko-text');
    text.append(el('div', 'fokko-app', `Fokko · ${app}`), el('div', 'fokko-line', line));
    sheet.append(img, text, col);
    wrap.append(el('div', 'fokko-dim'), sheet);

    const playing = [...document.querySelectorAll('video')].filter((v) => !v.paused);
    playing.forEach((v) => v.pause());
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    // 카드가 떠 있는 동안 페이지가 영상을 다시 틀면 바로 멈춘다(쇼츠는 자동 재생)
    const hold = setInterval(() => document.querySelectorAll('video').forEach((v) => { if (!v.paused) v.pause(); }), 500);
    const close = (resume) => {
      clearInterval(hold);
      wrap.remove();
      root.style.overflow = prevOverflow;
      if (resume) playing.forEach((v) => v.play().catch(() => {}));
    };
    keep.onclick = () => close(true);
    stop.onclick = () => { close(false); location.href = 'fokko://'; };
    root.appendChild(wrap);
    stop.focus({ preventScroll: true });
  }

  // 앱의 'Safari 확장 연결됨' 표시용: 이 페이지에서 확장이 돌았다는 시각만 알린다(주소는 안 보냄)
  browser.runtime.sendMessage({ type: 'alive' }).catch(() => {});

  // 유튜브·인스타는 주소만 바꾸는 앱(SPA)이라 주기적으로 본다
  const safeTick = () => tick().catch((e) => console.warn('[Fokko]', e));
  safeTick();
  setInterval(safeTick, 3000);
})();
