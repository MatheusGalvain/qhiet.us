'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

/* Busca a página assim que o ponteiro para no link (ou o dedo encosta nele).
   Entre apontar e clicar passam uns 200 ms: é quando a página chega. */

/** Mudam a cada uso ou têm efeito: nunca adiantar. */
const FORA = /^\/(api|control|perfil|checkout|login|biblioteca)(\/|$)/

export default function Adiantar() {
  const router = useRouter()
  const caminho = usePathname()
  const [indo, setIndo] = useState(false)

  // Clique que demora mostra um fio no topo, em vez de a tela parecer travada
  useEffect(() => {
    setIndo(false)
    let t: ReturnType<typeof setTimeout> | undefined
    const clicou = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.origin !== location.origin || a.target || a.pathname === location.pathname) return
      clearTimeout(t)
      t = setTimeout(() => { setIndo(true); t = setTimeout(() => setIndo(false), 10_000) }, 150)
    }
    document.addEventListener('click', clicou)
    return () => { clearTimeout(t); document.removeEventListener('click', clicou) }
  }, [caminho])

  useEffect(() => {
    const feitos = new Map<string, number>()
    let espera: ReturnType<typeof setTimeout> | undefined

    const alvo = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.origin !== location.origin || a.target || a.hasAttribute('download')) return null
      if (FORA.test(a.pathname) || a.pathname === location.pathname) return null
      return a.pathname + a.search
    }
    const buscar = (href: string) => {
      if (Date.now() - (feitos.get(href) ?? 0) < 60_000) return
      feitos.set(href, Date.now())
      // 'full' traz a página inteira, não só o esqueleto
      router.prefetch(href, { kind: 'full' as any })
    }
    const passou = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const href = alvo(e)
      clearTimeout(espera)
      if (href) espera = setTimeout(() => buscar(href), 50)
    }
    const tocou = (e: Event) => { const href = alvo(e); if (href) buscar(href) }

    document.addEventListener('pointerover', passou, { passive: true })
    document.addEventListener('touchstart', tocou, { passive: true })
    return () => {
      clearTimeout(espera)
      document.removeEventListener('pointerover', passou)
      document.removeEventListener('touchstart', tocou)
    }
  }, [router, caminho])

  return indo ? <div className="fio" aria-hidden="true" /> : null
}
