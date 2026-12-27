'use client'

import { usePathname } from 'next/navigation'
import s from './Footer.module.css'

/* Marca-d'água do footer: aparece só na home. */
export default function FooterMarca() {
  if (usePathname() !== '/') return null
  return (
    <svg className={s.marca} viewBox="0 0 1000 88" aria-hidden="true">
      <text x="0" y="86" textLength="1000" lengthAdjust="spacing">QHIETH<tspan>US</tspan></text>
    </svg>
  )
}
