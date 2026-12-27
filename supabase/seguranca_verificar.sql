-- ══════════════════════════════════════════════════════════════
-- QHIETHUS: conferência de segurança (só leitura, não muda nada)
-- Rode no SQL Editor. O ideal é aparecerem só as linhas "conferir".
-- ══════════════════════════════════════════════════════════════
with exposto as (select unnest(array['anon', 'authenticated']) as papel),
tabelas as (
  select c.oid, c.relname, c.relrowsecurity
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r'
)
select 'PROBLEMA' as nivel, 'Tabela sem RLS' as item, relname::text as onde, '' as detalhe
  from tabelas where not relrowsecurity
union all
select 'PROBLEMA', 'Usuário pode alterar perfil', 'profiles', papel
  from exposto where has_any_column_privilege(papel, 'public.profiles', 'UPDATE')
                  or has_table_privilege(papel, 'public.profiles', 'INSERT')
union all
select 'PROBLEMA', 'Texto pago legível fora do site', 'transmissoes.content', papel
  from exposto where has_column_privilege(papel, 'public.transmissoes', 'content', 'SELECT')
union all
select 'PROBLEMA', 'Policy de escrita aberta', tablename::text, policyname::text
  from pg_policies
 where schemaname = 'public' and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE')
   and coalesce(with_check, qual) = 'true' and permissive = 'PERMISSIVE'
union all
select 'PROBLEMA', 'Pasta de arquivos pode ser listada', 'storage.objects', policyname::text
  from pg_policies
 where schemaname = 'storage' and tablename = 'objects' and cmd in ('SELECT', 'ALL') and qual not ilike '%auth.%'
union all
select 'conferir', 'Função com poder total aberta a visitantes', p.proname::text, pg_get_function_identity_arguments(p.oid)
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prosecdef and p.prorettype <> 'trigger'::regtype
   and has_function_privilege('anon', p.oid, 'EXECUTE')
union all
select 'conferir', 'Conta com poder de admin', email::text, 'criada em ' || created_at::date
  from public.profiles where is_admin
union all
select 'conferir', 'Plano pago sem pagamento registrado', email::text, plan || ', criada em ' || created_at::date
  from public.profiles p
 where (plan <> 'profano' or is_subscriber) and not is_admin
   and stripe_subscription_id is null
   and not exists (select 1 from public.pix_passes x where x.user_id = p.id)
order by 1 desc, 2;
