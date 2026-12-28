import { redirect, notFound } from 'next/navigation'
import { getAcervo } from '@/lib/conteudo'
import { comConta } from '@/lib/sessao'
import { createServiceClient } from '@/lib/supabase/server'
import { getCategoryLabelMap, resolveCategoryLabel } from '@/lib/getCategoryLabelMap'
import TrailMap from '@/components/trilhas/TrailMap'
import ProfileSidebar from '@/components/perfil/ProfileSidebar'
import Link from 'next/link'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import { getRank } from '@/lib/utils'

export const revalidate = 0

async function getData(trailId: string) {
  const conta = await comConta(async uid => {
    const service = createServiceClient()
    const [trail, txRes, progressRes, completionRes] = await Promise.all([
      service.from('trails').select('*').eq('id', trailId).eq('is_published', true).maybeSingle(),
      service.from('trail_transmissoes').select('*').eq('trail_id', trailId).order('order_index'),
      service.from('user_trail_progress').select('transmissao_id').eq('user_id', uid).eq('trail_id', trailId),
      service.from('user_trail_completions').select('id, xp_earned').eq('user_id', uid).eq('trail_id', trailId).maybeSingle(),
    ])
    return { trail: trail.data, txRes, progressRes, completionRes }
  })
  if (!conta) redirect('/login')

  const { perfil: profile, dados: { trail, txRes, progressRes, completionRes } } = conta
  if (!trail) notFound()

  const activePlans = resolvePlans(profile?.plans, profile?.plan)
  const isSubscriber = canAccessAny(activePlans, 'trilhas') || profile?.is_admin || false

  // Nada da trilha paga sai daqui para quem não tem o plano
  if (!trail.is_free && !isSubscriber) redirect('/perfil/trilhas')

  const completedSet = new Set<string>((progressRes.data ?? []).map((r: any) => r.transmissao_id as string))

  return {
    trail,
    transmissoes: txRes.data ?? [],
    completedSet,
    isTrailCompleted: !!completionRes.data,
    xpEarned: completionRes.data?.xp_earned ?? 0,
    isSubscriber,
    profile: {
      name: (profile as any)?.name ?? '',
      email: (profile as any)?.email ?? '',
      plan: (profile as any)?.plan ?? 'profano',
      plans: (profile as any)?.plans ?? undefined,
      xp_total: (profile as any)?.xp_total ?? 0,
    },
  }
}

export default async function TrailDetailPage({ params }: { params: { id: string } }) {
  const { trail, transmissoes, completedSet, isTrailCompleted, xpEarned, isSubscriber, profile } = await getData(params.id)
  const labelMap = await getCategoryLabelMap()
  const totalObras = (await getAcervo().catch(() => [])).length || undefined
  const rank = getRank(profile.xp_total)

  const doneCount = completedSet.size
  const total = transmissoes.length
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0

  const categories: string[] = trail.categories?.length > 0
    ? trail.categories
    : (trail.category ? [trail.category] : [])

  const chip = {
    fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2,
    color: 'var(--muted)', textTransform: 'uppercase' as const,
    border: '1px solid var(--faint)', padding: '3px 9px', borderRadius: 3,
  }

  return (
    <div className="profile-layout">
      <ProfileSidebar
        name={profile.name}
        email={profile.email}
        plan={profile.plan}
        plans={profile.plans}
        isSubscriber={isSubscriber}
        rankName={rank.name}
        rankSymbol={(rank as any).symbol}
        bookCount={totalObras}
      />

      <div style={{ padding: 'clamp(28px,4vw,48px) var(--px)', minWidth: 0, maxWidth: 1460 }}>

        <Link href="/perfil/trilhas" style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 26 }}>
          ← Todas as trilhas
        </Link>

        {/* ── Hero premium da trilha ── */}
        <div style={{
          position: 'relative', overflow: 'hidden',
          border: '1px solid var(--gold-dim)', borderRadius: 8,
          background: 'radial-gradient(900px 380px at 88% -20%, rgba(201,166,122,.12), transparent 60%), linear-gradient(160deg, #15110b, #0d0b09)',
          padding: 'clamp(24px,3.5vw,40px)', marginBottom: 36,
        }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 3, color: 'var(--gold-cl)', textTransform: 'uppercase', border: '1px solid var(--gold)', padding: '3px 10px', borderRadius: 3 }}>
              {trail.is_free ? '○ Trilha gratuita' : '✦ Exclusivo Iniciado'}
            </span>
            {categories.map((cat: string) => (
              <span key={cat} style={chip}>{resolveCategoryLabel(cat, labelMap)}</span>
            ))}
            {isTrailCompleted && (
              <span style={{ ...chip, color: 'var(--gold-cl)', borderColor: 'var(--gold)' }}>✦ Concluída · {xpEarned} XP</span>
            )}
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(40px,5.5vw,68px)', letterSpacing: 2, color: 'var(--cream)', lineHeight: 0.95, marginBottom: 14, maxWidth: 760 }}>
            {trail.title}
          </h1>

          {trail.description && (
            <p style={{ fontFamily: 'var(--font-body-article)', fontSize: 16, color: 'var(--muted)', lineHeight: 1.7, maxWidth: 680, marginBottom: 22 }}>
              {trail.description}
            </p>
          )}

          {/* métricas da trilha */}
          <div style={{ display: 'flex', gap: 'clamp(20px,4vw,48px)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, color: 'var(--cream)', lineHeight: 1 }}>{total}</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginTop: 5 }}>transmissões</p>
            </div>
            {!trail.is_free && (
              <div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, color: 'var(--cream)', lineHeight: 1 }}>{trail.duration_days}<span style={{ fontSize: 18 }}>d</span></p>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginTop: 5 }}>para liberar XP</p>
              </div>
            )}
            <div>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, color: isTrailCompleted ? 'var(--gold-cl)' : 'var(--cream)', lineHeight: 1 }}>{isTrailCompleted ? xpEarned : trail.xp_reward}</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginTop: 5 }}>{isTrailCompleted ? 'XP conquistados' : 'XP ao concluir'}</p>
            </div>
            {total > 0 && (
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 7 }}>
                  <span>{doneCount} de {total} concluídas</span><span>{pct}%</span>
                </div>
                <div style={{ height: 8, background: '#17130d', border: '1px solid var(--faint)', borderRadius: 2 }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#9c7b45,var(--gold-cl))', transition: 'width .5s ease' }} />
                </div>
              </div>
            )}
          </div>

          {trail.is_free && !isSubscriber && (
            <div style={{ marginTop: 24, display: 'inline-flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, color: 'var(--muted)', textTransform: 'uppercase' }}>
              <span>◈ Trilhas avançadas liberadas para Iniciados</span>
              <Link href="/membros" style={{ color: 'var(--gold-cl)', textDecoration: 'none' }}>Ver planos →</Link>
            </div>
          )}
        </div>

        {/* Mapa da trilha */}
        <TrailMap
          trail={trail}
          transmissoes={transmissoes}
          completedSet={Array.from(completedSet)}
          isTrailCompleted={isTrailCompleted}
          isSubscriber={isSubscriber}
        />
      </div>
    </div>
  )
}
