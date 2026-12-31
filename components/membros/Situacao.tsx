'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { temSessao, useConta } from '@/components/layout/Conta'
import { resolvePlans, type Plan } from '@/lib/plans'
import type { Cartao } from '@/lib/stripe/troca'
import Trocar from './Trocar'
import s from './membros.module.css'

/* A página de planos sai pronta do cache, igual para todos. O que muda para quem está logado
   (botões, "seu plano atual") é resolvido aqui. Quem decide a cobrança é sempre /api/checkout. */

export type PlanoPago = 'iniciado' | 'adepto' | 'acervo'

interface Situacao {
  logado: boolean
  ativos: string[]     // ex.: ['acervo', 'iniciado'] ou ['adepto']
  pix: string[]        // planos ativos que vieram de Pix e podem ser renovados
  noCartao: boolean    // tem assinatura viva no Stripe
  pixAte: string | null    // até quando vale o Adepto pago com Pix
  cartao: Cartao | null    // assinatura do Adepto no cartão
}

const VISITANTE: Situacao = { logado: false, ativos: [], pix: [], noCartao: false, pixAte: null, cartao: null }
const Contexto = createContext<{ situacao: Situacao; esperando: boolean; dias: number }>({ situacao: VISITANTE, esperando: true, dias: 30 })

export function SituacaoProvider({ dias, children }: { dias: number; children: React.ReactNode }) {
  const conta = useConta()
  const [resposta, setResposta] = useState<Situacao | 'falhou' | null>(null)

  useEffect(() => {
    if (!temSessao()) return setResposta(VISITANTE)
    let valendo = true
    fetch('/api/conta/planos', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => { if (valendo) setResposta(d ? { logado: true, ...d } : VISITANTE) })
      .catch(() => { if (valendo) setResposta('falhou') })
    return () => { valendo = false }
  }, [])

  // O menu já sabe o plano. Para o Adepto isso basta; para os outros, só se a consulta falhar.
  const doMenu: Situacao | null = conta
    ? { ...VISITANTE, logado: true, ativos: resolvePlans(conta.plans, conta.plan as Plan).filter(p => p !== 'profano') }
    : null
  const pronta = resposta === 'falhou' ? doMenu ?? VISITANTE
    : resposta ?? (doMenu?.ativos.includes('adepto') ? doMenu : null)

  return (
    <Contexto.Provider value={{ situacao: pronta ?? VISITANTE, esperando: !pronta, dias }}>
      {children}
    </Contexto.Provider>
  )
}

/** Enquanto espera, o CSS esconde estes trechos só para quem está logado (html[data-conta]). */
const marca = (esperando: boolean) => (esperando ? { 'data-espera': '' } : {})

export function Gratis() {
  const { situacao: { logado, ativos }, esperando } = useContext(Contexto)
  if (ativos.length > 0) return null
  return (
    <div className={s.gratis} {...marca(esperando)}>
      <p><strong>Quer só conhecer?</strong> O plano Profano é gratuito: transmissões de leitura livre, XP, ranking, badges e 1 livro por mês.</p>
      <Link href={logado ? '/perfil' : '/login?tab=register'} className={s.botao}>
        {logado ? 'Ir para o meu perfil' : 'Criar conta grátis'}
      </Link>
    </div>
  )
}

export function ConviteFinal() {
  const { situacao, esperando } = useContext(Contexto)
  if (situacao.ativos.includes('adepto')) return null
  return (
    <section className={s.final} {...marca(esperando)}>
      <h2>Atravesse<br />por inteiro</h2>
      <div>
        <p>Transmissões, trilhas, grimório e o acervo completo por R$ 27,90/mês. Você tem 7 dias para mudar de ideia.</p>
        <Acoes plano="adepto" />
      </div>
    </section>
  )
}

const dia = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' })

const NOMES: Record<PlanoPago, string> = { iniciado: 'Iniciado', adepto: 'Adepto', acervo: 'Acervo' }

/** Botões de cada plano. */
export function Acoes({ plano }: { plano: PlanoPago }) {
  const { situacao: { ativos, pix, noCartao, pixAte, cartao }, esperando, dias } = useContext(Contexto)
  const destaque = plano === 'adepto' ? s.cheio : ''

  if (ativos.includes(plano)) {
    return (
      <div className={s.acoes}>
        <div className={`${s.botao} ${s.parado}`}>
          {plano === 'adepto' && cartao && (cartao.trocaPara || cartao.cancelando) ? `Seu plano até ${dia(cartao.ate)}` : 'Seu plano atual'}
        </div>
        {pix.includes(plano) && <Checkout plano={plano} pix className={s.pix}>Renovar com Pix, +{dias} dias</Checkout>}
      </div>
    )
  }
  if (ativos.includes('adepto')) {
    if (plano !== 'adepto' && cartao?.trocaPara === plano) {
      return (
        <div className={s.acoes}>
          <div className={`${s.botao} ${s.parado}`}>Começa em {dia(cartao.ate)}</div>
          <form action="/api/checkout/trocar" method="POST">
            <input type="hidden" name="plan" value="adepto" />
            <button type="submit" className={`${s.botao} ${s.pix}`}>Desistir e ficar no Adepto</button>
          </form>
        </div>
      )
    }
    if (plano !== 'adepto' && cartao?.podeTrocar) {
      return <div className={s.acoes}><Trocar para={plano} ate={dia(cartao.ate)} /></div>
    }
    return (
      <div className={s.acoes}>
        <div className={`${s.botao} ${s.parado}`}>Incluído no seu Adepto{pixAte ? ` até ${dia(pixAte)}` : ''}</div>
      </div>
    )
  }
  // Quem já paga no cartão troca de plano pelo Perfil, que cobra só a diferença.
  // Passar pelo checkout aqui criaria uma segunda assinatura.
  if (noCartao) {
    return (
      <div className={s.acoes}>
        <Link href="/perfil#config" className={`${s.botao} ${destaque}`}>
          {plano === 'adepto' ? 'Fazer upgrade e pagar só a diferença' : 'Sai mais barato no Adepto'}
        </Link>
      </div>
    )
  }
  return (
    <div className={s.acoes} {...marca(esperando)}>
      <Checkout plano={plano} className={destaque}>Assinar o {NOMES[plano]}</Checkout>
      <Checkout plano={plano} pix className={s.pix}>Pagar com Pix, {dias} dias</Checkout>
    </div>
  )
}

function Checkout({ plano, pix = false, className = '', children }: {
  plano: PlanoPago; pix?: boolean; className?: string; children: React.ReactNode
}) {
  return (
    <form action="/api/checkout" method="POST">
      <input type="hidden" name="plan" value={plano} />
      {pix && <input type="hidden" name="method" value="pix" />}
      <button type="submit" className={`${s.botao} ${className}`}>{children}</button>
    </form>
  )
}

const AVISOS: Record<string, string> = {
  stripe: 'Não conseguimos abrir o pagamento agora. Tente de novo em instantes.',
  config: 'Configuração incompleta: verifique as variáveis STRIPE_PRICE_ID_* no ambiente.',
  pix_cartao: 'Você já tem uma assinatura ativa no cartão. Para mudar de plano, use o upgrade em Perfil → Configurações.',
  troca: 'Não conseguimos mudar o plano agora. Tente de novo em instantes ou fale com o suporte.',
  pix_indisponivel: 'O Pix está indisponível no momento. Tente novamente mais tarde ou assine com cartão.',
}

const TROCA: Record<string, string> = {
  marcada: 'Troca marcada. Você continua com o Adepto até o fim do período pago, e a próxima cobrança já vem no novo preço.',
  desfeita: 'Troca desfeita. Você continua no Adepto, com a cobrança de sempre.',
}

/** Erro devolvido pelo checkout (/membros?error=…). */
export function Aviso() {
  const params = useSearchParams()
  const erro = AVISOS[params.get('error') ?? '']
  const certo = TROCA[params.get('troca') ?? '']
  if (erro) return <div className={s.aviso} role="alert">{erro}</div>
  return certo ? <div className={`${s.aviso} ${s.certo}`} role="status">{certo}</div> : null
}
