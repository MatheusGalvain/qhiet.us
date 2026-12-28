'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Nav from './Nav'

/* As páginas públicas ficam prontas em cache, iguais para todo mundo.
   O que é da pessoa (menu, "incluso no seu plano") chega depois, por aqui. */
export interface ContaMenu {
  name: string
  nick: string | null
  plan: string
  plans: string[] | null
  is_admin: boolean
  grimorio: boolean
  exclusivas: boolean
}

const Contexto = createContext<ContaMenu | null>(null)
export const useConta = () => useContext(Contexto)

/** Avisa o menu que nome ou plano mudou. */
export const contaMudou = () => window.dispatchEvent(new Event('conta-mudou'))

const GUARDADA = 'qh-conta'
const VALIDADE = 2 * 60_000
export const temSessao = () => /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/.test(document.cookie)

function ler(): ContaMenu | null {
  try { return JSON.parse(sessionStorage.getItem(GUARDADA) ?? 'null') } catch { return null }
}
function gravar(c: ContaMenu | null) {
  try { c ? sessionStorage.setItem(GUARDADA, JSON.stringify(c)) : sessionStorage.removeItem(GUARDADA) } catch {}
}

export function ContaProvider({ children }: { children: React.ReactNode }) {
  const caminho = usePathname()
  const [conta, setConta] = useState<ContaMenu | null>(null)
  const buscadaEm = useRef(0)
  const pedido = useRef(0)

  const definir = useCallback((c: ContaMenu | null) => {
    setConta(c)
    gravar(c)
    // O <html data-conta> esconde "Entrar" enquanto a conta não chega (script no layout)
    document.documentElement.toggleAttribute('data-conta', Boolean(c))
  }, [])

  const buscar = useCallback(async () => {
    const meu = ++pedido.current
    if (!temSessao()) {
      buscadaEm.current = 0
      return definir(null)
    }
    buscadaEm.current = Date.now()
    try {
      const res = await fetch('/api/conta', { cache: 'no-store' })
      if (!res.ok) throw new Error()
      const c = await res.json()
      if (meu === pedido.current) definir(c)
    } catch {
      if (meu !== pedido.current) return
      buscadaEm.current = 0
      if (!ler()) document.documentElement.removeAttribute('data-conta')
    }
  }, [definir])

  useEffect(() => {
    if (temSessao()) setConta(c => c ?? ler())
    const mudou = () => { buscar() }
    window.addEventListener('conta-mudou', mudou)
    return () => window.removeEventListener('conta-mudou', mudou)
  }, [buscar])

  // Entrar, sair ou passar um tempo navegando: confere de novo
  useEffect(() => {
    if (!temSessao() || Date.now() - buscadaEm.current > VALIDADE) buscar()
  }, [caminho, buscar])

  return <Contexto.Provider value={conta}>{children}</Contexto.Provider>
}

export function NavConta() {
  const conta = useConta()
  const perfil = useMemo(() => (conta ? { ...conta } as any : null), [conta])
  return <Nav profile={perfil} canUseGrimorio={conta?.grimorio ?? false} />
}
