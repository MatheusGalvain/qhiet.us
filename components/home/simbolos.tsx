/* Símbolos das categorias: ícone pequeno e gravura grande em linha.
   Usados nos cards da home que ainda não têm image_url. */

const TAU = Math.PI * 2
const n1 = (v: number) => v.toFixed(1)
const ponto = (r: number, a: number, x = 200, y = 200): [number, number] => [
  x + r * Math.sin(a),
  y - r * Math.cos(a),
]
const par = (p: [number, number]) => `${n1(p[0])} ${n1(p[1])}`
const poligono = (lados: number, r: number, giro = 0) =>
  'M' + Array.from({ length: lados }, (_, i) => par(ponto(r, giro + (TAU * i) / lados))).join('L') + 'Z'

const ICONES: Record<string, string[]> = {
  hermetismo: ['M8 11a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M7 3a5 4 0 0 0 10 0M12 15v7M9 19h6'],
  kaballah: ['M12 2l8.5 15h-17z', 'M12 22L3.5 7h17z'],
  gnose: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 3v18M3 12h18'],
  alquimia: ['M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0', 'M12 2l8.7 15H3.3z', 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
  tarot: ['M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z'],
  rosacruz: ['M12 1v22M4 9h16', 'M7.5 9a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0'],
}
const ICONE_PADRAO = ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0']

export function IconeCategoria({ slug }: { slug: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.4}>
      {(ICONES[slug] ?? ICONE_PADRAO).map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}

type Forma =
  | { t: 'c'; x: number; y: number; r: number; cheio?: 'cor' | 'fundo' }
  | { t: 'p'; d: string; cheio?: 'cor' | 'fundo' }

const c = (x: number, y: number, r: number, cheio?: 'cor' | 'fundo'): Forma => ({ t: 'c', x, y, r, cheio })
const p = (d: string, cheio?: 'cor' | 'fundo'): Forma => ({ t: 'p', d, cheio })

const SEFIROT = [[200, 68], [262, 108], [138, 108], [262, 172], [138, 172], [200, 206], [262, 240], [138, 240], [200, 272], [200, 332]]
const CAMINHOS = '01 02 12 13 15 24 25 34 35 36 45 47 56 57 58 67 68 69 78 79 89 05'.split(' ')

/* n é o número da transmissão: muda um detalhe de cada gravura */
const GRAVURAS: Record<string, (n: number) => Forma[]> = {
  hermetismo: n => {
    const serpente = (k: number) =>
      'M200 300' + [0, 1, 2, 3].map(i => {
        const y = 300 - i * 42
        const w = (i % 2 ? -1 : 1) * k * (46 - i * 5)
        return `C${200 + w} ${y - 10} ${200 + w} ${y - 32} 200 ${y - 42}`
      }).join('')
    return [
      p('M197 325V108h6V325Z'), p(serpente(1)), p(serpente(-1)), c(200, 92, 16),
      p('M197 122C160 84 108 84 74 104C100 108 112 118 122 126C138 124 170 130 197 140Z'),
      p('M203 122C240 84 292 84 326 104C300 108 288 118 278 126C262 124 230 130 203 140Z'),
      p(poligono(3 + (n % 4), 136, n)),
    ]
  },
  kaballah: n => [
    ...CAMINHOS.map(e => p(`M${SEFIROT[+e[0]].join(' ')}L${SEFIROT[+e[1]].join(' ')}`)),
    ...SEFIROT.map(([x, y], i) => c(x, y, 17, i === n % 10 ? 'cor' : 'fundo')),
  ],
  gnose: n => {
    const k = 8 + (n % 5)
    return [
      ...Array.from({ length: k }, (_, i) => { const [x, y] = ponto(62, (TAU * i) / k); return c(x, y, 62) }),
      c(200, 200, 124), c(200, 200, 30, 'cor'),
    ]
  },
  alquimia: n => [
    c(200, 200, 132), p(poligono(3, 132)), p('M153 173H247V266H153Z'), c(200, 219, 46),
    c(200, 219, 10 + (n % 14), 'cor'),
    ...[0, 1, 2].map(i => { const [x, y] = ponto(132, (TAU * i) / 3); return c(x, y, 11, 'fundo') }),
  ],
  tarot: n => [
    c(200, 200, 128), c(200, 200, 58),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (TAU * i) / 8 + n * 0.1
      return p(`M${par(ponto(24, a - 0.39))}L${par(ponto(i % 2 ? 92 : 128, a))}L${par(ponto(24, a + 0.39))}`)
    }),
    c(200, 200, 24, 'cor'),
  ],
  rosacruz: () => [
    p('M184 66H216V150H300V182H216V336H184V182H100V150H184Z'),
    ...[72, 48, 26].flatMap((r, j) =>
      Array.from({ length: 5 }, (_, i) => {
        const [x, y] = ponto(r * 0.62, (j * TAU) / 10 + (TAU * i) / 5, 200, 166)
        return c(x, y, r * 0.52, j === 2 ? 'cor' : 'fundo')
      })),
  ],
}

export function GravuraCategoria({ slug, numero, className }: { slug: string; numero: number; className?: string }) {
  const formas = (GRAVURAS[slug] ?? GRAVURAS.alquimia)(numero)
  const fundo = 'var(--card-bg, #0a0908)'
  return (
    <svg className={className} viewBox="50 50 300 300" aria-hidden="true" stroke="currentColor" strokeWidth={1.5} fill="none">
      <circle cx={200} cy={200} r={190} pathLength={1} />
      {formas.map((f, i) => {
        const fill = f.cheio === 'cor' ? 'currentColor' : f.cheio === 'fundo' ? fundo : 'none'
        return f.t === 'c'
          ? <circle key={i} cx={n1(f.x)} cy={n1(f.y)} r={n1(f.r)} pathLength={1} style={{ fill }} />
          : <path key={i} d={f.d} pathLength={1} style={{ fill }} />
      })}
    </svg>
  )
}
