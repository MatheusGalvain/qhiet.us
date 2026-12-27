import Link from 'next/link'
import { IoLogoInstagram } from 'react-icons/io5'
import FooterMarca from './FooterMarca'
import s from './Footer.module.css'

const COLUNAS = [
  {
    titulo: 'Explorar',
    links: [
      { href: '/transmissoes', label: 'Transmissões' },
      { href: '/categorias', label: 'Categorias' },
      { href: '/ranking', label: 'Ranking' },
      { href: '/perfil', label: 'Perfil' },
    ],
  },
  {
    titulo: 'Membros',
    links: [
      { href: '/membros', label: 'Planos' },
      { href: '/login', label: 'Entrar' },
      { href: '/login?tab=register', label: 'Criar conta' },
    ],
  },
  {
    titulo: 'Ajuda',
    classe: s.ajuda,
    links: [
      { href: '/politica-de-privacidade', label: 'Privacidade' },
      { href: '/politica-de-assinatura', label: 'Assinatura' },
      { href: '/termos-de-uso', label: 'Termos de uso' },
      { href: '/fale-conosco', label: 'Fale conosco' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.colunas}>
        <div className={s.marcaColuna}>
          <Link href="/" className={s.logo} aria-label="QHIETHUS, página inicial">
            QHIETH<span>US</span>
          </Link>
          <p className={s.frase}>
            Hermetismo, gnose, alquimia e kabbalah, para os que buscam além do véu das aparências.
          </p>
        </div>

        {COLUNAS.map(({ titulo, classe, links }) => (
          <nav key={titulo} className={classe} aria-label={titulo}>
            <h2 className={s.titulo}>{titulo}</h2>
            <ul className={s.lista}>
              {links.map(({ href, label }) => (
                <li key={href}><Link href={href}>{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <FooterMarca />

      <div className={s.base}>
        <p>© QHIETHUS MMXXVI</p>
        <a href="https://www.instagram.com/qhiethus/" target="_blank" rel="noopener noreferrer" className={s.social}>
          <IoLogoInstagram aria-hidden="true" />
          Instagram
        </a>
      </div>
    </footer>
  )
}
