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
/** Nome lido do cookie de login: só para o avatar aparecer enquanto a conta não chega. */
const Provisorio = createContext<string | null>(null)
export const useConta = () => useContext(Contexto)

/** Avisa o menu que nome ou plano mudou. */
export const contaMudou = () => window.dispatchEvent(new Event('conta-mudou'))

const GUARDADA = 'qh-conta'
const VALIDADE = 2 * 60_000
export const temSessao = () => /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/.test(document.cookie)

/** O nome que veio no login, sem perguntar nada ao servidor. Não prova quem é a pessoa. */
function nomeDoCookie(): string {
  try {
    const partes = document.cookie.split(/;\s*/)
      .map(c => /^(sb-[^=]+-auth-token)(?:\.(\d+))?=(.*)$/.exec(c))
      .filter((m): m is RegExpExecArray => Boolean(m))
      .sort((a, b) => Number(a[2] ?? 0) - Number(b[2] ?? 0))
    let texto = partes.map(m => decodeURIComponent(m[3])).join('')
    if (texto.startsWith('base64-')) {
      const b = atob(texto.slice(7).replace(/-/g, '+').replace(/_/g, '/'))
      texto = new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))
    }
    const { user } = JSON.parse(texto)
    return user?.user_metadata?.name || user?.email?.split('@')[0] || 'Perfil'
  } catch { return 'Perfil' }
}

function ler(): ContaMenu | null {
  try { return JSON.parse(localStorage.getItem(GUARDADA) ?? 'null') } catch { return null }
}
function gravar(c: ContaMenu | null) {
  try { c ? localStorage.setItem(GUARDADA, JSON.stringify(c)) : localStorage.removeItem(GUARDADA) } catch {}
}

export function ContaProvider({ children }: { children: React.ReactNode }) {
  const caminho = usePathname()
  const [conta, setConta] = useState<ContaMenu | null>(null)
  const [nome, setNome] = useState<string | null>(null)
  const buscadaEm = useRef(0)
  const pedido = useRef(0)

  const definir = useCallback((c: ContaMenu | null) => {
    setConta(c)
    gravar(c)
    if (!c) setNome(null)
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
    setNome(n => n ?? nomeDoCookie())
    // Falha de rede não é "saiu da conta": tenta de novo e, até lá, o avatar continua no menu
    for (const espera of [0, 1500, 5000]) {
      if (espera) await new Promise(r => setTimeout(r, espera))
      if (meu !== pedido.current) return
      const limite = new AbortController()
      const relogio = setTimeout(() => limite.abort(), 10_000)
      try {
        const res = await fetch('/api/conta', { cache: 'no-store', signal: limite.signal })
        if (!res.ok) throw new Error()
        const c = await res.json()
        if (meu === pedido.current) definir(c)
        return
      } catch {
      } finally {
        clearTimeout(relogio)
      }
    }
    if (meu === pedido.current) buscadaEm.current = 0 // confere na próxima página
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

  return (
    <Contexto.Provider value={conta}>
      <Provisorio.Provider value={nome}>{children}</Provisorio.Provider>
    </Contexto.Provider>
  )
}

export function NavConta() {
  const conta = useConta()
  const nome = useContext(Provisorio)
  const perfil = useMemo(() => (conta ? { ...conta } as any : nome ? { name: nome } as any : null), [conta, nome])
  return <Nav profile={perfil} canUseGrimorio={conta?.grimorio ?? false} />
}
