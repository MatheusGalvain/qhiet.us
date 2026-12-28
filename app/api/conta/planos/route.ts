import { NextResponse } from 'next/server'
import { getActivePixPasses } from '@/lib/pix'
import { resolvePlans } from '@/lib/plans'
import { comConta } from '@/lib/sessao'
import { hasLiveSubscription } from '@/lib/stripe/client'

export const dynamic = 'force-dynamic'

/** Situação de quem está logado, para os botões de /membros. null = ninguém logado. */
export async function GET() {
  const responder = (dados: unknown) => NextResponse.json(dados, { headers: { 'Cache-Control': 'private, no-store' } })

  const conta = await comConta(uid =>
    getActivePixPasses(uid).then(ps => ps.map(p => p.plan as string)).catch(() => [] as string[]),
  )
  if (!conta) return responder(null)

  const ativos = resolvePlans(conta.perfil?.plans, conta.perfil?.plan).filter(p => p !== 'profano')
  // O Adepto já tem tudo: nenhum botão dele depende do cartão, então nem consulta o Stripe
  const assinatura = conta.perfil?.stripe_subscription_id
  const noCartao = ativos.length > 0 && !ativos.includes('adepto') && Boolean(assinatura)
    ? await hasLiveSubscription(assinatura).catch(() => true)
    : false
  return responder({ ativos, pix: conta.dados, noCartao })
}
