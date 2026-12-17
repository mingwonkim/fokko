-- 챌린지 기록 함수 시험(tool/test_challenge_sql.sh 가 임시 Postgres 에서 돌린다)
do $$
declare r jsonb; id text := 'test-purchase-token-0001';
begin
  r := public.challenge_save(id, 2, now(), 'active', 0, '{}'::jsonb);
  if (r->>'ok')::boolean then raise exception 'FAIL: 첫 기록은 1주차만'; end if;
  r := public.challenge_save(id, 1, now(), 'active', 0, '{"week":1}'::jsonb);
  if not (r->>'ok')::boolean then raise exception 'FAIL: 1주차 시작 %', r; end if;
  r := public.challenge_get(id);
  if (r->'run'->>'week')::int <> 1 or r->>'now' is null then raise exception 'FAIL: 불러오기 %', r; end if;
  r := public.challenge_save(id, 2, now() + interval '7 days', 'active', 1, '{"week":2}'::jsonb);
  if (r->>'ok')::boolean then raise exception 'FAIL: 7일 전에 주차가 오르면 안 됨'; end if;
  update public.challenge_runs set week_start = now() - interval '15 days' where challenge_runs.id = 'test-purchase-token-0001';
  r := public.challenge_save(id, 3, now() - interval '1 day', 'active', 2, '{"week":3}'::jsonb);
  if not (r->>'ok')::boolean then raise exception 'FAIL: 두 주 지나면 두 주차 %', r; end if;
  r := public.challenge_save(id, 2, now(), 'active', 2, '{}'::jsonb);
  if (r->>'ok')::boolean then raise exception 'FAIL: 주차가 내려가면 안 됨'; end if;
  r := public.challenge_save(id, 3, now() - interval '1 day', 'ended', 2, '{"week":3,"status":"ended"}'::jsonb);
  if not (r->>'ok')::boolean then raise exception 'FAIL: 끝내기 %', r; end if;
  r := public.challenge_save(id, 3, now() - interval '1 day', 'active', 2, '{}'::jsonb);
  if (r->>'ok')::boolean then raise exception 'FAIL: 끝난 기록을 되살리면 안 됨'; end if;
  if (public.challenge_get('nobody-0000000000')->'run') <> 'null'::jsonb then raise exception 'FAIL: 없는 ID'; end if;
  raise notice 'CHALLENGE SQL TESTS PASSED';
end $$;
