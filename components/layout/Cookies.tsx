'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import s from './Cookies.module.css'

const CHAVE = 'qh-cookies'
const ABRIR = 'qh-abrir-cookies'
const GA = 'G-CBWMCP7HEE'

function apagarCookiesDoAnalytics() {
  const dominio = location.hostname.replace(/^www\./, '')
  for (const c of document.cookie.split(';')) {
    const nome = c.split('=')[0].trim()
    if (!nome.startsWith('_ga')) continue
    for (const d of ['', `; domain=.${dominio}`]) document.cookie = `${nome}=; path=/; max-age=0${d}`
  }
}

/** O Google Analytics só carrega depois de um "sim". Recusar tem o mesmo peso de aceitar. */
export default function Cookies() {
  const [escolha, setEscolha] = useState<'sim' | 'nao' | null>(null)
  const [aberto, setAberto] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    let salva: string | null = null
    try { salva = localStorage.getItem(CHAVE) } catch {}
    if (salva === 'sim' || salva === 'nao') setEscolha(salva)
    else setAberto(true)
    const abrir = () => setAberto(true)
    window.addEventListener(ABRIR, abrir)
    return () => window.removeEventListener(ABRIR, abrir)
  }, [])

  function escolher(nova: 'sim' | 'nao') {
    try { localStorage.setItem(CHAVE, nova) } catch {}
    setAberto(false)
    if (escolha === 'sim' && nova === 'nao') {
      apagarCookiesDoAnalytics()
      location.reload() // tira da página o script que já estava carregado
      return
    }
    setEscolha(nova)
  }

  return (
    <>
      {escolha === 'sim' && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="gtag-init" strategy="afterInteractive">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA}');
          `}</Script>
        </>
      )}
      {aberto && !pathname.startsWith('/control') && (
        <section className={s.aviso} aria-label="Cookies">
          <p>
            Podemos usar cookies do Google Analytics para entender quais textos são mais lidos? O portal funciona igual sem eles.{' '}
            <Link href="/politica-de-privacidade#cookies">Saiba mais</Link>
          </p>
          <div>
            <button type="button" onClick={() => escolher('nao')}>Recusar</button>
            <button type="button" onClick={() => escolher('sim')}>Aceitar</button>
          </div>
        </section>
      )}
    </>
  )
}

export function MudarCookies({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(ABRIR))}>
      Mudar minha escolha de cookies
    </button>
  )
}
