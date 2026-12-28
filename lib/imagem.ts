import 'server-only'
import { createHmac, timingSafeEqual } from 'crypto'

/* Capas e retratos vêm de dezenas de sites, alguns com arquivos de vários MB.
   Elas passam por /api/img, que o otimizador reduz para o tamanho da tela.
   A assinatura garante que só endereços escolhidos por nós passem por lá. */

const chave = () => `imagens:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`
const assinar = (url: string) => createHmac('sha256', chave()).update(url).digest('base64url').slice(0, 27)

export function assinaturaConfere(url: string, assinatura: string): boolean {
  const a = Buffer.from(assinar(url)), b = Buffer.from(assinatura)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Endereço leve de uma imagem de outro site. Imagens do próprio site voltam como estão. */
export function leve<T extends string | null | undefined>(url: T): T | string {
  if (!url || !/^https:\/\//i.test(url)) return url
  return `/api/img?u=${encodeURIComponent(url)}&s=${assinar(url)}`
}
