// 1차안 가짜 데이터. 네이티브 측정·잠금 연결 전까지 화면은 이것만 본다.
import type { Usage } from '@/domain/rules';

export const today: Usage = { screenOnMin: 232, callMin: 6, fokkoFocusMin: 50, studyMin: 26 };
export const limitMin = 180;
export const peeksUsed = 1;
export const focusMinutesToday = 40;

export const nowTask = '영단어 Day 12 외우기';

export type Schedule = { id: string; name: string; start: string; end: string; days: number[]; on: boolean };
// days: 0=월 … 6=일
export const schedules: Schedule[] = [
  { id: 'sleep', name: '잠자기', start: '23:00', end: '07:00', days: [0, 1, 2, 3, 4, 5, 6], on: true },
  { id: 'class', name: '학원', start: '18:00', end: '21:30', days: [0, 2, 4], on: true },
];

export type App = { id: string; name: string; color: string; glyph: string; minutes: number; group?: string };
export const lockedApps: App[] = [
  { id: 'yt', name: '유튜브', color: '#E5484D', glyph: '▶', minutes: 48 },
  { id: 'ig', name: '인스타그램', color: '#D6409F', glyph: '◎', minutes: 31 },
  { id: 'wt', name: '네이버웹툰', color: '#30A46C', glyph: 'W', minutes: 22 },
  { id: 'tt', name: '틱톡', color: '#1C2024', glyph: '♪', minutes: 9 },
];

export const allApps: App[] = [
  { id: 'dict', name: '네이버 사전', color: '#30A46C', glyph: '사', minutes: 14, group: '사전' },
  { id: 'papago', name: '파파고', color: '#3E63DD', glyph: 'P', minutes: 4, group: '사전' },
  { id: 'ebs', name: 'EBSi', color: '#0090FF', glyph: 'E', minutes: 0, group: '인강' },
  { id: 'mega', name: '메가스터디', color: '#E54666', glyph: 'M', minutes: 8, group: '인강' },
  { id: 'class101', name: '클래스101', color: '#F76B15', glyph: 'C', minutes: 0, group: '인강' },
  { id: 'goodnotes', name: '굿노트', color: '#8E4EC6', glyph: 'G', minutes: 0, group: '필기' },
  { id: 'notion', name: '노션', color: '#1C2024', glyph: 'N', minutes: 0, group: '필기' },
  { id: 'anki', name: 'Anki', color: '#5B5BD6', glyph: 'A', minutes: 0, group: '암기' },
];
export const studyAppIds = ['dict', 'ebs', 'mega'];

// 최근 7일(월~일), 마지막이 오늘(미확정)
export const week = [
  { day: '목', usedMin: 210, focusMin: 40 },
  { day: '금', usedMin: 165, focusMin: 95 },
  { day: '토', usedMin: 190, focusMin: 20 },
  { day: '일', usedMin: 150, focusMin: 60 },
  { day: '월', usedMin: 172, focusMin: 120 },
  { day: '화', usedMin: 140, focusMin: 100 },
  { day: '오늘', usedMin: 70, focusMin: 75 },
];
export const lastWeekAvgMin = 205;
export const bestStreak = 6;

export const nudges = {
  shortsReels: { app: '유튜브 쇼츠', line: '쇼츠 3분째야. 한 숨 쉬고 갈까?' },
  webtoon: { app: '네이버웹툰', line: '벌써 3화째야. 다음 화는 공부 하나 끝내고 볼까?' },
  appHopping: { app: '앱 전환', line: '1분에 앱을 5번 옮겼어. 뭐 찾는 중이야?' },
  videoSkipping: { app: '유튜브', line: '영상을 6개째 넘기고 있어. 하나만 골라 볼래?' },
  afterLimit: { app: '인스타그램', line: '오늘 몫은 다 썼어. 내일 또 보자.' },
};
