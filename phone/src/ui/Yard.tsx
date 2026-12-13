// 홈 마당(미루 그림체: 갈색 외곽선·단색). 시안 docs/v4/design/round5/src/yard.js 를 옮김.
// 위 하늘(해·달·별)은 위에 붙이고, 땅(언덕·나무·울타리·풀)은 아래에 붙여서 쪽지 길이가 달라도 장면이 깨지지 않는다.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const OL = '#4A3226'; // 그림 외곽선(그림에만, 칸에는 안 씀)
export type Scene = 'day' | 'evening' | 'night';
const PAL = {
  day: { sky: '#BFD9EE', far: '#9DBE95', grass: '#8DB37E', grass2: '#7AA26C', tree: '#6E9A62', trunk: '#9A6B4A', fence: '#FFFFFF', sun: '#FFE7A6' },
  evening: { sky: '#FAD4C8', far: '#A9BE8F', grass: '#93A777', grass2: '#7F9467', tree: '#7B8F5F', trunk: '#8E5E43', fence: '#FFF4EE', sun: '#FFD18C' },
  night: { sky: '#C9D2F0', far: '#9FB5A8', grass: '#86AD86', grass2: '#739B76', tree: '#6A9670', trunk: '#8E6A52', fence: '#FFFFFF', sun: '#FFF3C4' }, // 밝은 밤(라이트 모드)
} as const;

/** 시간대: 6~18시 낮, 18~21시 저녁, 그 밖엔 밝은 밤 */
export function sceneAt(h = new Date().getHours()): Scene {
  return h >= 6 && h < 18 ? 'day' : h >= 18 && h < 21 ? 'evening' : 'night';
}
export const skyOf = (s: Scene) => PAL[s].sky;

const VW = 390;
const GROUND_TOP = 230; // 땅 그림이 시작하는 높이(시안 좌표)
const H = 620;

function Sky({ s }: { s: Scene }) {
  const p = PAL[s];
  const stars = [[30, 120], [250, 84], [352, 96], [368, 168], [22, 200], [300, 60], [210, 62], [130, 96]];
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VW} ${GROUND_TOP}`}>
      {s === 'night' ? (
        <>
          {stars.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={i % 3 ? 2.6 : 3.4} fill="#FFF3C4" stroke={OL} strokeWidth={1.5} />)}
          <Circle cx={262} cy={66} r={17} fill={p.sun} stroke={OL} strokeWidth={3} />
          <Circle cx={271} cy={60} r={14} fill={p.sky} />
        </>
      ) : (
        <Circle cx={262} cy={66} r={18} fill={p.sun} stroke={OL} strokeWidth={3} />
      )}
    </Svg>
  );
}

function Ground({ s }: { s: Scene }) {
  const p = PAL[s];
  const pickets = [0, 1, 2].map((i) => { const x = 332 + i * 22; return <Path key={i} d={`M${x} 492 v-34 l8 -9 l8 9 v34 z`} fill={p.fence} stroke={OL} strokeWidth={3} strokeLinejoin="round" />; });
  const tuft = (x: number, y: number) => <Path key={`${x}`} d={`M${x} ${y} l6 -14 l6 14 l6 -10 l4 10`} fill="none" stroke={OL} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <Svg width="100%" height="100%" viewBox={`0 ${GROUND_TOP} ${VW} ${H - GROUND_TOP}`}>
      <Path d={`M0 440 Q100 396 200 428 T390 414 V${H} H0Z`} fill={p.far} stroke={OL} strokeWidth={3} />
      <Path d="M-20 330 v150" stroke={OL} strokeWidth={16} strokeLinecap="round" />
      <Path d="M-20 330 v150" stroke={p.trunk} strokeWidth={9} />
      <Circle cx={10} cy={300} r={56} fill={p.tree} stroke={OL} strokeWidth={3} />
      <Circle cx={50} cy={350} r={30} fill={p.tree} stroke={OL} strokeWidth={3} />
      <Path d={`M0 492 Q120 468 230 488 T390 482 V${H} H0Z`} fill={p.grass} stroke={OL} strokeWidth={3} />
      <Path d="M326 470 H396 M326 486 H396" stroke={OL} strokeWidth={9} strokeLinecap="round" />
      <Path d="M326 470 H396 M326 486 H396" stroke={p.fence} strokeWidth={4} strokeLinecap="round" />
      {pickets}
      <Ellipse cx={196} cy={584} rx={128} ry={22} fill={p.grass2} opacity={0.7} />
      {tuft(18, 560)}{tuft(354, 566)}
      {[[330, 540], [60, 530]].map(([x, y]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={5} fill="#F7B0B5" stroke={OL} strokeWidth={2.5} />
          <Circle cx={x} cy={y} r={1.6} fill={OL} />
        </G>
      ))}
    </Svg>
  );
}

/** 마당 무대: 하늘색 바탕 + 위 하늘 그림 + 아래 땅 그림. children(머리줄·쪽지·토끼)은 그 위에 쌓인다. */
export function Yard({ scene, children }: { scene: Scene; children: ReactNode }) {
  return (
    <View style={{ backgroundColor: PAL[scene].sky }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, aspectRatio: VW / GROUND_TOP }}><Sky s={scene} /></View>
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, aspectRatio: VW / (H - GROUND_TOP) }}><Ground s={scene} /></View>
      {children}
    </View>
  );
}

/** 빨랫줄(쪽지 위를 가로지르는 갈색 줄) */
export function Clothesline() {
  return (
    <View pointerEvents="none" style={{ height: 60 }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${VW} 60`} preserveAspectRatio="none">
        <Path d="M-5 30 Q195 58 395 24" fill="none" stroke={OL} strokeWidth={3} />
      </Svg>
    </View>
  );
}
