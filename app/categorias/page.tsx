import type { Metadata } from 'next'
import HermesBot from '@/components/layout/HermesBot'
import FaixaCategoria from '@/components/categorias/FaixaCategoria'
import type { CamposVisuais } from '@/components/categorias/visual'
import s from '@/components/categorias/categorias.module.css'
import { getCategorias, getTransmissoes, noBuildAceita } from '@/lib/conteudo'
import { CATEGORY_META } from '@/types'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Categorias',
  description: 'Navegue pelos domínios do conhecimento oculto: Hermetismo, Cabala, Gnosticismo, Alquimia, Tarot e Rosacruz.',
}

export default async function CategoriasPage() {
  const [todas, transmissoes] = await noBuildAceita(Promise.all([getCategorias(), getTransmissoes()]), [[], []])
  const dbCats = todas.filter(c => c.active)

  // Se a tabela ainda não existir, usa a lista fixa do código
  const cats: Array<CamposVisuais & { slug: string; label: string; symbol?: string | null; tags?: string[] | null }> =
    dbCats.length > 0 ? dbCats : Object.values(CATEGORY_META)

  const totais: Record<string, number> = {}
  for (const t of transmissoes) {
    for (const cat of t.categories ?? []) totais[cat] = (totais[cat] ?? 0) + 1
  }

  return (
    <div className={s.pagina}>
      <header className={s.abertura}>
        <h1>Categorias</h1>
        <p>Cada domínio é um caminho distinto em direção ao mesmo mistério. Escolha o que ressoa, ou percorra todos.</p>
      </header>

      <div>
        {cats.map(c => (
          <FaixaCategoria key={c.slug} slug={c.slug} label={c.label} simbolo={c.symbol} visual={c} temas={c.tags ?? []} total={totais[c.slug] ?? 0} />
        ))}
      </div>

      <HermesBot message="Escolha uma categoria para explorar suas transmissões ou navegue por todas." />
    </div>
  )
}
