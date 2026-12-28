/** @type {import('next').NextConfig} */

// Supabase project ref — extracted from NEXT_PUBLIC_SUPABASE_URL at build time
// e.g. https://xygmyqkywgrohkqllkfx.supabase.co → xygmyqkywgrohkqllkfx
const supabaseUrl   = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const supabaseRef   = supabaseUrl.replace('https://', '').replace('.supabase.co', '')
const supabaseHosts = supabaseRef
  ? `https://${supabaseRef}.supabase.co wss://${supabaseRef}.supabase.co`
  : 'https://*.supabase.co wss://*.supabase.co'

const ContentSecurityPolicy = [
  // Only load resources from same origin by default
  `default-src 'self'`,

  // Scripts: self + inline/eval needed by Next.js hydration + Stripe.js + PDF.js CDN + Google Analytics
  // 'unsafe-eval' só no desenvolvimento, onde o Next precisa dele
  `script-src 'self' 'unsafe-inline' ${process.env.NODE_ENV === 'development' ? "'unsafe-eval' " : ''}https://js.stripe.com https://cdn.jsdelivr.net/npm/ https://unpkg.com https://www.googletagmanager.com`,

  // Styles: self + inline + Google Fonts CSS
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,

  // Images: self + data URIs + external HTTPS (Wikipedia, etc. for figure images)
  `img-src 'self' data: blob: https:`,

  // Fonts: self + data URIs + Google Fonts files (gstatic) + CDN (PDF.js cmaps)
  `font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net`,

  // API / WS connections: self + Supabase + Stripe + R2 (signed PDF URLs)
  `connect-src 'self' ${supabaseHosts} https://api.stripe.com https://*.r2.cloudflarestorage.com https://*.google-analytics.com https://analytics.google.com https://www.googletagmanager.com`,

  // Workers: blob URLs (PDF.js web worker) + CDN fallback
  `worker-src 'self' blob: https://cdn.jsdelivr.net https://unpkg.com`,

  // Iframes: Stripe payment UI only
  `frame-src https://js.stripe.com https://hooks.stripe.com`,

  // No plugins (Flash etc.)
  `object-src 'none'`,

  // Impede trocar a base dos links e enviar formulários para outros sites
  `base-uri 'self'`,
  `form-action 'self' https://checkout.stripe.com https://billing.stripe.com`,
  `frame-ancestors 'none'`,

  // Upgrade any accidental HTTP → HTTPS
  `upgrade-insecure-requests`,
].join('; ')

const nextConfig = {
  poweredByHeader: false,
  // Só reduz imagens do próprio site: as externas chegam por /api/img, com assinatura (lib/imagem.ts).
  // Sem remotePatterns, ninguém usa o otimizador para baixar endereços de fora.
  images: {
    formats: ['image/webp'],
    deviceSizes: [640, 960, 1280, 1920], // as mesmas de components/ui/Imagem.tsx
    imageSizes: [384],
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options',           value: 'DENY' },
          { key: 'X-Content-Type-Options',     value: 'nosniff' },
          { key: 'Referrer-Policy',            value: 'strict-origin-when-cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy',         value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security',  value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Content-Security-Policy',    value: ContentSecurityPolicy },
        ],
      },
      // Antes o navegador perguntava ao servidor por cada imagem e fonte a cada visita
      { source: '/fonts/(.*)',       headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/assets/leve/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=31536000' }] },
      { source: '/assets/(.*\\.(?:jpg|jpeg|png|svg))', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ]
  },
}

module.exports = nextConfig
