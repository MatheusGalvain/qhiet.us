import { redirect } from 'next/navigation'
import { getAcervo, getLivrosMensais, getNomesTrilhas, getTrilhas } from '@/lib/conteudo'
import { comConta } from '@/lib/sessao'
import { createServiceClient } from '@/lib/supabase/server'
import { getCategoryLabelMap, resolveCategoryLabel, resolveCategorySymbol } from '@/lib/getCategoryLabelMap'
import type { CategoryLabelMap } from '@/lib/getCategoryLabelMap'
import Link from 'next/link'
import type { Profile } from '@/types'
import Conta from '@/components/perfil/Conta'
import Contador from '@/components/perfil/Contador'
import { canAccess, canAccessAny, resolvePlans, PLAN_META } from '@/lib/plans'
import { getActivePixPasses, PIX_PASS_DAYS } from '@/lib/pix'
import { getRank, getNextRank, RANK_THRESHOLDS, formatDatePT, formatNumber, getCategorySymbol, padNumber } from '@/lib/utils'
import type { Metadata } from 'next'
import ActivityHeatmap from '@/components/perfil/ActivityHeatmap'
import Imagem from '@/components/ui/Imagem'
import ProfileSidebar from '@/components/perfil/ProfileSidebar'

export const metadata: Metadata = { title: 'Perfil' }
export const revalidate = 0

const HISTORY_PER_PAGE = 5

async function getData(page: number) {
  const from = (page - 1) * HISTORY_PER_PAGE
  const ano  = new Date().getFullYear()

  // Tudo de uma vez, junto com a confirmação do login. Em fila eram 14 idas ao banco.
  const conta = await comConta(async (uid, supabase) => {
    const service = createServiceClient()
    const [historico, conclusoes, progresso, atividade, pixPasses, livros, trilhas, nomes, acervo] = await Promise.all([
      supabase
        .from('xp_events')
        .select('*, transmissoes(number, title, categories, slug)', { count: 'exact' })
        .eq('user_id', uid)
        .not('transmissao_id', 'is', null)
        .order('created_at', { ascending: false })
        .range(from, from + HISTORY_PER_PAGE - 1),
      service
        .from('user_trail_completions')
        .select('trail_id, xp_earned, completed_at')
        .eq('user_id', uid)
        .order('completed_at', { ascending: false }),
      service
        .from('user_trail_progress')
        .select('trail_id, transmissao_id')
        .eq('user_id', uid),
      supabase
        .from('reading_history')
        .select('created_at')
        .eq('user_id', uid)
        .gte('created_at', new Date(ano, 0, 1).toISOString())
        .lte('created_at', new Date(ano, 11, 31, 23, 59, 59).toISOString()),
      getActivePixPasses(uid).catch(() => []),
      getLivrosMensais().catch(() => []),
      getTrilhas().catch(() => []),
      getNomesTrilhas().catch(() => ({} as Record<string, any>)),
      getAcervo().catch(() => []),
    ])
    return { historico, conclusoes, progresso, atividade, pixPasses, livros, trilhas, nomes, acervo }
  })
  if (!conta) redirect('/login')

  const { user, dados } = conta
  let profile = conta.perfil

  // Auto-create profile if it doesn't exist (e.g. trigger not fired, or first login)
  if (!profile) {
    const { data: created, error: createError } = await createServiceClient()
      .from('profiles')
      .upsert({
        id:    user.id,
        email: user.email ?? '',
        name:  user.user_metadata?.name ?? (user.email ?? 'Usuário').split('@')[0],
        plan:  'profano', // Always start unpaid — Stripe webhook sets actual plan
      }, { onConflict: 'id', ignoreDuplicates: false })
      .select()
      .single()

    if (createError || !created) {
      // Schema provavelmente não foi aplicado — redireciona com mensagem
      redirect('/login?error=schema_missing')
    }

    profile = created
  }

  // Iniciado/Adepto veem todos os livros do mês; os outros, só os gratuitos
  const activePlans = resolvePlans((profile as any)?.plans, profile?.plan)
  const todosLivros = canAccessAny(activePlans, 'transmissoes_exclusivas')
  const books = dados.livros
    .filter(l => todosLivros || (l.plan_access ?? []).includes('profano') || l.plan === 'profano')
    .slice(0, 12)

  // Trail completions — badges para todos os usuários
  const conclusoes: any[] = dados.conclusoes.data ?? []
  const trailCompletions = conclusoes.map(c => ({
    xp_earned: c.xp_earned,
    completed_at: c.completed_at,
    trails: dados.nomes[c.trail_id] ?? null,
  }))

  // Trails in progress (started but not yet completed)
  const concluidas = new Set(conclusoes.map(c => c.trail_id))
  const feitas: Record<string, number> = {}
  for (const linha of (dados.progresso.data ?? []) as any[]) {
    if (!concluidas.has(linha.trail_id)) feitas[linha.trail_id] = (feitas[linha.trail_id] ?? 0) + 1
  }
  const trailsInProgress = dados.trilhas.filter(t => feitas[t.id]).map(t => ({
    id: t.id as string,
    title: t.title as string,
    category: (t.category ?? '') as string,
    done: feitas[t.id],
    total: (t.trail_transmissoes ?? []).length as number,
  }))

  // Mapa de atividade do ano: data → quantidade
  const activityMap: Record<string, number> = {}
  for (const row of (dados.atividade.data ?? []) as any[]) {
    const date = row.created_at.slice(0, 10) // YYYY-MM-DD
    activityMap[date] = (activityMap[date] ?? 0) + 1
  }

  const historyTotal = dados.historico.count ?? 0

  return {
    // Passe Pix do plano atual (null para quem assina no cartão)
    pixPass: dados.pixPasses.find(p => p.plan === profile!.plan) ?? null,
    profile: profile as Profile,
    xpEvents: (dados.historico.data ?? []) as any[],
    books,
    activityMap,
    totalActiveDays: Object.keys(activityMap).length,
    historyTotal,
    totalPages: Math.max(1, Math.ceil(historyTotal / HISTORY_PER_PAGE)),
    currentPage: page,
    trailCompletions,
    trailsInProgress,
    bookCount: dados.acervo.length,
    activePlans,
  }
}

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: { page?: string; erro?: string }
}) {
  const page = Math.max(1, parseInt(searchParams?.page ?? '1', 10) || 1)
  const [{ pixPass, profile, xpEvents, books, activityMap, totalActiveDays, historyTotal, totalPages, currentPage, trailCompletions, trailsInProgress, bookCount, activePlans }, labelMap] = await Promise.all([getData(page), getCategoryLabelMap()])
  const rank = getRank(profile.xp_total)
  const nextRank = getNextRank(profile.xp_total)
  const xpToNext = nextRank ? nextRank.min - profile.xp_total : 0
  const xpProgress = nextRank
    ? ((profile.xp_total - rank.min) / (nextRank.min - rank.min)) * 100
    : 100

  const planMeta = PLAN_META[profile.plan ?? 'profano']
  const memberSince = (profile as any).created_at
    ? new Date((profile as any).created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    : null
  const domainEntries = Object.entries(profile.xp_by_domain ?? {})
    .filter(([, xp]) => Number(xp) > 30)
    .map(([cat, xp]) => ({ cat, xp: Number(xp), label: resolveCategoryLabel(cat, labelMap), symbol: resolveCategorySymbol(cat, labelMap) ?? getCategorySymbol(cat) }))
    .sort((a, b) => b.xp - a.xp)
  const maxDomain = Math.max(1, ...domainEntries.map(d => d.xp))
  const rankIndex = RANK_THRESHOLDS.findIndex(r => r.name === rank.name)
  const sec = { marginBottom: 'clamp(40px,5vw,60px)', scrollMarginTop: 'calc(var(--nav-h) + 8px)' } as React.CSSProperties
  const canTrilhas = canAccessAny(activePlans, 'trilhas') || canAccessAny(activePlans, 'acervo')

  return (
    <div className="profile-layout">

      <ProfileSidebar
        name={profile.name}
        email={profile.email}
        plan={profile.plan ?? 'profano'}
        plans={(profile as any).plans ?? undefined}
        isSubscriber={profile.is_subscriber}
        rankName={rank.name}
        rankSymbol={(rank as any).symbol}
        bookCount={bookCount}
      />

      <div style={{ padding: 'clamp(28px,4vw,48px) var(--px)', maxWidth: 1080 }}>

        {/* ═══ HERO / IDENTIDADE ═══ */}
        <section id="visao" style={sec}>
          <div className="xp-hero-grid" style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '28px 44px', alignItems: 'start' }}>
            <div>
              {memberSince && (
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase' }}>Membro desde {memberSince}</p>
              )}
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(44px,6.5vw,80px)', letterSpacing: 2, color: 'var(--cream)', lineHeight: 0.9, margin: '10px 0 8px' }}>{profile.name}</h1>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: 1, color: 'var(--gold)', marginBottom: 22, overflowWrap: 'anywhere' }}>{profile.email}</p>

              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 4, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>Rank atual</p>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(34px,4.6vw,56px)', letterSpacing: 3, color: 'var(--ice)', lineHeight: 0.9, marginBottom: 18 }}>{rank.name}</p>
              {nextRank ? (
                <div style={{ maxWidth: 460 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 1, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                    <span>Progresso de rank</span><span>{Math.round(xpProgress)}%</span>
                  </div>
                  <div style={{ height: 8, background: '#17130d', border: '1px solid var(--faint)' }}>
                    <div style={{ height: '100%', width: `${xpProgress}%`, background: 'linear-gradient(90deg,#9c7b45,var(--gold-cl))' }} />
                  </div>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--muted)', marginTop: 10 }}>
                    Faltam <b style={{ color: 'var(--cream)', fontWeight: 400 }}>{formatNumber(xpToNext)} XP</b> para <b style={{ color: 'var(--cream)', fontWeight: 400 }}>{nextRank.name}</b>
                  </p>
                </div>
              ) : (
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: 2, color: 'var(--gold)', textTransform: 'uppercase' }}>Rank máximo alcançado</p>
              )}
            </div>

            <div style={{ paddingTop: 4 }}>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>XP acumulado</p>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(52px,7vw,84px)', color: 'var(--gold-cl)', lineHeight: 0.82 }}><Contador valor={profile.xp_total} duracao={700} /></p>
              <div style={{ display: 'flex', marginTop: 18, borderTop: '1px solid var(--faint)', paddingTop: 16 }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 30, color: 'var(--cream)', lineHeight: 1 }}><Contador valor={totalActiveDays} duracao={2200} /></p>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginTop: 5 }}>dias ativos</p>
                </div>
                <div style={{ flex: 1, borderLeft: '1px solid var(--faint)', paddingLeft: 16 }}>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 30, color: 'var(--cream)', lineHeight: 1 }}><Contador valor={historyTotal} duracao={2200} /></p>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginTop: 5 }}>leituras</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ RANKS ═══ */}
        <section id="ranks" style={sec}>
          <SecHead title="Ranks" sub="Sua progressão na ordem" />
          <div style={{ overflowX: 'auto', padding: '30px 0 46px' }}>
            <div style={{ position: 'relative', display: 'flex', width: '100%', minWidth: 660, paddingTop: 4 }}>
              <div style={{ position: 'absolute', left: '6%', right: '6%', top: 11, height: 2, background: 'var(--faint)' }} />
              <div style={{ position: 'absolute', left: '6%', top: 11, height: 2, width: `${Math.max(0, ((rankIndex + 0.5) / RANK_THRESHOLDS.length) * 100 - 6)}%`, background: 'linear-gradient(90deg,#9c7b45,var(--gold-cl))' }} />
              {RANK_THRESHOLDS.map((r) => {
                const done = profile.xp_total >= r.min && rank.name !== r.name
                const current = rank.name === r.name
                return (
                  <div key={r.name} style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 3px' }}>
                    <span style={{ width: current ? 24 : 14, height: current ? 24 : 14, borderRadius: '50%', background: current ? 'var(--ice)' : done ? 'var(--gold)' : '#17130d', border: `2px solid ${current ? 'var(--ice)' : done ? 'var(--gold)' : '#4a4038'}`, marginTop: current ? -5 : 0 }} className={current ? 'rank-now' : undefined} />
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: current ? 19 : 16, letterSpacing: 0.3, color: current ? 'var(--ice)' : done ? 'var(--cream)' : 'var(--muted)', lineHeight: 1 }}>{r.name}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--faint-col)' }}>{formatNumber(r.min)} XP</span>
                    {current && (
                      <span style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: 10, whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--ice)', border: '1px solid var(--ice)', padding: '3px 9px' }}>você está aqui</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>
            Você é <b style={{ color: 'var(--cream)', fontWeight: 400 }}>{rank.name}</b>.{nextRank ? <> Faltam <b style={{ color: 'var(--cream)', fontWeight: 400 }}>{formatNumber(xpToNext)} XP</b> para <b style={{ color: 'var(--cream)', fontWeight: 400 }}>{nextRank.name}</b>.</> : ' Você chegou ao topo.'}
          </p>
        </section>

        {/* ═══ TRILHAS ═══ */}
        {canTrilhas && (
          <section id="trilhas" style={sec}>
            <SecHead title="Trilhas" href="/perfil/trilhas" linkText="Todas as trilhas" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16 }}>
              {trailsInProgress.map((t) => {
                const pct = t.total > 0 ? Math.round((t.done / t.total) * 100) : 0
                return (
                  <Link key={t.id} href={`/perfil/trilhas/${t.id}`} style={{ textDecoration: 'none', border: '1px solid var(--faint)', background: '#0f0d0c', padding: 22, display: 'flex', flexDirection: 'column', gap: 9, minHeight: 158 }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 23, letterSpacing: 1, color: 'var(--cream)', lineHeight: 1.05 }}>{t.title}</h3>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 1, color: 'var(--muted)', textTransform: 'uppercase' }}>{t.done} de {t.total} transmissões</p>
                    <div style={{ marginTop: 'auto' }}>
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>{pct}%</p>
                      <div style={{ height: 8, background: '#17130d', border: '1px solid var(--faint)' }}><div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#9c7b45,var(--gold-cl))' }} /></div>
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 2, color: 'var(--gold-cl)', textTransform: 'uppercase', marginTop: 2 }}>Continuar trilha →</span>
                  </Link>
                )
              })}
              {trailsInProgress.length === 0 && (
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase' }}>Nenhuma trilha em andamento — <Link href="/perfil/trilhas" style={{ color: 'var(--gold-cl)' }}>começar uma →</Link></p>
              )}
            </div>
          </section>
        )}

        {/* ═══ INSÍGNIAS ═══ */}
        <section id="insignias" style={sec}>
          <SecHead title="Insígnias" sub="O que você conquistou" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 16 }}>
            {/* Plano atual — dourado */}
            <div style={{ border: '1px solid var(--gold)', background: '#0f0d0c', padding: '24px 20px', textAlign: 'center' }}>
              <div style={{ width: 70, height: 70, margin: '0 auto 14px', borderRadius: '50%', border: '2px solid var(--gold)', display: 'grid', placeItems: 'center', fontSize: 27, color: 'var(--gold-cl)', background: 'radial-gradient(circle at 50% 36%, rgba(201,166,122,.32), #140e07 72%)', boxShadow: '0 0 30px rgba(201,166,122,.28)' }}>{planMeta.symbol}</div>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 0.5, color: 'var(--cream)', lineHeight: 1 }}>{planMeta.label}</h4>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--gold-cl)', margin: '7px 0 10px' }}>Seu plano</div>
              <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>{planMeta.tagline}</p>
            </div>
            {/* Trilhas concluídas — branco gélido */}
            {trailCompletions.map((c: any, idx: number) => (
              <div key={idx} style={{ border: '1px solid var(--faint)', background: '#0f0d0c', padding: '24px 20px', textAlign: 'center' }}>
                <div style={{ width: 70, height: 70, margin: '0 auto 14px', borderRadius: '50%', border: '1px solid rgba(233,237,239,.32)', display: 'grid', placeItems: 'center', fontSize: 27, color: 'var(--ice)', background: 'radial-gradient(circle at 50% 36%, rgba(233,237,239,.06), #0d0b09 72%)' }}>✶</div>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 21, letterSpacing: 0.5, color: 'var(--cream)', lineHeight: 1.05 }}>{c.trails?.title ?? 'Trilha concluída'}</h4>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', margin: '7px 0 10px' }}>Concluída</div>
                <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0 }}>+{formatNumber(c.xp_earned ?? 0)} XP</p>
              </div>
            ))}
            {/* Guardião do Acervo */}
            {canAccessAny(activePlans, 'acervo') && (
              <div style={{ border: '1px solid var(--faint)', background: '#0f0d0c', padding: '24px 20px', textAlign: 'center' }}>
                <div style={{ width: 70, height: 70, margin: '0 auto 14px', borderRadius: '50%', border: '1px solid rgba(233,237,239,.32)', display: 'grid', placeItems: 'center', fontSize: 25, color: 'var(--ice)', background: 'radial-gradient(circle at 50% 36%, rgba(233,237,239,.06), #0d0b09 72%)' }}>◈</div>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 21, letterSpacing: 0.5, color: 'var(--cream)', lineHeight: 1.05 }}>Guardião do Acervo</h4>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', margin: '7px 0 10px' }}>Conquistada</div>
                <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0 }}>{bookCount} obras ao seu alcance.</p>
              </div>
            )}
          </div>
        </section>

        {/* ═══ ATIVIDADE ═══ */}
        <section id="atividade" style={sec}>
          <ActivityHeatmap activityMap={activityMap} totalActiveDays={totalActiveDays} />
        </section>

        {/* ═══ DOMÍNIOS ═══ */}
        <section id="dominios" style={sec}>
          <SecHead title="Domínios" sub="Onde seu estudo se concentra" />
          {domainEntries.length > 0 ? (
            <div style={{ display: 'grid', gap: 13 }}>
              {domainEntries.map((d) => (
                <div key={d.cat} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,11em) 1fr auto', alignItems: 'center', gap: 16 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 1, color: 'var(--cream)' }}>
                    <span style={{ color: 'var(--gold-cl)', fontSize: 15, width: 20, textAlign: 'center' }}>{d.symbol}</span>{d.label}
                  </span>
                  <div style={{ height: 9, background: '#17130d', border: '1px solid var(--faint)' }}><div style={{ height: '100%', width: `${Math.round((d.xp / maxDomain) * 100)}%`, background: 'linear-gradient(90deg,#9c7b45,var(--gold-cl))' }} /></div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--muted)', minWidth: '4.5em', textAlign: 'right' }}>{formatNumber(d.xp)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase' }}>Estude transmissões para abrir seus domínios.</p>
          )}
        </section>

        {/* ═══ HISTÓRICO ═══ */}
        <section id="historico" style={sec}>
          <SecHead title="Histórico" sub={`${historyTotal} ${historyTotal === 1 ? 'atividade' : 'atividades'}`} />
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {xpEvents.map((event: any) => {
              const slug = event.transmissoes?.slug
              const Row: any = slug ? 'a' : 'div'
              return (
                <li key={event.id} style={{ borderTop: '1px solid var(--faint)' }}>
                  <Row {...(slug ? { href: `/artigo/${slug}` } : {})} style={{ display: 'grid', gridTemplateColumns: 'clamp(44px,5vw,64px) 1fr auto auto', alignItems: 'center', gap: 'clamp(12px,2vw,20px)', padding: '15px 0', textDecoration: 'none' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px,3vw,28px)', color: 'var(--gold)', opacity: 0.6, letterSpacing: 1 }}>{event.transmissoes ? padNumber(event.transmissoes.number) : '—'}</span>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(15px,2vw,18px)', letterSpacing: 1, color: 'var(--cream)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{event.transmissoes?.title ?? '—'}</p>
                      {event.transmissoes?.categories?.[0] && (
                        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase', marginTop: 3 }}>{resolveCategoryLabel(event.transmissoes.categories[0], labelMap)}{event.type === 'quiz' ? ' · Quiz' : ''}</p>
                      )}
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--muted)', textTransform: 'uppercase' }}>{formatDatePT(event.created_at)}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--gold-cl)', textAlign: 'right' }}>+{event.xp}</span>
                  </Row>
                </li>
              )
            })}
          </ul>
          {xpEvents.length === 0 && (
            <div style={{ padding: '40px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase' }}>Nenhuma atividade ainda</p>
              <Link href="/transmissoes" className="btn-historico-cta">Começar a ler →</Link>
            </div>
          )}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--faint)' }}>
              <Link href={`/perfil?page=${currentPage - 1}#historico`} aria-disabled={currentPage <= 1} style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', padding: '10px 16px', border: '1px solid var(--faint)', color: currentPage <= 1 ? 'var(--faint)' : 'var(--muted)', pointerEvents: currentPage <= 1 ? 'none' : 'auto', textDecoration: 'none' }}>← Anterior</Link>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase' }}>{currentPage} / {totalPages}</p>
              <Link href={`/perfil?page=${currentPage + 1}#historico`} aria-disabled={currentPage >= totalPages} style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', padding: '10px 16px', border: '1px solid var(--faint)', color: currentPage >= totalPages ? 'var(--faint)' : 'var(--muted)', pointerEvents: currentPage >= totalPages ? 'none' : 'auto', textDecoration: 'none' }}>Próxima →</Link>
            </div>
          )}
        </section>

        {/* ═══ BIBLIOTECA / LIVROS ═══ */}
        <section id="livros" style={sec}>
          <SecHead title="Biblioteca" sub={canAccessAny(activePlans, 'transmissoes_exclusivas') ? '4 livros/mês · assinante' : '1 livro/mês · profano'} href="/perfil/biblioteca" linkText="Acervo completo" />
          <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 8 }}>
            {books.map((book: any) => {
              const isPremium = Array.isArray(book.plan_access) ? !book.plan_access.includes('profano') : false
              return (
                <Link key={book.id} href={book.file_key ? `/perfil/livros/${book.id}` : (book.file_url ?? '#')} className="book-card-link" style={{ flex: '0 0 170px', border: `1px solid ${isPremium ? 'var(--gold-dim)' : 'var(--faint)'}`, borderRadius: 5 }}>
                  <div className="divBook" style={{ width: '100%', aspectRatio: '2/3', marginBottom: 14, overflow: 'hidden', flexShrink: 0 }}>
                    {book.cover_url ? (
                      <Imagem className="imgBook" sizes="180px" src={book.cover_url} alt={book.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: '#15110c', border: '1px solid var(--faint)', display: 'flex', alignItems: 'flex-end', padding: 14, fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--cream)', letterSpacing: 1, lineHeight: 1.05 }}>{book.title}</div>
                    )}
                  </div>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: 16, color: 'var(--cream)', marginBottom: 4, flex: 1, letterSpacing: 1 }}>{book.title}</p>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 10 }}>{book.author}</p>
                  <span style={{ display: 'block', width: '100%', padding: 8, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', border: `1px solid ${isPremium ? 'var(--gold)' : 'var(--faint)'}`, color: isPremium ? 'var(--gold-cl)' : 'var(--muted)' }}>Acessar →</span>
                </Link>
              )
            })}
            {books.length === 0 && (
              <div style={{ gridColumn: '1/-1', padding: '32px 0' }}>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase' }}>Nenhum livro enviado ainda.</p>
              </div>
            )}
          </div>
        </section>

        {/* ═══ CONTA ═══ */}
        <section id="config" style={sec}>
          <SecHead title="Conta" />
          <Conta
            nome={profile.name}
            nick={profile.nick ?? null}
            nickMudouEm={profile.nick_updated_at ?? null}
            email={profile.email}
            admin={Boolean(profile.is_admin)}
            plano={profile.is_subscriber && profile.plan !== 'profano' ? profile.plan ?? null : null}
            planoPix={pixPass ? pixPass.plan : null}
            noCartao={Boolean(profile.stripe_subscription_id || profile.stripe_customer_id)}
          />
        </section>

        {/* Mobile-only logout */}
        <div className="profile-mobile-actions">
          <LogoutButton />
        </div>
      </div>
    </div>
  )
}

function SecHead({ title, sub, href, linkText }: { title: string; sub?: string; href?: string; linkText?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', borderBottom: '1px solid var(--faint)', paddingBottom: 12, marginBottom: 24 }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,3.4vw,44px)', letterSpacing: 2, color: 'var(--cream)', lineHeight: 1 }}>{title}</h2>
        {sub && <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 1.5, color: 'var(--faint-col)', textTransform: 'uppercase', marginTop: 7 }}>{sub}</p>}
      </div>
      {href && <Link href={href} style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 2, color: 'var(--gold-cl)', textTransform: 'uppercase', textDecoration: 'none', borderBottom: '1px solid rgba(201,166,122,.55)', paddingBottom: 3, whiteSpace: 'nowrap' }}>{linkText ?? 'Ver'}</Link>}
    </div>
  )
}

function LogoutButton() {
  return (
    <form action="/api/auth/logout" method="POST">
      <button type="submit" className="btn-historico-cta" style={{ width: '100%' }}>
        Sair →
      </button>
    </form>
  )
}
