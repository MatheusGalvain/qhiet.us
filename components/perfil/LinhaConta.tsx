import type { ReactNode } from 'react'
import s from './conta.module.css'

interface Props {
  titulo: string
  valor?: ReactNode
  nota?: ReactNode
  acao?: ReactNode
  /** Quando existe, ocupa o lugar do valor e da ação (edição, confirmação). */
  aberto?: ReactNode
  perigo?: boolean
}

export default function LinhaConta({ titulo, valor, nota, acao, aberto, perigo }: Props) {
  return (
    <div className={`${s.linha} ${aberto ? s.aberta : ''} ${perigo ? s.perigo : ''}`}>
      <h3 className={s.titulo}>{titulo}</h3>
      {aberto ? <div className={s.largo}>{aberto}</div> : (
        <>
          <div>
            {valor && <div className={s.valor}>{valor}</div>}
            {nota && <div className={s.nota}>{nota}</div>}
          </div>
          {acao && <div className={s.acao}>{acao}</div>}
        </>
      )}
    </div>
  )
}
