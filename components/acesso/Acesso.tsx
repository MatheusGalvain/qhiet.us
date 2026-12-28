'use client'

import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import Imagem from '@/components/ui/Imagem'
import s from './acesso.module.css'

const CENAS = {
  entrar: {
    imagem: '/assets/acesso/entrar.jpg', foco: '50% 100%', titulo: 'A travessia continua',
    texto: 'O barco espera onde você o deixou. Retome suas leituras e siga em frente.',
    obra: 'A Ilha dos Mortos, Arnold Böcklin, 1880',
  },
  criar: {
    imagem: '/assets/acesso/criar.jpg', foco: '6% 100%', titulo: 'Atravesse o véu',
    texto: 'Um curioso chega ao fim do mundo conhecido, passa a cabeça pelo céu e vê o que move tudo.',
    obra: 'Gravura publicada por Camille Flammarion, 1888',
  },
  recuperar: {
    imagem: '/assets/acesso/recuperar.jpg', foco: '20% 78%', titulo: 'A chama continua acesa',
    texto: 'Sua conta, seu XP e suas leituras estão guardados. Falta só uma chave nova.',
    obra: 'Madalena à Luz de Vela (detalhe), Georges de La Tour, século XVII',
  },
}

/** Metade pintura, metade formulário. No celular a pintura vira uma faixa no topo. */
export function PaginaAcesso({ cena, children }: { cena: keyof typeof CENAS; children: ReactNode }) {
  const c = CENAS[cena]
  return (
    <div className={s.pagina}>
      <aside className={cena === 'recuperar' ? s.cena : `${s.cena} ${s.alto} ${cena === 'entrar' ? s.noite : ''}`}>
        <Imagem key={c.imagem} prioridade src={c.imagem} alt="" sizes="(max-width: 900px) 100vw, 50vw" style={{ objectPosition: c.foco }} />
        <div>
          <p className={s.cenaTitulo}>{c.titulo}</p>
          <p className={s.cenaTexto}>{c.texto}</p>
          <small>{c.obra}</small>
        </div>
      </aside>
      <div className={s.lado}><div className={s.caixa}>{children}</div></div>
    </div>
  )
}

export function Campo({ label, ajuda, ...input }: { label: string; ajuda?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  const [visivel, setVisivel] = useState(false)
  const senha = input.type === 'password'
  return (
    <div className={s.campo}>
      <label htmlFor={id}>{label}</label>
      <div>
        <input
          {...input} id={id} type={senha && visivel ? 'text' : input.type}
          aria-describedby={ajuda ? `${id}-ajuda` : undefined}
          {...(senha ? { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } : {})}
        />
        {senha && (
          <button type="button" aria-pressed={visivel} aria-label="Mostrar senha" onClick={() => setVisivel(v => !v)}>
            {visivel ? 'Ocultar' : 'Ver'}
          </button>
        )}
      </div>
      {ajuda && <small id={`${id}-ajuda`}>{ajuda}</small>}
    </div>
  )
}

export function Aviso({ tipo = 'erro', children }: { tipo?: 'erro' | 'ok'; children: ReactNode }) {
  return <div className={tipo === 'ok' ? s.ok : s.erro} role={tipo === 'ok' ? 'status' : 'alert'}>{children}</div>
}
