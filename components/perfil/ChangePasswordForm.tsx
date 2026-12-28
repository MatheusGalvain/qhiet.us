'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import LinhaConta from './LinhaConta'
import s from './conta.module.css'

export default function ChangePasswordForm({ email }: { email: string }) {
  const [estado, setEstado] = useState<'pronto' | 'enviando' | 'enviado'>('pronto')
  const [erro, setErro] = useState('')

  async function enviar() {
    setEstado('enviando')
    setErro('')
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/api/auth/callback?redirect=/redefinir-senha`,
    })
    if (error) {
      setErro(error.status === 429 ? 'Você pediu há pouco. Espere um minuto e tente de novo.' : 'Não foi possível enviar o link. Tente de novo.')
      setEstado('pronto')
      return
    }
    setEstado('enviado')
  }

  return (
    <LinhaConta
      titulo="Senha"
      nota={
        erro ? <span className={s.erro} role="alert">{erro}</span>
          : estado === 'enviado' ? <span className={s.certo} role="status">Link enviado para {email}. Se não chegar, olhe o spam.</span>
          : 'Você recebe por e-mail um link para criar uma senha nova.'
      }
      acao={
        <button type="button" className={s.botao} onClick={enviar} disabled={estado !== 'pronto'}>
          {estado === 'enviando' ? 'Enviando…' : estado === 'enviado' ? 'Link enviado' : 'Trocar senha'}
        </button>
      }
    />
  )
}
