/** iOS 잠금 화면의 'Fokko 열기'는 device-activity:// 로 앱을 연다 → 홈으로. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (path.startsWith('device-activity:')) return '/';
  return path;
}
