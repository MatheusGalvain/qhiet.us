import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { desfazerTrocaPorId, ehPlanoMenor, marcarTroca } from '@/lib/stripe/troca'

/**
 * POST /api/checkout/trocar
 * plan=iniciado|acervo  marca a troca do Adepto para o fim do período pago
 * plan=adepto           desfaz a troca marcada
 */
export async function POST(request: NextRequest) {
  const voltar = (q: string) => NextResponse.redirect(new URL(`/membros?${q}`, request.url), { status: 303 })
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.redirect(new URL('/login?redirect=/membros', request.url), { status: 303 })

    const plano = (await request.formData().catch(() => null))?.get('plan')
    if (plano !== 'adepto' && !ehPlanoMenor(plano)) return voltar('error=troca')

    // A assinatura vem sempre do banco, pela sessão. Nada do formulário identifica a pessoa.
    const { data: perfil } = await createServiceClient()
      .from('profiles').select('stripe_subscription_id').eq('id', user.id).single()
    const assinatura = (perfil as any)?.stripe_subscription_id as string | null
    if (!assinatura) return voltar('error=troca')

    if (plano === 'adepto') {
      await desfazerTrocaPorId(assinatura)
      return voltar('troca=desfeita')
    }
    return voltar(await marcarTroca(assinatura, plano) === 'ok' ? 'troca=marcada' : 'error=troca')
  } catch (err) {
    console.error('[trocar]', err)
    return voltar('error=troca')
  }
}
