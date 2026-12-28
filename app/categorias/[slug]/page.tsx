import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import HermesBot from '@/components/layout/HermesBot'
import FaixaCategoria, { Icone } from '@/components/categorias/FaixaCategoria'
import ListaTransmissoes, { type ItemCategoria } from '@/components/categorias/ListaTransmissoes'
import { textos, visualDe, type CamposVisuais } from '@/components/categorias/visual'
import Imagem from '@/components/ui/Imagem'
import s from '@/components/categorias/categorias.module.css'
import { GravuraCategoria } from '@/components/home/simbolos'
import { sanitizeHtml } from '@/lib/sanitize'
import { getCategorias, getTextoCategoria, getTransmissoes, noBuildAceita } from '@/lib/conteudo'
import { CATEGORY_META } from '@/types'

export const revalidate = 300

interface PageProps { params: { slug: string } }
interface Categoria extends CamposVisuais { slug: string; label: string; symbol?: string | null }

interface CategoryContent {
  category: string
  desc_col1_html: string
  desc_col2_html: string
  timeline: Array<{ title: string; date: string; desc: string }>
  figures: Array<{ name: string; period: string; desc: string; symbol: string; image_url?: string }>
}

export async function generateStaticParams() {
  try {
    const cats = await getCategorias()
    if (cats.length > 0) return cats.map(c => ({ slug: c.slug as string }))
  } catch {}
  return Object.keys(CATEGORY_META).map(slug => ({ slug }))
}

async function getCategoria(slug: string): Promise<Categoria | null> {
  const doBanco = (await noBuildAceita(getCategorias(), [])).find(c => c.slug === slug)
  if (doBanco) return doBanco as Categoria
  const fixa = CATEGORY_META[slug as keyof typeof CATEGORY_META]
  return fixa ? { slug, label: fixa.label, symbol: fixa.symbol } : null
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const cat = await getCategoria(params.slug)
  if (!cat) return { title: 'Categoria não encontrada' }
  return { title: cat.label, description: `Transmissões sobre ${cat.label} no portal QHIETHUS.` }
}

async function getData(slug: string) {
  const cat = await getCategoria(slug)
  if (!cat) return null

  const [publicadas, conteudo, todas] = await noBuildAceita(
    Promise.all([getTransmissoes(), getTextoCategoria(slug), getCategorias()]), [[], null, []])
  const linhas = publicadas.filter(t => (t.categories ?? []).includes(slug))
  const ativas = todas.filter(c => c.active)

  const itens: ItemCategoria[] = linhas.map(t => {
    const titulo = String(t.title ?? '').trim()
    const corte = titulo.indexOf(': ')
    return {
      id: t.id,
      slug: t.slug,
      numero: t.number ?? 0,
      titulo: corte > 0 ? titulo.slice(0, corte) : titulo,
      complemento: corte > 0 ? titulo.slice(corte + 2) : '',
      exclusiva: t.access === 'locked',
      minutos: t.read_time_minutes ?? null,
      imagem: t.image_url || null,
    }
  })

  // Convite do fim da página: a categoria seguinte, voltando à primeira depois da última
  const lista = ativas as Categoria[]
  const proxima = lista[(lista.findIndex(c => c.slug === slug) + 1) % (lista.length || 1)]

  const c = conteudo as CategoryContent | null
  return {
    cat,
    itens,
    intro: [c?.desc_col1_html, c?.desc_col2_html].filter((t): t is string => Boolean(t)),
    // Itens salvos em branco no painel não aparecem
    tempo: (c?.timeline ?? []).filter(t => t?.title || t?.desc),
    figuras: (c?.figures ?? []).filter(f => f?.name),
    proxima: proxima && proxima.slug !== slug ? proxima : null,
  }
}

export default async function CategoriaPage({ params }: PageProps) {
  const data = await getData(params.slug)
  if (!data) notFound()
  const { cat, itens, intro, tempo, figuras, proxima } = data
  const v = visualDe(cat.slug, cat.label, cat)

  return (
    <div className={s.pagina}>
      <header className={s.topo}>
        <div className={s.faixaImagem}>
          {v.imagem ? (
            <Imagem prioridade src={v.imagem} alt={v.alt} sizes="(max-width: 767px) 100vw, 60vw" style={{ objectPosition: `50% ${v.foco}%` }} />
          ) : (
            <GravuraCategoria slug={cat.slug} numero={1} className={s.gravura} />
          )}
        </div>
        <div className={s.topoTexto}>
          <Link href="/categorias" className={s.migalha}><span aria-hidden="true">←</span>Categorias</Link>
          <h1><Icone slug={cat.slug} simbolo={cat.symbol} />{cat.label}</h1>
          {v.frase && <p className={s.frase}>{v.frase}</p>}
          {itens.length > 0 && (
            <a href="#transmissoes" className={s.botao}>Ler {itens.length === 1 ? 'a' : 'as'} {textos(itens.length)}</a>
          )}
          {v.obra && <small className={s.obra}>{v.obra}</small>}
        </div>
      </header>

      {intro.length > 0 && (
        <section className={s.intro}>
          {intro.map((html, i) => <div key={i} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />)}
        </section>
      )}

      <ListaTransmissoes itens={itens} categoria={cat.slug} label={cat.label} />

      {tempo.length > 0 && (
        <section className={s.tempo}>
          <h2>Linha do tempo</h2>
          <ol className={s.trilho} tabIndex={0} aria-label={`Linha do tempo: ${cat.label}`}>
            {tempo.map((t, i) => (
              <li key={i}>
                <time>{t.date}</time>
                <h3>{t.title}</h3>
                <p>{t.desc}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {figuras.length > 0 && (
        <section className={s.figuras}>
          <h2>Figuras notáveis</h2>
          <div className={s.figurasGrade}>
            {figuras.map((f, i) => (
              <article key={i} className={s.figura}>
                {f.image_url ? (
                  <Imagem src={f.image_url} alt={f.name} sizes="(max-width: 640px) 50vw, 300px" />
                ) : (
                  <GravuraCategoria slug={cat.slug} numero={i} />
                )}
                <div>
                  <h3>{f.name}</h3>
                  {f.period && <span>{f.period}</span>}
                  <p>{f.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {proxima && <FaixaCategoria slug={proxima.slug} label={proxima.label} simbolo={proxima.symbol} visual={proxima} chamada="Próxima categoria" />}

      <HermesBot message={`Explore ${textos(itens.length)} sobre ${cat.label}.`} />
    </div>
  )
}
