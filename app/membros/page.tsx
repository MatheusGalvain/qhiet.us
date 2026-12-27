import type { Metadata } from 'next'
import Link from 'next/link'
import HermesBot from '@/components/layout/HermesBot'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { PLAN_META, resolvePlans } from '@/lib/plans'
import { getActivePixPasses, PIX_PASS_DAYS } from '@/lib/pix'
import { hasLiveSubscription } from '@/lib/stripe/client'
import type { Plan } from '@/types'
import s from '@/components/membros/membros.module.css'

export const revalidate = 0

export const metadata: Metadata = {
  title: 'Membros',
  description: 'Conheça os planos do QHIETHUS: Adepto, Iniciado, Acervo e o acesso gratuito.',
}

type PlanoPago = 'iniciado' | 'adepto' | 'acervo'

/** Situação de quem está vendo a página; decide quais botões aparecem. */
interface Conta {
  logado: boolean
  ativos: string[]     // ex.: ['acervo', 'iniciado'] ou ['adepto']
  pix: string[]        // planos ativos que vieram de Pix e podem ser renovados
  noCartao: boolean    // tem assinatura viva no Stripe
}

async function getConta(): Promise<Conta> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { logado: false, ativos: [], pix: [], noCartao: false }

  const { data } = await supabase
    .from('profiles').select('plan, plans, stripe_subscription_id').eq('id', user.id).single()
  const perfil = data as any
  const ativos = resolvePlans(perfil?.plans, perfil?.plan).filter(p => p !== 'profano')
  const [pix, noCartao] = await Promise.all([
    getActivePixPasses(user.id).then(ps => ps.map(p => p.plan as string)).catch(() => [] as string[]),
    ativos.length > 0 && perfil?.stripe_subscription_id
      ? Promise.resolve(hasLiveSubscription(perfil.stripe_subscription_id)).catch(() => true)
      : false,
  ])
  return { logado: true, ativos, pix, noCartao: Boolean(noCartao) }
}

async function getVitrine() {
  const vazio = { exclusivas: [] as any[], totalExclusivas: 0, trilhas: [] as any[] }
  try {
    const service = createServiceClient()
    const [exclusivas, trilhas] = await Promise.all([
      service.from('transmissoes').select('id, slug, title, read_time_minutes', { count: 'exact' })
        .eq('status', 'published').eq('access', 'locked')
        .order('published_at', { ascending: false }).order('number', { ascending: false }).limit(5),
      service.from('trails').select('id, title, is_free, trail_transmissoes(count)')
        .eq('is_published', true).order('order_index').limit(5),
    ])
    return {
      exclusivas: exclusivas.data ?? [],
      totalExclusivas: exclusivas.count ?? 0,
      trilhas: trilhas.data ?? [],
    }
  } catch (erro) {
    console.error('[membros] falha ao carregar a vitrine', erro)
    return vazio
  }
}

const COMPARACAO: Array<[string, boolean | string, boolean | string, boolean | string, boolean | string]> = [
  // recurso, profano, iniciado, adepto, acervo
  ['Transmissões de leitura livre', true, true, true, true],
  ['Transmissões exclusivas', false, true, true, false],
  ['Quiz de Hermes e XP bônus', false, true, true, false],
  ['Trilhas exclusivas', false, true, true, false],
  ['Ranking global e badges', false, true, true, false],
  ['Livros mensais', '1', '4', '4', false],
  ['Grimório digital', false, true, true, true],
  ['Acervo de livros em PDF', false, false, true, true],
  ['Leitor com progresso salvo', false, false, true, true],
]

const DUVIDAS: Array<{ p: string; r: React.ReactNode }> = [
  { p: 'E se eu não gostar?', r: <>Nos primeiros 7 dias devolvemos o valor integral, sem perguntas. É só escrever para suporteqhiethus@gmail.com.</> },
  { p: 'Posso cancelar quando quiser?', r: <>Sim, sem multa nem fidelidade. No cartão, o cancelamento fica em Perfil → Configurações → Gerenciar assinatura, e o acesso continua até o fim do período já pago.</> },
  { p: 'Como funciona o Pix?', r: <>Cada pagamento é único e libera {PIX_PASS_DAYS} dias, pelo mesmo valor mensal. Não há renovação automática. Se você renovar antes de vencer, os dias são somados.</> },
  { p: 'Qual a diferença entre Iniciado e Acervo?', r: <>O Iniciado é para estudar pelo portal: transmissões exclusivas, trilhas, quiz e livros mensais. O Acervo é para quem quer só a biblioteca de livros em PDF. O Adepto reúne os dois.</> },
  { p: 'Posso começar menor e mudar depois?', r: <>Pode. Quem assina o Iniciado ou o Acervo no cartão faz o upgrade para o Adepto pelo Perfil e paga só a diferença proporcional.</> },
  { p: 'Perco meu progresso se eu sair?', r: <>Não. A conta volta para o plano gratuito, com seu histórico de leitura, XP e badges mantidos.</> },
]

export default async function MembrosPage({ searchParams }: { searchParams: { error?: string; detail?: string } }) {
  const [conta, vitrine] = await Promise.all([getConta(), getVitrine()])
  const ehAdepto = conta.ativos.includes('adepto')
  const aviso =
    searchParams?.error === 'stripe'           ? (searchParams?.detail ?? 'Erro ao processar pagamento.')
    : searchParams?.error === 'config'           ? 'Configuração incompleta: verifique as variáveis STRIPE_PRICE_ID_* no ambiente.'
    : searchParams?.error === 'pix_cartao'       ? 'Você já tem uma assinatura ativa no cartão. Para mudar de plano, use o upgrade em Perfil → Configurações.'
    : searchParams?.error === 'pix_indisponivel' ? 'O Pix está indisponível no momento. Tente novamente mais tarde ou assine com cartão.'
    : null

  return (
    <div className={s.pagina}>
      {aviso && <div className={s.aviso} role="alert">{aviso}</div>}

      {/* ═══ ABERTURA ═══ */}
      <header className={s.topo}>
        <div className={s.topoImagem}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/membros/alquimista-teniers.jpg" alt="O Alquimista, de David Teniers, o Jovem: um velho de gorro lê um livro enquanto mistura uma receita" />
        </div>
        <div className={s.topoTexto}>
          <h1>A porta<br />está aberta</h1>
          <p>Escolha até onde quer ir. Você muda de plano ou sai quando quiser.</p>
        </div>
      </header>

      {/* ═══ PLANOS ═══ */}
      <section className={s.planos} aria-label="Planos">
        <article className={s.plano}>
          <Simbolo plano="iniciado" />
          <h2>Iniciado</h2>
          <p className={s.lema}>Para estudar pelo portal.</p>
          <div className={s.preco}><span>R$</span>19,99<small>/mês</small></div>
          <ul className={s.itens}>
            <li>Transmissões exclusivas</li>
            <li>Trilhas de iniciação</li>
            <li>Quiz de Hermes e XP bônus</li>
            <li>4 livros mensais</li>
            <li>Grimório digital</li>
            <li>Ranking global e badges</li>
          </ul>
          <Acoes plano="iniciado" conta={conta} />
        </article>
        <article className={`${s.plano} ${s.adepto}`}>
          <Simbolo plano="adepto" />
          <span className={s.selo}>Recomendado</span>
          <h2>Adepto</h2>
          <p className={s.lema}>O Iniciado e o Acervo juntos, por R$ 7,91 a mais que um só.</p>
          <div className={s.preco}><span>R$</span>27,90<small>/mês</small></div>
          <ul className={s.itens}>
            <li>Tudo do Iniciado</li>
            <li>Acervo completo de livros em PDF</li>
            <li>Leitor no navegador, com progresso salvo</li>
            <li>Grimório digital</li>
            <li>Suporte prioritário</li>
          </ul>
          <Acoes plano="adepto" conta={conta} />
        </article>
        <article className={s.plano}>
          <Simbolo plano="acervo" />
          <h2>Acervo</h2>
          <p className={s.lema}>Para quem quer só a biblioteca.</p>
          <div className={s.preco}><span>R$</span>19,99<small>/mês</small></div>
          <ul className={s.itens}>
            <li>Acervo completo de livros em PDF</li>
            <li>Leitor no navegador, com progresso salvo</li>
            <li>Grimório digital</li>
            <li>Transmissões de leitura livre</li>
          </ul>
          <Acoes plano="acervo" conta={conta} />
        </article>
      </section>

      <div className={s.garantia}>
        <p><strong>7 dias para decidir.</strong> Se não for para você, devolvemos o valor integral.</p>
        <p className={s.mono}>Cartão: mensal, cancele quando quiser. Pix: {PIX_PASS_DAYS} dias de acesso, sem renovação automática.</p>
      </div>

      {conta.ativos.length === 0 && (
        <div className={s.gratis}>
          <p><strong>Quer só conhecer?</strong> O plano Profano é gratuito: transmissões de leitura livre, perfil com XP e 1 livro por mês.</p>
          <Link href={conta.logado ? '/perfil' : '/login?tab=register'} className={s.botao}>
            {conta.logado ? 'Ir para o meu perfil' : 'Criar conta grátis'}
          </Link>
        </div>
      )}

      {/* ═══ O QUE VOCÊ DESTRAVA ═══ */}
      <section className={s.secao}>
        <h2>O que você destrava</h2>
        <div className={s.acervo}>
          <div>
            <h3>O acervo de livros</h3>
            <p>Obras de hermetismo, alquimia, cabala e tarot para ler no navegador, continuando de onde você parou.</p>
            <p className={s.mono}>Adepto e Acervo</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.banner} src="/assets/acervo.png" alt="Acervo: cidade antiga em chamas à beira d’água" loading="lazy" />
        </div>

        <div className={s.listas}>
          {vitrine.exclusivas.length > 0 && (
            <div>
              <h3>{vitrine.totalExclusivas} transmissões exclusivas</h3>
              <p className={s.mono}>Adepto e Iniciado</p>
              <ul>
                {vitrine.exclusivas.map((t: any) => (
                  <li key={t.id}>
                    <span>{String(t.title).split(': ')[0]}</span>
                    {t.read_time_minutes ? <span className={s.mono}>{t.read_time_minutes} min</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {vitrine.trilhas.length > 0 && (
            <div>
              <h3>Trilhas de iniciação</h3>
              <p className={s.mono}>Adepto e Iniciado</p>
              <ul>
                {vitrine.trilhas.map((t: any) => {
                  const n = t.trail_transmissoes?.[0]?.count ?? 0
                  return (
                    <li key={t.id}>
                      <span>{t.title}</span>
                      <span className={s.mono}>{t.is_free ? 'Livre' : `${n} ${n === 1 ? 'transmissão' : 'transmissões'}`}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* ═══ COMPARAÇÃO ═══ */}
      <details className={s.comparar}>
        <summary>Comparar todos os recursos</summary>
        <div className={s.rolagem}>
          <table>
            <thead>
              <tr>
                <td />
                <th scope="col">Profano</th>
                <th scope="col">Iniciado</th>
                <th scope="col" className={s.foco}>Adepto</th>
                <th scope="col">Acervo</th>
              </tr>
            </thead>
            <tbody>
              {COMPARACAO.map(([recurso, ...valores]) => (
                <tr key={recurso}>
                  <th scope="row">{recurso}</th>
                  {valores.map((v, i) => (
                    <td key={i} className={i === 2 ? s.foco : undefined}>
                      {typeof v === 'string' ? v : <span className={v ? s.sim : s.nao}>{v ? 'Sim' : 'Não'}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {/* ═══ DÚVIDAS ═══ */}
      <section className={`${s.secao} ${s.duvidas}`}>
        <div>
          <h2>Antes de entrar</h2>
          <p style={{ marginTop: 14, color: 'var(--muted)' }}>
            Todos os detalhes estão na <Link href="/politica-de-assinatura">política de assinatura</Link>.
          </p>
        </div>
        <div>
          {DUVIDAS.map(({ p, r }) => (
            <details key={p}>
              <summary>{p}</summary>
              <p>{r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ═══ CONVITE FINAL ═══ */}
      {!ehAdepto && (
        <section className={s.final}>
          <h2>Atravesse<br />por inteiro</h2>
          <div>
            <p>Transmissões, trilhas, grimório e o acervo completo por R$ 27,90/mês. Você tem 7 dias para mudar de ideia.</p>
            <Acoes plano="adepto" conta={conta} />
          </div>
        </section>
      )}

      <HermesBot message="Dúvidas sobre os planos? O Adepto oferece acesso total: transmissões exclusivas, trilhas e a biblioteca completa de PDFs." />
    </div>
  )
}

const SIMBOLOS: Record<PlanoPago, string> = {
  iniciado: 'M20 4L37 34H3Z M20 15a7 7 0 1 0 .01 0',
  adepto: 'M20 2L24 16L38 20L24 24L20 38L16 24L2 20L16 16Z M20 9a11 11 0 1 0 .01 0',
  acervo: 'M20 10C15 6 9 5 3 6V32C9 31 15 32 20 36C25 32 31 31 37 32V6C31 5 25 6 20 10V36',
}
function Simbolo({ plano }: { plano: PlanoPago }) {
  return <svg className={s.simbolo} viewBox="0 0 40 40" aria-hidden="true"><path d={SIMBOLOS[plano]} /></svg>
}

// ─── Botões de cada plano ────────────────────────────────────────────────────
function Acoes({ plano, conta }: { plano: PlanoPago; conta: Conta }) {
  const { ativos, pix, noCartao } = conta
  const nome = PLAN_META[plano as Plan].label.charAt(0) + PLAN_META[plano as Plan].label.slice(1).toLowerCase()
  const destaque = plano === 'adepto' ? s.cheio : ''

  if (ativos.includes(plano)) {
    return (
      <div className={s.acoes}>
        <div className={`${s.botao} ${s.parado}`}>Seu plano atual</div>
        {pix.includes(plano) && <Checkout plano={plano} pix className={s.pix}>Renovar com Pix, +{PIX_PASS_DAYS} dias</Checkout>}
      </div>
    )
  }
  if (ativos.includes('adepto')) {
    return <div className={s.acoes}><div className={`${s.botao} ${s.parado}`}>Incluído no seu Adepto</div></div>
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
    <div className={s.acoes}>
      <Checkout plano={plano} className={destaque}>Assinar o {nome}</Checkout>
      <Checkout plano={plano} pix className={s.pix}>Pagar com Pix, {PIX_PASS_DAYS} dias</Checkout>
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
