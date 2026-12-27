-- ══════════════════════════════════════════════════════════════
-- QHIETHUS — Pix avulso (30 dias de acesso por pagamento)
-- Execute no Supabase SQL Editor ANTES do deploy. Pode rodar mais de uma vez.
--
-- Por que não é assinatura: contas Stripe brasileiras só têm Pix avulso;
-- o Pix Automático (recorrente) não está disponível para elas.
-- ══════════════════════════════════════════════════════════════

-- 1. Um registro por pagamento Pix confirmado
create table if not exists public.pix_passes (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references public.profiles(id) on delete cascade,
  plan                     text not null check (plan in ('iniciado', 'adepto', 'acervo')),
  stripe_session_id        text not null unique,   -- impede ativar 2x o mesmo pagamento
  stripe_payment_intent_id text,
  amount_cents             int,
  starts_at                timestamptz not null,
  expires_at               timestamptz not null,
  status                   text not null default 'active' check (status in ('active', 'expired', 'refunded')),
  created_at               timestamptz not null default now()
);

create index if not exists pix_passes_user_idx   on public.pix_passes (user_id);
create index if not exists pix_passes_expiry_idx on public.pix_passes (expires_at) where status = 'active';
create index if not exists pix_passes_pi_idx     on public.pix_passes (stripe_payment_intent_id);

-- O usuário só lê os próprios passes. Sem policy de escrita: só o servidor grava.
alter table public.pix_passes enable row level security;
drop policy if exists "Users can view own pix passes" on public.pix_passes;
create policy "Users can view own pix passes"
  on public.pix_passes for select using (auth.uid() = user_id);

-- 2. Recalcula o acesso do perfil: planos atuais − removidos + passes Pix vigentes
create or replace function public.sync_pix_access(p_user uuid, p_removed text[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_plan  text;
  v_plans text[];
begin
  select plan, coalesce(plans, '{}') into v_plan, v_plans
    from public.profiles where id = p_user for update;
  if not found then return; end if;

  -- mesma regra do resolvePlans() em lib/plans.ts
  if v_plan = 'adepto' then
    v_plans := array['adepto'];
  elsif cardinality(v_plans) = 0 and v_plan is distinct from 'profano' then
    v_plans := array[v_plan];
  end if;

  select coalesce(array_agg(distinct p), '{}') into v_plans
  from (
    select unnest(v_plans) as p
    except
    select unnest(p_removed)
    union
    select plan from public.pix_passes
     where user_id = p_user and status = 'active' and expires_at > now()
  ) t
  where p in ('iniciado', 'adepto', 'acervo');

  if 'adepto' = any(v_plans) then v_plans := array['adepto']; end if;

  update public.profiles set
    plans = v_plans,
    plan  = case
              when 'adepto'   = any(v_plans) then 'adepto'
              when 'iniciado' = any(v_plans) then 'iniciado'
              when 'acervo'   = any(v_plans) then 'acervo'
              else 'profano'
            end,
    is_subscriber = cardinality(v_plans) > 0
  where id = p_user;
end;
$$;

-- 3. Libera o acesso após o pagamento. Retorna true só na primeira vez.
--    Renovação antecipada soma os dias ao fim do período atual.
create or replace function public.grant_pix_pass(
  p_user uuid, p_plan text, p_session text, p_payment_intent text, p_amount int, p_days int
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_start timestamptz;
begin
  perform 1 from public.profiles where id = p_user for update;
  if not found then raise exception 'perfil % não encontrado', p_user; end if;

  select greatest(now(), coalesce(max(expires_at), now())) into v_start
    from public.pix_passes
   where user_id = p_user and plan = p_plan and status = 'active';

  insert into public.pix_passes
    (user_id, plan, stripe_session_id, stripe_payment_intent_id, amount_cents, starts_at, expires_at)
  values
    (p_user, p_plan, p_session, p_payment_intent, p_amount, v_start, v_start + make_interval(days => p_days))
  on conflict (stripe_session_id) do nothing;
  if not found then return false; end if;

  perform public.sync_pix_access(p_user, '{}');
  return true;
end;
$$;

-- 4. Reembolso total: encerra o passe e puxa para trás as renovações já pagas
create or replace function public.refund_pix_pass(p_payment_intent text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v public.pix_passes;
  v_left interval;
begin
  select * into v from public.pix_passes
   where stripe_payment_intent_id = p_payment_intent and status <> 'refunded' for update;
  if not found then return false; end if;

  update public.pix_passes set status = 'refunded' where id = v.id;

  v_left := v.expires_at - greatest(now(), v.starts_at);
  if v_left > interval '0' then
    update public.pix_passes
       set starts_at = starts_at - v_left, expires_at = expires_at - v_left
     where user_id = v.user_id and plan = v.plan and status = 'active' and starts_at >= v.expires_at;
  end if;

  if v.status = 'active' then
    perform public.sync_pix_access(v.user_id, array[v.plan]);
  end if;
  return true;
end;
$$;

-- 5. Encerra os passes vencidos
create or replace function public.expire_pix_passes()
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
begin
  for r in
    with done as (
      update public.pix_passes set status = 'expired'
       where status = 'active' and expires_at <= now()
      returning user_id, plan
    )
    select user_id, array_agg(distinct plan) as plans from done group by user_id
  loop
    perform public.sync_pix_access(r.user_id, r.plans);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Só o servidor (service_role) pode chamar estas funções
revoke execute on function public.sync_pix_access(uuid, text[])                         from public, anon, authenticated;
revoke execute on function public.grant_pix_pass(uuid, text, text, text, int, int)      from public, anon, authenticated;
revoke execute on function public.refund_pix_pass(text)                                 from public, anon, authenticated;
revoke execute on function public.expire_pix_passes()                                   from public, anon, authenticated;
grant  execute on function public.grant_pix_pass(uuid, text, text, text, int, int)      to service_role;
grant  execute on function public.refund_pix_pass(text)                                 to service_role;
grant  execute on function public.expire_pix_passes()                                   to service_role;

-- 6. Agenda: verifica vencimentos a cada hora
create extension if not exists pg_cron;
select cron.schedule('qhiethus-expire-pix', '7 * * * *', 'select public.expire_pix_passes()');
