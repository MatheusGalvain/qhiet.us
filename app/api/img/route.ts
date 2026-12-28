import { NextRequest, NextResponse } from 'next/server'
import { assinaturaConfere } from '@/lib/imagem'

const LIMITE = 20 * 1024 * 1024
const CACHE = 'public, max-age=31536000, s-maxage=31536000, immutable'

/** A Wikipédia guarda versões menores de cada foto. Evita baixar um original de 7 MB. */
function versaoMenor(url: URL): string | null {
  if (url.hostname !== 'upload.wikimedia.org') return null
  const m = url.pathname.match(/^(\/wikipedia\/[a-z]+)\/([0-9a-f]\/[0-9a-f]{2}\/([^/]+\.(?:jpe?g|png)))$/i)
  return m ? `https://upload.wikimedia.org${m[1]}/thumb/${m[2]}/1280px-${m[3]}` : null
}

async function baixar(url: string): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: 'image/webp,image/*', 'User-Agent': 'Mozilla/5.0 (compatible; Qhiethus/1.0; +https://www.qhiethus.com.br)' },
    })
    const tipo = res.headers.get('content-type') ?? ''
    const serve = res.ok && res.body && /^image\/(?!svg)/i.test(tipo) && Number(res.headers.get('content-length') ?? 0) <= LIMITE
    if (serve) return res
    await res.body?.cancel()
  } catch {}
  return null
}

/** Entrega uma imagem externa já escolhida e assinada pelo site (ver lib/imagem.ts). */
export async function GET(request: NextRequest) {
  const u = request.nextUrl.searchParams.get('u') ?? ''
  const s = request.nextUrl.searchParams.get('s') ?? ''
  if (!u || !assinaturaConfere(u, s)) return new NextResponse(null, { status: 403 })

  const url = new URL(u)
  const menor = versaoMenor(url)
  const res = (menor && await baixar(menor)) || await baixar(u)
  // Sem a imagem, o navegador tenta o endereço original (ver components/ui/Imagem.tsx)
  if (!res) return new NextResponse(null, { status: 502, headers: { 'Cache-Control': 'public, max-age=300' } })

  return new NextResponse(res.body, {
    headers: { 'Content-Type': res.headers.get('content-type')!, 'Cache-Control': CACHE, 'X-Content-Type-Options': 'nosniff' },
  })
}
