'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useConta } from '@/components/layout/Conta'

/* O ranking fica em cache, igual para todos. Só o destaque da própria pessoa é decidido no navegador. */
function useSouEu(nick: string, nome: string) {
  const eu = useConta()
  if (!eu) return false
  return nick ? nick === eu.nick : nome === eu.name
}

export function SeSouEu({ nick, nome, children }: { nick: string; nome: string; children: ReactNode }) {
  return useSouEu(nick, nome) ? <>{children}</> : null
}

export function BarraXp({ nick, nome, style }: { nick: string; nome: string; style: CSSProperties }) {
  const cor = useSouEu(nick, nome) ? 'rgba(176,42,30,0.6), rgba(176,42,30,0.2)' : 'rgba(40,120,60,0.7), rgba(40,120,60,0.2)'
  return <div style={{ ...style, background: `linear-gradient(90deg, ${cor})` }} />
}
