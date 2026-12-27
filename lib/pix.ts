import type Stripe from 'stripe'
import { createServiceClient } from '@/lib/supabase/server'
import { sendWelcomeEmail } from '@/lib/resend/client'

/** Dias de acesso liberados por cada pagamento Pix */
export const PIX_PASS_DAYS = 30

const PIX_PLANS = ['iniciado', 'adepto', 'acervo'] as const
type PixPlan = typeof PIX_PLANS[number]

export interface PixPass {
  plan: PixPlan
  expires_at: string
}

/** Passes Pix vigentes do usuário, o que vence por último primeiro. Lança erro se a tabela não existir. */
export async function getActivePixPasses(userId: string): Promise<PixPass[]> {
  const { data, error } = await createServiceClient()
    .from('pix_passes')
    .select('plan, expires_at')
    .eq('user_id', userId)
    .eq('status', 'active')
    .gt('expires_at', new Date().toISOString())
    .order('expires_at', { ascending: false })
  if (error) throw new Error(`pix_passes: ${error.message}`)
  return data ?? []
}

/** true quando a sessão é um Pix avulso (e não uma assinatura no cartão) */
export function isPixSession(session: Stripe.Checkout.Session): boolean {
  return session.mode === 'payment' && session.metadata?.kind === 'pix_pass'
}

/**
 * Libera o acesso de um Pix pago. Idempotente: o webhook e a página de sucesso
 * podem chamar para a mesma sessão, e só a primeira chamada soma os dias.
 */
export async function grantPixPass(session: Stripe.Checkout.Session): Promise<void> {
  if (!isPixSession(session) || session.payment_status !== 'paid') {
    throw new Error('Sessão Pix inválida ou ainda não paga')
  }
  const userId = session.metadata?.userId
  const plan   = session.metadata?.plan as PixPlan
  if (!userId || !PIX_PLANS.includes(plan)) throw new Error('Metadados da sessão Pix inválidos')

  const service = createServiceClient()
  const { data: isNew, error } = await service.rpc('grant_pix_pass', {
    p_user:           userId,
    p_plan:           plan,
    p_session:        session.id,
    p_payment_intent: session.payment_intent as string | null,
    p_amount:         session.amount_total,
    p_days:           PIX_PASS_DAYS,
  })
  if (error) throw new Error(`grant_pix_pass: ${error.message}`)
  if (!isNew) return

  // Falha no e-mail não pode desfazer a liberação do acesso
  try {
    const { data: profile } = await service
      .from('profiles').select('email, name').eq('id', userId).single()
    if (profile?.email) {
      await sendWelcomeEmail({ to: profile.email, name: profile.name || profile.email.split('@')[0], plan })
    }
  } catch (err) {
    console.error('[pix] welcome email error:', err)
  }
}

/** Reembolso total de um Pix: encerra o acesso correspondente. Ignora outros pagamentos. */
export async function refundPixPass(paymentIntentId: string): Promise<void> {
  const { error } = await createServiceClient().rpc('refund_pix_pass', { p_payment_intent: paymentIntentId })
  if (error) throw new Error(`refund_pix_pass: ${error.message}`)
}
