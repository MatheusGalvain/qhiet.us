export interface ItemTransmissao {
  id: string
  slug: string
  numero: number
  titulo: string
  complemento: string
  categorias: { slug: string; label: string }[]
  exclusiva: boolean
  minutos: number | null
  data: string | null
  imagem: string | null
}

export interface Filtros { cat: string; q: string; tab: string; sort: string; page: string }
export const SEM_FILTRO: Filtros = { cat: '', q: '', tab: '', sort: '', page: '' }
export const POR_PAGINA = 12

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const quando = (t: ItemTransmissao) => (t.data ? Date.parse(t.data) : 0)

/** `maeDe` leva o endereço de uma subcategoria antiga (?cat=) para a categoria mãe. */
export function filtrar(todas: ItemTransmissao[], categorias: { slug: string; label: string }[], maeDe: Record<string, string>, f: Filtros) {
  const exclusivas = f.tab === 'locked'
  const termo = semAcento(f.q.trim())
  const selecionadas = Array.from(new Set(f.cat.split(',').filter(c => c && c !== 'todos').map(c => maeDe[c] ?? c)))
  const naCategoria = (t: ItemTransmissao) => selecionadas.length === 0 || t.categorias.some(c => selecionadas.includes(c.slug))

  const achadas = todas.filter(t => semAcento(`${t.titulo} ${t.complemento}`).includes(termo))
  const doAcesso = achadas.filter(t => t.exclusiva === exclusivas)

  // O número desempata datas iguais. Sem isso, transmissões se repetiam ou sumiam entre as páginas.
  const sentido = f.sort === 'antigo' ? -1 : 1
  const resultado = doAcesso.filter(naCategoria).sort((a, b) => sentido * (quando(b) - quando(a) || b.numero - a.numero))

  const totalPaginas = Math.max(1, Math.ceil(resultado.length / POR_PAGINA))
  const pagina = Math.min(totalPaginas, Math.max(1, parseInt(f.page, 10) || 1))
  return {
    itens: resultado.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA),
    total: resultado.length,
    totalAcesso: doAcesso.length,
    noOutroAcesso: achadas.filter(t => t.exclusiva !== exclusivas && naCategoria(t)).length,
    categorias: categorias.map(m => ({ ...m, total: doAcesso.filter(t => t.categorias.some(c => c.slug === m.slug)).length })),
    selecionadas,
    exclusivas,
    pagina,
    totalPaginas,
  }
}

/** Endereço com os filtros atuais, trocando só o que for passado. */
export function urlDe(f: Filtros, troca: Partial<Filtros>) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries({ ...f, page: '', ...troca })) if (v) p.set(k, v)
  const texto = p.toString()
  return texto ? `/transmissoes?${texto}` : '/transmissoes'
}
