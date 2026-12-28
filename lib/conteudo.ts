import 'server-only'
import { cache } from 'react'
import { revalidateTag, unstable_cache } from 'next/cache'
import { leve } from '@/lib/imagem'
import { createServiceClient } from '@/lib/supabase/server'

/* Conteúdo público do portal, guardado por alguns minutos para não ir ao banco a cada visita.
   Salvar algo no painel limpa tudo na hora (ver comLimpeza). Nada de usuário passa por aqui. */
const CONTEUDO = 'conteudo'
const RANKING = 'ranking'
const MINUTOS = 60

/** Guarda o resultado; um erro nunca é guardado, para uma falha do banco não ficar presa no ar. */
function guardar<A extends string[], T>(nome: string, busca: (...a: A) => Promise<T>, tag = CONTEUDO, segundos = 5 * MINUTOS) {
  return cache(unstable_cache(busca, [nome], { tags: [tag], revalidate: segundos }))
}

function ok<T>(nome: string, r: { data: T | null; error: any }): T {
  if (r.error) throw new Error(`${nome}: ${r.error.message}`)
  return r.data as T
}

/** Troca o endereço das imagens externas pela versão reduzida. */
const comLeve = (linhas: any[] | null, campo: string): any[] =>
  (linhas ?? []).map(l => (l?.[campo] ? { ...l, [campo]: leve(l[campo]) } : l))

/** Categorias, ativas ou não, na ordem do painel. */
export const getCategorias = guardar('categorias', async (): Promise<any[]> =>
  comLeve(ok('categorias', await createServiceClient().from('categories').select('*').order('sort_order')), 'image_url'))

/** Transmissões publicadas, da mais nova para a mais antiga. Sem o texto do artigo. */
export const getTransmissoes = guardar('transmissoes', async (): Promise<any[]> =>
  comLeve(ok('transmissoes', await createServiceClient()
    .from('transmissoes')
    .select('id, slug, number, title, excerpt, categories, access, read_time_minutes, published_at, xp_reward, status, image_url, featured_home')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .order('number', { ascending: false })), 'image_url'))

/** Uma transmissão completa, com o texto e mesmo se for rascunho. Só no servidor: quem chama decide quem pode ver. */
export const getTransmissao = guardar('transmissao', async (slug: string): Promise<any | null> =>
  ok('transmissao', await createServiceClient().from('transmissoes').select('*').eq('slug', slug).maybeSingle()))

export const getTextoCategoria = guardar('texto-categoria', async (slug: string): Promise<any | null> => {
  const c = ok<any>('texto-categoria', await createServiceClient().from('category_content').select('*').eq('category', slug).maybeSingle())
  return c && { ...c, figures: comLeve(c.figures, 'image_url') }
})

/** Trilhas publicadas, com os ids das transmissões de cada uma. */
export const getTrilhas = guardar('trilhas', async (): Promise<any[]> =>
  ok('trilhas', await createServiceClient().from('trails').select('*, trail_transmissoes(id)').eq('is_published', true).order('order_index')) ?? [])

/** Nome de todas as trilhas, inclusive as despublicadas que alguém já concluiu. */
export const getNomesTrilhas = guardar('trilhas-nomes', async (): Promise<Record<string, { id: string; title: string; category: string }>> =>
  Object.fromEntries((ok<any[]>('trilhas-nomes', await createServiceClient().from('trails').select('id, title, category')) ?? []).map(t => [t.id, t])))

/** Livros do mês. Traz file_key: só no servidor. */
export const getLivrosMensais = guardar('livros-mensais', async (): Promise<any[]> =>
  comLeve(ok('livros-mensais', await createServiceClient()
    .from('monthly_books').select('*')
    .order('order_index', { ascending: true, nullsFirst: false })
    .order('month', { ascending: false })), 'cover_url'))

/** Acervo publicado, sem o endereço dos arquivos. */
export const getAcervo = guardar('acervo', async (): Promise<any[]> =>
  comLeve(ok('acervo', await createServiceClient()
    .from('biblioteca')
    .select('id, title, author, year, category, era, description, cover_url, created_at')
    .eq('is_published', true)
    .order('order_index', { ascending: true })
    .order('created_at', { ascending: false })), 'cover_url'))

export const getCategoriasAcervo = guardar('acervo-categorias', async (): Promise<string[]> =>
  (ok<any[]>('acervo-categorias', await createServiceClient()
    .from('biblioteca_categorias').select('name')
    .order('order_index', { ascending: true }).order('name', { ascending: true })) ?? []).map(r => r.name))

export interface PosicaoRanking {
  rank: number
  name: string
  nick: string
  xp_total: number
  xp_by_domain: Record<string, number>
  is_subscriber: boolean
}

export const getRanking = guardar('ranking', async (): Promise<PosicaoRanking[]> => {
  const service = createServiceClient()
  const { data, error } = await service.rpc('get_ranking', { p_limit: 50 })
  if (!error && data) return (data as PosicaoRanking[]).filter(e => e.xp_total > 30)
  const linhas = ok<any[]>('ranking', await service
    .from('profiles')
    .select('name, nick, xp_total, xp_by_domain, is_subscriber')
    .gt('xp_total', 30)
    .order('xp_total', { ascending: false })
    .limit(50)) ?? []
  return linhas.map((r, i) => ({ ...r, rank: i + 1, nick: r.nick ?? '', xp_by_domain: r.xp_by_domain ?? {} }))
}, RANKING, MINUTOS)

export const limparConteudo = () => revalidateTag(CONTEUDO)
export const limparRanking = () => revalidateTag(RANKING)

/** Envolve uma rota do painel: se ela salvou, o site mostra a mudança na próxima visita. */
export function comLimpeza<A extends any[]>(rota: (...a: A) => Promise<Response>) {
  return async (...a: A): Promise<Response> => {
    const res = await rota(...a)
    if (res.status < 400) limparConteudo()
    return res
  }
}

/**
 * Para páginas guardadas em cache. Se o banco falhar com o site no ar, o erro sobe de propósito:
 * o Next continua mostrando a última versão boa em vez de guardar uma página vazia.
 * Só durante o build um padrão vazio é aceito, para uma falha passageira não impedir o deploy.
 */
export async function noBuildAceita<T>(busca: Promise<T>, vazio: T): Promise<T> {
  try {
    return await busca
  } catch (erro) {
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw erro
    console.error('[build] banco indisponível, página sai vazia até a próxima atualização', erro)
    return vazio
  }
}
