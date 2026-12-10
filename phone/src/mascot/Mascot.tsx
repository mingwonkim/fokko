// 말랑한 한 덩어리 마스코트. 몸 모양은 '녹은 정도'(melt 0~4) 하나로 정해진다:
// 0 탱탱 · 1 말랑 · 2 쭈글 · 3 흐물 · 4 녹음(웅덩이). 상태가 바뀌면 모양이 이어서 변한다(회복도 같은 길).
// PRD 5-5. 3D 광택 없이 납작한 2D.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { MascotState } from '@/domain/rules';
import { mascotColor } from '@/ui/tokens';

export type Mood = MascotState | 'ask' | 'praise' | 'worry';

const MELT: Record<Mood, number> = { clear: 0, calm: 1, sleepy: 2, tired: 3, asleep: 4, focus: 0, ask: 1, praise: 0, worry: 2 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** melt(0~4) → 몸 윤곽. viewBox 200×200, 바닥선 y=176. */
export function bodyPath(m: number, breathe = 0) {
  const t = clamp01(m / 4);
  const e = t * t * (3 - 2 * t);
  const H = lerp(124, 34, e) * (1 + breathe * 0.025);
  const W = lerp(116, 150, e) * (1 - breathe * 0.012);
  const Wb = W + lerp(0, 46, clamp01((m - 2) / 2)); // 3단계부터 바닥이 퍼짐
  const by = 176, cx = 100, top = by - H;
  const l = cx - W / 2, r = cx + W / 2, bl = cx - Wb / 2, br = cx + Wb / 2;
  const sh = lerp(0.58, 0.3, e); // 어깨(가장 넓은 곳) 높이 — 녹을수록 처짐
  const rc = lerp(26, 2, clamp01(m / 3)); // 바닥 모서리 둥글기 — 녹으면 퍼져서 0
  const bulge = lerp(7, 0, e); // 옆구리 볼록
  const f = (n: number) => n.toFixed(1);
  return [
    `M${f(bl + rc)} ${by}`,
    `C${f(bl + rc * 0.2)} ${by} ${f(l - bulge)} ${f(by - H * 0.12 - rc * 0.3)} ${f(l - bulge)} ${f(by - H * sh)}`,
    `C${f(l - bulge)} ${f(top + H * 0.12)} ${f(cx - W * 0.3)} ${f(top)} ${cx} ${f(top)}`,
    `C${f(cx + W * 0.3)} ${f(top)} ${f(r + bulge)} ${f(top + H * 0.12)} ${f(r + bulge)} ${f(by - H * sh)}`,
    `C${f(r + bulge)} ${f(by - H * 0.12 - rc * 0.3)} ${f(br - rc * 0.2)} ${by} ${f(br - rc)} ${by}`,
    'Z',
  ].join(' ');
}

/** 상태가 바뀌면 melt 값을 부드럽게 옮긴다(회복 애니메이션 포함). reduce-motion이면 바로. */
function useMelt(target: number, ms = 900) {
  const [m, setM] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    let raf = 0, stop = false;
    AccessibilityInfo.isReduceMotionEnabled?.().then((reduce) => {
      if (stop) return;
      if (reduce) return setM(target);
      const start = Date.now(), a = from.current;
      const tick = () => {
        const p = Math.min(1, (Date.now() - start) / ms);
        const k = 1 - Math.pow(1 - p, 3);
        const v = a + (target - a) * k;
        from.current = v;
        setM(v);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    return () => { stop = true; cancelAnimationFrame(raf); };
  }, [target, ms]);
  return m;
}

function useBreathe(on: boolean) {
  const [b, setB] = useState(0);
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const start = Date.now();
    const tick = () => { setB(Math.sin(((Date.now() - start) / 3200) * Math.PI * 2)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return b;
}

export function Mascot({ mood = 'clear', size = 160, melt, breathe = true }: { mood?: Mood; size?: number; melt?: number; breathe?: boolean }) {
  const m = useMelt(melt ?? MELT[mood]);
  const b = useBreathe(breathe && m < 3.5);
  const t = clamp01(m / 4);
  const H = lerp(124, 34, t * t * (3 - 2 * t));
  const top = 176 - H;
  const eyeY = top + H * lerp(0.42, 0.5, t);
  const gap = lerp(17, 22, t);
  const sleepy = m >= 1.6 || mood === 'focus';
  const shut = m >= 3.6 || mood === 'focus';
  const wrinkle = clamp01((m - 1.2) / 0.8) * (1 - clamp01((m - 3.4) / 0.6));
  const c = mascotColor;

  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityLabel="Fokko 캐릭터">
      <Ellipse cx="100" cy="180" rx={lerp(52, 92, t)} ry="6" fill={c.shadow} />
      <Path d={bodyPath(m, b)} fill={c.body} />
      {/* 머리 위 작은 소용돌이 — 녹으면 눕는다 */}
      <Path d={`M100 ${top + 2} q ${lerp(-2, -10, t)} ${lerp(-14, -4, t)} ${lerp(8, 14, t)} ${lerp(-16, -6, t)}`} stroke={c.body} strokeWidth={7} strokeLinecap="round" fill="none" />
      {/* 볼 */}
      <Ellipse cx={100 - gap - 10} cy={eyeY + 12} rx="9" ry="5" fill={c.cheek} opacity={1 - t * 0.5} />
      <Ellipse cx={100 + gap + 10} cy={eyeY + 12} rx="9" ry="5" fill={c.cheek} opacity={1 - t * 0.5} />
      {/* 쭈글 주름 */}
      {wrinkle > 0.02 ? (
        <G opacity={wrinkle} stroke={c.line} strokeWidth={2.6} strokeLinecap="round" fill="none">
          <Path d={`M${100 - 46} ${eyeY + 30} q 8 -5 16 0`} />
          <Path d={`M${100 + 30} ${eyeY + 32} q 8 -5 16 0`} />
          <Path d={`M${100 - 8} ${top + 14} q 8 -4 16 0`} />
        </G>
      ) : null}
      {/* 눈 */}
      {shut ? (
        <G stroke={c.ink} strokeWidth={4} strokeLinecap="round" fill="none">
          <Path d={`M${100 - gap - 7} ${eyeY} q 7 5 14 0`} />
          <Path d={`M${100 + gap - 7} ${eyeY} q 7 5 14 0`} />
        </G>
      ) : sleepy ? (
        <G stroke={c.ink} strokeWidth={4} strokeLinecap="round" fill="none">
          <Path d={`M${100 - gap - 7} ${eyeY} h 14`} />
          <Path d={`M${100 + gap - 7} ${eyeY} h 14`} />
        </G>
      ) : (
        <G fill={c.ink}>
          <Circle cx={100 - gap} cy={eyeY} r={mood === 'praise' ? 0 : 6.5} />
          <Circle cx={100 + gap} cy={eyeY} r={mood === 'praise' ? 0 : 6.5} />
          {mood === 'praise' ? (
            <G stroke={c.ink} strokeWidth={4} strokeLinecap="round" fill="none">
              <Path d={`M${100 - gap - 7} ${eyeY + 2} q 7 -8 14 0`} />
              <Path d={`M${100 + gap - 7} ${eyeY + 2} q 7 -8 14 0`} />
            </G>
          ) : null}
        </G>
      )}
      {/* 입 */}
      {m < 3.6 ? (
        <Path
          d={mood === 'ask' ? `M96 ${eyeY + 16} a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0` : mood === 'worry' || m >= 2.4 ? `M92 ${eyeY + 20} q 8 -6 16 0` : `M91 ${eyeY + 14} q 9 ${mood === 'praise' ? 11 : 8} 18 0`}
          stroke={c.ink}
          strokeWidth={4}
          strokeLinecap="round"
          fill={mood === 'ask' ? c.ink : 'none'}
        />
      ) : null}
      {/* 집중: 책 */}
      {mood === 'focus' ? (
        <G>
          <Path d={`M70 ${eyeY + 22} l 30 6 l 30 -6 v 22 l -30 6 l -30 -6 z`} fill={c.prop} />
          <Path d={`M100 ${eyeY + 28} v 22`} stroke={c.line} strokeWidth={2} />
        </G>
      ) : null}
    </Svg>
  );
}
