import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe/client'
import { desfazerTroca } from '@/lib/stripe/troca'
import { PRICE_TO_PLAN, addPlan, resolvePlans } from '@/lib/plans'
import type { Plan } from '@/lib/plans'
import { createServiceClient } from '@/lib/supabase/server'
import { grantPixPass, isPixSession, refundPixPass } from '@/lib/pix'
import type Stripe from 'stripe'

/** Merge a new plan into the existing plans array and compute primary plan — lookup by user id */
async function mergePlanForUser(
  supabase: ReturnType<typeof createServiceClient>,
  userId: string,
  newPlan: Plan,
  extraFields: Record<string, unknown> = {},
) {
  const { data: profileData } = await supabase
    .from('profiles').select('plan, plans').eq('id', userId).single()

  const currentPlans = resolvePlans(
    (profileData as any)?.plans as string[] | null,
    (profileData as any)?.plan as Plan | null,
  )
  const mergedPlans = addPlan(currentPlans, newPlan)

  const primaryPlan: Plan =
    mergedPlans.includes('adepto')   ? 'adepto'   :
    mergedPlans.includes('iniciado') ? 'iniciado' :
    mergedPlans.includes('acervo')   ? 'acervo'   : 'profano'

  await supabase
    .from('profiles')
    .update({
      plan:         primaryPlan,
      plans:        mergedPlans,
      is_subscriber: mergedPlans.includes('adepto') || mergedPlans.includes('iniciado') || mergedPlans.includes('acervo'),
      ...extraFields,
    })
    .eq('id', userId)

  return { primaryPlan, mergedPlans }
}

/** Merge a new plan into the existing plans array — lookup by stripe_customer_id */
async function mergePlanForCustomer(
  supabase: ReturnType<typeof createServiceClient>,
  customerId: string,
  newPlan: Plan,
  planoAnterior?: Plan,
) {
  const { data: profileData } = await supabase
    .from('profiles').select('plan, plans').eq('stripe_customer_id', customerId).single()
  if (!profileData) return

  const currentPlans = resolvePlans(
    (profileData as any)?.plans as string[] | null,
    (profileData as any)?.plan as Plan | null,
  ).filter(p => p !== planoAnterior) // troca de plano: o antigo sai
  const mergedPlans = addPlan(currentPlans, newPlan)

  const primaryPlan: Plan =
    mergedPlans.includes('adepto')   ? 'adepto'   :
    mergedPlans.includes('iniciado') ? 'iniciado' :
    mergedPlans.includes('acervo')   ? 'acervo'   : 'profano'

  await supabase
    .from('profiles')
    .update({
      plan:          primaryPlan,
      plans:         mergedPlans,
      is_subscriber: mergedPlans.includes('adepto') || mergedPlans.includes('iniciado') || mergedPlans.includes('acervo'),
    })
    .eq('stripe_customer_id', customerId)
}

/** Status da Stripe em que a assinatura dá acesso */
const VALENDO = ['active', 'trialing']

export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')
  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Webhook signature invalid' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    return NextResponse.json({ error: 'Webhook signature invalid' }, { status: 400 })
  }

  const supabase = createServiceClient()

  switch (event.type) {
    // O Pix pode ser confirmado depois que o checkout termina
    case 'checkout.session.async_payment_succeeded':
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session

      if (isPixSession(session)) {
        // Ainda não pago → aguarda o async_payment_succeeded
        if (session.payment_status !== 'paid') break
        try {
          await grantPixPass(session)
        } catch (err) {
          // 500 faz a Stripe reenviar o evento; sem isso o cliente pagaria e ficaria sem acesso
          console.error('[webhook] Pix grant error:', err)
          return NextResponse.json({ error: 'Falha ao liberar Pix' }, { status: 500 })
        }
        break
      }

      const userId = session.metadata?.userId
      if (!userId) break

      let plan = (session.metadata?.plan ?? 'iniciado') as Plan
      if (!['iniciado', 'adepto', 'acervo'].includes(plan)) plan = 'iniciado'

      await mergePlanForUser(supabase, userId, plan, {
        stripe_customer_id:     session.customer     as string,
        stripe_subscription_id: session.subscription as string,
      })
      break
    }

    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge
      // Só reembolso total encerra o acesso; pagamentos no cartão são ignorados
      if (!charge.refunded || !charge.payment_intent) break
      try {
        await refundPixPass(charge.payment_intent as string)
      } catch (err) {
        console.error('[webhook] Pix refund error:', err)
        return NextResponse.json({ error: 'Falha ao processar reembolso' }, { status: 500 })
      }
      break
    }

    case 'customer.subscription.updated': {
      // Handle plan change (e.g. upgrade from Iniciado to Adepto via Stripe portal)
      const subscription = event.data.object as Stripe.Subscription
      // Pagamento pendente ou recusado não libera nada. Quem já tinha acesso só perde no cancelamento.
      if (!VALENDO.includes(subscription.status)) break
      const customerId = subscription.customer as string
      const priceId = subscription.items.data[0]?.price?.id
      const newPlan = priceId ? (PRICE_TO_PLAN[priceId] ?? 'iniciado') : 'iniciado'

      // Use mergePlanForCustomer so plans[] stays in sync
      const precoAntigo = (event.data.previous_attributes as any)?.items?.data?.[0]?.price?.id
      const planoAntigo = precoAntigo && precoAntigo !== priceId ? PRICE_TO_PLAN[precoAntigo] : undefined
      await mergePlanForCustomer(supabase, customerId, newPlan, planoAntigo !== newPlan ? planoAntigo : undefined)

      // A troca agendada acabou de acontecer: solta a agenda, que já não serve e atrapalharia o próximo upgrade
      if (precoAntigo && precoAntigo !== priceId && subscription.schedule) {
        await desfazerTroca(subscription).catch(err => console.error('[webhook] soltar agenda:', err?.message))
      }
      break
    }

    case 'customer.subscription.deleted': {
      // Remove the specific cancelled plan from plans[] instead of blowing everything away
      const subscription = event.data.object as Stripe.Subscription
      const customerId = subscription.customer as string
      const priceId = subscription.items.data[0]?.price?.id
      const cancelledPlan = priceId ? (PRICE_TO_PLAN[priceId] ?? null) : null

      // Fetch current profile by customer ID
      const { data: profileData } = await supabase
        .from('profiles').select('plan, plans').eq('stripe_customer_id', customerId).single()
      if (!profileData) break

      const currentPlans = resolvePlans(
        (profileData as any)?.plans as string[] | null,
        (profileData as any)?.plan as Plan | null,
      )

      // Remove cancelled plan (or clear all if plan can't be determined)
      const newPlans: Plan[] = cancelledPlan
        ? currentPlans.filter(p => p !== cancelledPlan)
        : []

      const primaryPlan: Plan =
        newPlans.includes('adepto')   ? 'adepto'   :
        newPlans.includes('iniciado') ? 'iniciado' :
        newPlans.includes('acervo')   ? 'acervo'   : 'profano'

      await supabase
        .from('profiles')
        .update({
          plan:          primaryPlan,
          plans:         newPlans,
          is_subscriber: newPlans.includes('adepto') || newPlans.includes('iniciado') || newPlans.includes('acervo'),
        })
        .eq('stripe_customer_id', customerId)
      break
    }

    case 'customer.subscription.resumed':
    case 'invoice.payment_succeeded': {
      const obj = event.data.object as any
      const subscriptionId = obj.subscription ?? obj.id
      if (subscriptionId) {
        // Re-fetch subscription to get the current price/plan
        try {
          const sub = await stripe.subscriptions.retrieve(subscriptionId)
          if (!VALENDO.includes(sub.status)) break
          const customerId = sub.customer as string
          const priceId = sub.items.data[0]?.price?.id
          const plan = priceId ? (PRICE_TO_PLAN[priceId] ?? 'iniciado') : 'iniciado'

          await mergePlanForCustomer(supabase, customerId, plan)
        } catch {
          // fallback: no-op — don't make assumptions about plan
        }
      }
      break
    }
  }

  return NextResponse.json({ received: true })
}
