// 집중 기록 화면 조각: 막대·태그별·달력(잔디)·골든타임·세션 목록. 숫자는 모두 domain/records 에서.
import { View } from 'react-native';
import { Bar, Card, Text } from '@/ui/kit';
import { color, pastel, radius, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { byTag, goldenTime, monthGrid, sessionsIn, type Session } from '@/domain/records';
import type { Tag } from '@/data/settings';

const HEAT = [color.surfaceMuted, pastel.blush.edge, pastel.blush.mid, pastel.blush.strong, color.accent];
const hm = (t: number) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

/** 칸별 세로 막대. 값이 없으면 홈만 */
export function Bars({ items, highlight }: { items: { label: string; value: number }[]; highlight?: number }) {
  const max = Math.max(30, ...items.map((x) => x.value));
  const every = items.length > 12 ? Math.ceil(items.length / 8) : 1; // 칸이 많으면 이름은 띄엄띄엄
  return (
    <View style={{ gap: space.s }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: items.length > 12 ? 2 : space.s }}>
        {items.map((x, i) => (
          <View key={i} accessibilityLabel={`${x.label} ${formatMinutes(x.value)}`} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', backgroundColor: color.surfaceMuted, borderRadius: radius.s / 2, overflow: 'hidden' }}>
            <View style={{ height: `${(x.value / max) * 100}%`, backgroundColor: i === highlight ? color.accent : pastel.blush.mid, borderRadius: radius.s / 2 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: items.length > 12 ? 2 : space.s }}>
        {items.map((x, i) => <Text key={i} v="caption" c={color.inkSub} center style={{ flex: 1 }}>{i % every === 0 ? x.label : ''}</Text>)}
      </View>
    </View>
  );
}

export function TagBreakdown({ log, from, to, tags }: { log: Session[]; from: number; to: number; tags: Tag[] }) {
  const rows = byTag(log, from, to);
  if (!rows.length || (rows.length === 1 && rows[0].tag === null)) return null;
  const max = rows[0].minutes;
  const name = (id: string | null) => (id === null ? '태그 없음' : tags.find((g) => g.id === id)?.name ?? '지운 태그');
  return (
    <Card style={{ gap: space.l }}>
      <Text v="label" c={color.inkSub}>태그별</Text>
      {rows.map((r) => (
        <View key={r.tag ?? 'none'} style={{ gap: space.s }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text v="bodyStrong" c={r.tag ? pastel.lilac.ink : color.inkSub}>{r.tag ? `# ${name(r.tag)}` : name(null)}</Text>
            <Text v="label" num c={color.inkSub}>{formatMinutes(r.minutes)}</Text>
          </View>
          <Bar ratio={r.minutes / max} fill={pastel.lilac.strong} track={pastel.lilac.edge} h={8} />
        </View>
      ))}
    </Card>
  );
}

/** 한 달 잔디: 날마다 점 하나, 진할수록 오래 집중(숫자 없음). 오늘은 테두리 */
export function MonthHeat({ log, monthFrom }: { log: Session[]; monthFrom: number }) {
  const cells = monthGrid(log, monthFrom);
  const today = new Date().setHours(0, 0, 0, 0);
  const m = new Date(monthFrom);
  return (
    <Card style={{ gap: space.m }}>
      <Text v="label" c={color.inkSub}>{m.getMonth() + 1}월 달력</Text>
      <View style={{ flexDirection: 'row' }}>
        {['월', '화', '수', '목', '금', '토', '일'].map((d) => <Text key={d} v="caption" c={color.inkSub} center style={{ flex: 1 }}>{d}</Text>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((c, i) => (
          <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 4 }}>
            {c ? (
              <View accessibilityLabel={`${c.date}일 ${formatMinutes(c.minutes)}`} style={{ flex: 1, borderRadius: radius.s / 2, backgroundColor: HEAT[c.level], borderWidth: c.day === today ? 2 : 0, borderColor: color.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Text v="caption" c={c.level >= 3 ? color.onDark : color.inkSub}>{c.date}</Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </Card>
  );
}

export function GoldenTime({ log, from, to }: { log: Session[]; from: number; to: number }) {
  const g = goldenTime(log, from, to);
  if (!g.best) return null;
  const items = g.hours.map((v, h) => ({ label: h % 6 === 0 ? `${h}시` : '', value: v }));
  return (
    <Card tint="butter" style={{ gap: space.m }}>
      <Text v="label" c={pastel.butter.ink} style={{ fontWeight: '700' }}>골든타임</Text>
      <Text v="heading">{g.best.start}시~{g.best.start + 2}시에 가장 잘 집중했어요</Text>
      <Bars items={items} highlight={g.best.start} />
    </Card>
  );
}

export function SessionList({ log, from, to, tags }: { log: Session[]; from: number; to: number; tags: Tag[] }) {
  const list = sessionsIn(log, from, to).slice(0, 50);
  if (!list.length) return null;
  const multiDay = to - from > 86_400_000 * 1.5;
  return (
    <Card style={{ paddingVertical: space.xs }}>
      {list.map((x, i) => {
        const d = new Date(x.start);
        const tag = x.tag ? tags.find((g) => g.id === x.tag)?.name ?? '지운 태그' : null;
        return (
          <View key={x.start} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 60, borderBottomWidth: i === list.length - 1 ? 0 : 1.5, borderBottomColor: color.hair }}>
            <Text v="caption" num c={color.inkSub} style={{ width: 64 }}>{multiDay ? `${d.getMonth() + 1}/${d.getDate()} ` : ''}{hm(x.start)}</Text>
            <View style={{ flex: 1 }}>
              <Text v="body" lines={1}>{x.task || '집중'}</Text>
              {tag || x.done === false ? <Text v="caption" c={color.inkSub}>{[tag && `# ${tag}`, x.done === false && '중간에 끝냄'].filter(Boolean).join(' · ')}</Text> : null}
            </View>
            <Text v="label" num c={color.inkSub}>{formatMinutes((x.end - x.start) / 60_000)}</Text>
          </View>
        );
      })}
    </Card>
  );
}
