import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const R = createRequire(import.meta.url)('../../targets/safari-extension/assets/nudge-rules.js');
const MIN = 60_000;

test('사파리 주소 분류: 쇼츠·릴스·영상·웹툰 회차', () => {
  assert.equal(R.classify('https://m.youtube.com/shorts/abc').kind, 'shorts');
  assert.equal(R.classify('https://www.instagram.com/reels/xyz/').kind, 'shorts');
  assert.equal(R.classify('https://m.youtube.com/watch?v=1').id, '1');
  assert.equal(R.classify('https://comic.naver.com/webtoon/detail?titleId=7&no=3').id, '7/3');
  assert.equal(R.classify('https://comic.naver.com/webtoon/list?titleId=7'), null);
  assert.equal(R.classify('https://www.youtube.com/'), null);
});

/** 쇼츠를 from~to(ms) 동안 5초마다 확인한 결과 중 개입한 것 */
function watch(s: any, p: any, from: number, to: number, quick = false) {
  const fired: number[] = [];
  for (let t = from; t <= to; t += 5000) if (R.step(s, p, t, quick)) fired.push(t);
  return fired;
}

test('쇼츠 3분 연속이면 한 번, 쉬는 시간 15분 안엔 다시 안 함', () => {
  const s = R.fresh(), p = R.classify('https://m.youtube.com/shorts/a');
  assert.deepEqual(watch(s, p, 0, 3 * MIN), [3 * MIN]);
  assert.deepEqual(watch(s, p, 3 * MIN + 5000, 7 * MIN), []); // 쿨다운
  assert.equal(R.step(s, null, 8 * MIN), null); // 나가면 처음부터
});

test('쇼츠 확인이 30초 넘게 끊기면(탭을 떠났다 옴) 처음부터 센다', () => {
  const s = R.fresh(), p = R.classify('https://m.youtube.com/shorts/a');
  watch(s, p, 0, 2 * MIN);
  assert.equal(R.step(s, p, 60 * MIN), null); // 예전 시작 시각으로 곧바로 뜨지 않음
  assert.deepEqual(watch(s, p, 60 * MIN, 63 * MIN), [63 * MIN]);
});

test('빠른 모드: 쇼츠 20초·웹툰 2화, 쉬는 시간 1분', () => {
  const s = R.fresh(), p = R.classify('https://m.youtube.com/shorts/a');
  assert.deepEqual(watch(s, p, 0, 60_000, true), [20_000]);
  assert.equal(R.line('shortsReels', true), '20초째 보고 있어. 한숨 돌릴까?');
  assert.equal(R.line('shortsReels', false), '3분째 보고 있어. 한숨 돌릴까?');
  const t = R.fresh(), e = (n: number) => R.classify(`https://m.comic.naver.com/webtoon/detail?titleId=1&no=${n}`);
  assert.equal(R.step(t, e(1), 0, true), null);
  assert.equal(R.step(t, e(2), MIN, true), 'webtoon');
  assert.equal(R.line('webtoon', true), '벌써 2화째야. 여기서 쉬어 갈까?');
});

test('영상 6개를 각 90초 안에 넘기면 개입, 오래 본 영상이 끼면 처음부터', () => {
  const s = R.fresh(), v = (i: number) => R.classify(`https://m.youtube.com/watch?v=${i}`);
  for (let i = 0; i < 5; i++) assert.equal(R.step(s, v(i), i * 30_000), null);
  assert.equal(R.step(s, v(5), 5 * 30_000), 'videoSkipping');
  const t = R.fresh();
  for (let i = 0; i < 5; i++) R.step(t, v(i), i * 30_000);
  assert.equal(R.step(t, v(9), 4 * 30_000 + 2 * MIN), null);
});

test('웹툰 3화 연속(10분 간격 안)이면 개입, 간격이 길면 다시 셈', () => {
  const s = R.fresh(), e = (n: number) => R.classify(`https://comic.naver.com/webtoon/detail?titleId=1&no=${n}`);
  assert.equal(R.step(s, e(1), 0), null);
  assert.equal(R.step(s, e(2), 5 * MIN), null);
  assert.equal(R.step(s, e(3), 9 * MIN), 'webtoon');
  const t = R.fresh();
  R.step(t, e(1), 0); R.step(t, e(2), 5 * MIN);
  assert.equal(R.step(t, e(3), 30 * MIN), null);
});
