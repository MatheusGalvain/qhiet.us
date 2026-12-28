'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import LinhaConta from './LinhaConta'
import s from './conta.module.css'

type Passo = 'fechado' | 'confirmar' | 'excluindo' | 'feito'

export default function DeleteAccountButton({ email }: { email: string }) {
  const router = useRouter()
  const [passo, setPasso] = useState<Passo>('fechado')
  const [digitado, setDigitado] = useState('')
  const [erro, setErro] = useState('')

  async function excluir(e: React.FormEvent) {
    e.preventDefault()
    if (digitado.trim().toLowerCase() !== email.trim().toLowerCase()) {
      setErro('O e-mail digitado não é o desta conta.')
      return
    }
    setErro('')
    setPasso('excluindo')
    try {
      const res = await fetch('/api/account/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmEmail: digitado.trim() }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErro(json.error ?? 'Não foi possível excluir a conta.')
        setPasso('confirmar')
        return
      }
      setPasso('feito')
      setTimeout(() => router.push('/'), 2500)
    } catch {
      setErro('Sem conexão. Tente de novo.')
      setPasso('confirmar')
    }
  }

  function fechar() {
    setPasso('fechado')
    setDigitado('')
    setErro('')
  }

  return (
    <LinhaConta
      titulo="Excluir conta"
      perigo
      nota={passo === 'feito' ? <span role="status">Conta excluída. Levando você para a página inicial.</span> : 'Apaga seu XP, seu histórico e seu acesso.'}
      acao={passo === 'fechado' && <button type="button" className={`${s.botao} ${s.vermelho}`} onClick={() => setPasso('confirmar')}>Excluir conta</button>}
      aberto={(passo === 'confirmar' || passo === 'excluindo') && (
        <>
          <p className={s.nota}>
            Você perde para sempre o XP, o histórico de leitura, o rank e o acesso ao portal. Se tiver uma assinatura ativa, ela é cancelada.
            Para confirmar, digite <strong style={{ color: 'var(--cream)', fontWeight: 400 }}>{email}</strong>.
          </p>
          <form className={s.form} onSubmit={excluir}>
            <input
              className={s.campo}
              type="email"
              value={digitado}
              onChange={e => { setDigitado(e.target.value); setErro('') }}
              onKeyDown={e => { if (e.key === 'Escape' && passo === 'confirmar') fechar() }}
              aria-label="Digite seu e-mail para confirmar"
              autoComplete="off"
              readOnly={passo === 'excluindo'}
              autoFocus
            />
            <button type="submit" className={`${s.botao} ${s.vermelho}`} disabled={!digitado.trim() || passo === 'excluindo'}>
              {passo === 'excluindo' ? 'Excluindo…' : 'Excluir para sempre'}
            </button>
            <button type="button" className={`${s.botao} ${s.simples}`} disabled={passo === 'excluindo'} onClick={fechar}>Cancelar</button>
          </form>
          {erro && <p className={s.erro} role="alert">{erro}</p>}
        </>
      )}
    />
  )
}
