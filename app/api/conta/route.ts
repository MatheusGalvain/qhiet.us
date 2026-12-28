import { NextResponse } from 'next/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import { getConta } from '@/lib/sessao'

export const dynamic = 'force-dynamic'

/** Dados da própria conta para o menu e os avisos de "incluso no seu plano". */
export async function GET() {
  const conta = await getConta().catch(() => null)
  const p = conta?.perfil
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
