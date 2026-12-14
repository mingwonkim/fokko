// 토끼 마당 소품(v5, docs/v5/app-design-spec.md 5절). 토끼 그림처럼 굵고 고른 선 + 납작한 색, 그림자·그라데이션 없음.
// 탭 아이콘 4개(오늘 팻말·자물쇠·기록 노트·도감 책)와 화면 장식(나무 팻말·마스킹 테이프·완료 도장). 장식은 화면 읽기에서 뺀다.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { color, pastel, size } from './tokens';
import { Text } from './kit';

const SW = size.propLine;
const line = { stroke: color.outline, strokeWidth: SW, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** 오늘: 해가 걸린 작은 팻말 */
export function TodayIcon({ s = 26, on }: { s?: number; on?: boolean }) {
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24">
      <Circle cx={16.5} cy={6} r={3.2} fill={on ? pastel.butter.strong : pastel.butter.mid} {...line} />
      <Rect x={3} y={8.5} width={13} height={8} rx={2} fill={on ? pastel.butter.bg : color.paper} {...line} />
      <Line x1={9.5} y1={16.5} x2={9.5} y2={21.5} {...line} />
      <Line x1={6.5} y1={12.5} x2={12.5} y2={12.5} {...line} />
    </Svg>
  );
}

/** 잠금: 통통한 자물쇠 */
export function LockIcon({ s = 26, on }: { s?: number; on?: boolean }) {
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24">
      <Path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" {...line} />
      <Rect x={4.5} y={10.5} width={15} height={11} rx={3.5} fill={on ? pastel.lilac.mid : pastel.lilac.bg} {...line} />
      <Circle cx={12} cy={15.5} r={1.3} fill={color.outline} />
    </Svg>
  );
}

/** 기록: 줄 그은 노트 */
export function NoteIcon({ s = 26, on }: { s?: number; on?: boolean }) {
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24">
      <Rect x={4.5} y={3} width={15} height={18} rx={2.5} fill={on ? pastel.sky.mid : pastel.sky.bg} {...line} />
      <Line x1={8} y1={3} x2={8} y2={21} {...line} />
      <Line x1={11} y1={9} x2={16} y2={9} {...line} />
      <Line x1={11} y1={13} x2={14.5} y2={13} {...line} />
    </Svg>
  );
}

/** 도감: 토끼 발자국이 찍힌 책 */
export function BookIcon({ s = 26, on }: { s?: number; on?: boolean }) {
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24">
      <Rect x={4} y={3.5} width={16} height={17} rx={2.5} fill={on ? pastel.mint.mid : pastel.mint.bg} {...line} />
      <Ellipse cx={12} cy={14} rx={2.6} ry={2.2} fill={color.outline} />
      <Circle cx={9.3} cy={10.3} r={1.1} fill={color.outline} />
      <Circle cx={12} cy={9.2} r={1.1} fill={color.outline} />
      <Circle cx={14.7} cy={10.3} r={1.1} fill={color.outline} />
    </Svg>
  );
}

/** 나무 팻말: 작은 섹션 표제(글자는 실제 Text). 마당에 꽂힌 판 하나 + 기둥 둘. */
export function Signpost({ text, right }: { text: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View accessibilityRole="header" style={{ alignSelf: 'flex-start' }}>
        <View style={{ backgroundColor: color.wood, borderWidth: SW, borderColor: color.artOutline, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 3, transform: [{ rotate: '-2deg' }] }}>
          <Text v="caption" c={color.inkStrong} style={{ fontWeight: '800' }}>{text}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 14 }}>
          <View style={{ width: SW, height: 7, backgroundColor: color.artOutline }} />
          <View style={{ width: SW, height: 7, backgroundColor: color.artOutline }} />
        </View>
      </View>
      {right}
    </View>
  );
}

/** 마스킹 테이프 한 조각: 쪽지 위 모서리에 붙인다(부모가 위치를 정한다) */
export function Tape({ w = 64, tilt = -4 }: { w?: number; tilt?: number }) {
  const h = 18;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ transform: [{ rotate: `${tilt}deg` }] }}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Path d={`M2 2 L${w - 2} 1 L${w - 5} ${h / 2} L${w - 1} ${h - 1} L3 ${h - 2} L6 ${h / 2} Z`} fill={pastel.butter.mid} opacity={0.75} />
        {Array.from({ length: Math.floor(w / 10) }, (_, i) => <Line key={i} x1={8 + i * 10} y1={3} x2={4 + i * 10} y2={h - 3} stroke={color.paper} strokeWidth={3} opacity={0.6} />)}
      </Svg>
    </View>
  );
}

/** 완료 도장: 원 + 체크. 집중 끝·주간 목표 채움에 한 번 */
export function Stamp({ s = 40, tone = pastel.mint }: { s?: number; tone?: { bg: string; strong: string } }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ transform: [{ rotate: '-8deg' }] }}>
      <Svg width={s} height={s} viewBox="0 0 40 40">
        <Circle cx={20} cy={20} r={17} fill={tone.bg} stroke={color.artOutline} strokeWidth={2.5} />
        <Circle cx={20} cy={20} r={12.5} fill="none" stroke={tone.strong} strokeWidth={1.5} strokeDasharray="2 3" />
        <Path d="M13.5 20.5 L18 25 L27 15" fill="none" stroke={color.artOutline} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}
