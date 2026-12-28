'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { GravuraCategoria, IconeCategoria } from './simbolos'
import Imagem from '@/components/ui/Imagem'
import s from './home.module.css'

export interface CardHome {
  id: string
  slug: string
  numero: number
  titulo: string
  complemento: string
  categoria: string
  exclusiva: boolean
  minutos: number | null
  imagem: string | null
}
export interface CategoriaHome { slug: string; label: string }

interface Props {
  categorias: CategoriaHome[]
  todas: CardHome[]
  porCategoria: Record<string, CardHome[]>
  total: number
}

export default function UltimasTransmissoes({ categorias, todas, porCategoria, total }: Props) {
  const [cat, setCat] = useState('')
  const [traco, setTraco] = useState<'' | 'espera' | 'desenha'>('')
  const grade = useRef<HTMLDivElement>(null)

  // As gravuras em linha se desenham uma vez, quando a seção entra na tela.
  useEffect(() => {
    const el = grade.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight) return
    setTraco('espera')
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setTraco('desenha'); io.disconnect() }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const label = (slug: string) => categorias.find(c => c.slug === slug)?.label ?? slug
  const lista = cat ? porCategoria[cat] ?? [] : todas

  return (
    <section className={s.secao}>
      <div className={s.cabecalho}>
        <h2>Últimas transmissões</h2>
        <Link href="/transmissoes">Ver todas as {total}</Link>
      </div>

      <div className={s.abas} role="group" aria-label="Filtrar por categoria">
        {[{ slug: '', label: 'Todas' }, ...categorias].map(c => (
          <button key={c.slug || 'todas'} type="button" aria-pressed={cat === c.slug} onClick={() => { setCat(c.slug); setTraco('') }}>
            {c.slug && <IconeCategoria slug={c.slug} />}{c.label}
          </button>
        ))}
      </div>

      <div ref={grade} className={`${s.cards} ${traco === 'espera' ? s.espera : traco === 'desenha' ? s.desenha : ''}`}>
        {lista.map(t => (
          <Link key={t.id} href={`/artigo/${t.slug}`} className={s.card}>
            {t.imagem ? (
              <div className={s.capa}>
                <Imagem src={t.imagem} alt="" sizes="(max-width: 640px) 55vw, (max-width: 1000px) 28vw, 18vw" />
              </div>
            ) : (
              <GravuraCategoria slug={t.categoria} numero={t.numero} className={s.gravura} />
            )}
            <div className={s.cardCategoria}><IconeCategoria slug={t.categoria} />{label(t.categoria)}</div>
            <h3>{t.titulo}</h3>
            {t.complemento && <p>{t.complemento}</p>}
            <div className={s.cardRodape}>
              {t.minutos ? <span>{t.minutos} min</span> : null}
              <span className={t.exclusiva ? s.exclusiva : s.livre}>{t.exclusiva ? 'Assinantes' : 'Leitura livre'}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
