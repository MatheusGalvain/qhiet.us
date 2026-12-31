import type Stripe from 'stripe'
import { stripe, PLAN_TO_PRICE } from '@/lib/stripe/client'
import { PRICE_TO_PLAN, type Plan } from '@/lib/plans'

/* Descer do Adepto para o Iniciado ou o Acervo.
   A troca fica agendada na Stripe (subscription schedule) para o fim do período já pago:
   até lá a pessoa continua com o Adepto, e a próxima cobrança já vem no preço novo.
   Quem muda o plano no banco é o webhook customer.subscription.updated, no dia da troca. */

export type PlanoMenor = 'iniciado' | 'acervo'
export const ehPlanoMenor = (p: unknown): p is PlanoMenor => p === 'iniciado' || p === 'acervo'

export interface Cartao {
  /** Fim do período já pago (ISO). */
  ate: string
  /** A assinatura já está marcada para acabar no fim do período. */
  cancelando: boolean
  /** Em dia e no Adepto: pode agendar a troca. */
  podeTrocar: boolean
  /** Plano que entra no lugar do Adepto no fim do período. */
  trocaPara: PlanoMenor | null
}

const planoDe = (price: string | Stripe.Price | Stripe.DeletedPrice | undefined): Plan | undefined =>
  PRICE_TO_PLAN[(typeof price === 'string' ? price : price?.id) || '-']

const buscar = (id: string) => stripe.subscriptions.retrieve(id, { expand: ['schedule'] })

function agenda(sub: Stripe.Subscription): Stripe.SubscriptionSchedule | null {
  return sub.schedule && typeof sub.schedule !== 'string' ? sub.schedule : null
}

/** Situação da assinatura no cartão de quem é Adepto. null = não há assinatura valendo. */
export async function situacaoDoCartao(assinatura: string | null | undefined): Promise<Cartao | null> {
  if (!assinatura) return null
  let sub: Stripe.Subscription
  try {
    sub = await buscar(assinatura)
  } catch (err: any) {
    if (err?.code === 'resource_missing') return null // de outro ambiente (teste/produção) ou já removida
    throw err
  }
  if (!['active', 'trialing', 'past_due', 'unpaid'].includes(sub.status)) return null

  const proxima = agenda(sub)?.phases.find(f => f.start_date >= sub.current_period_end)
  const trocaPara = planoDe(proxima?.items[0]?.price)
  const cancelando = sub.cancel_at_period_end || Boolean(sub.cancel_at)
  return {
    ate: new Date(sub.current_period_end * 1000).toISOString(),
    cancelando,
    podeTrocar: sub.status === 'active' && !cancelando && planoDe(sub.items.data[0]?.price) === 'adepto',
    trocaPara: ehPlanoMenor(trocaPara) ? trocaPara : null,
  }
}

/** Desfaz uma troca marcada. A assinatura continua como está. */
export async function desfazerTroca(sub: Stripe.Subscription): Promise<void> {
  const id = typeof sub.schedule === 'string' ? sub.schedule : sub.schedule?.id
  if (id) await stripe.subscriptionSchedules.release(id)
}

export async function desfazerTrocaPorId(assinatura: string): Promise<void> {
  await desfazerTroca(await buscar(assinatura))
}

/** Marca a troca para o fim do período. Nada é cobrado nem devolvido agora. */
export async function marcarTroca(assinatura: string, para: PlanoMenor): Promise<'ok' | 'indisponivel'> {
  const preco = PLAN_TO_PRICE[para]
  const situacao = await situacaoDoCartao(assinatura)
  if (!preco || !situacao?.podeTrocar) return 'indisponivel'
  if (situacao.trocaPara === para) return 'ok' // clique repetido

  await desfazerTrocaPorId(assinatura) // já havia outra troca marcada

  const nova = await stripe.subscriptionSchedules.create({ from_subscription: assinatura })
  try {
    const atual = nova.phases[0]
    await stripe.subscriptionSchedules.update(nova.id, {
      end_behavior: 'release',
      proration_behavior: 'none',
      phases: [
        {
          items: atual.items.map(i => ({ price: typeof i.price === 'string' ? i.price : i.price.id, quantity: i.quantity ?? 1 })),
          start_date: atual.start_date,
          end_date: atual.end_date,
          proration_behavior: 'none',
        },
        { items: [{ price: preco, quantity: 1 }], iterations: 1, proration_behavior: 'none' },
      ],
    })
  } catch (err) {
    // Sem a segunda fase a agenda não serve para nada: solta, para não atrapalhar a assinatura
    await stripe.subscriptionSchedules.release(nova.id).catch(() => {})
    throw err
  }
  return 'ok'
}
