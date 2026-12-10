// 사파리 확장의 판정 규칙(순수 함수). 안드로이드 NudgeDetector 와 같은 숫자(보통 단계).
// content.js 가 쓰고, node --test 로 시험한다. 주소는 이 기기 메모리·storage 안에서만 쓴다.
(function (root) {
  const RULES = { shortsMin: 3, videos: 6, skipSec: 90, videoWindowMin: 10, webtoonEps: 3, webtoonGapMin: 10, dailyMax: 12 };
  const COOLDOWN_MIN = { shortsReels: 15, videoSkipping: 15, webtoon: 20 };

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
  function step(s, page, now) {
    s.shortsSince = page && page.kind === 'shorts' ? (s.shortsSince ?? now) : null;
    let fire = null;
    if (s.shortsSince != null && now - s.shortsSince >= RULES.shortsMin * 60_000) { fire = 'shortsReels'; s.shortsSince = now; }
    if (page && page.kind === 'video' && page.id !== s.videoId) {
      const prev = s.videoStarts[s.videoStarts.length - 1];
      if (prev != null && now - prev >= RULES.skipSec * 1000) s.videoStarts = []; // 앞 영상을 오래 봤으면 처음부터
      s.videoId = page.id;
      s.videoStarts = [...s.videoStarts, now].filter((t) => now - t <= RULES.videoWindowMin * 60_000);
      if (s.videoStarts.length >= RULES.videos) { fire = 'videoSkipping'; s.videoStarts = []; }
    }
    if (page && page.kind === 'episode' && page.id !== s.episodeId) {
      s.episodes = s.episodeAt != null && now - s.episodeAt <= RULES.webtoonGapMin * 60_000 ? s.episodes + 1 : 1;
      s.episodeId = page.id;
      s.episodeAt = now;
      if (s.episodes >= RULES.webtoonEps) { fire = 'webtoon'; s.episodes = 0; }
    }
    return fire && allowed(s, fire, now) ? fire : null;
  }

  /** 쉬는 시간·하루 최대 횟수 */
  function allowed(s, kind, now) {
    const day = new Date(now).toDateString();
    if (s.day !== day) { s.day = day; s.count = 0; }
    if (s.count >= RULES.dailyMax) return false;
    if (s.firedAt[kind] != null && now - s.firedAt[kind] < COOLDOWN_MIN[kind] * 60_000) return false;
    s.count += 1;
    s.firedAt = { ...s.firedAt, [kind]: now };
    return true;
  }

  const fresh = () => ({ shortsSince: null, videoId: null, videoStarts: [], episodeId: null, episodes: 0, episodeAt: null, day: '', count: 0, firedAt: {} });
  const LINES = {
    shortsReels: `${RULES.shortsMin}분째 보고 있어. 한숨 돌릴까?`,
    videoSkipping: `영상을 ${RULES.videos}개째 넘기고 있어. 하나만 골라 볼래?`,
    webtoon: `벌써 ${RULES.webtoonEps}화째야. 여기서 쉬어 갈까?`,
  };
  const api = { RULES, classify, step, fresh, LINES };
  if (typeof module !== 'undefined') module.exports = api;
  else root.FokkoRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
