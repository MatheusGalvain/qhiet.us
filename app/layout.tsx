import type { Metadata } from 'next'
import './globals.css'
import NoiseOverlay from '@/components/layout/NoiseOverlay'
import Nav from '@/components/layout/Nav'
import Footer from '@/components/layout/Footer'
import { createClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import type { Profile } from '@/types'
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
  alternates: { canonical: '/' },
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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Fetch minimal profile data needed for Nav (name, plan badge, grimório access)
  let profile: Profile | null = null
  let canUseGrimorio = false
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase
        .from('profiles')
        .select('name, plan, plans, is_admin')
        .eq('id', user.id)
        .single()
      if (data) {
        profile = data as unknown as Profile
        const activePlans = resolvePlans((data as any).plans, (data as any).plan)
        canUseGrimorio = (data as any).is_admin || canAccessAny(activePlans, 'grimorio')
      }
    }
  } catch {
    // Not authenticated — render without profile
  }

  return (
    <html lang="pt-BR">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      </head>
      <body>
        <NoiseOverlay />
        <Nav profile={profile} canUseGrimorio={canUseGrimorio} />
        <main>{children}</main>
        <Footer />
        <Cookies />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
