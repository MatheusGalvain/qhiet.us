import { NextResponse } from 'next/server'

/** Registra o erro real no servidor e devolve só uma mensagem genérica ao navegador. */
export function erroInterno(onde: string, erro: unknown, mensagem = 'Algo deu errado do nosso lado. Tente de novo em instantes.') {
  console.error(`[${onde}]`, erro)
  return NextResponse.json({ error: mensagem }, { status: 500 })
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const ehUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

/** Número de página de livro, vindo do navegador. null quando não faz sentido. */
export function numeroDePagina(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 20000 ? v : null
}

// ── Limite de tentativas ─────────────────────────────────────────
// Vive na memória de cada instância do servidor: freia abuso comum, mas não
// substitui o Firewall da Vercel para ataque em grande volume.
const janelas = new Map<string, { total: number; fim: number }>()

export function passouDoLimite(chave: string, maximo: number, janelaMs: number): boolean {
  const agora = Date.now()
  if (janelas.size > 5000) for (const [k, v] of Array.from(janelas)) if (v.fim < agora) janelas.delete(k)
  const atual = janelas.get(chave)
  if (!atual || atual.fim < agora) {
    janelas.set(chave, { total: 1, fim: agora + janelaMs })
    return false
  }
  return ++atual.total > maximo
}

export const muitasTentativas = () =>
  NextResponse.json({ error: 'Muitas tentativas seguidas. Espere um pouco e tente de novo.' }, { status: 429 })

export function ipDe(headers: Headers): string {
  // x-real-ip é preenchido pela Vercel e não pode ser forjado pelo visitante
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'desconhecido'
}
