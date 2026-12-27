import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import { ehUuid, muitasTentativas, passouDoLimite } from '@/lib/seguranca'

// A leitura é registrada pela função complete_reading do banco
const VALID_TYPES = ['quiz'] as const
type XpType = typeof VALID_TYPES[number]

// XP por tipo — valor autoritativo no servidor, nunca do cliente
const XP_BY_TYPE: Record<XpType, (articleXp: number) => number> = {
  quiz: (xp) => Math.round(xp * 0.5), // quiz vale 50% do XP da transmissão
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (passouDoLimite(`xp:${user.id}`, 20, 60_000)) return muitasTentativas()

    const body = await request.json()
    const { transmissaoId, type } = body

    // Whitelist de tipos válidos — rejeita qualquer outro valor
    if (!ehUuid(transmissaoId) || !VALID_TYPES.includes(type)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }

    // Busca XP do banco — nunca confia no valor enviado pelo cliente
    const service = createServiceClient()
    const { data: article } = await service
      .from('transmissoes')
      .select('xp_reward, categories, access')
      .eq('id', transmissaoId)
      .eq('status', 'published')
      .single()

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 })
    }

    // Só ganha XP de quiz quem pode abrir o artigo, e só se o quiz existir
    const [{ data: conta }, { data: quiz }] = await Promise.all([
      service.from('profiles').select('plan, plans, is_admin').eq('id', user.id).single(),
      service.from('quizzes').select('id').eq('transmissao_id', transmissaoId).maybeSingle(),
    ])
    const temAcesso = article.access === 'free' || conta?.is_admin
      || canAccessAny(resolvePlans(conta?.plans, conta?.plan), 'transmissoes_exclusivas')
    if (!quiz || !temAcesso) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const xp = XP_BY_TYPE[type as XpType](article.xp_reward ?? 30)

    // Prevent duplicate XP for same article+type
    const { data: existing } = await service
      .from('xp_events')
      .select('id')
      .eq('user_id', user.id)
      .eq('transmissao_id', transmissaoId)
      .eq('type', type)
      .maybeSingle()

    if (existing) return NextResponse.json({ message: 'Already awarded' })

    // Insert XP event — UNIQUE constraint protege contra race condition
    const { error: insertError } = await service.from('xp_events').insert({
      user_id: user.id,
      transmissao_id: transmissaoId,
      type,
      xp,
    })

    if (insertError) {
      console.warn('[xp] insert failed, skipping profile update:', insertError.code)
      return NextResponse.json({ message: 'Already awarded' })
    }

    // Atualiza xp_total e xp_by_domain no perfil
    const { data: profile } = await service
      .from('profiles')
      .select('xp_total, xp_by_domain')
      .eq('id', user.id)
      .single()

    if (profile) {
      const newDomain = { ...(profile.xp_by_domain ?? {}) }
      if (article.categories?.length > 0) {
        const xpPerCat = Math.floor(xp / article.categories.length)
        for (const cat of article.categories) {
          newDomain[cat] = (newDomain[cat] ?? 0) + xpPerCat
        }
      }
      await service.from('profiles').update({
        xp_total: (profile.xp_total ?? 0) + xp,
        xp_by_domain: newDomain,
      }).eq('id', user.id)
    }

    return NextResponse.json({ awarded: xp })
  } catch (err) {
    console.error('[xp]', err)
    return NextResponse.json({ error: 'Failed to award XP' }, { status: 500 })
  }
}
