'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import Imagem from '@/components/ui/Imagem'
import s from './home.module.css'

/* x e y são porcentagens dentro da pintura. Para trocar um ponto, mude aqui. */
const PONTOS = [
  { x: 8, y: 40, parte: 'As brasas', titulo: 'Calcinatio: O Fogo que Não Purifica', texto: 'A primeira violência da Grande Obra. O fogo não refina aqui, ele reduz.', slug: 'calcinatio-o-fogo-que-nao-purifica-mas-sim-destroi' },
  { x: 67.2, y: 40, parte: 'O jarro', titulo: 'Mercúrio, Enxofre e Sal', texto: 'Três princípios que não são metais nem minerais, mas forças.', slug: 'mercurio-enxofre-e-sal-a-trindade-alquimica-que-explica-tudo' },
  { x: 57.6, y: 35, parte: 'O frasco', titulo: 'Putrefactio: A Decomposição que Nenhum Alquimista Pode Pular', texto: 'A matéria não queima mais, apodrece.', slug: 'putrefactio-a-decomposicao-que-nenhum-alquimista-pode-pular' },
  { x: 55.8, y: 52.5, parte: 'O livro', titulo: 'A Tábua de Esmeralda', texto: 'O texto mais citado e menos compreendido da tradição oculta.', slug: 'a-tabua-de-esmeralda-o-texto-mais-citado-e-menos-compreendido-da-tradicao-oculta' },
]

const LARGURA = 330

export default function Laboratorio() {
  const area = useRef<HTMLDivElement>(null)
  const balao = useRef<HTMLDivElement>(null)
  const botoes = useRef<(HTMLButtonElement | null)[]>([])
  const [ativo, setAtivo] = useState<number | null>(null)
  const [ultimo, setUltimo] = useState(0) // mantém o conteúdo enquanto o balão some

  const posicionar = useCallback(() => {
    const a = area.current, b = balao.current
    const botao = ativo === null ? null : botoes.current[ativo]
    if (!a || !b || !botao) return
    const A = a.getBoundingClientRect(), R = botao.getBoundingClientRect()
    const x = R.left + R.width / 2 - A.left
    const y = R.top + R.height / 2 - A.top
    const left = x + 30 + LARGURA < A.width - 16 ? x + 30 : x - 30 - LARGURA
    const top = Math.max(12, Math.min(A.height - b.offsetHeight - 12, y - b.offsetHeight / 2))
    b.style.left = `${left}px`
    b.style.top = `${top}px`
    b.style.transformOrigin = `${x - left}px ${y - top}px`
  }, [ativo])

  useEffect(() => {
    if (ativo === null) return
    posicionar()
    const fora = (e: MouseEvent) => {
      const alvo = e.target as Node
      if (!balao.current?.contains(alvo) && !botoes.current.some(b => b?.contains(alvo))) setAtivo(null)
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      botoes.current[ativo]?.focus()
      setAtivo(null)
    }
    window.addEventListener('resize', posicionar)
    document.addEventListener('click', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('resize', posicionar)
      document.removeEventListener('click', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [ativo, posicionar])

  const ponto = PONTOS[ultimo]

  return (
    <div className={s.lab} ref={area}>
      <div className={s.labImagem}>
        <Imagem prioridade sizes="max(100vw, 90vh)" src="/assets/home/alquimista.jpg" alt="O Alquimista, de David Ryckaert III: um velho lê à luz de vela, entre livros, vasos e um forno aceso" />
        {PONTOS.map((pt, i) => (
          <button
            key={pt.slug}
            type="button"
            ref={el => { botoes.current[i] = el }}
            className={s.ponto}
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            aria-expanded={ativo === i}
            aria-controls="lab-balao"
            aria-label={`${pt.parte}: ${pt.titulo}`}
            onClick={() => { setUltimo(i); setAtivo(ativo === i ? null : i) }}
          />
        ))}
      </div>
      <div id="lab-balao" ref={balao} className={`${s.balao} ${ativo !== null ? s.balaoAberto : ''}`} role="region" aria-live="polite" aria-label="Transmissão do ponto escolhido">
        <div className={s.meta}><span>{ponto.parte}</span><span className={s.livre}>Leitura livre</span></div>
        <h3>{ponto.titulo}</h3>
        <p>{ponto.texto}</p>
        <Link href={`/artigo/${ponto.slug}`}>Ler transmissão</Link>
      </div>
    </div>
  )
}
