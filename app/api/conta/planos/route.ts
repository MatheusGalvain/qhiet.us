import { NextResponse } from 'next/server'
import { getActivePixPasses } from '@/lib/pix'
import { resolvePlans } from '@/lib/plans'
import { comConta } from '@/lib/sessao'
import { hasLiveSubscription } from '@/lib/stripe/client'
import { situacaoDoCartao } from '@/lib/stripe/troca'

export const dynamic = 'force-dynamic'

/** Situação de quem está logado, para os botões de /membros. null = ninguém logado. */
export async function GET() {
  const responder = (dados: unknown) => NextResponse.json(dados, { headers: { 'Cache-Control': 'private, no-store' } })

  const conta = await comConta(uid =>
    getActivePixPasses(uid).catch(() => []),
  )
  if (!conta) return responder(null)

  const ativos = resolvePlans(conta.perfil?.plans, conta.perfil?.plan).filter(p => p !== 'profano')
  const assinatura = conta.perfil?.stripe_subscription_id
  const adepto = ativos.includes('adepto')
  const noCartao = ativos.length > 0 && !adepto && Boolean(assinatura)
    ? await hasLiveSubscription(assinatura).catch(() => true)
    : false
  // Só o Adepto pode descer de plano. Sem resposta da Stripe, os botões de troca não aparecem.
  const cartao = adepto ? await situacaoDoCartao(assinatura).catch(() => null) : null
  return responder({
    ativos,
    pix: conta.dados.map(p => p.plan),
    pixAte: conta.dados.find(p => p.plan === 'adepto')?.expires_at ?? null,
    noCartao,
    cartao,
  })
}
