import Link from 'next/link'
import { GravuraCategoria, IconeCategoria } from '@/components/home/simbolos'
import { temIcone, textos, visualDe, type CamposVisuais } from './visual'
import Imagem from '@/components/ui/Imagem'
import s from './categorias.module.css'

export function Icone({ slug, simbolo }: { slug: string; simbolo?: string | null }) {
  return (
    <span className={s.icone} aria-hidden="true">
      {simbolo && !temIcone(slug) ? simbolo : <IconeCategoria slug={slug} />}
    </span>
  )
}

interface Props {
  slug: string
  label: string
  simbolo?: string | null
  visual?: CamposVisuais
  temas?: string[]
  total?: number
  /** Título em dourado acima do nome, usado no convite ao fim da categoria */
  chamada?: string
}

export default function FaixaCategoria({ slug, label, simbolo, visual, temas = [], total, chamada }: Props) {
  const v = visualDe(slug, label, visual)
  return (
    <Link href={`/categorias/${slug}`} className={chamada ? `${s.faixa} ${s.proxima}` : s.faixa}>
      <div className={s.faixaImagem}>
        {v.imagem ? (
          <Imagem src={v.imagem} alt="" sizes="(max-width: 767px) 100vw, 60vw" style={{ objectPosition: `50% ${v.foco}%` }} />
        ) : (
          <GravuraCategoria slug={slug} numero={1} className={s.gravura} />
        )}
      </div>
      <div className={s.faixaTexto}>
        {chamada && <p className={s.chamada}>{chamada} <span aria-hidden="true">→</span></p>}
        <h2><Icone slug={slug} simbolo={simbolo} />{label}</h2>
        {v.frase && <p className={s.frase}>{v.frase}</p>}
        <p className={s.mono}>
          {total !== undefined && <strong>{textos(total)}</strong>}
          {temas.length > 0 && <span>{temas.join(', ')}</span>}
        </p>
      </div>
    </Link>
  )
}
