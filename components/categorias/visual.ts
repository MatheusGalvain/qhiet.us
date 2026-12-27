/* Padrão de cada categoria, com obras de domínio público.
   O que for preenchido em /control/categorias vale mais do que está aqui.
   Categoria sem imagem aqui nem no painel aparece com a gravura em linha. */
export interface VisualCategoria {
  imagem: string
  alt: string
  obra: string
  frase: string
  /** Altura do recorte: 0 mostra o topo da obra, 100 a base */
  foco: number
}

const VISUAL: Record<string, VisualCategoria> = {
  hermetismo: {
    imagem: '/assets/categorias/hermetismo.jpg',
    alt: 'Hermes Trismegisto entrega um livro a dois sábios',
    obra: 'Hermes Trismegisto, piso da Catedral de Siena, 1488',
    frase: 'O universo é mental, e o que está em cima responde ao que está embaixo.',
    foco: 6,
  },
  kaballah: {
    imagem: '/assets/categorias/kaballah.jpg',
    alt: 'Moisés ergue as Tábuas da Lei, escritas em hebraico',
    obra: 'Moisés com as Tábuas da Lei, Rembrandt, 1659',
    frase: 'Dez sefirot, vinte e dois caminhos e as letras que deram forma ao mundo.',
    foco: 29,
  },
  gnose: {
    imagem: '/assets/categorias/gnose.jpg',
    alt: 'Um ancião de cabelos ao vento mede o abismo com um compasso',
    obra: 'O Ancião dos Dias, William Blake, 1794',
    frase: 'A centelha presa na matéria e o conhecimento que a devolve à origem.',
    foco: 36,
  },
  alquimia: {
    imagem: '/assets/categorias/alquimia.jpg',
    alt: 'Um alquimista ajoelhado diante de um frasco que brilha no escuro',
    obra: 'O Alquimista, Joseph Wright of Derby, 1771',
    frase: 'Do nigredo ao rubedo: transmutar o metal era também transmutar a alma.',
    foco: 58,
  },
  tarot: {
    imagem: '/assets/categorias/tarot.jpg',
    alt: 'Uma velha cartomante lê a sorte de um jovem cercado por mulheres',
    obra: 'A Cartomante, Georges de La Tour, século XVII',
    frase: 'Vinte e dois arcanos maiores para ler a jornada humana.',
    foco: 10,
  },
  rosacruz: {
    imagem: '/assets/categorias/rosacruz.jpg',
    alt: 'O templo alado da Rosacruz, sobre rodas, entre anjos e inscrições em latim',
    obra: 'Templo da Rosacruz, Theophilus Schweighardt, 1618',
    frase: 'A rosa que floresce sobre a cruz e a fraternidade que ninguém encontrou.',
    foco: 31,
  },
}
VISUAL.gnosticismo = VISUAL.gnose
VISUAL.cabala = VISUAL.kaballah

/** Colunas da tabela categories (supabase/categories_visual.sql) */
export interface CamposVisuais {
  image_url?: string | null
  tagline?: string | null
  artwork_credit?: string | null
  focus_y?: number | null
}

/** Junta o que veio do painel com o padrão. Imagem trocada não herda crédito nem recorte da obra antiga. */
export function visualDe(slug: string, label: string, c: CamposVisuais = {}): VisualCategoria {
  const p = VISUAL[slug]
  const propria = Boolean(c.image_url)
  return {
    imagem: c.image_url || p?.imagem || '',
    alt: propria ? c.artwork_credit || label : p?.alt ?? label,
    obra: c.artwork_credit || (propria ? '' : p?.obra ?? ''),
    frase: c.tagline || p?.frase || '',
    foco: c.focus_y ?? (propria ? 50 : p?.foco ?? 50),
  }
}

/** Categorias com ícone desenhado. As outras usam o símbolo escolhido no painel. */
export const temIcone = (slug: string) => slug in VISUAL

export const textos = (n: number) => `${n} ${n === 1 ? 'transmissão' : 'transmissões'}`
