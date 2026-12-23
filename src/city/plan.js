// Рисунок плана. Одна и та же функция рисует экран и файл для скачивания.
import { mid, pairs, shades } from './make.js'
import { PLACES, rng } from './options.js'

const FALLBACK = ['#8f5e48', '#9a6a4f', '#865640', '#a07258', '#7d5a46']
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
export const path = (f, close = true) => { let s = 'M'; for (let i = 0; i + 1 < f.length; i += 2) s += (i ? 'L' : '') + f[i] + ' ' + f[i + 1]; return s + (close ? 'Z' : '') }
const LAND = { plain: '#b9b78c', hills: '#bdb487', rocky: '#b3ab93' }
const text = (x, y, t, size, extra = '', fill = '#2e2318') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" stroke="#efe4c6" stroke-width="${(size / 5).toFixed(1)}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" ${extra}>${esc(t)}</text>`

export function roofs(city, STYLES) {
  const o = city.options
  return o.roofColor ? shades(o.roofColor) : STYLES?.[o.culture]?.roof ?? FALLBACK
}
export const buildingFill = (city, pal, i) => {
  const site = city.scene.sites.find((q) => q.b === i)
  if (site?.kind === 'whitecitadel') return ['#efebdf', '#8d8676', 2]
  if (site) return ['#7b3b33', '#f0d79a', 1.8]
  return [pal[(i * 7) % pal.length], '#2e211a', 0.9]
}

/** Деревья и камни вокруг города: одни и те же при каждом рисовании. */
function wilds(city) {
  const { w: W, h: H, scene: S } = city, G = 10, gw = Math.ceil(W / G), gh = Math.ceil(H / G), busy = new Uint8Array(gw * gh)
  const dot = (x, y, r) => { const n = Math.ceil(r / G); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = Math.floor(x / G) + i, b = Math.floor(y / G) + j; if (a >= 0 && b >= 0 && a < gw && b < gh) busy[b * gw + a] = 1 } }
  const run = (f, r) => { for (let i = 2; i + 1 < f.length; i += 2) { const dx = f[i] - f[i - 2], dy = f[i + 1] - f[i - 1], n = Math.ceil(Math.hypot(dx, dy) / G); for (let k = 0; k <= n; k++) dot(f[i - 2] + (dx * k) / n, f[i - 1] + (dy * k) / n, r) } }
  const fill = (f) => { const r = pairs(f), ys = r.map((p) => p[1]); for (let y = Math.max(0, Math.min(...ys)); y <= Math.min(H, Math.max(...ys)); y += G) { const xs = []; r.forEach(([a, b], i) => { const [u, v] = r[(i + 1) % r.length]; if (b > y !== v > y) xs.push(((u - a) * (y - b)) / (v - b) + a) }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, xs[i]); x <= Math.min(W, xs[i + 1]); x += G) dot(x, y, 0) } }
  city.buildings.forEach((b) => { const [x, y] = mid(pairs(b.slice(2))); dot(x, y, 16) })
  for (const f of [...S.sites.map((q) => q.r), ...S.dist, ...S.water, ...S.fields, ...S.greens, ...S.squares, ...(S.outline ? [S.outline] : [])]) fill(f)
  for (const q of [...S.roads, ...S.rivers, ...S.planks]) run(q.r, q.w / 2 + 6)
  S.walls.forEach((q) => run(q.r, 26))
  const r = rng('trees' + city.options.seed), trees = [], rocks = [], big = Math.max(3.4, 5 * S.s ** 0.5)
  for (let i = 0; i < 9000; i++) {
    const x = r() * W, y = r() * H
    if (busy[Math.floor(y / G) * gw + Math.floor(x / G)]) continue
    const edge = 1 - Math.min(x, y, W - x, H - y) / (Math.min(W, H) * 0.5)
    if (r() < S.forest * (0.08 + edge * 0.85)) trees.push([x, y, big + r() * big])
    else if ((S.rocky || S.hills) && r() < (S.rocky ? 0.1 : 0.04)) rocks.push([x, y, big + r() * big * 1.4])
  }
  return { trees, rocks }
}

/** Белая цитадель сверху: ярусы, ряды домов на террасах, лестница и дворец. */
function citadel(site) {
  const kx = site.x, ky = site.y, kr = site.L / 2, turn = Math.atan2(site.fy, site.fx)
  const p = (r, a) => `${(kx + Math.cos(a) * r).toFixed(1)} ${(ky + Math.sin(a) * r).toFixed(1)}`, T = [1, 0.84, 0.69, 0.55, 0.42, 0.31], N = [14, 12, 10, 8, 8, 6]
  let s = ''
  T.forEach((t, i) => {
    s += `<circle cx="${kx}" cy="${ky}" r="${(kr * t).toFixed(1)}" fill="${i % 2 ? '#f3f0e6' : '#e4dfd0'}" stroke="#8d8676" stroke-width="1.6"/>`
    if (i < T.length - 1) for (let a = 0.24; a < 6.04; a += 0.1 / t) { const b = a + 0.075 / t, r0 = kr * (T[i + 1] + 0.02), r1 = r0 + kr * 0.055; s += `<path d="M${p(r0, turn + a)}L${p(r1, turn + a)}L${p(r1, turn + b)}L${p(r0, turn + b)}Z" fill="#5f7389" stroke="#37465a" stroke-width="0.6"/>` }
    for (let j = 0; j < N[i]; j++) { const [x, y] = p(kr * t, turn + ((j + 0.5) / N[i]) * 6.283).split(' '); s += `<circle cx="${x}" cy="${y}" r="${(kr * 0.032).toFixed(1)}" fill="#50647c" stroke="#2f3c4e" stroke-width="0.7"/>` }
  })
  s += `<path d="M${p(kr * 0.3, turn - 0.35)}L${p(kr * 1.08, turn - 0.1)}L${p(kr * 1.08, turn + 0.1)}L${p(kr * 0.3, turn + 0.35)}Z" fill="#faf8f1" stroke="#8d8676" stroke-width="1.2"/>`
  const oct = (r, fill) => `<path d="M${Array.from({ length: 8 }, (_, i) => p(r, ((i + 0.5) * Math.PI) / 4)).join('L')}Z" fill="${fill}" stroke="#37465a" stroke-width="1.2"/>`
  return s + oct(kr * 0.2, '#5f7389') + oct(kr * 0.12, '#74889d') + oct(kr * 0.05, '#cfae5a')
}

export function drawPlan(city, { STYLES, labels = true, frame = false } = {}) {
  const { w: W, h: H, scene: S } = city, pal = roofs(city, STYLES), { trees, rocks } = wilds(city), sea = '#3f6f86'
  const line = (q, color, add = 0, extra = '') => `<path d="${path(q.r, false)}" fill="none" stroke="${color}" stroke-width="${(q.w + add).toFixed(1)}" stroke-linejoin="round" ${extra || 'stroke-linecap="round"'}/>`
  const tower = Math.max(5, S.tower * S.s)
  const wallColor = S.style === 'fjord' ? '#4c3826' : '#3b342d', small = Math.max(15, Math.min(26, 12 + S.s * 3))
  const names = !labels ? '' : `<g class="names" pointer-events="none">${city.districts.map((q) => q.name && text(q.x, q.y, q.name.toUpperCase(), (small * 1.15).toFixed(1), 'letter-spacing="3" font-weight="bold" opacity="0.78"')).join('')}${S.sites.map((q) => q.name && text(q.x, (q.y - Math.max(q.L, q.W) / 2 - 5).toFixed(1), q.name, small.toFixed(1), 'font-style="italic"')).join('')}
${text(W / 2, 66, city.name, 56, 'font-weight="bold" letter-spacing="6"', '#2a1d12')}</g>
<g transform="translate(${W - 86} ${H - 92})" pointer-events="none"><circle r="44" fill="#efe4c6" opacity="0.6"/><path d="M0 -40L9 0L0 40L-9 0Z" fill="#3a2a1c"/><path d="M0 -40L9 0L-9 0Z" fill="#a8323a"/><path d="M-40 0L0 7L40 0L0 -7Z" fill="#3a2a1c" opacity="0.6"/></g>
<g transform="translate(60 ${H - 46})" pointer-events="none"><path d="M0 -8V0H${(100 * S.s).toFixed(1)}V-8" fill="none" stroke="#2a1d12" stroke-width="3"/>${text((50 * S.s).toFixed(1), -10, '100 м', 20)}</g>`
  return `<defs>${[0, 45, 90, 135].map((a) => `<pattern id="furrow${a}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><rect width="7" height="7" fill="#b9b06e"/><path d="M0 0V7" stroke="#9e9558" stroke-width="2.2"/></pattern>`).join('')}<clipPath id="leaf"><rect width="${W}" height="${H}"/></clipPath></defs>
<g clip-path="url(#leaf)"><rect class="ground" width="${W}" height="${H}" fill="${LAND[city.options.land]}"/>
${S.water.map((r) => `<path d="${path(r)}" fill="${sea}" stroke="#9fc2cc" stroke-width="5"/><path d="${path(r)}" fill="none" stroke="#2c5367" stroke-width="16" stroke-opacity="0.25" stroke-dasharray="2 14"/>`).join('')}
${S.fields.map((r, i) => `<path d="${path(r)}" fill="url(#furrow${[0, 45, 90, 135][i % 4]})" stroke="#8a8150" stroke-width="1.2"/>`).join('')}
${S.greens.map((r) => `<path d="${path(r)}" fill="#7f9156" stroke="#5c6b3c" stroke-width="1"/>`).join('')}
${rocks.map(([x, y, r]) => `<path d="M${(x - r).toFixed(1)} ${(y + r * 0.5).toFixed(1)}L${x.toFixed(1)} ${(y - r * 0.7).toFixed(1)}L${(x + r).toFixed(1)} ${(y + r * 0.5).toFixed(1)}Z" fill="#8f877a" stroke="#5a544c"/>`).join('')}
${S.rivers.map((q) => line(q, '#9fc2cc', 6)).join('')}
${S.outline && S.walls.length ? `<path d="${path(S.outline)}" fill="#cfc29a"/>` : ''}
${S.roads.map((q) => line(q, '#8a7a58', 3)).join('')}${S.dist.map((r) => `<path d="${path(r)}" fill="#d6c9a2" fill-opacity="0.5"/>`).join('')}${S.roads.map((q) => line(q, '#ddd2b0')).join('')}
${S.squares.map((r) => `<path d="${path(r)}" fill="#e6dcbc" stroke="#a8966c" stroke-width="1.4"/>`).join('')}
${S.rivers.map((q) => line(q, sea)).join('')}
${S.planks.map((q) => line(q, '#6b4f33', 0, 'stroke-linecap="butt"')).join('')}
${S.bridges.map((q) => line(q, '#4a4038', 3, 'stroke-linecap="butt"') + line(q, '#b8ad94', 0, 'stroke-linecap="butt"')).join('')}
<g class="houses">${city.buildings.map((b, i) => { const [f, st, sw] = buildingFill(city, pal, i); return `<path data-b="${i}" d="${path(b.slice(2))}" fill="${f}" stroke="${st}" stroke-width="${sw}"/>` }).join('')}</g>
<g pointer-events="none">${S.sites.filter((q) => q.kind === 'whitecitadel').map(citadel).join('')}</g>
<g class="walls" pointer-events="none">${S.walls.map((q) => line(q, wallColor) + pairs(q.r).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${tower.toFixed(1)}" fill="${wallColor}" stroke="#1c1814"/>`).join('')).join('')}
${S.gates.length && S.walls.length ? S.gates.map((g) => `<path d="M${g.x - g.dy * g.w * 0.7} ${g.y + g.dx * g.w * 0.7}L${g.x + g.dy * g.w * 0.7} ${g.y - g.dx * g.w * 0.7}" stroke="#d8b872" stroke-width="${(S.walls[0].w * 1.25).toFixed(1)}"/>`).join('') : ''}</g>
<g pointer-events="none">${trees.map(([x, y, r]) => `<circle cx="${(x + 2).toFixed(1)}" cy="${(y + 2).toFixed(1)}" r="${r.toFixed(1)}" fill="#1f2a14" opacity="0.3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#4f6b34" stroke="#2c3d1c"/>`).join('')}</g>
${names}</g>${frame ? `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" fill="none" stroke="#2a1d12" stroke-width="5"/><rect x="15" y="15" width="${W - 30}" height="${H - 30}" fill="none" stroke="#2a1d12" stroke-width="1.5"/>` : ''}`
}
export const planFile = (city, STYLES, labels) => `<svg xmlns="http://www.w3.org/2000/svg" width="${city.w * 2}" height="${city.h * 2}" viewBox="0 0 ${city.w} ${city.h}">${drawPlan(city, { STYLES, labels, frame: true })}</svg>`
export { PLACES }
