import Link from 'next/link'
import { GravuraCategoria, IconeCategoria } from '@/components/home/simbolos'
import { formatDatePT } from '@/lib/utils'
import Imagem from '@/components/ui/Imagem'
import type { ItemTransmissao } from './tipos'
import s from './transmissoes.module.css'

/* Posições largas em cada página de 12: fecham quatro linhas completas. */
const LARGAS = [0, 5, 6, 11]

export default function Lamina({ item: t, posicao }: { item: ItemTransmissao; posicao: number }) {
  const principal = t.categorias[0]?.slug ?? ''
  return (
    <Link href={`/artigo/${t.slug}`} className={`${s.lamina} ${LARGAS.includes(posicao % 12) ? s.larga : ''}`}>
      {t.imagem ? (
        <div className={s.obra}>
          <Imagem
            src={t.imagem}
            alt=""
            prioridade={posicao === 0}
            sizes={LARGAS.includes(posicao % 12) ? '(max-width: 560px) 100vw, (max-width: 820px) 50vw, (max-width: 1100px) 33vw, 50vw' : '(max-width: 560px) 100vw, (max-width: 820px) 50vw, (max-width: 1100px) 33vw, 25vw'}
          />
        </div>
      ) : (
        <div className={s.gravura}><GravuraCategoria slug={principal} numero={t.numero} /></div>
      )}
      <span className={`${s.selo} ${t.exclusiva ? s.seloOuro : ''}`}>{t.exclusiva ? 'Assinantes' : 'Livre'}</span>
      {t.categorias.length > 0 && (
        <div className={s.categoria}><IconeCategoria slug={principal} />{t.categorias.map(c => c.label).join(', ')}</div>
      )}
      <h2>{t.titulo}</h2>
      {t.complemento && <p>{t.complemento}</p>}
      <div className={s.rodape}>
        <span>{t.minutos ? `${t.minutos} min` : ''}</span>
        {t.data && <time dateTime={t.data}>{formatDatePT(t.data)}</time>}
      </div>
    </Link>
  )
}
