import type { MetadataRoute } from 'next'
import { createServiceClient } from '@/lib/supabase/server'

const SITE = 'https://www.qhiethus.com.br'

export const revalidate = 3600 // o Google relê de hora em hora, no máximo

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixas: MetadataRoute.Sitemap = [
    { url: `${SITE}/`,                       changeFrequency: 'daily',   priority: 1.0 },
    { url: `${SITE}/transmissoes`,           changeFrequency: 'daily',   priority: 0.9 },
    { url: `${SITE}/categorias`,             changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${SITE}/membros`,                changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/ranking`,                changeFrequency: 'weekly',  priority: 0.5 },
    { url: `${SITE}/fale-conosco`,           changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${SITE}/termos-de-uso`,          changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${SITE}/politica-de-privacidade`,changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${SITE}/politica-de-assinatura`, changeFrequency: 'yearly',  priority: 0.3 },
  ]

  // Transmissões e categorias saem do banco. Se o banco falhar, publica só as fixas.
  try {
    const db = createServiceClient()
    const [{ data: txs }, { data: cats }] = await Promise.all([
      db.from('transmissoes').select('slug, published_at').eq('status', 'published'),
      db.from('categories').select('slug').eq('active', true),
    ])
    const artigos: MetadataRoute.Sitemap = (txs ?? []).map((t: any) => ({
      url: `${SITE}/artigo/${t.slug}`,
      lastModified: t.published_at ? new Date(t.published_at) : undefined,
      changeFrequency: 'monthly', priority: 0.7,
    }))
    const categorias: MetadataRoute.Sitemap = (cats ?? []).map((c: any) => ({
      url: `${SITE}/categorias/${c.slug}`,
      changeFrequency: 'weekly', priority: 0.6,
    }))
    return [...fixas, ...categorias, ...artigos]
  } catch {
    return fixas
  }
}
