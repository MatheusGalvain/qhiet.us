import { Suspense } from 'react'
import type { Metadata } from 'next'
import Explorador, { Lista } from '@/components/transmissoes/Explorador'
import { SEM_FILTRO, type ItemTransmissao } from '@/components/transmissoes/tipos'
import HermesBot from '@/components/layout/HermesBot'
import { getCategorias, getTransmissoes, noBuildAceita } from '@/lib/conteudo'
import { CATEGORY_META } from '@/types'
import s from '@/components/transmissoes/transmissoes.module.css'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Transmissões',
  description: 'Todas as transmissões do portal QHIETHUS — artigos sobre hermetismo, cabala, gnosticismo, alquimia e tarot.',
}

async function getData() {
  const [cats, linhas] = await noBuildAceita(Promise.all([getCategorias(), getTransmissoes()]), [[], []])

  // Subcategorias contam para a categoria mãe, como na home
  const ativas = cats.filter(c => c.active) as { id: string; slug: string; label: string; parent_id: string | null }[]
  const maes = ativas.length > 0
    ? ativas.filter(c => !c.parent_id)
    : Object.values(CATEGORY_META).map(c => ({ id: c.slug, slug: c.slug, label: c.label, parent_id: null }))
  const maeDe: Record<string, string> = {}
  for (const c of ativas) if (c.parent_id) maeDe[c.slug] = maes.find(m => m.id === c.parent_id)?.slug ?? c.slug

  const todas: ItemTransmissao[] = linhas.map(t => {
    const titulo = String(t.title ?? '').trim()
    const corte = titulo.match(/: | — /)
    const slugs = Array.from(new Set(((t.categories ?? []) as string[]).map(c => maeDe[c] ?? c)))
    return {
      id: t.id,
      slug: t.slug,
      numero: t.number ?? 0,
      titulo: corte?.index ? titulo.slice(0, corte.index) : titulo,
      complemento: corte?.index ? titulo.slice(corte.index + corte[0].length) : '',
      categorias: slugs.map(c => ({ slug: c, label: maes.find(m => m.slug === c)?.label ?? c })),
      exclusiva: t.access === 'locked',
      minutos: t.read_time_minutes ?? null,
      data: t.published_at ?? null,
      imagem: t.image_url || null,
    }
  })

  return { todas, categorias: maes.map(({ slug, label }) => ({ slug, label })), maeDe }
}

export default async function TransmissoesPage() {
  const dados = await getData()
  return (
    <div className={s.pagina}>
      <header className={s.abertura}>
        <h1>Transmissões</h1>
        <p>Hermetismo, kaballah, gnose, alquimia, tarot e rosacruz. Escolha uma tradição ou comece pela mais recente.</p>
      </header>
      <div className={s.corpo}>
        {/* A versão sem filtro já vai pronta no HTML; a outra assume quando a página abre */}
        <Suspense fallback={<Lista {...dados} filtros={SEM_FILTRO} />}>
          <Explorador {...dados} />
        </Suspense>
      </div>
      <HermesBot message="Use os filtros acima para navegar por categoria ou busque por título." />
    </div>
  )
}
