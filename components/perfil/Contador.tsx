'use client'

import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '@/lib/utils'
import s from './contador.module.css'

/** Conta de 0 até o valor quando a página abre. `duracao` em milissegundos. */
export default function Contador({ valor, duracao }: { valor: number; duracao: number }) {
  const [mostrado, setMostrado] = useState<number | null>(null)
  const ultimo = useRef(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ultimo.current = valor
      setMostrado(valor)
      return
    }
    const de = ultimo.current
    let quadro = 0
    let inicio = 0
    const passo = (agora: number) => {
      inicio ||= agora
      const t = Math.min(1, (agora - inicio) / duracao)
      ultimo.current = Math.round(de + (valor - de) * (1 - (1 - t) ** 2)) // desacelera no fim
      setMostrado(ultimo.current)
      if (t < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [valor, duracao])

  return (
    <>
      <span aria-hidden="true" className={`${s.numero} ${mostrado === null ? s.antes : ''}`}>{formatNumber(mostrado ?? valor)}</span>
      <span className={s.leitor}>{formatNumber(valor)}</span>
    </>
  )
}
