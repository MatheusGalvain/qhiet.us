import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import HermesBot from '@/components/layout/HermesBot'
import { Acoes, Aviso, ConviteFinal, Gratis, SituacaoProvider, type PlanoPago } from '@/components/membros/Situacao'
import { getTransmissoes, getTrilhas, noBuildAceita } from '@/lib/conteudo'
import { PIX_PASS_DAYS } from '@/lib/pix'
import Imagem from '@/components/ui/Imagem'
import { leve } from '@/lib/imagem'
import s from '@/components/membros/membros.module.css'

// Igual para todo mundo, pronta em cache. O que depende da conta está em components/membros/Situacao.tsx
export const revalidate = 300

export const metadata: Metadata = {
  title: 'Membros',
  description: 'Conheça os planos do QHIETHUS: Adepto, Iniciado, Acervo e o acesso gratuito.',
}

// Troia em chamas, atribuído a Daniel van Heil (domínio público, Wikimedia Commons)
const CIDADE_EM_CHAMAS = leve('https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Daniel_van_Heil_%28Attr.%29_-_Troy_burning.jpg/1920px-Daniel_van_Heil_%28Attr.%29_-_Troy_burning.jpg')

async function getVitrine() {
  const [transmissoes, trilhas] = await Promise.all([getTransmissoes(), getTrilhas()])
  return {
    exclusivas: transmissoes.filter(t => t.access === 'locked').slice(0, 5),
    trilhas: trilhas.slice(0, 5).map(t => ({ ...t, trail_transmissoes: [{ count: t.trail_transmissoes?.length ?? 0 }] })),
  }
}

const COMPARACAO: Array<[string, boolean | string, boolean | string, boolean | string, boolean | string]> = [
  // recurso, profano, iniciado, adepto, acervo
  ['Transmissões de leitura livre', true, true, true, true],
  ['Transmissões exclusivas', false, true, true, false],
  ['Quiz de Hermes, com XP extra', false, true, true, false],
  ['Trilhas exclusivas', false, true, true, false],
  ['XP, ranking e badges', true, true, true, true],
  ['Livros mensais', '1', '4', '4', '1'],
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

export default async function MembrosPage() {
  const vitrine = await noBuildAceita(getVitrine(), { exclusivas: [], trilhas: [] })

  return (
    <SituacaoProvider dias={PIX_PASS_DAYS}>
    <div className={s.pagina}>
      <Suspense><Aviso /></Suspense>

      {/* ═══ ABERTURA ═══ */}
      <header className={s.topo}>
        <div className={s.topoImagem}>
          <Imagem prioridade sizes="(max-width: 1000px) 100vw, 60vw" src="/assets/membros/alquimista-teniers.jpg" alt="O Alquimista, de David Teniers, o Jovem: um velho de gorro lê um livro enquanto mistura uma receita" />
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
            <li><strong>Transmissões exclusivas</strong><span>Textos que só assinante lê, do hermetismo à cabala.</span></li>
            <li><strong>Trilhas de iniciação</strong><span>Estudo em ordem, com Grimório para guardar suas anotações.</span></li>
            <li><strong>4 livros por mês</strong><span>No plano gratuito é só 1.</span></li>
            <li><strong>Quiz de Hermes</strong><span>Teste o que você leu e ganhe 50% a mais de XP.</span></li>
          </ul>
          <Acoes plano="iniciado" />
        </article>
        <article className={`${s.plano} ${s.adepto}`}>
          <Simbolo plano="adepto" />
          <span className={s.selo}>Recomendado</span>
          <h2>Adepto</h2>
          <p className={s.lema}>O portal inteiro e a biblioteca inteira.</p>
          <div className={s.preco}><span>R$</span>27,90<small>/mês</small></div>
          <ul className={s.soma}>
            <li><Simbolo plano="iniciado" /><strong>Tudo do Iniciado</strong><span>Transmissões exclusivas, trilhas, quiz e 4 livros por mês.</span></li>
            <li><Simbolo plano="acervo" /><strong>Tudo do Acervo</strong><span>Todos os livros em PDF, com a sua página sempre salva.</span></li>
          </ul>
          <p className={s.economia}><strong>Economize R$&nbsp;12,08 por mês</strong>Separados, os dois planos custam R$&nbsp;39,98.</p>
          <Acoes plano="adepto" />
        </article>
        <article className={s.plano}>
          <Simbolo plano="acervo" />
          <h2>Acervo</h2>
          <p className={s.lema}>Para quem quer só a biblioteca.</p>
          <div className={s.preco}><span>R$</span>19,99<small>/mês</small></div>
          <ul className={s.itens}>
            <li><strong>Todos os livros em PDF</strong><span>Hermetismo, alquimia, cabala e tarot, sem limite por mês.</span></li>
            <li><strong>Leitura no navegador</strong><span>Abra e leia na hora, sem baixar nada.</span></li>
            <li><strong>Sua página fica salva</strong><span>Pare no computador e continue no celular.</span></li>
          </ul>
          <Acoes plano="acervo" />
        </article>
      </section>

      <div className={s.garantia}>
        <p><strong>7 dias para decidir.</strong> Se não for para você, devolvemos o valor integral.</p>
        <p className={s.mono}>Cartão: mensal, cancele quando quiser. Pix: {PIX_PASS_DAYS} dias de acesso, sem renovação automática.</p>
      </div>

      <Gratis />

      {/* ═══ O QUE VOCÊ DESTRAVA ═══ */}
      <section className={s.secao}>
        <h2>O que você destrava</h2>
        <div className={s.acervo}>
          <div>
            <h3>O acervo de livros</h3>
            <p>Obras de hermetismo, alquimia, cabala e tarot para ler no navegador, continuando de onde você parou.</p>
            <p className={s.mono}>Adepto e Acervo</p>
          </div>
          <Imagem grande className={s.banner} sizes="(max-width: 640px) 100vw, 74vw" src={CIDADE_EM_CHAMAS} alt="Pintura de uma cidade antiga em chamas à beira de um rio, com pontes e barcos" />
        </div>

        <div className={s.listas}>
          {vitrine.exclusivas.length > 0 && (
            <div>
              <h3>Transmissões exclusivas</h3>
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
      <ConviteFinal />

      <HermesBot message="Dúvidas sobre os planos? O Adepto oferece acesso total: transmissões exclusivas, trilhas e a biblioteca completa de PDFs." />
    </div>
    </SituacaoProvider>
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
