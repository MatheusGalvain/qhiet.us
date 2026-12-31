'use client'

import { useRef, useState } from 'react'
import type { PlanoMenor } from '@/lib/stripe/troca'
import s from './membros.module.css'

const PLANO: Record<PlanoMenor, { nome: string; perde: string }> = {
  iniciado: { nome: 'Iniciado', perde: 'a biblioteca completa de livros em PDF' },
  acervo:   { nome: 'Acervo',   perde: 'as transmissões exclusivas, as trilhas pagas, o quiz e 3 dos 4 livros por mês' },
}

/** Botão e confirmação para descer do Adepto. */
export default function Trocar({ para, ate }: { para: PlanoMenor; ate: string }) {
  const caixa = useRef<HTMLDialogElement>(null)
  const [enviando, setEnviando] = useState(false)
  const { nome, perde } = PLANO[para]
  const fechar = () => caixa.current?.close()

  return (
    <>
      <button type="button" className={s.botao} onClick={() => caixa.current?.showModal()}>Mudar para o {nome}</button>
      <dialog ref={caixa} className={s.troca} aria-labelledby={`troca-${para}`} onClick={e => { if (e.target === e.currentTarget) fechar() }}>
        <div>
          <h3 id={`troca-${para}`}>Mudar para o {nome}</h3>
          <ul>
            <li><strong>Hoje, nada muda.</strong> Você não paga nada agora e continua com o Adepto até {ate}.</li>
            <li><strong>A partir de {ate},</strong> a cobrança passa de R$&nbsp;27,90 para R$&nbsp;19,99 por mês.</li>
            <li><strong>Você deixa de ter</strong> {perde}. Seu progresso fica guardado.</li>
          </ul>
          <form action="/api/checkout/trocar" method="POST" onSubmit={() => setEnviando(true)}>
            <input type="hidden" name="plan" value={para} />
            <button type="submit" className={s.botao} disabled={enviando}>{enviando ? 'Marcando a troca…' : 'Confirmar a mudança'}</button>
          </form>
          <button type="button" className={`${s.botao} ${s.cheio}`} onClick={fechar} autoFocus>Ficar no Adepto</button>
        </div>
      </dialog>
    </>
  )
}
