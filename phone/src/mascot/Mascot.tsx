// 말랑한 한 덩어리 마스코트(Dreamina로 그린 2D 그림 5장). '녹은 정도'(melt 0~4) 하나로 정해진다:
// 0 탱탱 · 1 말랑 · 2 쭈글 · 3 흐물 · 4 녹음(웅덩이). 상태가 바뀌면 이웃한 그림끼리 겹쳐 바뀐다(회복도 같은 길).
// PRD 5-5. 그림 원본·프롬프트: docs/v4/assets-log.md
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, View } from 'react-native';
import type { MascotState } from '@/domain/rules';

export type Mood = MascotState | 'ask' | 'praise' | 'worry';

const MELT: Record<Mood, number> = { clear: 0, calm: 1, sleepy: 2, tired: 3, asleep: 4, focus: 0, ask: 1, praise: 0, worry: 2 };

// 5장은 같은 배율로 잘라 두었다(원본 400px 칸 기준). 크기 비율을 그대로 써야 녹을수록 납작해 보인다.
const ART = [
  { src: require('../../assets/mascot/mascot-clear.png'), w: 321, h: 340 },
  { src: require('../../assets/mascot/mascot-calm.png'), w: 320, h: 320 },
  { src: require('../../assets/mascot/mascot-sleepy.png'), w: 339, h: 295 },
  { src: require('../../assets/mascot/mascot-tired.png'), w: 394, h: 242 },
  { src: require('../../assets/mascot/mascot-asleep.png'), w: 391, h: 160 },
];
const CELL = 400;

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
  const k = size / CELL;
  return (
    <View style={{ width: size, height: size * 0.9 }} accessibilityRole="image" accessibilityLabel="Fokko 캐릭터">
      {ART.map((a, i) => {
        const opacity = Math.max(0, 1 - Math.abs(m - i));
        if (opacity === 0) return null;
        return (
          <Image
            key={i}
            source={a.src}
            style={{ position: 'absolute', bottom: 0, left: (size - a.w * k) / 2, width: a.w * k, height: a.h * k, opacity, transform: [{ translateY: -(a.h * k * b * 0.025) / 2 }, { scaleY: 1 + b * 0.025 }, { scaleX: 1 - b * 0.012 }] }}
          />
        );
      })}
    </View>
  );
}
