import { redirect } from 'next/navigation'
import { getAcervo, getTrilhas } from '@/lib/conteudo'
import { comConta } from '@/lib/sessao'
import { createServiceClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { getCategoryLabelMap, resolveCategoryLabel } from '@/lib/getCategoryLabelMap'
import ProfileSidebar from '@/components/perfil/ProfileSidebar'
import { getRank } from '@/lib/utils'
import { canAccessAny, resolvePlans } from '@/lib/plans'

export const revalidate = 0

async function getData() {
  const conta = await comConta(async uid => {
    const service = createServiceClient()
    const [allTrails, progresso, conclusoes] = await Promise.all([
      getTrilhas(),
      service.from('user_trail_progress').select('trail_id, transmissao_id').eq('user_id', uid),
      service.from('user_trail_completions').select('trail_id, xp_earned, completed_at').eq('user_id', uid),
    ])
    return { allTrails, progressRows: progresso.data, completions: conclusoes.data }
  })
  if (!conta) redirect('/login')

  const { user, perfil: profile, dados: { allTrails, progressRows, completions } } = conta
  const activePlans = resolvePlans(profile?.plans, profile?.plan)
  const isSubscriber = canAccessAny(activePlans, 'trilhas') || profile?.is_admin || false

  // Trilhas gratuitas para todos; as outras só para assinantes
  const trails = allTrails.filter((t: any) => t.is_free || isSubscriber)

  // Build progress map
  const progressMap: Record<string, Set<string>> = {}
  for (const row of progressRows ?? []) {
    if (!progressMap[row.trail_id]) progressMap[row.trail_id] = new Set()
    progressMap[row.trail_id].add(row.transmissao_id)
  }

  const completedTrails   = new Set((completions ?? []).map((c: any) => c.trail_id))
  // Mapa trail_id → detalhes de conclusão (xp_earned, completed_at)
  const completionDetails = new Map<string, any>((completions ?? []).map((c: any) => [c.trail_id, c]))

  // Premium trails locked to non-subscribers
  const premiumLocked = !isSubscriber ? allTrails.filter((t: any) => !t.is_free) : []

  return { trails, progressMap, completedTrails, completionDetails, userId: user.id, isSubscriber, premiumLocked, profile }
}

// Símbolo esotérico de marca-d'água por categoria
function catSymbol(cats: string[], labelMap: any): string {
  const probe = ((cats[0] ?? '') + ' ' + resolveCategoryLabel(cats[0] ?? '', labelMap)).toLowerCase()
  if (probe.includes('herm')) return '☿'
  if (probe.includes('alqu')) return '☽'
  if (probe.includes('gnos')) return '⊕'
  if (probe.includes('kab') || probe.includes('cab')) return '✡'
  if (probe.includes('rosa') || probe.includes('rosi') || probe.includes('rosic')) return '✣'
  if (probe.includes('teurg') || probe.includes('magi') || probe.includes('cerim')) return '⛤'
  if (probe.includes('ocult')) return '☉'
  return '✦'
}

// Cabeçalho de seção editorial — display Bebas + símbolo + linha que se esvai
function SecHead({ title, sym, gold }: { title: string; sym: string; gold?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '4px 0 26px' }}>
      <span style={{ fontSize: 22, lineHeight: 1, color: gold ? 'var(--gold-cl)' : 'var(--gold)', opacity: 0.92 }}>{sym}</span>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,3.2vw,40px)', letterSpacing: 1.5, lineHeight: 1, color: gold ? 'var(--gold-cl)' : 'var(--cream)', margin: 0 }}>
        {title}
      </h2>
      <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, rgba(201,166,122,.4), transparent)' }} />
    </div>
  )
}

const chipBase: React.CSSProperties = {
  fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2,
  textTransform: 'uppercase', padding: '3px 10px', borderRadius: 3,
  color: 'var(--muted)', border: '1px solid var(--faint)',
}

export default async function TrilhasPage() {
  const { trails, progressMap, completedTrails, completionDetails, isSubscriber, premiumLocked, profile } = await getData()
  const labelMap = await getCategoryLabelMap()
  const totalObras = (await getAcervo().catch(() => [])).length || undefined
  const rank = getRank(profile?.xp_total ?? 0)

  const allCategories = (trail: any): string[] => {
    const cats = trail.categories ?? []
    return cats.length > 0 ? cats : (trail.category ? [trail.category] : [])
  }

  const inProgressTrails = trails.filter((t: any) =>
    (progressMap[t.id]?.size ?? 0) > 0 && !completedTrails.has(t.id)
  )
  const notStartedTrails = trails.filter((t: any) =>
    (progressMap[t.id]?.size ?? 0) === 0 && !completedTrails.has(t.id)
  )
  const completedTrailsList = trails.filter((t: any) => completedTrails.has(t.id))

  return (
    <div className="profile-layout">
      <ProfileSidebar
        name={profile?.name ?? ''}
        email={profile?.email ?? ''}
        plan={(profile as any)?.plan ?? 'profano'}
        plans={(profile as any)?.plans ?? undefined}
        isSubscriber={isSubscriber}
        rankName={rank.name}
        rankSymbol={(rank as any).symbol}
        bookCount={totalObras}
      />

      <div style={{ padding: 'clamp(28px,4vw,48px) var(--px)', minWidth: 0, maxWidth: 1160 }}>

        {/* ── Cabeçalho ── */}
        <Link
          href="/perfil"
          className="back-link"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 3,
            color: 'var(--muted)', textTransform: 'uppercase', textDecoration: 'none',
            marginBottom: 22,
          }}
        >
          ← Perfil
        </Link>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: 4, color: 'var(--gold-cl)', textTransform: 'uppercase', marginBottom: 10 }}>
          ✦ {isSubscriber ? 'Exclusivo Iniciado' : 'Trilhas'}
        </p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(48px,7vw,92px)', lineHeight: 0.9, letterSpacing: 2, color: 'var(--cream)', marginBottom: 14 }}>
          Trilhas de Iniciação
        </h1>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: 'var(--muted)', lineHeight: 1.7, maxWidth: 560 }}>
          Percursos guiados pela tradição. Cada trilha reúne transmissões em uma ordem pensada, e concluí-la no tempo certo
          libera o XP e as insígnias da jornada.
          {!isSubscriber && ' A trilha de boas-vindas está aberta a você; as avançadas são exclusivas para Iniciados.'}
        </p>
        <div style={{ height: 1, background: 'var(--faint)', margin: '34px 0 44px' }} />

        {trails.length === 0 && premiumLocked.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--muted)', letterSpacing: 2 }}>
              Nenhuma trilha publicada ainda.
            </p>
          </div>
        ) : (
          <>
            {/* ── Em travessia ── */}
            {inProgressTrails.length > 0 && (
              <section style={{ marginBottom: 54 }}>
                <SecHead title="Em travessia" sym="◉" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {inProgressTrails.map((trail: any) => {
                    const total = (trail.trail_transmissoes ?? []).length
                    const done = progressMap[trail.id]?.size ?? 0
                    const pct = total > 0 ? Math.round((done / total) * 100) : 0
                    const cats = allCategories(trail)
                    return (
                      <div
                        key={trail.id}
                        style={{
                          position: 'relative', overflow: 'hidden',
                          border: '1px solid var(--gold-dim)', borderRadius: 10,
                          background: 'radial-gradient(760px 320px at 90% -30%, rgba(201,166,122,.14), transparent 60%), linear-gradient(150deg,#16110b,#0d0b09)',
                          padding: 'clamp(24px,3.5vw,38px)',
                        }}
                      >
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                          {cats.map((cat: string) => (
                            <span key={cat} style={chipBase}>{resolveCategoryLabel(cat, labelMap)}</span>
                          ))}
                          <span style={{ ...chipBase, color: 'var(--gold-cl)', borderColor: 'var(--gold)' }}>◉ Em andamento</span>
                        </div>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(30px,4.6vw,54px)', letterSpacing: 1, color: 'var(--cream)', lineHeight: 0.95, marginBottom: 22, maxWidth: 720 }}>
                          {trail.title}
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: 260 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 1, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 8 }}>
                              <span>{done} de {total} transmissões</span>
                              <span>{pct}%</span>
                            </div>
                            <div style={{ height: 8, background: '#17130d', border: '1px solid var(--faint)', borderRadius: 2 }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#9c7b45,var(--gold-cl))', transition: 'width .5s ease' }} />
                            </div>
                          </div>
                          <Link href={`/perfil/trilhas/${trail.id}`} className="btn-primary" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                            Continuar →
                          </Link>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ── Sendas a iniciar ── */}
            {notStartedTrails.length > 0 && (
              <section style={{ marginBottom: 54 }}>
                <SecHead title="Sendas a iniciar" sym="✶" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 18 }}>
                  {notStartedTrails.map((trail: any) => {
                    const total = (trail.trail_transmissoes ?? []).length
                    const cats = allCategories(trail)
                    const isFree = trail.is_free
                    return (
                      <Link
                        key={trail.id}
                        href={`/perfil/trilhas/${trail.id}`}
                        className="trail-card-link"
                        style={{
                          position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column',
                          border: '1px solid var(--faint)', borderRadius: 9, background: '#0f0d0c',
                          padding: '26px 24px', textDecoration: 'none',
                        }}
                      >
                        <span style={{ position: 'absolute', right: -10, top: -18, fontSize: 120, color: 'var(--gold)', opacity: 0.05, pointerEvents: 'none', lineHeight: 1 }}>
                          {catSymbol(cats, labelMap)}
                        </span>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                          {cats.map((cat: string) => (
                            <span key={cat} style={chipBase}>{resolveCategoryLabel(cat, labelMap)}</span>
                          ))}
                          <span style={{ ...chipBase, color: 'var(--quieto, #6f685f)' }}>
                            {isFree ? 'Gratuita' : `${trail.duration_days} dias`}
                          </span>
                        </div>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 30, letterSpacing: 1, color: 'var(--cream)', lineHeight: 1, marginBottom: 12 }}>
                          {trail.title}
                        </h3>
                        {trail.description && (
                          <p style={{ fontFamily: 'var(--font-body-article)', fontSize: 14.5, color: 'var(--muted)', lineHeight: 1.6, margin: '0 0 22px', flex: 1 }}>
                            {trail.description}
                          </p>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 16, borderTop: '1px solid var(--faint)' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 1, color: 'var(--muted)', textTransform: 'uppercase' }}>
                            {total} transmissões{trail.xp_reward > 0 ? <> · <b style={{ color: 'var(--gold-cl)' }}>{trail.xp_reward} XP</b></> : null}
                          </span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, color: 'var(--gold-cl)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                            Iniciar trilha →
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ── Travessias cumpridas ── */}
            {completedTrailsList.length > 0 && (
              <section style={{ marginBottom: 54 }}>
                <SecHead title="Travessias cumpridas" sym="✦" gold />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {completedTrailsList.map((trail: any) => {
                    const total = (trail.trail_transmissoes ?? []).length
                    const cats = allCategories(trail)
                    const detail = completionDetails.get(trail.id)
                    const xpEarned = detail?.xp_earned ?? trail.xp_reward ?? 0
                    const completedAt = detail?.completed_at
                      ? new Date(detail.completed_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
                      : null
                    return (
                      <Link
                        key={trail.id}
                        href={`/perfil/trilhas/${trail.id}`}
                        className="trail-card-link"
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap',
                          border: '1px solid var(--gold-dim)', borderRadius: 8, background: 'rgba(201,166,122,.04)',
                          padding: '20px 24px', textDecoration: 'none',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ ...chipBase, color: 'var(--gold-cl)', borderColor: 'var(--gold)' }}>✦ Concluída</span>
                            {cats.map((cat: string) => (
                              <span key={cat} style={chipBase}>{resolveCategoryLabel(cat, labelMap)}</span>
                            ))}
                          </div>
                          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 24, letterSpacing: 1, color: 'var(--cream)', lineHeight: 1.05, margin: '2px 0' }}>
                            {trail.title}
                          </h4>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 1, color: 'var(--muted)', textTransform: 'uppercase' }}>
                            {completedAt ? `Concluída em ${completedAt} · ` : ''}
                            {xpEarned > 0 ? <><b style={{ color: 'var(--gold-cl)' }}>+{xpEarned} XP</b> · </> : null}
                            {total} transmissões
                          </span>
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, color: 'var(--gold-cl)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                          Ver trilha →
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </section>
            )}

            {/* ── Mistérios selados (bloqueadas) ── */}
            {premiumLocked.length > 0 && (
              <section>
                <SecHead title="Mistérios selados" sym="❉" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 18 }}>
                  {premiumLocked.slice(0, 4).map((trail: any) => {
                    const cats = allCategories(trail)
                    return (
                      <div
                        key={trail.id}
                        style={{
                          position: 'relative', border: '1px dashed var(--faint)', borderRadius: 9,
                          background: '#0f0d0c', padding: '26px 24px', opacity: 0.78,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 12 }}>
                          🔒 Exclusivo Iniciado
                        </div>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, letterSpacing: 1, color: 'var(--muted)', marginBottom: 10 }}>
                          {trail.title}
                        </h3>
                        {trail.description && (
                          <p style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.6, opacity: 0.8 }}>
                            {trail.description.slice(0, 130)}{trail.description.length > 130 ? '…' : ''}
                          </p>
                        )}
                        <Link href="/assinar" style={{ display: 'inline-block', marginTop: 14, fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--gold-cl)', textDecoration: 'none' }}>
                          Ver planos →
                        </Link>
                      </div>
                    )
                  })}
                </div>

                {premiumLocked.length > 4 && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, color: 'var(--faint)', textTransform: 'uppercase', textAlign: 'center', marginTop: 16 }}>
                    + {premiumLocked.length - 4} trilhas adicionais exclusivas
                  </p>
                )}

                {/* Upgrade CTA */}
                <div style={{
                  border: '1px solid var(--gold-dim)', borderRadius: 10,
                  padding: 'clamp(28px,4vw,40px)', textAlign: 'center',
                  background: 'radial-gradient(600px 260px at 50% -20%, rgba(201,166,122,.1), transparent 60%), rgba(201,166,122,.03)',
                  marginTop: 24,
                }}>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 4, color: 'var(--gold-cl)', textTransform: 'uppercase', marginBottom: 14 }}>
                    ✦ Acesso completo
                  </p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(30px,4vw,44px)', color: 'var(--cream)', letterSpacing: 1, marginBottom: 12 }}>
                    Torne-se Iniciado
                  </p>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: 'var(--muted)', lineHeight: 1.7, maxWidth: 460, margin: '0 auto 26px' }}>
                    Desbloqueie todas as trilhas, o Grimório e o arquivo completo de Transmissões.
                  </p>
                  <Link href="/assinar" className="btn-primary">
                    Ver planos →
                  </Link>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
