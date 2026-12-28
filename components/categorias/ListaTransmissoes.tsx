'use client'

import Link from 'next/link'
import { useState } from 'react'
import { GravuraCategoria } from '@/components/home/simbolos'
import Imagem from '@/components/ui/Imagem'
import h from '@/components/home/home.module.css'
import s from './categorias.module.css'

export interface ItemCategoria {
  id: string
  slug: string
  numero: number
  titulo: string
  complemento: string
  exclusiva: boolean
  minutos: number | null
  imagem: string | null
}

/* Abre com 3 cards e 6 linhas. Cada toque em "Mostrar mais" traz outras 12. */
const INICIO = 6
const POR_VEZ = 12
const FILTROS = [
  { id: 'todas', label: 'Todas' },
  { id: 'livre', label: 'Leitura livre' },
  { id: 'assinantes', label: 'Assinantes' },
] as const
type Filtro = (typeof FILTROS)[number]['id']

export default function ListaTransmissoes({ itens, categoria, label }: { itens: ItemCategoria[]; categoria: string; label: string }) {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [limite, setLimite] = useState(INICIO)

  const passa = (f: Filtro) => itens.filter(t => f === 'todas' || t.exclusiva === (f === 'assinantes'))
  const lista = passa(filtro)
  const destaques = lista.slice(0, 3)
  const resto = lista.slice(3)

  const Acesso = ({ t }: { t: ItemCategoria }) => (
    <span className={t.exclusiva ? h.exclusiva : h.livre}>{t.exclusiva ? 'Assinantes' : 'Leitura livre'}</span>
  )

  return (
    <section id="transmissoes" className={`${h.home} ${s.leituras}`}>
      <div className={s.leiturasTopo}>
        <h2>Transmissões de {label}</h2>
        {itens.length > 0 && (
          <div className={h.abas} role="group" aria-label="Filtrar por acesso">
            {FILTROS.map(f => (
              <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => { setFiltro(f.id); setLimite(INICIO) }}>
                {f.label} {passa(f.id).length}
              </button>
            ))}
          </div>
        )}
      </div>

      {lista.length === 0 && (
        <p className={s.vazio}>
          {itens.length === 0
            ? `As primeiras transmissões de ${label} ainda estão sendo escritas.`
            : 'Nenhuma transmissão com esse acesso por enquanto.'}
        </p>
      )}

      <div className={h.cards}>
        {destaques.map(t => (
          <Link key={t.id} href={`/artigo/${t.slug}`} className={h.card}>
            {t.imagem ? (
              <div className={h.capa}>
                <Imagem src={t.imagem} alt="" sizes="(max-width: 640px) 55vw, (max-width: 1000px) 28vw, 18vw" />
              </div>
            ) : (
              <GravuraCategoria slug={categoria} numero={t.numero} className={h.gravura} />
            )}
            <h3 style={{ marginTop: 0 }}>{t.titulo}</h3>
            {t.complemento && <p>{t.complemento}</p>}
            <div className={h.cardRodape}>
              {t.minutos ? <span>{t.minutos} min</span> : null}
              <Acesso t={t} />
            </div>
          </Link>
        ))}
      </div>

      {resto.length > 0 && (
        <ul className={s.linhas}>
          {resto.slice(0, limite).map(t => (
            <li key={t.id}>
              <Link href={`/artigo/${t.slug}`}>
                <h3>{t.titulo}</h3>
                {t.complemento && <p>{t.complemento}</p>}
                <div className={h.cardRodape}>
                  {t.minutos ? <span>{t.minutos} min</span> : null}
                  <Acesso t={t} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {resto.length > limite && (
        <div className={s.mais}>
          <button type="button" className={h.botao} onClick={() => setLimite(l => l + POR_VEZ)}>
            Mostrar mais {Math.min(POR_VEZ, resto.length - limite)}
          </button>
          <span>{destaques.length + limite} de {lista.length}</span>
        </div>
      )}
    </section>
  )
}
