'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { canAccess, canAccessAny, resolvePlans } from '@/lib/plans'
import type { Plan } from '@/types'

interface Props {
  name: string
  email: string
  plan: Plan
  plans?: string[]
  isSubscriber: boolean
  rankName: string
  rankSymbol: string
  bookCount?: number
}

export default function ProfileSidebar({ plan, plans, bookCount }: Props) {
  const activePlans = resolvePlans(plans ?? null, plan)
  const can = (feature: Parameters<typeof canAccess>[1]) => canAccessAny(activePlans, feature)
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  const href = (hash: string) => `/perfil${hash}`

  type Item = { label: string; icon: string; to: string; page?: boolean }
  const groups: { title: string; items: Item[] }[] = [
    { title: 'Resumo', items: [{ label: 'Visão geral', icon: '✦', to: href('#visao') }] },
    { title: 'Evolução', items: [
      { label: 'Ranks', icon: '△', to: href('#ranks') },
      { label: 'Trilhas', icon: '⟡', to: '/perfil/trilhas', page: true },
      { label: 'Insígnias', icon: '✶', to: href('#insignias') },
    ] },
    { title: 'Estudo', items: [
      { label: 'Atividade', icon: '▦', to: href('#atividade') },
      { label: 'Domínios', icon: '☿', to: href('#dominios') },
      { label: 'Histórico', icon: '⟲', to: href('#historico') },
    ] },
    { title: 'Acervo', items: [
      { label: 'Biblioteca', icon: '▤', to: '/perfil/biblioteca', page: true },
      { label: 'Grimório', icon: '❦', to: '/perfil/grimorio', page: true },
    ] },
    { title: 'Conta', items: [{ label: 'Conta', icon: '◎', to: href('#config') }] },
  ]

  const NavItem = ({ it }: { it: Item }) => {
    const active = it.page && pathname === it.to
    const cls = `sidebar-nav-link${collapsed ? ' collapsed' : ''}${active ? ' active' : ''}`
    const inner = (
      <>
        <span className="snl-icon" style={{ color: 'var(--gold)', opacity: 0.6 }}>{it.icon}</span>
        {!collapsed && it.label}
      </>
    )
    return <Link href={it.to} className={cls} title={collapsed ? it.label : undefined}>{inner}</Link>
  }

  return (
    <>
      <div className="profile-brilho" aria-hidden="true"><div /></div>

      {/* ── MOBILE: nav em barra rolável ── */}
      <div className="profile-mobile-identity">
        <nav className="profile-mobile-nav">
          <Link href={href('#visao')}><span className="pmn-icon">✦</span>Visão</Link>
          <Link href={href('#ranks')}><span className="pmn-icon">△</span>Ranks</Link>
          <Link href={href('#atividade')}><span className="pmn-icon">▦</span>Atividade</Link>
          <Link href={href('#dominios')}><span className="pmn-icon">☿</span>Domínios</Link>
          <Link href={href('#historico')}><span className="pmn-icon">⟲</span>Histórico</Link>
          <Link href="/perfil/trilhas"><span className="pmn-icon">⟡</span>Trilhas</Link>
          <Link href="/perfil/biblioteca"><span className="pmn-icon">▤</span>Biblioteca</Link>
          <Link href="/perfil/grimorio"><span className="pmn-icon">❦</span>Grimório</Link>
          <Link href={href('#config')}><span className="pmn-icon">◎</span>Conta</Link>
        </nav>
      </div>

      {/* ── DESKTOP SIDEBAR ── */}
      <aside
        className="profile-sidebar"
        style={{ width: collapsed ? 56 : 236, minWidth: collapsed ? 56 : 236, transition: 'width .24s ease, min-width .24s ease' }}
      >
        <div className="profile-identity-mobile-hide" style={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', padding: collapsed ? '0 0 12px' : '0 18px 14px' }}>
          {!collapsed && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 3, color: 'var(--faint-col)', textTransform: 'uppercase' }}>Seu perfil</span>}
          <button
            onClick={() => setCollapsed(c => !c)}
            title={collapsed ? 'Expandir' : 'Recolher'}
            style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'none', border: '1px solid var(--faint)', color: 'var(--muted)', cursor: 'pointer', lineHeight: 1, padding: 0 }}
          >{collapsed ? '»' : '«'}</button>
        </div>

        <nav className="profile-sidebar-nav profile-identity-mobile-hide" style={{ flex: '0 0 auto' }}>
          {groups.map(g => (
            <div key={g.title} style={{ marginBottom: collapsed ? 0 : 2 }}>
              {!collapsed && <p className="snl-group">{g.title}</p>}
              {g.items.map(it => <NavItem key={it.label} it={it} />)}
            </div>
          ))}
        </nav>

        {/* respiro */}
        <div style={{ height: 22 }} />

        {/* Card da Biblioteca Oculta */}
        {!collapsed && (
          <Link href="/perfil/biblioteca" className="profile-identity-mobile-hide" style={{ display: 'block', margin: '0 14px', position: 'relative', height: 134, borderRadius: 6, overflow: 'hidden', textDecoration: 'none', backgroundImage: "linear-gradient(to top, rgba(0,0,0,.92) 16%, rgba(0,0,0,.28) 56%, rgba(0,0,0,.45)), url('/assets/perfil/biblioteca.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}>
            <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '13px 15px' }}>
              <b style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 21, letterSpacing: 1, color: '#fff', lineHeight: 1 }}>Biblioteca Oculta</b>
              <span style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1, color: 'rgba(236,227,212,.82)', textTransform: 'uppercase', marginTop: 6 }}>{bookCount !== undefined && `${bookCount} obras · `}Acessar →</span>
            </span>
          </Link>
        )}

        <div style={{ flex: 1, minHeight: 14 }} />

        {/* Sair */}
        <div className="profile-identity-mobile-hide" style={{ padding: collapsed ? '0 8px' : '0 14px' }}>
          <form action="/api/auth/logout" method="POST">
            {collapsed ? (
              <button type="submit" title="Sair" style={{ background: 'none', border: '1px solid var(--faint)', color: 'var(--muted)', cursor: 'pointer', width: '100%', height: 32, display: 'grid', placeItems: 'center', fontSize: 13 }}>⏻</button>
            ) : (
              <button type="submit" className="btn-historico-cta" style={{ width: '100%' }}>Sair →</button>
            )}
          </form>
        </div>
      </aside>
    </>
  )
}
