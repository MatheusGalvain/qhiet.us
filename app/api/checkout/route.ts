import { NextRequest, NextResponse } from 'next/server'
import { createCheckoutSession, createPixCheckoutSession, hasLiveSubscription } from '@/lib/stripe/client'
import { getActivePixPasses, PIX_PASS_DAYS } from '@/lib/pix'
import { resolvePlans } from '@/lib/plans'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    // Read plan from form body (default: 'iniciado')
    const body = await request.formData().catch(() => null)
    const plan = (body?.get('plan') as string) || 'iniciado'
    const isPix = body?.get('method') === 'pix'

    const PRICE_MAP: Record<string, string | undefined> = {
      iniciado: process.env.STRIPE_PRICE_ID_INICIADO,
      adepto:   process.env.STRIPE_PRICE_ID_ADEPTO,
      acervo:   process.env.STRIPE_PRICE_ID_ACERVO,
    }

    if (!process.env.STRIPE_SECRET_KEY || !PRICE_MAP[plan]) {
      console.error('[checkout] plano inválido ou sem preço configurado')
      return NextResponse.redirect(new URL('/membros?error=config', request.url), { status: 303 })
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.redirect(new URL('/login?redirect=/membros', request.url), { status: 303 })
    }

    const { data: profile } = await supabase
      .from('profiles').select('email, name, plan, plans, stripe_subscription_id').eq('id', user.id).single()

    // ── Pix: pagamento único que libera PIX_PASS_DAYS dias ────────────────
    if (isPix) {
      const back = (error: string) =>
        NextResponse.redirect(new URL(`/membros?error=${error}`, request.url), { status: 303 })

      // Confere a tabela antes de cobrar: sem ela o pagamento não teria como ser liberado
      let passes
      try {
        passes = await getActivePixPasses(user.id)
      } catch (err) {
        console.error('[checkout] Pix indisponível:', err)
        return back('pix_indisponivel')
      }

      // Já tem o plano (ou o Adepto, que inclui todos) sem ser por Pix → nada a comprar.
      // Se o plano veio de um Pix, comprar de novo é renovação e soma os dias.
      const active  = resolvePlans((profile as any)?.plans, (profile as any)?.plan)
      const renewal = passes.some(p => p.plan === plan)
      if (!renewal && (active.includes(plan as any) || active.includes('adepto'))) {
        return NextResponse.redirect(new URL('/perfil', request.url), { status: 303 })
      }

      // Evita pagar duas vezes: quem assina no cartão troca de plano pelo upgrade
      if (await hasLiveSubscription((profile as any)?.stripe_subscription_id)) {
        return back('pix_cartao')
      }

      const origin = request.nextUrl.origin
      const pixSession = await createPixCheckoutSession({
        userId: user.id,
        userEmail: (profile as any)?.email ?? user.email!,
        plan,
        days: PIX_PASS_DAYS,
        successUrl: `${origin}/checkout/sucesso?plan=${plan}&method=pix&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl:  `${origin}/membros`,
      })
      if (!pixSession.url) return back('stripe')
      return NextResponse.redirect(pixSession.url, { status: 303 })
    }

    // Guard: already on this plan or a higher one
    const planosAtuais = resolvePlans((profile as any)?.plans, (profile as any)?.plan)
    if (planosAtuais.includes(plan as any) || planosAtuais.includes('adepto')) {
      return NextResponse.redirect(new URL('/perfil', request.url), { status: 303 })
    }

    // Já existe assinatura no cartão: abrir outra cobraria duas vezes
    if (await hasLiveSubscription((profile as any)?.stripe_subscription_id)) {
      return NextResponse.redirect(new URL('/perfil#config', request.url), { status: 303 })
    }

    // Always derive the base URL from the incoming request so that:
    //   • in development (localhost) → redirects back to localhost
    //   • in production → redirects back to the production domain
    // Do NOT use NEXT_PUBLIC_APP_URL for Stripe callbacks — it may point to the
    // wrong environment and Stripe would reject it if not in the allowed list.
    const appUrl = request.nextUrl.origin

    const session = await createCheckoutSession({
      userId: user.id,
      userEmail: (profile as any)?.email ?? user.email!,
      plan,
      // {CHECKOUT_SESSION_ID} é um template literal do Stripe — ele substitui
      // pelo ID real da sessão antes de redirecionar. A página de sucesso usa
      // esse ID para chamar /api/checkout/activate e ativar o plano diretamente,
      // sem depender de webhook (que não funciona em localhost).
      successUrl: `${appUrl}/checkout/sucesso?plan=${plan}&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl:  `${appUrl}/membros`,
    })

    if (!session.url) {
      console.error('[checkout] Stripe session has no URL')
      return NextResponse.redirect(new URL('/membros?error=stripe', request.url))
    }

    return NextResponse.redirect(session.url, { status: 303 })
  } catch (err: any) {
    const msg = err?.message ?? String(err)
    console.error('[checkout] Stripe error:', msg)
    return NextResponse.redirect(new URL('/membros?error=stripe', request.url), { status: 303 })
  }
}
