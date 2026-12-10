// 임시 마스코트(설계서 도착 전). 상태별 눈·입만 바뀌는 단순 실루엣.
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import type { MascotState } from '@/domain/rules';

export type Mood = MascotState | 'ask' | 'praise' | 'worry';

export function Mascot({ mood = 'clear', size = 160 }: { mood?: Mood; size?: number }) {
  const closed = mood === 'asleep' || mood === 'focus';
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160" accessibilityLabel="Fokko 캐릭터">
      <Ellipse cx="80" cy="146" rx="44" ry="6" fill="#000" opacity={0.06} />
      <Path d="M30 96c0-36 22-62 50-62s50 26 50 62c0 28-22 44-50 44S30 124 30 96z" fill="#FFD9A8" />
      {closed ? (
        <>
          <Path d="M58 92q8 6 16 0" stroke="#2B2420" strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d="M88 92q8 6 16 0" stroke="#2B2420" strokeWidth={4} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <Circle cx="66" cy="90" r={mood === 'sleepy' || mood === 'tired' ? 3 : 6} fill="#2B2420" />
          <Circle cx="96" cy="90" r={mood === 'sleepy' || mood === 'tired' ? 3 : 6} fill="#2B2420" />
        </>
      )}
      <Path d={mood === 'worry' || mood === 'tired' ? 'M72 112q9-5 18 0' : 'M72 108q9 7 18 0'} stroke="#2B2420" strokeWidth={4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
