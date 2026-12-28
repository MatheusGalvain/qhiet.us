'use client'

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'
import { IMAGENS_LOCAIS } from '@/lib/imagens-locais'

const LARGURAS = [384, 640, 960, 1280] // as mesmas de next.config.js
const EXTERNA = '/api/img?'

/** Versões da imagem por largura; o navegador baixa só a que cabe na tela. */
function fontes(src: string, grande: boolean): { src: string; srcSet?: string } {
  const locais = IMAGENS_LOCAIS[src]
  if (locais) {
    const base = src.replace('/assets/', '/assets/leve/').replace(/\.\w+$/, '')
    return { src: `${base}-${locais[locais.length - 1]}.webp`, srcSet: locais.map(w => `${base}-${w}.webp ${w}w`).join(', ') }
  }
  if (src.startsWith(EXTERNA) && process.env.NODE_ENV === 'production') {
    const url = (w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=72`
    return { src: url(960), srcSet: (grande ? [...LARGURAS, 1920] : LARGURAS).map(w => `${url(w)} ${w}w`).join(', ') }
  }
  return { src: original(src) }
}

const original = (src: string) =>
  src.startsWith(EXTERNA) ? new URLSearchParams(src.slice(EXTERNA.length)).get('u') ?? src : src

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'loading'> {
  src: string
  alt: string
  /** Largura que ela ocupa na tela, ex.: "(max-width: 640px) 100vw, 33vw" */
  sizes?: string
  /** Só para a imagem que aparece assim que a página abre. */
  prioridade?: boolean
  /** Para banners de fora a fora: inclui a versão de 1920 px. */
  grande?: boolean
}

export default function Imagem({ src, alt, sizes = '100vw', prioridade = false, grande = false, ...resto }: Props) {
  const ref = useRef<HTMLImageElement>(null)
  const [falhou, setFalhou] = useState('')

  // A falha pode acontecer antes de o React assumir a página
  useEffect(() => {
    const img = ref.current
    if (img?.complete && img.naturalWidth === 0 && img.currentSrc) setFalhou(src)
  }, [src])

  const f = falhou === src ? { src: original(src) } : fontes(src, grande)
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      {...resto}
      alt={alt}
      loading={prioridade ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={prioridade ? 'high' : undefined}
      sizes={f.srcSet ? sizes : undefined}
      srcSet={f.srcSet}
      src={f.src}
      onError={() => setFalhou(src)}
    />
  )
}
