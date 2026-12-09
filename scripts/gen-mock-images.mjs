/**
 * 生成演示用的 SVG 占位图（商品图 / Banner / 占位收款码）。
 * 仅用于「未配置 Sanity」时的本地预览；配置好 Sanity 后这些图不再被使用。
 *
 * 用法：npm run mock:images
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'mock')
mkdirSync(outDir, { recursive: true })

const INK = '#1f2937'
const SOFT = '#e5e7eb'
const METAL = '#9aa3b2'
const ACCENT = '#4f7cf7'

/** 每个函数返回画在 800×800 画布上的图形 */
const icons = {
  charger: () => `
    <rect x="270" y="250" width="260" height="300" rx="34" fill="${INK}"/>
    <rect x="335" y="185" width="26" height="70" rx="8" fill="${METAL}"/>
    <rect x="439" y="185" width="26" height="70" rx="8" fill="${METAL}"/>
    <path d="M410 315 l-52 92 h44 l-18 78 l62 -104 h-46 z" fill="${ACCENT}"/>
    <rect x="320" y="470" width="46" height="14" rx="7" fill="${SOFT}"/>
    <rect x="377" y="470" width="46" height="14" rx="7" fill="${SOFT}"/>
    <rect x="434" y="470" width="46" height="14" rx="7" fill="${SOFT}"/>`,

  cable: () => `
    <path d="M220 400 C 320 240, 480 560, 580 400" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/>
    <rect x="150" y="370" width="80" height="60" rx="14" fill="${INK}"/>
    <rect x="570" y="370" width="80" height="60" rx="14" fill="${INK}"/>
    <rect x="118" y="388" width="36" height="24" rx="6" fill="${METAL}"/>
    <rect x="646" y="388" width="36" height="24" rx="6" fill="${METAL}"/>`,

  powerbank: () => `
    <rect x="290" y="210" width="220" height="380" rx="40" fill="${INK}"/>
    <circle cx="400" cy="310" r="50" fill="none" stroke="${ACCENT}" stroke-width="14"/>
    <path d="M406 282 l-30 54 h24 l-10 44 l36 -60 h-24 z" fill="${ACCENT}"/>
    <g fill="${SOFT}">
      <circle cx="358" cy="520" r="9"/><circle cx="386" cy="520" r="9"/>
      <circle cx="414" cy="520" r="9"/><circle cx="442" cy="520" r="9"/>
    </g>`,

  earbuds: () => `
    <rect x="255" y="370" width="290" height="180" rx="80" fill="${INK}"/>
    <circle cx="340" cy="290" r="42" fill="${SOFT}"/>
    <rect x="318" y="310" width="44" height="70" rx="22" fill="${SOFT}"/>
    <circle cx="460" cy="290" r="42" fill="${SOFT}"/>
    <rect x="438" y="310" width="44" height="70" rx="22" fill="${SOFT}"/>
    <circle cx="400" cy="460" r="13" fill="${ACCENT}"/>`,

  stand: () => `
    <rect x="300" y="170" width="200" height="330" rx="26" fill="none" stroke="${INK}" stroke-width="18"/>
    <rect x="330" y="215" width="140" height="240" rx="14" fill="${ACCENT}" opacity="0.28"/>
    <path d="M400 500 L300 600 M400 500 L500 600" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
    <path d="M250 600 h300" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>`,

  hub: () => `
    <rect x="180" y="350" width="440" height="110" rx="28" fill="${INK}"/>
    <rect x="230" y="390" width="60" height="30" rx="8" fill="${SOFT}"/>
    <rect x="320" y="390" width="60" height="30" rx="8" fill="${SOFT}"/>
    <rect x="410" y="390" width="40" height="30" rx="8" fill="${SOFT}"/>
    <rect x="480" y="390" width="90" height="30" rx="8" fill="${ACCENT}"/>
    <path d="M400 350 v-55" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>
    <rect x="370" y="235" width="60" height="62" rx="14" fill="${INK}"/>`,

  case: () => `
    <rect x="270" y="150" width="260" height="500" rx="46" fill="${INK}"/>
    <rect x="292" y="172" width="216" height="456" rx="34" fill="#eef2f7"/>
    <circle cx="400" cy="400" r="66" fill="none" stroke="${ACCENT}" stroke-width="14"/>
    <rect x="330" y="196" width="62" height="46" rx="14" fill="#eef2f7"/>`,

  film: () => `
    <rect x="270" y="150" width="260" height="500" rx="46" fill="none" stroke="${INK}" stroke-width="18"/>
    <rect x="300" y="190" width="200" height="420" rx="30" fill="${ACCENT}" opacity="0.14"/>
    <g stroke="${ACCENT}" stroke-width="14" stroke-linecap="round" opacity="0.65">
      <path d="M315 300 L465 185"/><path d="M315 385 L490 250"/><path d="M325 470 L490 340"/>
    </g>`,

  keyboard: () => {
    const keys = []
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 10; col += 1) {
        keys.push(
          `<rect x="${182 + col * 44}" y="${305 + row * 46}" width="34" height="34" rx="8"/>`,
        )
      }
    }
    keys.push('<rect x="182" y="443" width="110" height="34" rx="8"/>')
    keys.push('<rect x="302" y="443" width="190" height="34" rx="8"/>')
    keys.push('<rect x="502" y="443" width="76" height="34" rx="8"/>')
    return `
    <rect x="150" y="275" width="500" height="230" rx="28" fill="${INK}"/>
    <g fill="${SOFT}">${keys.join('')}</g>`
  },

  mouse: () => `
    <rect x="300" y="190" width="200" height="420" rx="100" fill="${INK}"/>
    <rect x="392" y="232" width="16" height="80" rx="8" fill="${ACCENT}"/>
    <path d="M300 350 h200" stroke="${SOFT}" stroke-width="8"/>`,

  mount: () => `
    <circle cx="400" cy="320" r="120" fill="${INK}"/>
    <circle cx="400" cy="320" r="70" fill="none" stroke="${ACCENT}" stroke-width="16"/>
    <path d="M400 440 v130" stroke="${INK}" stroke-width="26" stroke-linecap="round"/>
    <rect x="300" y="570" width="200" height="38" rx="19" fill="${INK}"/>`,

  mini: () => `
    <rect x="310" y="300" width="180" height="200" rx="30" fill="${INK}"/>
    <rect x="345" y="240" width="22" height="62" rx="8" fill="${METAL}"/>
    <rect x="433" y="240" width="22" height="62" rx="8" fill="${METAL}"/>
    <path d="M408 350 l-34 60 h28 l-12 50 l40 -68 h-30 z" fill="${ACCENT}"/>`,

  station: () => `
    <rect x="170" y="320" width="460" height="170" rx="34" fill="${INK}"/>
    <g fill="${SOFT}">
      <rect x="215" y="388" width="60" height="34" rx="10"/>
      <rect x="300" y="388" width="60" height="34" rx="10"/>
      <rect x="385" y="388" width="60" height="34" rx="10"/>
    </g>
    <rect x="470" y="388" width="110" height="34" rx="10" fill="${ACCENT}"/>
    <path d="M400 320 v-55" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>`,
}

const PALETTES = [
  ['#eef4ff', '#dbe7ff'],
  ['#f5f3ff', '#e0e7ff'],
  ['#f8fafc', '#e2e8f0'],
  ['#f0fdf4', '#dcfce7'],
  ['#fff7ed', '#ffedd5'],
]

function productSvg(icon, palette) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${palette[0]}"/>
      <stop offset="1" stop-color="${palette[1]}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  ${icons[icon]()}
</svg>
`
}

const PRODUCTS = [
  ['p1', 'charger'],
  ['p1-b', 'charger'],
  ['p2', 'cable'],
  ['p3', 'powerbank'],
  ['p4', 'earbuds'],
  ['p5', 'stand'],
  ['p6', 'hub'],
  ['p7', 'case'],
  ['p8', 'film'],
  ['p9', 'keyboard'],
  ['p10', 'mouse'],
  ['p11', 'mount'],
  ['p12', 'mini'],
  ['p13', 'station'],
]

PRODUCTS.forEach(([name, icon], index) => {
  writeFileSync(
    join(outDir, `${name}.svg`),
    productSvg(icon, PALETTES[index % PALETTES.length]),
    'utf8',
  )
})

// ---------- Banner ----------
const BANNERS = [
  ['banner-1', ['#1e3a8a', '#4f7cf7'], '#dbe7ff'],
  ['banner-2', ['#312e81', '#7c4dff'], '#e0e7ff'],
  ['banner-3', ['#0f172a', '#3b63e0'], '#c7d2fe'],
]

BANNERS.forEach(([name, [from, to], bubble]) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 600" width="1400" height="600" role="img">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="1400" height="600" fill="url(#g)"/>
  <g fill="${bubble}" opacity="0.22">
    <circle cx="1080" cy="150" r="210"/>
    <circle cx="1260" cy="430" r="160"/>
    <circle cx="880" cy="520" r="90"/>
  </g>
  <g stroke="${bubble}" stroke-width="6" opacity="0.35" fill="none">
    <rect x="900" y="180" width="300" height="240" rx="36"/>
    <rect x="940" y="220" width="220" height="160" rx="24"/>
  </g>
</svg>
`
  writeFileSync(join(outDir, `${name}.svg`), svg, 'utf8')
})

// ---------- 占位收款码 ----------
const CELLS = 21
const SIZE = 400
const PAD = 40
const CELL = (SIZE - PAD * 2) / CELLS

function isFinder(row, col) {
  const inTopLeft = row < 7 && col < 7
  const inTopRight = row < 7 && col >= CELLS - 7
  const inBottomLeft = row >= CELLS - 7 && col < 7
  return inTopLeft || inTopRight || inBottomLeft
}

function finderCell(row, col, startRow, startCol) {
  const r = row - startRow
  const c = col - startCol
  if (r < 0 || r > 6 || c < 0 || c > 6) return false
  if (r === 0 || r === 6 || c === 0 || c === 6) return true
  return r >= 2 && r <= 4 && c >= 2 && c <= 4
}

const rects = []
for (let row = 0; row < CELLS; row += 1) {
  for (let col = 0; col < CELLS; col += 1) {
    let filled
    if (isFinder(row, col)) {
      const startRow = row < 7 ? 0 : CELLS - 7
      const startCol = col < 7 ? 0 : CELLS - 7
      filled = finderCell(row, col, startRow, startCol)
    } else {
      // 固定种子的伪随机，保证每次生成的图案一致
      filled = (row * 31 + col * 17 + row * col) % 7 < 3
    }
    if (filled) {
      rects.push(
        `<rect x="${(PAD + col * CELL).toFixed(2)}" y="${(PAD + row * CELL).toFixed(2)}" width="${CELL.toFixed(2)}" height="${CELL.toFixed(2)}"/>`,
      )
    }
  }
}

const qrSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" role="img">
  <rect width="${SIZE}" height="${SIZE}" fill="#ffffff"/>
  <g fill="#111827">${rects.join('')}</g>
</svg>
`
writeFileSync(join(outDir, 'payment-qr.svg'), qrSvg, 'utf8')

console.log(`已生成 ${PRODUCTS.length} 张商品图、${BANNERS.length} 张 Banner、1 张占位收款码 → public/mock/`)
