'use client'

import { useRef, useState } from 'react'
import s from './control.module.css'

const LADO_MAXIMO = 1920

/* Reduz a imagem no próprio navegador: foto de celular passa do limite de envio do servidor. */
async function reduzir(arquivo: File): Promise<Blob> {
  const url = URL.createObjectURL(arquivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight))
    const tela = document.createElement('canvas')
    tela.width = Math.round(img.naturalWidth * escala)
    tela.height = Math.round(img.naturalHeight * escala)
    const ctx = tela.getContext('2d')
    if (!ctx) throw new Error()
    ctx.fillStyle = '#0a0908' // PNG transparente vira fundo escuro, não preto puro
    ctx.fillRect(0, 0, tela.width, tela.height)
    ctx.drawImage(img, 0, 0, tela.width, tela.height)
    const blob = await new Promise<Blob | null>(ok => tela.toBlob(ok, 'image/jpeg', 0.86))
    if (!blob) throw new Error()
    return blob
  } catch {
    throw new Error('Não consegui abrir essa imagem. Tente em JPG ou PNG.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function EnviarImagem({ onEnviada, texto = 'Enviar imagem' }: { onEnviada: (url: string) => void; texto?: string }) {
  const campo = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function enviar(arquivo: File) {
    setEnviando(true)
    setErro('')
    try {
      const form = new FormData()
      form.append('imagem', await reduzir(arquivo), 'imagem.jpg')
      const res = await fetch('/api/admin/categories/upload', { method: 'POST', body: form })
      const dados = await res.json().catch(() => ({}))
      if (!res.ok || !dados.url) throw new Error(dados.error ?? 'Erro ao enviar a imagem.')
      onEnviada(dados.url)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao enviar a imagem.')
    } finally {
      setEnviando(false)
      if (campo.current) campo.current.value = ''
    }
  }

  return (
    <div>
      <input
        ref={campo} type="file" accept="image/*" hidden
        onChange={e => { const f = e.target.files?.[0]; if (f) enviar(f) }}
      />
      <button type="button" className={s.botao} disabled={enviando} onClick={() => campo.current?.click()}>
        {enviando ? 'Enviando…' : texto}
      </button>
      {erro && <p className={s.erro} role="alert">{erro}</p>}
    </div>
  )
}
