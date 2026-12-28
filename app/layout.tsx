import type { Metadata } from 'next'
import './globals.css'
import NoiseOverlay from '@/components/layout/NoiseOverlay'
import { ContaProvider, NavConta } from '@/components/layout/Conta'
import Adiantar from '@/components/layout/Adiantar'
import Footer from '@/components/layout/Footer'
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import Cookies from '@/components/layout/Cookies'

const SITE = 'https://www.qhiethus.com.br'
const DESCRICAO =
  'Portal de conhecimento hermético, gnóstico, cabalístico e alquímico. Transmissões, trilhas de iniciação e um acervo para quem busca além do véu das aparências.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'QHIETHUS — Portal Oculto',
    template: '%s — QHIETHUS',
  },
  description: DESCRICAO,
  applicationName: 'QHIETHUS',
  keywords: ['qhiethus', 'hermetismo', 'gnose', 'gnosticismo', 'alquimia', 'cabala', 'kabbalah', 'tarot', 'rosacruz', 'ocultismo', 'esoterismo'],
  // './' = o endereço da própria página. Com '/', todas diziam ao Google que eram a home.
  alternates: { canonical: './' },
  icons: { icon: '/favicon.ico' },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    url: SITE,
    siteName: 'QHIETHUS',
    title: 'QHIETHUS — Portal Oculto',
    description: DESCRICAO,
    locale: 'pt_BR',
    images: [{ url: '/assets/og.jpg', width: 1200, height: 630, alt: 'QHIETHUS — Portal Oculto' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QHIETHUS — Portal Oculto',
    description: DESCRICAO,
    images: ['/assets/og.jpg'],
  },
  // Para o Google Search Console: crie a propriedade, escolha "tag HTML",
  // copie só o código e coloque em GOOGLE_SITE_VERIFICATION na Vercel.
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
}

// Diz ao Google o nome do site e que é uma organização — ajuda a mostrar "QHIETHUS" como título
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'QHIETHUS', alternateName: 'Qhiethus Portal Oculto', url: SITE, inLanguage: 'pt-BR', description: DESCRICAO },
    { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'QHIETHUS', url: SITE, logo: `${SITE}/assets/og.jpg` },
  ],
}

// Quem está logado não vê "Entrar" piscar enquanto a conta carrega (ver components/layout/Conta.tsx)
const MARCA_CONTA = `if(/(^|;\\s*)sb-[^=;]+-auth-token(\\.\\d+)?=/.test(document.cookie))document.documentElement.setAttribute('data-conta','')`

/* Nada aqui lê cookies: é isso que permite às páginas públicas ficarem prontas em cache. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/bebas-neue-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/source-serif-4-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/dm-mono-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: MARCA_CONTA }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      </head>
      <body>
        <NoiseOverlay />
        <ContaProvider>
          <NavConta />
          <main>{children}</main>
        </ContaProvider>
        <Footer />
        <Cookies />
        <Adiantar />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
