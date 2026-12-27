import type { ReactNode } from 'react'
import Link from 'next/link'
import { ATUALIZADO, EMAIL, RESPONSAVEL } from './responsavel'
import s from './legal.module.css'

export interface Secao { id: string; titulo: string; corpo: ReactNode }

const DOCS = [
  { href: '/termos-de-uso', label: 'Termos de uso' },
  { href: '/politica-de-privacidade', label: 'Privacidade' },
  { href: '/politica-de-assinatura', label: 'Assinatura' },
]

export const Email = () => <a href={`mailto:${EMAIL}`}>{EMAIL}</a>

export default function Documento({ atual, titulo, intro, resumo, secoes }: {
  atual: string
  titulo: string
  intro: string
  resumo: ReactNode[]
  secoes: Secao[]
}) {
  const quem = [RESPONSAVEL.nome, RESPONSAVEL.documento, RESPONSAVEL.endereco].filter(Boolean)
  return (
    <div className={s.pagina}>
      <nav className={s.docs} aria-label="Documentos">
        {DOCS.map(d => (
          <Link key={d.href} href={d.href} aria-current={d.href === atual ? 'page' : undefined}>{d.label}</Link>
        ))}
      </nav>

      <header className={s.topo}>
        <h1>{titulo}</h1>
        <div>
          <p>{intro}</p>
          <small>Atualizado em {ATUALIZADO}</small>
        </div>
      </header>

      <section className={s.resumo} aria-labelledby="resumo">
        <h2 id="resumo">Em poucas palavras</h2>
        <ul>{resumo.map((r, i) => <li key={i}>{r}</li>)}</ul>
      </section>

      <div className={s.corpo}>
        <nav className={s.indice} aria-label="Nesta página">
          <ol>{secoes.map(x => <li key={x.id}><a href={`#${x.id}`}>{x.titulo}</a></li>)}</ol>
        </nav>
        <div className={s.texto}>
          {secoes.map(x => (
            <section key={x.id} id={x.id}>
              <h2>{x.titulo}</h2>
              {x.corpo}
            </section>
          ))}
          <section id="contato">
            <h2>Contato</h2>
            {quem.length > 0 && <p>{quem.join(', ')}.</p>}
            <p>Escreva para <Email /> ou use a página <Link href="/fale-conosco">Fale conosco</Link>. Respondemos em até 48 horas úteis.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
