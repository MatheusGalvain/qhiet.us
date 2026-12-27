import Link from 'next/link'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import HermesBot from '@/components/layout/HermesBot'
import Laboratorio from '@/components/home/Laboratorio'
import TabuaRevelada from '@/components/home/TabuaRevelada'
import UltimasTransmissoes, { type CardHome, type CategoriaHome } from '@/components/home/UltimasTransmissoes'
import s from '@/components/home/home.module.css'

export const revalidate = 0

/* Transmissão exclusiva para onde a Tábua leva. Para trocar o destino, mude só aqui. */
const SLUG_TABUA = 'a-tabua-de-esmeralda-comentario-verso-a-verso-do-texto-mais-influente-do-hermetismo'

const NUMERAIS = ['I', 'II', 'III', 'IV']

interface Trilha { id: string; titulo: string; livre: boolean; quantidade: number }

interface DadosHome {
  categorias: CategoriaHome[]
  todas: CardHome[]
  porCategoria: Record<string, CardHome[]>
  trilhas: Trilha[]
  total: number
  assinante: boolean
}

// ─── Data ────────────────────────────────────────────────────────────────────
async function getData(): Promise<DadosHome> {
  const vazio: DadosHome = { categorias: [], todas: [], porCategoria: {}, trilhas: [], total: 0, assinante: false }
  try {
    const supabase = await createClient()

    let assinante = false
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase
        .from('profiles').select('plan, plans').eq('id', user.id).single()
      assinante = canAccessAny(resolvePlans((profile as any)?.plans, (profile as any)?.plan), 'transmissoes_exclusivas')
    }

    const [{ data: cats }, { data: linhas, count }, { data: trails }] = await Promise.all([
      createServiceClient()
        .from('categories').select('id, slug, label, parent_id').eq('active', true).order('sort_order'),
      supabase
        .from('transmissoes')
        .select('id, slug, number, title, categories, access, read_time_minutes, image_url, featured_home', { count: 'exact' })
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .order('number', { ascending: false }),
      supabase
        .from('trails')
        .select('id, title, is_free, order_index, trail_transmissoes(count)')
        .eq('is_published', true)
        .order('order_index')
        .limit(4),
    ])

    // Subcategorias contam para a categoria mãe
    const lista = (cats ?? []) as { id: string; slug: string; label: string; parent_id: string | null }[]
    const maes = lista.filter(c => !c.parent_id)
    const maeDe: Record<string, string> = {}
    for (const c of lista) maeDe[c.slug] = maes.find(m => m.id === (c.parent_id ?? c.id))?.slug ?? c.slug

    const transmissoes = ((linhas ?? []) as any[]).map(t => {
      const titulo = String(t.title ?? '').trim()
      const corte = titulo.indexOf(': ')
      const slugs = Array.from(new Set(((t.categories ?? []) as string[]).map(c => maeDe[c] ?? c)))
      return {
        slugs,
        destaque: Boolean(t.featured_home),
        card: {
          id: t.id,
          slug: t.slug,
          numero: t.number ?? 0,
          titulo: corte > 0 ? titulo.slice(0, corte) : titulo,
          complemento: corte > 0 ? titulo.slice(corte + 2) : '',
          categoria: slugs[0] ?? '',
          exclusiva: t.access === 'locked',
          minutos: t.read_time_minutes ?? null,
          imagem: t.image_url || null,
        } as CardHome,
      }
    })

    const porCategoria: Record<string, CardHome[]> = {}
    const todas: CardHome[] = []
    const capasUsadas = new Set<string>()
    for (const { slug } of maes) {
      const doGrupo = transmissoes
        .filter(t => t.slugs.includes(slug))
        .map(t => ({ ...t, card: { ...t.card, categoria: slug } }))
      if (doGrupo.length === 0) continue
      porCategoria[slug] = doGrupo.slice(0, 6).map(t => t.card)

      // Aba "Todas": uma por categoria. Ordem: destaque com capa, qualquer uma com capa, a mais nova.
      const comCapa = doGrupo.filter(t => t.card.imagem && !capasUsadas.has(t.card.imagem) && t.card.slug !== SLUG_TABUA)
      const escolha = (comCapa.find(t => t.destaque) ?? comCapa[0] ?? doGrupo[0]).card
      if (escolha.imagem) capasUsadas.add(escolha.imagem)
      if (!todas.some(t => t.id === escolha.id)) todas.push(escolha)
    }
    todas.sort((a, b) => Number(!!b.imagem) - Number(!!a.imagem) || b.numero - a.numero)

    return {
      categorias: maes.filter(m => porCategoria[m.slug]).map(({ slug, label }) => ({ slug, label })),
      todas: todas.slice(0, 6),
      porCategoria,
      trilhas: ((trails ?? []) as any[]).map(t => ({
        id: t.id, titulo: t.title, livre: Boolean(t.is_free), quantidade: t.trail_transmissoes?.[0]?.count ?? 0,
      })),
      total: count ?? transmissoes.length,
      assinante,
    }
  } catch (erro) {
    console.error('[home] falha ao carregar dados', erro)
    return vazio
  }
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default async function HomePage() {
  const { categorias, todas, porCategoria, trilhas, total, assinante } = await getData()

  return (
    <div className={s.home}>
      {/* ═══ 1. ABERTURA ═══ */}
      <Laboratorio />
      <section className={s.chamada}>
        <h1>A grande obra<br />começa aqui</h1>
        <div>
          <p className={s.chamadaTexto}>
            Transmissões sobre hermetismo, gnose, alquimia e kabbalah, para quem busca mais fundo do que o mundo oferece na superfície.
          </p>
          <div className={s.acoes}>
            <Link href="/transmissoes" className={`${s.botao} ${s.botaoOuro}`}>Ler grátis</Link>
            <Link href="/membros" className={s.botao}>Assinar por R$ 19,99/mês</Link>
          </div>
          <p className={s.nota}>Toque nos pontos da pintura para abrir uma transmissão.</p>
        </div>
      </section>

      {/* ═══ 2. ÚLTIMAS TRANSMISSÕES ═══ */}
      {todas.length > 0 && (
        <UltimasTransmissoes categorias={categorias} todas={todas} porCategoria={porCategoria} total={total} />
      )}

      {/* ═══ 3. TÁBUA DE ESMERALDA ═══ */}
      <TabuaRevelada slug={SLUG_TABUA} assinante={assinante} />

      {/* ═══ 4. FRASE ═══ */}
      <section className={s.frase}>
        <blockquote>Conhece a ti mesmo e conhecerás o universo e os deuses</blockquote>
        <cite>Inscrição no Templo de Delfos</cite>
      </section>

      {/* ═══ 5. ACERVO + TRILHAS ═══ */}
      <section className={s.secao}>
        <div className={s.alem}>
          <h2>Além das transmissões</h2>
          <p>Acervo de obras e trilhas de iniciação, tudo incluso no plano Adepto</p>
        </div>
        <div className={s.dupla}>
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/acervo.png" alt="Acervo: cidade antiga em chamas à beira d’água" loading="lazy" />
            <div className={s.caixa}>
              <div className={s.rotulo}>Acervo · Livros PDF</div>
              <h3>Grimório digital</h3>
              <p>Textos que sobreviveram a séculos de supressão. Obras que moveram iniciados, alquimistas e magistas, agora reunidas em um único acervo. Leia no navegador, com progresso salvo.</p>
              <div className={s.veu}>
                <span className={s.rotulo}>O nosso acervo aguarda o iniciado</span>
                {[82, 66, 74].map(w => <div key={w} style={{ width: `${w}%` }} aria-hidden="true" />)}
              </div>
            </div>
          </div>
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/trilhas.png" alt="Trilhas: Hermes Trismegisto de manto vermelho, erguendo uma esfera armilar" loading="lazy" />
            <div className={s.caixa}>
              <div className={s.rotulo}>Trilhas · Iniciação estruturada</div>
              <h3>Caminhos do iniciado</h3>
              <p>Sequências curadas de transmissões para guiar seu estudo do básico ao avançado.</p>
              {trilhas.length > 0 ? (
                <ol className={s.trilhas}>
                  {trilhas.map((t, i) => (
                    <li key={t.id} className={t.livre || assinante ? s.aberta : undefined}>
                      <span className={s.numeral}>{NUMERAIS[i] ?? i + 1}</span>
                      <span>{t.titulo}<small>{t.quantidade} {t.quantidade === 1 ? 'transmissão' : 'transmissões'}</small></span>
                      <b>{t.livre ? 'Livre' : 'Assinante'}</b>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={s.nota}>Trilhas em breve</p>
              )}
            </div>
          </div>
        </div>
        <div className={s.fecho}>
          <p>Tudo isso incluso na assinatura, sem custo adicional</p>
          <Link href="/membros" className={`${s.botao} ${s.botaoOuro}`}>Assinar por R$ 27,90/mês</Link>
        </div>
      </section>

      {/* ═══ 6. PLANOS ═══ */}
      <section className={s.planos}>
        <div className={s.planosImagem}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/home/manuscrito.jpg" alt="Página de manuscrito alquímico com círculos, ramos e frutos em aquarela" loading="lazy" />
        </div>
        <div className={s.planosTexto}>
          <h2>Escolha seu caminho</h2>
          <p>O conhecimento que transforma está esperando por quem ousa descer mais fundo.</p>
          <div className={s.planosGrade}>
            <div className={s.plano}>
              <h3>Iniciado</h3>
              <div className={s.preco}>R$ 19,99<small>/mês</small></div>
              <ul>
                <li>Transmissões exclusivas</li>
                <li>Quiz de Hermes e XP</li>
                <li>4 livros mensais</li>
                <li>Trilhas de iniciação</li>
                <li>Grimório digital</li>
              </ul>
              <Link href="/membros" className={s.botao}>Começar como Iniciado</Link>
            </div>
            <div className={`${s.plano} ${s.planoAdepto}`}>
              <h3>Adepto</h3>
              <div className={s.preco}>R$ 27,90<small>/mês</small></div>
              <ul>
                <li>Tudo do Iniciado</li>
                <li>Acervo completo de livros PDF</li>
                <li>Progresso de leitura salvo</li>
                <li>Suporte prioritário</li>
                <li>Badges no perfil</li>
              </ul>
              <Link href="/membros?upgrade=adepto" className={`${s.botao} ${s.botaoOuro}`}>Ascender a Adepto</Link>
            </div>
          </div>
          <p className={s.nota}>Cancele quando quiser. Cartão ou Pix.</p>
        </div>
      </section>

      <HermesBot message="Bem-vindo ao QHIETHUS. Explore as transmissões ou navegue pelas categorias para iniciar sua jornada!" />
    </div>
  )
}
