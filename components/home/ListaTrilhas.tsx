'use client'

import { useConta } from '@/components/layout/Conta'
import s from './home.module.css'

export interface TrilhaHome { id: string; titulo: string; livre: boolean; quantidade: number }

const NUMERAIS = ['I', 'II', 'III', 'IV']

export default function ListaTrilhas({ trilhas }: { trilhas: TrilhaHome[] }) {
  const assinante = useConta()?.exclusivas ?? false
  return (
    <ol className={s.trilhas}>
      {trilhas.map((t, i) => (
        <li key={t.id} className={t.livre || assinante ? s.aberta : undefined}>
          <span className={s.numeral}>{NUMERAIS[i] ?? i + 1}</span>
          <span>{t.titulo}<small>{t.quantidade} {t.quantidade === 1 ? 'transmissão' : 'transmissões'}</small></span>
          <b>{t.livre ? 'Livre' : 'Assinante'}</b>
        </li>
      ))}
    </ol>
  )
}
