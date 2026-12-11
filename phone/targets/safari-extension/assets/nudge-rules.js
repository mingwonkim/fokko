// 사파리 확장의 판정 규칙(순수 함수). 안드로이드 NudgeDetector 와 같은 숫자(보통 단계).
// content.js 가 쓰고, node --test 로 시험한다. 주소는 이 기기 메모리·storage 안에서만 쓴다.
(function (root) {
  const RULES = { shortsSec: 180, videos: 6, skipSec: 90, videoWindowMin: 10, webtoonEps: 3, webtoonGapMin: 10, dailyMax: 12, cooldownMin: { shortsReels: 15, videoSkipping: 15, webtoon: 20 } };
  // 시험용 빠른 모드(확장 팝업에서 켬): 쇼츠 20초·웹툰 2화, 쉬는 시간 1분
  const QUICK = { ...RULES, shortsSec: 20, webtoonEps: 2, cooldownMin: { shortsReels: 1, videoSkipping: 1, webtoon: 1 } };
  const GAP_MS = 30_000; // 쇼츠 확인이 이만큼 끊기면(탭을 떠났다 돌아옴) 처음부터 센다

  /** 주소 → 어떤 화면인지. 웹툰은 작품+회차 키를 돌려준다. */
  function classify(href) {
    let u;
    try { u = new URL(href); } catch { return null; }
    const h = u.hostname.replace(/^(www|m)\./, '');
    const p = u.pathname;
    if (h === 'youtube.com' && p.startsWith('/shorts/')) return { kind: 'shorts', app: '유튜브 쇼츠' };
    if (h === 'instagram.com' && /^\/reels?\//.test(p)) return { kind: 'shorts', app: '인스타 릴스' };
    if (h === 'youtube.com' && p === '/watch' && u.searchParams.get('v')) return { kind: 'video', app: '유튜브', id: u.searchParams.get('v') };
    if (h === 'comic.naver.com' && /\/(webtoon|challenge|bestChallenge)\/detail/.test(p) && u.searchParams.get('no')) return { kind: 'episode', app: '네이버웹툰', id: `${u.searchParams.get('titleId')}/${u.searchParams.get('no')}` };
    if (h === 'webtoon.kakao.com' && p.startsWith('/viewer/')) return { kind: 'episode', app: '카카오웹툰', id: p };
    if (h === 'page.kakao.com' && /\/viewer\//.test(p)) return { kind: 'episode', app: '카카오페이지', id: p };
    return null;
  }

  /** 상태(s)에 지금 화면을 반영하고, 개입할 종류를 돌려준다(없으면 null). s 는 그대로 고쳐 쓴다. */
  function step(s, page, now, quick) {
    const r = quick ? QUICK : RULES;
    const alive = s.shortsAt != null && now - s.shortsAt <= GAP_MS;
    s.shortsSince = page && page.kind === 'shorts' ? (alive && s.shortsSince != null ? s.shortsSince : now) : null;
    s.shortsAt = page && page.kind === 'shorts' ? now : null;
    let fire = null;
    if (s.shortsSince != null && now - s.shortsSince >= r.shortsSec * 1000) { fire = 'shortsReels'; s.shortsSince = now; }
    if (page && page.kind === 'video' && page.id !== s.videoId) {
      const prev = s.videoStarts[s.videoStarts.length - 1];
      if (prev != null && now - prev >= r.skipSec * 1000) s.videoStarts = []; // 앞 영상을 오래 봤으면 처음부터
      s.videoId = page.id;
      s.videoStarts = [...s.videoStarts, now].filter((t) => now - t <= r.videoWindowMin * 60_000);
      if (s.videoStarts.length >= r.videos) { fire = 'videoSkipping'; s.videoStarts = []; }
    }
    if (page && page.kind === 'episode' && page.id !== s.episodeId) {
      s.episodes = s.episodeAt != null && now - s.episodeAt <= r.webtoonGapMin * 60_000 ? s.episodes + 1 : 1;
      s.episodeId = page.id;
      s.episodeAt = now;
      if (s.episodes >= r.webtoonEps) { fire = 'webtoon'; s.episodes = 0; }
    }
    return fire && allowed(s, fire, now, r) ? fire : null;
  }

  /** 쉬는 시간·하루 최대 횟수 */
  function allowed(s, kind, now, r) {
    const day = new Date(now).toDateString();
    if (s.day !== day) { s.day = day; s.count = 0; }
    if (s.count >= r.dailyMax) return false;
    if (s.firedAt[kind] != null && now - s.firedAt[kind] < r.cooldownMin[kind] * 60_000) return false;
    s.count += 1;
    s.firedAt = { ...s.firedAt, [kind]: now };
    return true;
  }

  const fresh = () => ({ shortsSince: null, shortsAt: null, videoId: null, videoStarts: [], episodeId: null, episodes: 0, episodeAt: null, day: '', count: 0, firedAt: {} });
  function line(kind, quick) {
    const r = quick ? QUICK : RULES;
    if (kind === 'shortsReels') return `${r.shortsSec >= 60 ? `${r.shortsSec / 60}분` : `${r.shortsSec}초`}째 보고 있어. 한숨 돌릴까?`;
    if (kind === 'videoSkipping') return `영상을 ${r.videos}개째 넘기고 있어. 하나만 골라 볼래?`;
    return `벌써 ${r.webtoonEps}화째야. 여기서 쉬어 갈까?`;
  }
  const api = { RULES, QUICK, classify, step, fresh, line };
  if (typeof module !== 'undefined') module.exports = api;
  else root.FokkoRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
