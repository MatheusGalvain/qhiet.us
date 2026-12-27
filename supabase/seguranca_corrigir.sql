-- ══════════════════════════════════════════════════════════════
-- QHIETHUS: travas de segurança do banco
--
-- ORDEM IMPORTANTE: publique primeiro o código novo, depois rode este arquivo.
-- O código antigo lê o texto dos artigos por um caminho que é fechado aqui.
--
-- Não apaga nem altera nenhum usuário, plano, senha, XP ou conteúdo.
-- Pode rodar de novo sem problema. Se algo falhar, nada é aplicado.
-- ══════════════════════════════════════════════════════════════
begin;

-- ─── 1. Perfil: só o servidor escreve ─────────────────────────
-- Antes, quem estivesse logado podia mudar qualquer coluna do próprio
-- perfil, inclusive o plano e o is_admin.
revoke insert, update, delete, truncate on public.profiles from anon, authenticated;

-- Conta nova nasce sempre gratuita, mesmo que o cadastro peça outro plano.
create or replace function public.perfil_novo_gratuito()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.plan                   := 'profano';
  new.plans                  := '{}';
  new.is_subscriber          := false;
  new.is_admin               := false;
  new.xp_total               := 0;
  new.xp_by_domain           := '{}';
  new.stripe_customer_id     := null;
  new.stripe_subscription_id := null;
  new.name                   := left(coalesce(new.name, ''), 60);
  return new;
end;
$$;
drop trigger if exists perfil_novo_gratuito on public.profiles;
create trigger perfil_novo_gratuito
  before insert on public.profiles
  for each row execute function public.perfil_novo_gratuito();

-- ─── 2. Texto das transmissões: só o servidor lê ──────────────
-- Título, resumo e categorias continuam públicos. A coluna "content" não.
-- Coluna criada no futuro precisa ser liberada: basta rodar este arquivo de novo.
do $$
declare colunas text;
begin
  select string_agg(quote_ident(column_name), ', ') into colunas
    from information_schema.columns
   where table_schema = 'public' and table_name = 'transmissoes' and column_name <> 'content';
  execute 'revoke all on public.transmissoes from anon, authenticated';
  execute format('grant select (%s) on public.transmissoes to anon, authenticated', colunas);
end $$;

-- Rascunho não aparece para ninguém fora do painel
drop policy if exists "so_publicadas" on public.transmissoes;
create policy "so_publicadas" on public.transmissoes
  as restrictive for select to anon, authenticated using (status = 'published');

-- ─── 3. Tabelas que só o servidor usa ─────────────────────────
-- Respostas do quiz, chaves dos arquivos PDF e configurações do site
do $$
declare t text;
begin
  foreach t in array array['quizzes', 'biblioteca', 'monthly_books', 'site_settings'] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon, authenticated', t);
      execute format('alter table public.%I enable row level security', t);
    end if;
  end loop;
end $$;
do $$ begin
  if to_regclass('public.site_settings') is not null then
    drop policy if exists "admin_all" on public.site_settings;
  end if;
end $$;

-- ─── 4. XP, progresso e anotações: leitura sim, escrita não ───
do $$
declare t text;
begin
  foreach t in array array[
    'xp_events', 'reading_history', 'user_trail_progress', 'user_trail_completions',
    'user_grimoire', 'biblioteca_progress', 'pix_passes', 'trails', 'trail_transmissoes',
    'categories', 'category_content', 'biblioteca_categorias'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;

-- ─── 5. "Concluir leitura": o XP vem do artigo, não do navegador ─
-- A função original é mantida como está, só fica interna.
do $$
begin
  if to_regprocedure('public.complete_reading_interna(uuid,integer)') is null
     and to_regprocedure('public.complete_reading(uuid,integer)') is not null then
    alter function public.complete_reading(uuid, integer) rename to complete_reading_interna;
  end if;
end $$;
revoke execute on function public.complete_reading_interna(uuid, integer) from public, anon, authenticated;

create or replace function public.complete_reading(p_transmissao_id uuid, p_xp integer default 50)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_xp     integer;
  v_access text;
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;

  -- p_xp é ignorado de propósito: vale o valor cadastrado no artigo
  select xp_reward, access into v_xp, v_access
    from public.transmissoes where id = p_transmissao_id and status = 'published';
  if not found then
    return jsonb_build_object('success', false, 'error', 'not_found');
  end if;

  if v_access = 'locked' and not exists (
    select 1 from public.profiles
     where id = auth.uid() and (plan in ('iniciado', 'adepto') or is_admin)
  ) then
    return jsonb_build_object('success', false, 'error', 'forbidden');
  end if;

  return public.complete_reading_interna(p_transmissao_id, coalesce(v_xp, 30));
end;
$$;
revoke execute on function public.complete_reading(uuid, integer) from public, anon;
grant  execute on function public.complete_reading(uuid, integer) to authenticated;

-- ─── 6. Arquivos: abrir pelo link sim, listar a pasta não ─────
do $$
begin
  drop policy if exists "livros_public_read" on storage.objects;
  drop policy if exists "biblioteca_covers_public_read" on storage.objects;
exception when insufficient_privilege then
  raise notice 'Remova as policies livros_public_read e biblioteca_covers_public_read em Storage > Policies';
end $$;

commit;

notify pgrst, 'reload schema';
