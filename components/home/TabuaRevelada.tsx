'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { useConta } from '@/components/layout/Conta'
import Imagem from '@/components/ui/Imagem'
import s from './home.module.css'

const VERSOS = [
  { verso: 'É verdade, sem mentira, certo e muito verdadeiro', nota: 'Não é arrogância. É uma fórmula iniciática que alerta o leitor para ler com atenção máxima.' },
  { verso: 'O que está em cima é como o que está embaixo, para realizar as maravilhas de uma única coisa', nota: 'A última parte quase sempre some das citações, e justamente aí está o sentido operativo.' },
  { verso: 'O Sol é o pai, a Lua é a mãe, o vento a carregou em seu ventre e a Terra a amamentou', nota: 'Não é mitologia decorativa: é a descrição alquímica dos quatro elementos em linguagem cósmica.' },
]
const FECHADO = 'Separa a terra do fogo, o sutil do grosseiro, suavemente e com grande engenho'

/* Janelas de rolagem (0 a 1) de cada quadro: [entra, entrou, começa a sair, saiu] */
const JANELAS = [
  [-1, -0.5, 0.11, 0.17], // título
  [0.19, 0.24, 0.36, 0.40],
  [0.40, 0.45, 0.57, 0.61],
  [0.61, 0.66, 0.77, 0.81],
  [0.81, 0.88, 2, 3],     // verso fechado
]

const limita = (v: number) => Math.min(1, Math.max(0, v))
const faixa = (v: number, a: number, b: number) => limita((v - a) / (b - a))
const suave = (t: number) => t * t * (3 - 2 * t)

export default function TabuaRevelada({ slug }: { slug: string }) {
  const assinante = useConta()?.exclusivas ?? false
  const raiz = useRef<HTMLElement>(null)

  // Sem JavaScript ou com movimento reduzido, a seção continua sendo uma leitura normal.
  useEffect(() => {
    const el = raiz.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const palco = el.firstElementChild as HTMLElement
    const imagem = el.querySelector<HTMLElement>(`.${s.tabuaImagem}`)!
    const sombra = el.querySelector<HTMLElement>(`.${s.tabuaSombra}`)!
    const quadros = Array.from(el.querySelectorAll<HTMLElement>('article'))
    const progresso = el.querySelector<HTMLElement>(`.${s.progresso}`)!
    const marcas = Array.from(progresso.children)
    el.classList.add(s.tabuaViva)

    let quadro = 0
    let ultimo = -1
    const pintar = () => {
      quadro = 0
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return
      const topo = parseFloat(getComputedStyle(palco).top) || 0
      const p = limita((topo - r.top) / Math.max(1, r.height - palco.offsetHeight))
      if (p === ultimo) return
      ultimo = p
      const zoom = suave(faixa(p, 0.02, 0.26))
      const desce = faixa(p, 0.2, 1)
      imagem.style.transform = `translate3d(0, ${(zoom * 11 - desce * 20).toFixed(2)}%, 0) scale(${(1 + zoom * 0.55 + desce * 0.2).toFixed(3)})`
      sombra.style.opacity = (0.84 * suave(faixa(p, 0.1, 0.21)) + 0.09 * suave(faixa(p, 0.79, 0.9))).toFixed(3)
      quadros.forEach((q, i) => {
        const [a, b, c, d] = JANELAS[i]
        const o = suave(faixa(p, a, b)) * (1 - suave(faixa(p, c, d)))
        q.style.opacity = o.toFixed(3)
        q.style.visibility = o < 0.01 ? 'hidden' : 'visible'
        q.style.transform = `translate3d(0, ${((1 - faixa(p, a, b)) * 28 - faixa(p, c, d) * 28).toFixed(1)}px, 0)`
      })
      progresso.style.opacity = String(faixa(p, 0.17, 0.21))
      marcas.forEach((m, i) => m.classList.toggle(s.marcaAtiva, p >= JANELAS[i + 1][0]))
    }
    const pedir = () => { if (!quadro) quadro = requestAnimationFrame(pintar) }
    const redimensionar = () => { ultimo = -1; pedir() }
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', redimensionar)
    pintar()
    return () => {
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', redimensionar)
      cancelAnimationFrame(quadro)
      el.classList.remove(s.tabuaViva)
      for (const x of [imagem, sombra, progresso, ...quadros]) x.removeAttribute('style')
    }
  }, [])

  return (
    <section ref={raiz} className={s.tabua} aria-label="A Tábua de Esmeralda">
      <div className={s.tabuaPalco}>
        <div className={s.tabuaImagem}>
          <Imagem src="/assets/home/tabua.jpg" alt="Gravura da Tábua de Esmeralda como uma montanha verde coberta de inscrições, com fogo no topo" />
        </div>
        <div className={s.tabuaSombra} />
        <div className={s.versos}>
          <article className={s.versoTitulo}>
            <div>
              <h2>A Tábua de Esmeralda</h2>
              <p>Menos de duzentas palavras, mil anos de comentários. Desça e leia.</p>
            </div>
          </article>
          {VERSOS.map(v => (
            <article key={v.verso}>
              <div className={s.meta}><span className={s.livre}>Leitura livre</span></div>
              <h2>{v.verso}</h2>
              <p>{v.nota}</p>
            </article>
          ))}
          <article>
            <div className={s.meta}><span className={s.exclusiva}>{assinante ? 'Incluso no seu plano' : 'Só para assinantes'}</span></div>
            <h2>{FECHADO}</h2>
            <p>{assinante ? 'Aqui está a Grande Obra. O comentário continua na transmissão completa.' : 'Aqui está a Grande Obra, e o comentário continua para quem assina.'}</p>
            <Link href={`/artigo/${slug}`} className={`${s.botao} ${s.botaoOuro}`}>Continuar a leitura</Link>
          </article>
        </div>
        <div className={s.progresso} aria-hidden="true"><i /><i /><i /><i /></div>
      </div>
    </section>
  )
}
