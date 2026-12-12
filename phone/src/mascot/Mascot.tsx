// Fokko 토끼(6차 1번 '서서 하품' 원본이 메인). 폰을 쓸수록 어지러워지는 정도(level 0~3) 하나로 정해진다:
// 0 탱탱(또렷) · 1 살짝 어질 · 2 뱅글(소용돌이 눈) · 3 휘청(넘어지기 직전). 상태가 바뀌면 이웃한 그림끼리 겹쳐 바뀐다(집중으로 회복도 같은 길).
// 집중·당당·묻기·칭찬·걱정·졸림(원본 하품)은 따로 그린 한 장. PRD 5-5. 그림 원본: docs/v4/rabbit/states/(원본을 참고해 드리미나로 표정·자세만 바꾼 투명 PNG)
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, View } from 'react-native';
import type { MascotState } from '@/domain/rules';

export type Mood = MascotState | 'ask' | 'praise' | 'worry' | 'yawn';

// 모두 같은 1024 캔버스(발끝 같은 높이)에서 512px로 뽑았다. 같은 크기로 겹치면 된다.
const LEVEL_ART = [
  require('../../assets/mascot/rabbit-clear.png'),
  require('../../assets/mascot/rabbit-wobbly.png'),
  require('../../assets/mascot/rabbit-dizzy.png'),
  require('../../assets/mascot/rabbit-reeling.png'),
];
const SOLO_ART: Partial<Record<Mood, number>> = {
  focus: require('../../assets/mascot/rabbit-focus.png'),
  proud: require('../../assets/mascot/rabbit-proud.png'),
  ask: require('../../assets/mascot/rabbit-ask.png'),
  praise: require('../../assets/mascot/rabbit-praise.png'),
  worry: require('../../assets/mascot/rabbit-worry.png'),
  yawn: require('../../assets/mascot/rabbit-yawn.png'),
};
const LEVEL: Record<Mood, number> = { clear: 0, wobbly: 1, dizzy: 2, reeling: 3, focus: 0, proud: 0, ask: 1, praise: 0, worry: 2, yawn: 0 };

/** 상태가 바뀌면 level 값을 부드럽게 옮긴다(회복 애니메이션 포함). reduce-motion이면 바로. */
function useLevel(target: number, ms = 900) {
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

function useBreathe(on: boolean, periodMs = 3200) {
  const [b, setB] = useState(0);
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const start = Date.now();
    const tick = () => { setB(Math.sin(((Date.now() - start) / periodMs) * Math.PI * 2)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, periodMs]);
  return b;
}

export function Mascot({ mood = 'clear', size = 160, level, breathe = true }: { mood?: Mood; size?: number; level?: number; breathe?: boolean }) {
  const solo = level === undefined ? SOLO_ART[mood] : undefined;
  const m = useLevel(level ?? LEVEL[mood]);
  const b = useBreathe(breathe);
  // 집중: 다리 바퀴로 달리는 그림이라 빠르게 통통 튄다(0.36초에 한 번).
  const run = useBreathe(breathe && solo !== undefined && mood === 'focus', 360);
  // 숨쉬기: 발끝을 붙인 채 살짝 늘었다 줄어든다.
  const style = (opacity: number) => ({
    position: 'absolute' as const, left: 0, bottom: 0, width: size, height: size, opacity,
    transform: [{ translateY: -(size * b * 0.02) / 2 - Math.abs(run) * size * 0.025 }, { scaleY: 1 + b * 0.02 }, { scaleX: 1 - b * 0.01 }],
  });
  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel="Fokko 토끼">
      {solo !== undefined ? (
        <Image source={solo} style={style(1)} />
      ) : (
        LEVEL_ART.map((src, i) => {
          const opacity = Math.max(0, 1 - Math.abs(m - i));
          return opacity === 0 ? null : <Image key={i} source={src} style={style(opacity)} />;
        })
      )}
    </View>
  );
}
