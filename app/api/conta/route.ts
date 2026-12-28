import { NextResponse } from 'next/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import { getConta } from '@/lib/sessao'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/** Dados da própria conta para o menu e os avisos de "incluso no seu plano". */
export async function GET() {
  const conta = await getConta().catch(() => undefined)
  const p = conta?.perfil
  // Banco fora do ar não é "ninguém logado": avisa a falha para o menu tentar de novo, em vez de tirar o avatar
  if (!p) {
    const falhou = conta !== null || await createClient().then(s => s.auth.getUser()).then(
      ({ error }) => error?.name === 'AuthRetryableFetchError' || (error?.status ?? 0) >= 429, () => true)
    if (falhou) return NextResponse.json({ error: 'indisponivel' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } })
  }
  const ativos = resolvePlans(p?.plans, p?.plan)
  return NextResponse.json(
    p ? {
      name: p.name,
      nick: p.nick ?? null,
      plan: p.plan,
      plans: p.plans ?? null,
      is_admin: Boolean(p.is_admin),
      grimorio: Boolean(p.is_admin) || canAccessAny(ativos, 'grimorio'),
      exclusivas: canAccessAny(ativos, 'transmissoes_exclusivas'),
    } : null,
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
