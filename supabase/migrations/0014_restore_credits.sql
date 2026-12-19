-- 생성 실패 시 크레딧 자동 환불 (2026-12-19)
--
-- 12/19 OpenAI 잔액이 0 이 되자 크레딧은 빠지고 그림은 안 나왔다(운영자 계정 2개 차감).
-- 그동안은 "같은 작업 번호로 다시 누르면 추가 차감 없음"에만 기대서, 고객이 다시 안 누르고 떠나면 크레딧을 잃었다.
-- 이제 서버가 크레딧을 뺀 뒤 생성이 실패하면(5xx) 바로 돌려준다.
--   · 돌려줄 때 원래 차감 줄의 ref 뒤에 '#restored-<id>' 를 붙인다 → 같은 작업 번호로 다시 누르면 새로 1개 차감(한 번 성공에 1개 원칙 유지).
--   · 돌려준 기록은 type 'restore', ref 'restore:<원래 ref>#<차감 줄 id>'.
--   · 돌려준 1개는 결제 크레딧처럼 기한이 없다(무료분이었는지 정확히 알 수 없어 고객에게 유리한 쪽으로).
--   · 'refund:' 접두사는 Polar 환불 회수(polar-webhook)가 쓰므로 겹치지 않게 'restore' 를 쓴다.
--
-- 실행: Supabase SQL Editor 에 이 파일 전체를 붙여 실행 → 맨 아래 확인 select 결과를 본다.

-- ① 원장 종류 추가: restore(생성 실패 환불)
alter table public.credit_transactions drop constraint if exists credit_transactions_type_check;
alter table public.credit_transactions
  add constraint credit_transactions_type_check
  check (type in (
    'charge',
    'deduct',
    'bonus',
    'expire',
    'restore'
  ));

-- ② 환불 함수(서버 전용)
create or replace function public.restore_credits(
  p_user_id uuid,
  p_ref     text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id      bigint;
  v_amount  integer;
  v_balance integer;
begin
  if p_user_id is null or p_ref is null then
    return jsonb_build_object('restored', false, 'reason', 'bad_args');
  end if;

  -- 차감과 같은 잠금 순서(잔액 행 먼저)
  select balance into v_balance from public.user_credits where user_id = p_user_id for update;

  select id, amount into v_id, v_amount
    from public.credit_transactions
   where user_id = p_user_id and type = 'deduct' and ref = p_ref
   for update;
  if v_id is null then
    return jsonb_build_object('restored', false, 'reason', 'not_found', 'balance', coalesce(v_balance, 0));
  end if;

  update public.credit_transactions set ref = p_ref || '#restored-' || v_id where id = v_id;

  insert into public.user_credits as uc (user_id, balance, updated_at)
  values (p_user_id, v_amount, now())
  on conflict (user_id) do update set balance = uc.balance + excluded.balance, updated_at = now()
  returning uc.balance into v_balance;

  insert into public.credit_transactions (user_id, type, amount, balance_after, ref)
  values (p_user_id, 'restore', v_amount, v_balance, 'restore:' || p_ref || '#' || v_id);

  return jsonb_build_object('restored', true, 'amount', v_amount, 'balance', v_balance);
end;
$$;
revoke execute on function public.restore_credits(uuid, text) from public, anon, authenticated;
grant  execute on function public.restore_credits(uuid, text) to service_role;

-- ③ 12/19 OpenAI 잔액 0 때 빠진 운영자 계정 2개 돌려주기
select public.restore_credits(
  'a58974cb-203e-4d12-a04a-051ed5d805c4'::uuid,
  '21f714a8-9b62-443f-8d1e-747fda99d169'
);
select public.restore_credits(
  'a58974cb-203e-4d12-a04a-051ed5d805c4'::uuid,
  '192be4ba-6c39-4635-be95-c02c1c6d3c3e'
);

-- 확인: functions=1, restored=2, balance 가 2 늘어 있으면 성공
select
  (select count(*) from pg_proc where proname = 'restore_credits' and pronamespace = 'public'::regnamespace) as functions,
  (select count(*) from public.credit_transactions where type = 'restore' and user_id = 'a58974cb-203e-4d12-a04a-051ed5d805c4') as restored,
  (select balance from public.user_credits where user_id = 'a58974cb-203e-4d12-a04a-051ed5d805c4') as balance;
