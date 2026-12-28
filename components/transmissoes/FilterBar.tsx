'use client'

import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { IconeCategoria } from '@/components/home/simbolos'
import type { Filtros } from './tipos'
import s from './transmissoes.module.css'

interface Props {
  categorias: { slug: string; label: string; total: number }[]
  selecionadas: string[]
  total: number
  filtros: Filtros
  mudar: (troca: Partial<Filtros>, substituir?: boolean) => void
  link: (troca: Partial<Filtros>) => { href: string; onClick: (e: MouseEvent) => void }
}

export default function FilterBar({ categorias, selecionadas, total, filtros, mudar, link }: Props) {
  const campo = useRef<HTMLInputElement>(null)
  const [busca, setBusca] = useState(filtros.q)
  const exclusivas = filtros.tab === 'locked'
  const antigas = filtros.sort === 'antigo'

  // Voltar no navegador ou "Limpar filtros" também atualizam o campo
  useEffect(() => {
    if (document.activeElement !== campo.current) setBusca(filtros.q)
  }, [filtros.q])

  function buscar(texto: string) {
    setBusca(texto)
    mudar({ q: texto.trim() }, true)
  }

  function escolher(slug: string) {
    const nova = !slug ? [] : selecionadas.includes(slug) ? selecionadas.filter(c => c !== slug) : [...selecionadas, slug]
    mudar({ cat: nova.join(',') })
  }

  return (
    <section id="filtros" className={s.filtros} aria-label="Filtros">
      <div className={s.linha}>
        <div className={s.acesso}>
          <a {...link({ tab: '' })} aria-current={exclusivas ? undefined : 'true'}>Leitura livre</a>
          <a {...link({ tab: 'locked' })} className={s.ouro} aria-current={exclusivas ? 'true' : undefined}>Assinantes</a>
        </div>
        <label className={s.busca}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true"><circle cx={10} cy={10} r={7} /><path d="M15.5 15.5L22 22" /></svg>
          <input ref={campo} type="search" placeholder="Buscar" aria-label="Buscar transmissão" value={busca} onChange={e => buscar(e.target.value)} />
        </label>
        <a {...link({ sort: antigas ? '' : 'antigo' })} className={s.ordem} title="Trocar a ordem">
          {antigas ? 'Mais antigas' : 'Mais recentes'}
        </a>
      </div>
      <div className={s.categorias} role="group" aria-label="Categorias">
        {[{ slug: '', label: 'Todas', total }, ...categorias].map(c => (
          <button key={c.slug || 'todas'} type="button" aria-pressed={c.slug ? selecionadas.includes(c.slug) : selecionadas.length === 0} onClick={() => escolher(c.slug)}>
            <IconeCategoria slug={c.slug} />
            <span>{c.label}</span>
            <small>{c.total}</small>
          </button>
        ))}
      </div>
    </section>
  )
}
