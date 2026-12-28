'use client'

import { useState, useTransition } from 'react'
import { openBillingPortal } from '@/app/perfil/actions'
import s from './conta.module.css'

export default function BillingPortalButton() {
  const [abrindo, iniciar] = useTransition()
  const [erro, setErro] = useState('')

  function abrir() {
    setErro('')
    iniciar(async () => {
      const r = await openBillingPortal()
      if ('error' in r) return setErro(r.error)
      window.location.href = r.url
    })
  }

  return (
    <>
      <button type="button" className={s.botao} onClick={abrir} disabled={abrindo}>{abrindo ? 'Abrindo…' : 'Gerenciar assinatura'}</button>
      {erro && <p className={s.erro} role="alert" style={{ maxWidth: 240 }}>{erro}</p>}
    </>
  )
}
