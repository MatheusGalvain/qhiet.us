import { createClient } from '@/lib/supabase/server'
import { canAccessAny, resolvePlans } from '@/lib/plans'
import { getCategoryLabelMap, resolveCategoryLabel } from '@/lib/getCategoryLabelMap'
import type { CategoryLabelMap } from '@/lib/getCategoryLabelMap'
import Link from 'next/link'
import { formatDatePT } from '@/lib/utils'
import HermesBot from '@/components/layout/HermesBot'

export const revalidate = 0

// ─── Imagens por categoria (fallback) ───────────────────────────────────────
const CAT_IMAGES: Record<string, string> = {
  hermetismo:  'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Atalanta_fugiens_emblem_1.jpg/800px-Atalanta_fugiens_emblem_1.jpg',
  alquimia:    'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Fludd_ptolemaic_universe.png/800px-Fludd_ptolemaic_universe.png',
  gnosticismo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/Khunrath_Amphitheatrum_1609.jpg/800px-Khunrath_Amphitheatrum_1609.jpg',
  kabbalah:    'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Ripley_scroll_bottom.jpg/800px-Ripley_scroll_bottom.jpg',
  qabalah:     'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Ripley_scroll_bottom.jpg/800px-Ripley_scroll_bottom.jpg',
}
const DEFAULT_IMG = CAT_IMAGES.hermetismo

function getImg(categories: string[], imageUrl?: string | null): string {
  if (imageUrl) return imageUrl
  for (const c of categories) {
    const k = c.toLowerCase().trim()
    if (CAT_IMAGES[k]) return CAT_IMAGES[k]
  }
  return DEFAULT_IMG
}

// ─── Data ────────────────────────────────────────────────────────────────────
async function getData() {
  try {
    const supabase = await createClient()

    let isSubscriber = false
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase
        .from('profiles').select('plan, plans').eq('id', user.id).single()
      const activePlans = resolvePlans((profile as any)?.plans, (profile as any)?.plan)
      isSubscriber = canAccessAny(activePlans, 'transmissoes_exclusivas')
    }

    // Card do Hero: primeira locked com featured_home=true, fallback para a mais recente locked
    const { data: featuredPinned } = await supabase
      .from('transmissoes')
      .select('id, slug, title, excerpt, categories, access, read_time_minutes, published_at, image_url')
      .eq('access', 'locked').eq('status', 'published').eq('featured_home', true)
      .order('published_at', { ascending: false })
      .limit(1).maybeSingle()

    const { data: featuredFallback } = !featuredPinned ? await supabase
      .from('transmissoes')
      .select('id, slug, title, excerpt, categories, access, read_time_minutes, published_at, image_url')
      .eq('access', 'locked').eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(1).maybeSingle() : { data: null }

    const featured = featuredPinned ?? featuredFallback

    // Editorial: transmissões com destaque na home, fallback para as mais recentes
    const { data: featuredHome } = await supabase
      .from('transmissoes')
      .select('id, slug, number, title, excerpt, categories, access, read_time_minutes, published_at, image_url')
      .eq('status', 'published')
      .eq('featured_home', true)
      .order('published_at', { ascending: false })
      .limit(4)

    // Se tiver menos de 4 com featured_home, completa com as mais recentes
    const editorialIds = (featuredHome ?? []).map((t: any) => t.id)
    let editorial = featuredHome ?? []
    if (editorial.length < 4) {
      const needed = 4 - editorial.length
      const { data: recent } = await supabase
        .from('transmissoes')
        .select('id, slug, number, title, excerpt, categories, access, read_time_minutes, published_at, image_url')
        .eq('status', 'published')
        .not('id', 'in', editorialIds.length > 0 ? `(${editorialIds.join(',')})` : '(00000000-0000-0000-0000-000000000000)')
        .order('published_at', { ascending: false })
        .limit(needed)
      editorial = [...editorial, ...(recent ?? [])]
    }

    const { count: total } = await supabase
      .from('transmissoes').select('*', { count: 'exact', head: true }).eq('status', 'published')
    const { count: totalcat } = await supabase
      .from('categories').select('*', { count: 'exact', head: true })

    // Trilhas publicadas para a home
    const { data: trails } = await supabase
      .from('trails')
      .select('id, title, category, is_free, order_index, trail_transmissoes(count)')
      .eq('is_published', true)
      .order('order_index')
      .limit(4)

    return { featured: featured as any, editorial: (editorial ?? []) as any[], trails: (trails ?? []) as any[], total: total ?? 0, totalcat: totalcat ?? 0, isSubscriber }
  } catch {
    return { featured: null, editorial: [], trails: [], total: 43, totalcat: 6, isSubscriber: false }
  }
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default async function HomePage() {
  const [data, labelMap] = await Promise.all([getData(), getCategoryLabelMap()])
  const { featured, editorial, trails, total, totalcat, isSubscriber } = data
  const mainCard  = editorial[0] ?? null
  const sideCards = editorial.slice(1, 4)

  return (
    <>
      <style>{`
        /* ── Reset padrão de links ── */
        .nh-link { text-decoration: none; color: inherit; }

        /* ── Hero ── */
        .nh-hero {
          min-height: 92vh; background: #080503;
          display: grid; grid-template-columns: 1fr 1fr;
          padding: 80px 56px; align-items: center; gap: 48px;
        }
        .nh-hero-h1 {
          font-family: var(--font-display); font-size: clamp(56px,7vw,96px);
          line-height: 0.9; letter-spacing: 2px; color: var(--cream); margin-bottom: 24px;
        }
        .nh-hero-ctas { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
        .nh-btn-primary {
          background: #c8960a; color: #fff; padding: 16px 32px;
          font-family: var(--font-mono); font-size: 11px; letter-spacing: 3px;
          text-transform: uppercase; text-decoration: none; display: inline-block;
          transition: background .2s;
        }
        .nh-btn-primary:hover { background: #9a7008; }
        .nh-btn-secondary {
          background: transparent; color: var(--cream);
          padding: 16px 28px; border: 1px solid rgba(237,229,216,0.2);
          font-family: var(--font-mono); font-size: 11px; letter-spacing: 3px;
          text-transform: uppercase; text-decoration: none; display: inline-block;
          transition: border-color .2s;
        }
        .nh-btn-secondary:hover { border-color: rgba(237,229,216,0.5); }

        /* ── Hero card ── */
        .nh-hero-card {
          background: #110e0b; border: 1px solid rgba(200,150,10,0.2);
          overflow: hidden; display: block; text-decoration: none; color: inherit;
          transition: border-color .2s;
        }
        .nh-hero-card:hover { border-color: rgba(200,150,10,0.5); }
        .nh-hero-card-bar { height: 2px; background: linear-gradient(90deg, #b02a1e, #c8960a); }
        .nh-hero-card-img { position: relative; height: 240px; overflow: hidden; }
        .nh-hero-card-img img { width: 100%; height: 100%; object-fit: cover; filter: sepia(0.5) brightness(0.45) contrast(1.2); }
        .nh-hero-card-img-overlay {
          position: absolute; inset: 0;
          background: linear-gradient(to bottom, transparent 40%, #110e0b 100%);
        }
        .nh-hero-card-body { padding: 16px 20px 20px; }

        /* ── Stats bar ── */
        .nh-stats {
          display: grid; grid-template-columns: repeat(3,1fr);
          border-bottom: 1px solid rgba(200,150,10,0.1);
          border-top: 1px solid rgba(200,150,10,0.1);
        }
        .nh-stat { padding: 32px 40px; border-right: 1px solid rgba(200,150,10,0.1); }
        .nh-stat:last-child { border-right: none; }
        .nh-stat-num { font-family: var(--font-display); font-size: clamp(32px,4vw,42px); color: var(--cream); }

        /* ── Quote ── */
        .nh-quote { display: grid; grid-template-columns: 1fr 1fr; }
        .nh-quote-img { height: 320px; position: relative; overflow: hidden; }
        .nh-quote-img img { width: 100%; height: 100%; object-fit: cover; filter: sepia(0.6) brightness(0.35) contrast(1.3); }
        .nh-quote-img-overlay {
          position: absolute; inset: 0;
          background: linear-gradient(90deg, rgba(8,5,3,0) 0%, rgba(8,5,3,0.7) 100%);
        }
        .nh-quote-text {
          padding: 56px; border-left: 1px solid rgba(200,150,10,0.1);
          display: flex; flex-direction: column; justify-content: center;
        }

        /* ── Editorial ── */
        .nh-editorial { padding: 64px 56px; }
        .nh-editorial-grid {
          display: grid; grid-template-columns: 1.1fr 1fr;
          gap: 1px; background: rgba(200,150,10,0.1);
        }
        .nh-main-card { background: #080503; overflow: hidden; }
        .nh-main-card-img { position: relative; height: 280px; overflow: hidden; }
        .nh-main-card-img img {
          width: 100%; height: 100%; object-fit: cover;
          filter: sepia(0.5) brightness(0.42) contrast(1.2);
          transition: transform .4s;
        }
        .nh-main-card:hover .nh-main-card-img img { transform: scale(1.04); }
        .nh-main-card-img-overlay {
          position: absolute; inset: 0;
          background: linear-gradient(to bottom, transparent 50%, #110e0b 100%);
        }
        .nh-main-card-body { padding: 28px; }
        .nh-side-cards { background: #080503; display: flex; flex-direction: column; gap: 1px; }
        .nh-side-card {
          display: grid; grid-template-columns: 110px 1fr;
          background: #0a0704; text-decoration: none; color: inherit;
          transition: background .2s;
        }
        .nh-side-card:hover { background: #110e0b; }
        .nh-side-card-img { position: relative; overflow: hidden; width: 110px; height: 120px;}
        .nh-side-card-img img {
          width: 100%; height: 100%; object-fit: cover;
          filter: sepia(0.5) brightness(0.4) contrast(1.2);
        }
        .nh-side-card-img-overlay {
          position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent 50%, #110e0b 100%);
        }
        .nh-side-card-body { padding: 16px; display: flex; flex-direction: column; justify-content: space-between; }

        /* ── Acervo + Trilhas ── */
        .nh-acervo-trilhas {
          background: #110e0b; padding: 64px 56px;
          border-top: 1px solid rgba(200,150,10,0.1);
          border-bottom: 1px solid rgba(200,150,10,0.1);
        }
        .nh-at-grid {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 1px; background: rgba(200,150,10,0.12); margin-top: 40px;
        }
        .nh-at-col { background: #110e0b; overflow: hidden; }
        .nh-at-col-img { position: relative; height: clamp(180px, 22vw, 260px); overflow: hidden; }
        .nh-at-col-img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center top; filter: sepia(0.20) contrast(1.25); }
        .nh-at-col-img-overlay {
          position: absolute; inset: 0;
          background: linear-gradient(to bottom, transparent 30%, #080503 100%);
        }
        .nh-at-col-body { padding: 28px 32px 36px; }

        /* ── Banner ── */
        .nh-banner {
          height: 260px; position: relative; overflow: hidden;
          display: flex; align-items: center;
        }
        .nh-banner-img { position: absolute; inset: 0; }
        .nh-banner-img img { width: 100%; height: 100%; object-fit: cover; filter: sepia(0.6) brightness(0.3) contrast(1.25); }
        .nh-banner-overlay {
          position: absolute; inset: 0;
          background: linear-gradient(90deg, rgba(8,5,3,0.92) 0%, rgba(8,5,3,0.4) 60%, rgba(8,5,3,0.85) 100%);
        }
        .nh-banner-content {
          position: relative; width: 100%; padding: 0 56px;
          display: flex; align-items: center; justify-content: space-between; gap: 32px;
        }

        /* ── Pricing ── */
        .nh-pricing { background: #110e0b; padding: 64px 56px; }
        .nh-pricing-grid {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 1px; background: rgba(200,150,10,0.1);
          max-width: 700px; margin: 40px auto 0;
        }
        .nh-plan { background: #080503; padding: 36px 32px; }
        .nh-plan-featured { background: #1a1410; position: relative; border: 1.5px solid #c8960a; }

        /* ── Mobile ── */
        @media (max-width: 768px) {
          .nh-hero { grid-template-columns: 1fr; padding: 48px 24px; min-height: auto; }
          .nh-hero-right { display: none; }
          .nh-stats { grid-template-columns: 1fr; }
          .nh-stat { border-right: none; border-bottom: 1px solid rgba(200,150,10,0.1); padding: 24px; }
          .nh-stat:last-child { border-bottom: none; }
          .nh-quote { grid-template-columns: 1fr; }
          .nh-quote-img { display: none; }
          .nh-quote-text { padding: 32px 24px; border-left: none; border-top: 1px solid rgba(200,150,10,0.1); }
          .nh-editorial { padding: 40px 24px; }
          .nh-editorial-grid { grid-template-columns: 1fr; }
          .nh-acervo-trilhas { padding: 40px 24px; }
          .nh-at-grid { grid-template-columns: 1fr; }
          .nh-at-col-img { height: auto; aspect-ratio: 4/3; }
          .nh-at-col-img img { object-fit: cover; object-position: center center; }
          .nh-at-col-body { padding: 20px 20px 28px; }
          .nh-banner-content { flex-direction: column; text-align: center; padding: 0 24px; }
          .nh-pricing { padding: 40px 24px; }
          .nh-pricing-grid { grid-template-columns: 1fr; max-width: 100%; }
        }
      `}</style>

      {/* ═══ 1. HERO ═══ */}
      <section className="nh-hero">
        {/* Coluna esquerda */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ width: 32, height: 1, background: '#c8960a', flexShrink: 0 }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 5, color: '#c8960a', textTransform: 'uppercase' }}>
              Portal de Conhecimento Oculto
            </span>
          </div>

          <h1 className="nh-hero-h1">
            A GRANDE <br />OBRA<br />
            <span style={{ color: '#b02a1e' }}>COMEÇA AQUI!</span>
          </h1>

          <p style={{ fontFamily: 'var(--font-body)', fontSize: 17, color: '#a89880', maxWidth: 440, lineHeight: 1.7, marginBottom: 32 }}>
            Transmissões sobre hermetismo, gnose, alquimia e kabbalah, para quem busca mais fundo do que o mundo oferece na superfície.
          </p>

          <div className="nh-hero-ctas">
            <Link href="/membros" className="nh-btn-primary">
              Assinar por R$19,99/mês
            </Link>
            <Link href="/transmissoes" className="nh-btn-secondary">
              Ler grátis primeiro →
            </Link>
          </div>

          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#a89880', letterSpacing: 1 }}>
            Cancele quando quiser · <span style={{ color: '#c8960a' }}>{total} transmissões disponíveis agora</span>
          </p>
        </div>

        {/* Coluna direita */}
        <div className="nh-hero-right">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 4, color: '#c8960a', textTransform: 'uppercase' }}>
              Transmissão exclusiva — para assinantes
            </span>
            <div style={{ flex: 1, height: 1, background: 'rgba(200,150,10,0.3)' }} />
          </div>

          {/* Card exclusivo */}
          {featured ? (
            <Link href={`/artigo/${featured.slug}`} className="nh-hero-card" style={{ display: 'block' }}>
              <div className="nh-hero-card-bar" />
              <div className="nh-hero-card-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={getImg(featured.categories ?? [], featured.image_url)} alt={featured.title} />
                <div className="nh-hero-card-img-overlay" />
              </div>
              <div className="nh-hero-card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: 3, color: '#b02a1e', textTransform: 'uppercase', background: 'rgba(176,42,30,0.1)', padding: '3px 8px', border: '1px solid rgba(176,42,30,0.3)' }}>
                    ✦ EXCLUSIVO — ASSINANTES
                  </span>
                </div>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c8960a', letterSpacing: 2, marginBottom: 8, textTransform: 'uppercase' }}>
                  {featured.categories?.[0] ?? 'Hermetismo'}
                </p>
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: 'var(--cream)', lineHeight: 1.4, marginBottom: 16 }}>
                  {featured.title}
                </h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#a89880', letterSpacing: 1 }}>
                    {formatDatePT(featured.published_at).toUpperCase()} · {featured.read_time_minutes} min
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c8960a', letterSpacing: 2 }}>
                    Desbloquear →
                  </span>
                </div>
              </div>
            </Link>
          ) : (
            <div className="nh-hero-card">
              <div className="nh-hero-card-bar" />
              <div className="nh-hero-card-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={DEFAULT_IMG} alt="Transmissão exclusiva" />
                <div className="nh-hero-card-img-overlay" />
              </div>
              <div className="nh-hero-card-body">
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: 3, color: '#b02a1e', textTransform: 'uppercase' }}>✦ EXCLUSIVO — ASSINANTES</span>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c8960a', letterSpacing: 2, margin: '8px 0', textTransform: 'uppercase' }}>☿ Hermetismo</p>
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: 'var(--cream)', lineHeight: 1.4, marginBottom: 16 }}>
                  A Corrente Invisível: Hermetismo e Ocultismo como Faces de Uma Única Tradição Sagrada
                </h3>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#a89880' }}>13 ABR 2026 · 6 min</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c8960a' }}>Desbloquear →</span>
                </div>
              </div>
            </div>
          )}

          {/* Ghost cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, marginTop: 1 }}>
            {[0, 1].map(i => (
              <div key={i} style={{ background: '#110e0b', border: '1px solid rgba(200,150,10,0.1)', padding: '14px 16px', filter: 'blur(1.5px)', opacity: 0.28, pointerEvents: 'none', userSelect: 'none' }}>
                <div style={{ height: 9, background: 'rgba(200,150,10,0.2)', width: i === 0 ? '55%' : '70%', marginBottom: 8, borderRadius: 1 }} />
                <div style={{ height: 7, background: 'rgba(200,150,10,0.1)', width: '85%', borderRadius: 1 }} />
              </div>
            ))}
          </div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 14, textAlign: 'center', opacity: 0.35, marginTop: 10, color: 'var(--cream)' }}>
            + {Math.max(0, total - 3)} transmissões exclusivas aguardando
          </p>
        </div>
      </section>

      {/* ═══ 2. STATS BAR ═══ */}
      <div className="nh-stats">
        <div className="nh-stat">
          <div className="nh-stat-num">
            {total}<span style={{ color: '#c8960a' }}></span>
          </div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 2, opacity: 0.5, marginTop: 6, textTransform: 'uppercase' }}>
            Transmissões no portal
          </p>
        </div>
        <div className="nh-stat">
          <div className="nh-stat-num">{totalcat}</div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 2, opacity: 0.5, marginTop: 6, textTransform: 'uppercase' }}>
            Categorias de estudo
          </p>
        </div>
        <div className="nh-stat">
          <div className="nh-stat-num">
            <span style={{ color: 'var(--gold)' }}>R$ 27,90</span>
          </div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 2, opacity: 0.5, marginTop: 6, textTransform: 'uppercase' }}>
            Por mês — Acesso Completo
          </p>
        </div>
      </div>

      {/* ═══ 3. QUOTE + GRAVURA ═══ */}
      <div className="nh-quote">
        <div className="nh-quote-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Alchemical_laboratory_Wellcome_M0005193.jpg/960px-Alchemical_laboratory_Wellcome_M0005193.jpg" />
          <div className="nh-quote-img-overlay" />
        </div>
        <div className="nh-quote-text">
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 4, color: '#c8960a', opacity: 0.5, marginBottom: 24 }}>✦ · · · ✦</p>
          <blockquote style={{ fontFamily: 'var(--font-body)', fontStyle: 'italic', fontSize: 'clamp(16px,2vw,22px)', color: 'var(--cream)', lineHeight: 1.5, margin: 0, marginBottom: 20 }}>
            "Conhece a ti mesmo e conhecerás o universo e os deuses."
          </blockquote>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 3, opacity: 0.4, textTransform: 'uppercase' }}>
            Inscrição no Templo de Delfos
          </p>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 4, color: '#c8960a', opacity: 0.5, marginTop: 24 }}>✦ · · · ✦</p>
        </div>
      </div>

      {/* ═══ 4. TRANSMISSÕES EDITORIAL ═══ */}
      <section className="nh-editorial">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,3vw,34px)', letterSpacing: 3, color: 'var(--cream)' }}>
            Transmissões
          </h2>
          <Link href="/transmissoes" style={{ fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: 2, color: '#c8960a', textDecoration: 'none' }}>
            Ver todas as {total} →
          </Link>
        </div>

        <div className="nh-editorial-grid">
          {/* Card principal */}
          {mainCard ? (
            <Link href={`/artigo/${mainCard.slug}`} className="nh-main-card nh-link">
              <div className="nh-main-card-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={getImg(mainCard.categories ?? [], mainCard.image_url)} alt={mainCard.title} />
                <div className="nh-main-card-img-overlay" />
              </div>
              <div className="nh-main-card-body">
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#c8960a', letterSpacing: 2, marginBottom: 12, textTransform: 'uppercase' }}>
                  {mainCard.access === 'free' ? '◉ LEITURA LIVRE' : '✦ EXCLUSIVO'} · {mainCard.categories?.[0] ?? ''}
                </p>
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 'clamp(17px,1.6vw,21px)', color: 'var(--cream)', lineHeight: 1.35, marginBottom: 12 }}>
                  {mainCard.title}
                </h3>
                {mainCard.excerpt && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cream)', opacity: 0.65, lineHeight: 1.6, marginBottom: 20 }}>
                    {mainCard.excerpt}
                  </p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#a89880' }}>
                    {formatDatePT(mainCard.published_at).toUpperCase()} · {mainCard.read_time_minutes} min
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c8960a', letterSpacing: 2 }}>
                    Ler agora →
                  </span>
                </div>
              </div>
            </Link>
          ) : (
            <div className="nh-main-card">
              <div className="nh-main-card-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={CAT_IMAGES.alquimia} alt="" />
                <div className="nh-main-card-img-overlay" />
              </div>
              <div className="nh-main-card-body">
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#c8960a', letterSpacing: 2, marginBottom: 12, textTransform: 'uppercase' }}>◉ LEITURA LIVRE · ☽ Alquimia</p>
                <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 21, color: 'var(--cream)', lineHeight: 1.35 }}>
                  O Nigredo e a Grande Obra: Os Dois Mapas que Todo Alquimista Precisa Conhecer
                </h3>
              </div>
            </div>
          )}

          {/* 3 cards menores */}
          <div className="nh-side-cards">
            {sideCards.length > 0 ? sideCards.map((t: any, idx: number) => {
              const isLocked = t.access === 'locked'
              const isLastBlurred = isLocked && idx === 2
              return (
                <Link
                  key={t.id}
                  href={`/artigo/${t.slug}`}
                  className="nh-side-card nh-link"
                  style={isLastBlurred ? { opacity: 0.4, filter: 'blur(0.6px)', pointerEvents: 'none' } : undefined}
                >
                  <div className="nh-side-card-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={getImg(t.categories ?? [], t.image_url)} alt={t.title} />
                    <div className="nh-side-card-img-overlay" />
                  </div>
                  <div className="nh-side-card-body">
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: 2, color: isLocked ? '#b02a1e' : '#c8960a', textTransform: 'uppercase', marginBottom: 6 }}>
                      {isLocked ? '✦ EXCLUSIVO' : '◉ LIVRE'} · {t.categories?.[0] ?? ''}
                    </p>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--cream)', lineHeight: 1.4 }}>
                      {t.title}
                    </p>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: isLocked ? '#b02a1e' : '#c8960a', letterSpacing: 2, background: isLocked ? 'rgba(176,42,30,0.1)' : 'rgba(200,150,10,0.1)', padding: '2px 6px' }}>
                        {isLocked ? '✦ EXCLUSIVO' : '◉ LIVRE'}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#a89880' }}>{t.read_time_minutes} min</span>
                    </div>
                  </div>
                </Link>
              )
            }) : (
              /* Fallback cards */
              [
                { cat: '◉ LIVRE · ☽ Alquimia', title: 'Mercúrio, Enxofre e Sal: A Trindade Alquímica que Explica Tudo', locked: false, mins: 10, img: CAT_IMAGES.alquimia },
                { cat: '◉ LIVRE · ☿ Hermetismo', title: 'O Princípio do Ritmo: Por Que Tudo Oscila e Como o Iniciado Aprende a Não Ser Arrastado', locked: false, mins: 9, img: CAT_IMAGES.hermetismo },
                { cat: '✦ EXCLUSIVO · ⊕ Gnosticismo', title: 'O Evangelho de Tomé e os Ensinamentos Secretos de Jesus', locked: true, mins: 8, img: CAT_IMAGES.gnosticismo },
              ].map((c, i) => (
                <div key={i} className="nh-side-card" style={c.locked ? { opacity: 0.4, filter: 'blur(0.6px)', pointerEvents: 'none' } : undefined}>
                  <div className="nh-side-card-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.img} alt="" />
                    <div className="nh-side-card-img-overlay" />
                  </div>
                  <div className="nh-side-card-body">
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: 2, color: c.locked ? '#b02a1e' : '#c8960a', textTransform: 'uppercase', marginBottom: 6 }}>{c.cat}</p>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--cream)', lineHeight: 1.4 }}>{c.title}</p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: c.locked ? '#b02a1e' : '#c8960a', padding: '2px 6px', background: c.locked ? 'rgba(176,42,30,0.1)' : 'rgba(200,150,10,0.1)' }}>
                        {c.locked ? '✦ EXCLUSIVO' : '◉ LIVRE'}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#a89880' }}>{c.mins} min</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ═══ 5. ACERVO + TRILHAS ═══ */}
      <section className="nh-acervo-trilhas">
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 4, color: '#c8960a', textTransform: 'uppercase', marginBottom: 12 }}>✦ Incluso na assinatura</p>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px,4vw,40px)', letterSpacing: 3, color: 'var(--cream)', marginBottom: 12 }}>
            ALÉM DAS TRANSMISSÕES
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#a89880', maxWidth: 480, margin: '0 auto' }}>
            Acervo de obras e trilhas de iniciação — tudo incluso no plano Iniciado
          </p>
        </div>

        <div className="nh-at-grid">
          {/* Coluna Acervo */}
          <div className="nh-at-col">
            <div className="nh-at-col-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/acervo.png"></img>
              <div className="nh-at-col-img-overlay" />
            </div>
            <div className="nh-at-col-body">
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 3, color: '#c8960a', opacity: 0.7, marginBottom: 8, textTransform: 'uppercase' }}>Acervo · Livros PDF</p>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, letterSpacing: 2, color: 'var(--cream)', marginBottom: 16 }}>GRIMÓRIO DIGITAL</h3>
              <p style={{ fontFamily: 'var(--font-body)',  fontSize: 14, color: '#a89880', lineHeight: 1.8, marginBottom: 20 }}>
                Textos que sobreviveram séculos de supressão. Obras que moveram iniciados, alquimistas e magistas, agora reunidas em um único acervo. Leia no navegador, com progresso salvo.
              </p>
              <div style={{ borderTop: '1px solid rgba(200,150,10,0.1)', paddingTop: 20 }}>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 3, color: '#c8960a', opacity: 0.6, marginBottom: 14, textTransform: 'uppercase' }}>
                  O nosso acervo aguarda o iniciado ✦
                </p>
                {/* Três barras borradas simulando títulos */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[80, 65, 72].map((w, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, filter: 'blur(3.5px)', opacity: 0.3, userSelect: 'none', pointerEvents: 'none' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#b02a1e' }}>◉</span>
                      <div style={{ height: 11, borderRadius: 1, background: 'rgba(237,229,216,0.4)', width: `${w}%` }} />
                    </div>
                  ))}
                </div>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#a89880', marginTop: 14, letterSpacing: 1, opacity: 0.5 }}>
                  Desbloqueie o acervo completo com a assinatura →
                </p>
              </div>
            </div>
          </div>

          {/* Coluna Trilhas */}
          <div className="nh-at-col">
            <div className="nh-at-col-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/trilhas.png"></img>
              <div className="nh-at-col-img-overlay" />
            </div>
            <div className="nh-at-col-body">
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 3, color: '#c8960a', opacity: 0.7, marginBottom: 8, textTransform: 'uppercase' }}>Trilhas · Iniciação Estruturada</p>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, letterSpacing: 2, color: 'var(--cream)', marginBottom: 12 }}>CAMINHOS DO INICIADO</h3>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#a89880', lineHeight: 1.7, marginBottom: 20 }}>
                Sequências curadas de transmissões para guiar seu estudo do básico ao avançado.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {trails.length > 0 ? trails.map((trail: any, i: number) => {
                  const count = trail.trail_transmissoes?.[0]?.count ?? 0
                  const isLocked = !trail.is_free
                  const numerals = ['I','II','III','IV','V','VI','VII','VIII']
                  return (
                    <div key={trail.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        ...(isLocked ? {
                          opacity: 0.25,
                          filter: 'blur(0.8px)',
                          userSelect: 'none',
                          pointerEvents: 'none',
                        } : {}),
                      }}
                    >
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c8960a', width: 22, flexShrink: 0 }}>
                        {numerals[i] ?? String(i + 1)}
                      </span>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--cream)', marginBottom: 2, lineHeight: 1.3 }}>{trail.title}</p>
                        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#a89880' }}>{count} transmissões</p>
                      </div>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 7, letterSpacing: 2,
                        padding: '2px 7px', whiteSpace: 'nowrap',
                        color: isLocked ? '#b02a1e' : '#c8960a',
                        background: isLocked ? 'rgba(176,42,30,0.12)' : 'rgba(200,150,10,0.12)',
                      }}>
                        {isLocked ? '✦ ASSINANTE' : '◉ LIVRE'}
                      </span>
                    </div>
                  )
                }) : (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#a89880', opacity: 0.5 }}>
                    Trilhas em breve…
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, opacity: 0.45, marginBottom: 20 }}>
            Tudo isso incluso na assinatura, sem custo adicional
          </p>
          <Link href="/membros" className="nh-btn-primary">
            Assinar por R$27,90/mês →
          </Link>
        </div>
      </section>

      {/* ═══ 6. BANNER DE ASCENSÃO ═══ */}
      <section className="nh-banner">
        <div className="nh-banner-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Manly_Palmer_Hall_collection_of_alchemical_manuscripts%2C_1500-1825_%281600%29_%2814577434199%29.jpg/960px-Manly_Palmer_Hall_collection_of_alchemical_manuscripts%2C_1500-1825_%281600%29_%2814577434199%29.jpg"
            alt=""
          />
        </div>
        <div className="nh-banner-overlay" />
        <div className="nh-banner-content">
          <div>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 4, color: '#c8960a', marginBottom: 10, textTransform: 'uppercase' }}>
              ✦ Portal Oculto · Est. MMXXVI
            </p>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px,4vw,44px)', letterSpacing: 3, color: 'var(--cream)', marginBottom: 10 }}>
              ASCENDA AO PORTAL
            </h2>
            <p style={{ fontFamily: 'var(--font-body)', fontStyle: 'italic', fontSize: 13, color: '#a89880', maxWidth: 400 }}>
              O conhecimento que transforma não está na superfície — está esperando por quem ousa descer mais fundo.
            </p>
          </div>
          <Link href="/membros" className="nh-btn-primary" style={{ whiteSpace: 'nowrap' }}>
            Assinar agora →
          </Link>
        </div>
      </section>

      {/* ═══ 7. PRICING ═══ */}
      <section className="nh-pricing">
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 4, color: '#c8960a', textTransform: 'uppercase', marginBottom: 12 }}>✦ Ascenda</p>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(36px,5vw,46px)', letterSpacing: 3, color: 'var(--cream)', marginBottom: 12 }}>
            ESCOLHA SEU CAMINHO
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontStyle: 'italic', fontSize: 15, color: '#a89880' }}>
            Dois níveis de acesso, do iniciado ao adepto.
          </p>
        </div>

        <div className="nh-pricing-grid">
          {/* Plano Iniciado */}
          <div className="nh-plan">
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 4, color: '#a89880', textTransform: 'uppercase', marginBottom: 16 }}>INICIADO</p>
            <div style={{ marginBottom: 24 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 36, color: 'var(--cream)' }}>R$19,99</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#a89880' }}>/mês</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
              {[
                'Transmissões exclusivas',
                'Quiz de Hermes + XP',
                '4 livros mensais',
                'Trilhas de iniciação',
                'Grimório digital',
                { text: 'Acervo completo', off: true },
              ].map((f, i) => {
                const off = typeof f === 'object' && f.off
                const text = typeof f === 'string' ? f : f.text
                return (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: off ? '#a89880' : '#b02a1e', marginTop: 2 }}>{off ? '○' : '◉'}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: off ? '#a89880' : 'var(--cream)', textDecoration: off ? 'line-through' : 'none', opacity: off ? 0.5 : 1 }}>{text}</span>
                  </div>
                )
              })}
            </div>
            <Link href="/membros" style={{ display: 'block', width: '100%', padding: '14px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', background: 'transparent', border: '1px solid rgba(237,229,216,0.15)', color: 'var(--cream)', textDecoration: 'none' }}>
              Iniciar →
            </Link>
          </div>

          {/* Plano Adepto */}
          <div className="nh-plan nh-plan-featured">
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, background: '#c8960a', padding: '5px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 2, color: '#fff', textTransform: 'uppercase' }}>
              ✦ Recomendado
            </div>
            <div style={{ paddingTop: 28 }}>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 4, color: '#c8960a', textTransform: 'uppercase', marginBottom: 16 }}>ADEPTO</p>
              <div style={{ marginBottom: 24 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 36, color: 'var(--cream)' }}>R$27,90</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#a89880' }}>/mês</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
                {[
                  'Tudo do Iniciado',
                  'Acervo completo de livros PDF',
                  'Progresso de leitura salvo',
                  'Suporte prioritário',
                  'Ranking & badges',
                  'Recursos futuros',
                ].map((f, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#c8960a', marginTop: 2 }}>◉</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--cream)' }}>{f}</span>
                  </div>
                ))}
              </div>
              <Link href="/membros?upgrade=adepto" style={{ display: 'block', width: '100%', padding: '14px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', background: '#c8960a', border: 'none', color: '#fff', textDecoration: 'none', transition: 'background .2s' }}
                onMouseEnter={undefined}
              >
                Ascender →
              </Link>
            </div>
          </div>
        </div>

        <p style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 12, opacity: 0.2, marginTop: 24 }}>
          Cancele a qualquer momento · Pagamento via cartão ou Pix
        </p>
      </section>

      <HermesBot message="Bem-vindo ao QHIETHUS. Explore as transmissões ou navegue pelas categorias para iniciar sua jornada." />
    </>
  )
}
