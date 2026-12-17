-- 챌린지 참여권 연속 기록(항목 119, docs/v6/plus-week/design.md 1-4·3-3).
-- 열쇠는 참여권 결제 ID(iOS 거래 ID · Android purchaseToken). 계정 없이 그 ID를 아는 기기만 기록을 읽고 쓴다.
-- 서버는 기기 시계를 믿지 않는다: 주차는 한 번에 1씩만, 지난 주 시작에서 7일(−2시간 여유)이 지나야 오른다.
-- 표는 직접 못 읽고 아래 security definer 함수로만(랭킹과 같은 방식).

create table public.challenge_runs (
  id text primary key check (char_length(id) between 10 and 4096),
  week int not null check (week >= 1),
  week_start timestamptz not null,
  status text not null check (status in ('active', 'ended')),
  best int not null default 0,
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.challenge_runs enable row level security;
-- 정책 없음 = 클라이언트 직접 접근 불가

create function public.challenge_get(p_id text)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object('now', now(), 'run', (select state from public.challenge_runs where id = p_id));
$$;

create function public.challenge_save(p_id text, p_week int, p_week_start timestamptz, p_status text, p_best int, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  prev public.challenge_runs;
begin
  if p_id is null or char_length(p_id) < 10 then raise exception 'bad id'; end if;
  select * into prev from public.challenge_runs where id = p_id for update;
  if not found then
    -- 첫 기록: 1주차로만 시작한다(다른 기기에서 중간 주차를 지어내지 못하게)
    if p_week <> 1 then return jsonb_build_object('now', now(), 'ok', false, 'reason', 'first week must be 1'); end if;
    if p_week_start > now() + interval '2 days' or p_week_start < now() - interval '2 days' then
      return jsonb_build_object('now', now(), 'ok', false, 'reason', 'bad start');
    end if;
    insert into public.challenge_runs (id, week, week_start, status, best, state)
      values (p_id, p_week, p_week_start, p_status, p_best, p_state);
    return jsonb_build_object('now', now(), 'ok', true);
  end if;
  if prev.status = 'ended' and p_status = 'active' then
    return jsonb_build_object('now', now(), 'ok', false, 'reason', 'ended');
  end if;
  if p_week < prev.week then return jsonb_build_object('now', now(), 'ok', false, 'reason', 'week went back'); end if;
  if p_week > prev.week then
    -- 며칠 안 켰다가 여러 주를 한 번에 판정할 수 있다: 오른 주차만큼 7일씩 지나야 한다
    if now() < prev.week_start + make_interval(days => 7 * (p_week - prev.week)) - interval '2 hours' then
      return jsonb_build_object('now', now(), 'ok', false, 'reason', 'too early');
    end if;
    if p_week_start < prev.week_start + make_interval(days => 7 * (p_week - prev.week)) - interval '2 hours' then
      return jsonb_build_object('now', now(), 'ok', false, 'reason', 'bad start');
    end if;
  end if;
  update public.challenge_runs
    set week = p_week, week_start = p_week_start, status = p_status, best = greatest(best, p_best), state = p_state, updated_at = now()
    where id = p_id;
  return jsonb_build_object('now', now(), 'ok', true);
end $$;

revoke all on function public.challenge_get(text) from public;
revoke all on function public.challenge_save(text, int, timestamptz, text, int, jsonb) from public;
grant execute on function public.challenge_get(text) to anon, authenticated;
grant execute on function public.challenge_save(text, int, timestamptz, text, int, jsonb) to anon, authenticated;
