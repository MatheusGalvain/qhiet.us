'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { contaMudou } from '@/components/layout/Conta'
import LinhaConta from './LinhaConta'
import s from './conta.module.css'

interface Props {
  campo: 'name' | 'nick'
  titulo: string
  atual: string
  /** O que mostrar quando ainda não há valor. */
  vazio?: string
  nota: string
  aviso?: string
  maximo: number
  /** Data em que a troca volta a ser permitida. */
  liberaEm?: string | null
}

export default function CampoConta({ campo, titulo, atual, vazio, nota, aviso, maximo, liberaEm }: Props) {
  const router = useRouter()
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(atual)
  const [erro, setErro] = useState('')
  const [salvo, setSalvo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [atualizando, iniciar] = useTransition()
  const ocupado = enviando || atualizando

  function abrir() {
    setTexto(atual)
    setErro('')
    setSalvo(false)
    setEditando(true)
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const novo = texto.trim()
    if (novo.length < 2) return setErro('Use pelo menos 2 letras.')
    if (novo === atual) return setEditando(false)
    setErro('')
    setEnviando(true)
    try {
      const res = await fetch(`/api/profile/${campo}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [campo]: novo }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) return setErro(json.error ?? 'Não foi possível salvar. Tente de novo.')
      setSalvo(true)
      setEditando(false)
      contaMudou()
      iniciar(() => router.refresh())
    } catch {
      setErro('Sem conexão. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <LinhaConta
      titulo={titulo}
      valor={salvo ? texto.trim() : atual || vazio}
      nota={salvo ? <span className={s.certo} role="status">{titulo} salvo.</span> : nota}
      acao={
        liberaEm ? <p className={s.espera}>Troca liberada<br />em {liberaEm}</p>
          : <button type="button" className={s.botao} onClick={abrir} disabled={ocupado}>{atual ? `Alterar ${titulo.toLowerCase()}` : `Criar ${titulo.toLowerCase()}`}</button>
      }
      aberto={editando && (
        <>
          <form className={s.form} onSubmit={salvar}>
            <input
              className={s.campo}
              value={texto}
              onChange={e => { setTexto(e.target.value); setErro('') }}
              onKeyDown={e => { if (e.key === 'Escape' && !ocupado) setEditando(false) }}
              maxLength={maximo}
              aria-label={titulo}
              aria-invalid={Boolean(erro)}
              autoComplete="off"
              spellCheck={false}
              readOnly={ocupado}
              autoFocus
            />
            <button type="submit" className={`${s.botao} ${s.principal}`} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button>
            <button type="button" className={`${s.botao} ${s.simples}`} disabled={ocupado} onClick={() => setEditando(false)}>Cancelar</button>
          </form>
          {erro ? <p className={s.erro} role="alert">{erro}</p> : <p className={s.nota}>{aviso ?? nota}</p>}
        </>
      )}
    />
  )
}
