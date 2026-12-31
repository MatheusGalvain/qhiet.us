import Stripe from 'stripe'
import type { Plan } from '@/types'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
  typescript: true,
})

export const STRIPE_PRICE_INICIADO = process.env.STRIPE_PRICE_ID_INICIADO!
export const STRIPE_PRICE_ADEPTO   = process.env.STRIPE_PRICE_ID_ADEPTO!
export const STRIPE_PRICE_ACERVO   = process.env.STRIPE_PRICE_ID_ACERVO!

/** Map plan name → Stripe price ID */
export const PLAN_TO_PRICE: Record<string, string> = {
  iniciado: STRIPE_PRICE_INICIADO,
  adepto:   STRIPE_PRICE_ADEPTO,
  acervo:   STRIPE_PRICE_ACERVO,
}

/** Create Stripe Checkout Session for any plan */
export async function createCheckoutSession({
  userId,
  userEmail,
  plan = 'iniciado',
  successUrl,
  cancelUrl,
}: {
  userId: string
  userEmail: string
  plan?: string
  successUrl: string
  cancelUrl: string
}) {
  const priceId = PLAN_TO_PRICE[plan] ?? STRIPE_PRICE_INICIADO

  return stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'subscription',
    customer_email: userEmail,
    line_items: [{ price: priceId, quantity: 1 }],
    custom_text: {
      submit: { message: '7 dias para decidir: se não for para você, devolvemos o valor integral. Cancele quando quiser.' },
    },
    metadata: { userId, plan },
    success_url: successUrl,
    cancel_url: cancelUrl,
    locale: 'pt-BR',
  })
}

/**
 * Checkout avulso por Pix. Contas Stripe brasileiras não têm Pix recorrente,
 * então o pagamento é único e libera um período fixo (ver lib/pix.ts).
 * O valor vem do mesmo price da assinatura, para os dois nunca divergirem.
 */
export async function createPixCheckoutSession({
  userId,
  userEmail,
  plan,
  days,
  successUrl,
  cancelUrl,
}: {
  userId: string
  userEmail: string
  plan: string
  days: number
  successUrl: string
  cancelUrl: string
}) {
  const price = await stripe.prices.retrieve(PLAN_TO_PRICE[plan])
  if (price.currency !== 'brl' || !price.unit_amount) {
    throw new Error('O Pix exige um preço fixo em BRL')
  }

  const metadata = { userId, plan, kind: 'pix_pass' }

  return stripe.checkout.sessions.create({
    payment_method_types: ['pix'],
    mode: 'payment',
    customer_email: userEmail,
    line_items: [{
      price_data: {
        currency: 'brl',
        unit_amount: price.unit_amount,
        product: price.product as string,
      },
      quantity: 1,
    }],
    payment_method_options: { pix: { expires_after_seconds: 3600 } },
    custom_text: {
      submit: { message: `Pagamento único: ${days} dias de acesso, sem renovação automática. 7 dias para decidir, com devolução integral.` },
    },
    metadata,
    payment_intent_data: { metadata },
    success_url: successUrl,
    cancel_url: cancelUrl,
    locale: 'pt-BR',
  })
}

/** true se a assinatura no cartão ainda está valendo na Stripe */
export async function hasLiveSubscription(subscriptionId: string | null | undefined): Promise<boolean> {
  if (!subscriptionId) return false
  try {
    const sub = await stripe.subscriptions.retrieve(subscriptionId)
    return ['active', 'trialing', 'past_due', 'unpaid'].includes(sub.status)
  } catch (err: any) {
    // ID de outro ambiente (teste/produção) ou já removido
    if (err?.code === 'resource_missing') return false
    throw err
  }
}

/** Create Stripe Customer Portal session */
export async function createPortalSession({
  customerId,
  returnUrl,
}: {
  customerId: string
  returnUrl: string
}) {
  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  })
}
