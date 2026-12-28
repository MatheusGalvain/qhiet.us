'use client'

import { useCallback, useMemo, type MouseEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import FilterBar from './FilterBar'
import Lamina from './Lamina'
import { filtrar, SEM_FILTRO, urlDe, type Filtros, type ItemTransmissao } from './tipos'
import s from './transmissoes.module.css'

interface Dados {
  todas: ItemTransmissao[]
  categorias: { slug: string; label: string }[]
  maeDe: Record<string, string>
}

/** Lista e filtros. Tudo acontece no navegador: trocar um filtro não espera o servidor. */
export function Lista({ todas, categorias, maeDe, filtros: f }: Dados & { filtros: Filtros }) {
  const r = useMemo(() => filtrar(todas, categorias, maeDe, f), [todas, categorias, maeDe, f])

  // O endereço muda junto, então dá para voltar, salvar e compartilhar
  const mudar = useCallback((troca: Partial<Filtros>, substituir = false) => {
    window.history[substituir ? 'replaceState' : 'pushState'](null, '', urlDe(f, troca))
  }, [f])

  /** Link de verdade (abre em outra aba, o Google segue), mas o clique normal troca na hora. */
  const link = (troca: Partial<Filtros>, subir = false) => ({
    href: urlDe(f, troca),
    onClick: (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      mudar(troca)
      if (subir) document.getElementById('filtros')?.scrollIntoView()
    },
  })

  const numeros = Array.from({ length: r.totalPaginas }, (_, i) => i + 1)
    .filter(n => n === 1 || n === r.totalPaginas || Math.abs(n - r.pagina) <= 1)

  return (
    <>
      <FilterBar categorias={r.categorias} selecionadas={r.selecionadas} total={r.totalAcesso} filtros={f} mudar={mudar} link={link} />
      <p className={s.soLeitor} role="status">{r.total === 1 ? '1 transmissão' : `${r.total} transmissões`}</p>

      {r.itens.length > 0 ? (
        <div className={s.grade}>
          {r.itens.map((t, i) => <Lamina key={t.id} item={t} posicao={i} />)}
        </div>
      ) : (
        <div className={s.vazio}>
          <p>Nenhuma transmissão {r.exclusivas ? 'de assinantes' : 'de leitura livre'} com esses filtros.</p>
          {r.noOutroAcesso > 0 && (
            <a {...link({ tab: r.exclusivas ? '' : 'locked' })}>Ver {r.noOutroAcesso} em {r.exclusivas ? 'Leitura livre' : 'Assinantes'}</a>
          )}
          <a {...link({ cat: '', q: '' })}>Limpar filtros</a>
        </div>
      )}

      {r.totalPaginas > 1 ? (
        <nav className={s.paginas} aria-label="Páginas">
          {numeros.flatMap((n, i) => [
            i > 0 && n - numeros[i - 1] > 1 ? <span key={`salto-${n}`}>…</span> : null,
            <a key={n} {...link({ page: n > 1 ? String(n) : '' }, true)} aria-label={`Página ${n}`} aria-current={n === r.pagina ? 'page' : undefined}>{n}</a>,
          ])}
        </nav>
      ) : <div className={s.fim} />}
    </>
  )
}

export default function Explorador(dados: Dados) {
  const p = useSearchParams()
  const filtros = useMemo(() => {
    const f = { ...SEM_FILTRO }
    for (const k of Object.keys(f) as (keyof Filtros)[]) f[k] = p.get(k) ?? ''
    return f
  }, [p])
  return <Lista {...dados} filtros={filtros} />
}
