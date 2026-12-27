// Рисунок плана. Одна и та же функция рисует экран и файл для скачивания.
import { mid, pairs, shades } from './make.js'
import { OUTSIDE, PLACES, rng } from './options.js'

const FALLBACK = ['#8f5e48', '#9a6a4f', '#865640', '#a07258', '#7d5a46']
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
export const path = (f, close = true) => { let s = 'M'; for (let i = 0; i + 1 < f.length; i += 2) s += (i ? 'L' : '') + f[i] + ' ' + f[i + 1]; return s + (close ? 'Z' : '') }
const LAND = { plain: '#b9b78c', hills: '#bdb487', rocky: '#b3ab93' }
const text = (x, y, t, size, extra = '', fill = '#2e2318', halo = '#efe4c6') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" stroke="${halo}" stroke-width="${(size / 5).toFixed(1)}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" ${extra}>${esc(t)}</text>`

export function roofs(city, STYLES) {
  const o = city.options
  return o.roofColor ? shades(o.roofColor) : STYLES?.[o.culture]?.roof ?? FALLBACK
}
export const buildingFill = (city, pal, i, sites, color) => {
  const site = sites ? sites.get(i) : city.scene.sites.find((q) => q.b === i)
  if (site?.kind === 'worldtree') return ['#ded8c6', '#8d8676', 2]
  if (site?.kind === 'whitecitadel') return ['#efebdf', '#8d8676', 2]
  if (site?.kind === 'graveyard') return ['#8d9a68', '#5c5a4a', 1.4]
  if (site?.kind === 'quarry') return ['#a9a297', '#5a544c', 1.6]
  if (site && OUTSIDE[site.kind]) return [color ?? '#8a5a34', '#f0d79a', 1.2]
  if (site) return [color ?? '#7b3b33', '#f0d79a', 1.8]
  return [pal[(i * 7) % pal.length], '#2e211a', 0.9]
}

/** Деревья и камни вокруг города: одни и те же при каждом рисовании. */
const groves = (seed) => { const r = rng('grove' + seed), G = Array.from({ length: 1024 }, r), at = (i, j) => G[(((i * 57 + j * 131) % 1024) + 1024) % 1024], f = (t) => t * t * (3 - 2 * t), n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v }; return (x, y) => n(x / 210, y / 210) * 0.7 + n(x / 70, y / 70) * 0.3 }
/** Местность с карты мира: лес и горы в долях, клетка за клеткой вокруг города */
export const envAt = (S, w, h) => { const E = S.env; if (!E) return null; const n = E.n, k = E.k * S.s, cx = E.c[0], cy = E.c[1]; return (key, x, y) => { const s = E[key], u = Math.max(0, Math.min(n - 1.001, (x - cx) / k + (n - 1) / 2)), v = Math.max(0, Math.min(n - 1.001, (y - cy) / k + (n - 1) / 2)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => s.charCodeAt(q * n + p) - 48; return ((g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b) / 9 } }
function wilds(city, step) {
  const { w: W, h: H, scene: S } = city, G = 10, gw = Math.ceil(W / G), gh = Math.ceil(H / G), busy = new Uint8Array(gw * gh)
  const dot = (x, y, r) => { const n = Math.ceil(r / G); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const a = Math.floor(x / G) + i, b = Math.floor(y / G) + j; if (a >= 0 && b >= 0 && a < gw && b < gh) busy[b * gw + a] = 1 } }
  const run = (f, r) => { for (let i = 2; i + 1 < f.length; i += 2) { const dx = f[i] - f[i - 2], dy = f[i + 1] - f[i - 1], n = Math.ceil(Math.hypot(dx, dy) / G); for (let k = 0; k <= n; k++) dot(f[i - 2] + (dx * k) / n, f[i - 1] + (dy * k) / n, r) } }
  const fill = (f) => { const r = pairs(f), ys = r.map((p) => p[1]); for (let y = Math.max(0, Math.min(...ys)); y <= Math.min(H, Math.max(...ys)); y += G) { const xs = []; r.forEach(([a, b], i) => { const [u, v] = r[(i + 1) % r.length]; if (b > y !== v > y) xs.push(((u - a) * (y - b)) / (v - b) + a) }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, xs[i]); x <= Math.min(W, xs[i + 1]); x += G) dot(x, y, 0) } }
  const at = shown(city, step), full = step === null || step === undefined || step >= 8
  city.buildings.forEach((b, i) => { if (!at(city.born?.[i])) return; const [x, y] = mid(pairs(b.slice(2))); dot(x, y, 16) })
  for (const f of [...S.sites.filter((q) => at(city.born?.[q.b])).map((q) => q.r), ...(at(4) ? [...S.dist, ...S.greens.filter((_, i) => at(S.greenBorn?.[i]))] : []), ...S.water, ...(full ? S.fields : []), ...(at(2) ? S.squares : []), ...(S.outline && at(5) ? [S.outline] : [])]) fill(f)
  for (const q of [...S.roads.filter((q) => at(q.born)), ...S.rivers, ...S.planks]) run(q.r, q.w / 2 + 6)
  if (at(6)) S.walls.forEach((q) => run(q.r, 26))
  const env = envAt(S, W, H), peaks = env ? ridges(S, W, H, env, busy, G, gw, gh, rng('peaks' + city.options.seed)) : []
  const r = rng('trees' + city.options.seed), wood = groves(city.options.seed), trees = [], rocks = [], big = Math.max(3.2, 3.1 * S.s ** 0.62), cut = 0.86 - Math.min(0.6, S.forest) * 0.95
  for (let i = 0; i < (env ? 60000 : 26000) && trees.length < (env ? 9000 : 5200); i++) {
    const x = r() * W, y = r() * H, a = r(), b = r(), c = r()
    if (busy[Math.floor(y / G) * gw + Math.floor(x / G)]) continue
    const v = wood(x, y)
    if (env) { const f = env('f', x, y) + (v - 0.5) * 0.7, t = city.scene.trees ?? 1; if (peaks.length && inPeak(peaks, x, y)) continue; if (a < (f > 0.5 ? 0.92 : f > 0.38 ? 0.3 : f > 0.2 ? 0.045 : 0.006) * t) trees.push([x, y, big * (0.75 + b * 0.75), c < 0.6 ? 0 : c < 0.88 ? 1 : 2]); else if (a > 0.985 && env('m', x, y) > 0.35) rocks.push([x, y, big * (1 + b * 1.6)]); continue }
    if (S.forest > 0 && a < (v > cut ? 0.75 : v > cut - 0.09 ? 0.12 : 0.008)) trees.push([x, y, big * (0.75 + b * 0.75), c < 0.6 ? 0 : c < 0.88 ? 1 : 2])
    else if ((S.rocky || S.hills) && a > (S.rocky ? 0.975 : 0.992)) rocks.push([x, y, big * (1 + b * 1.6)])
  }
  trees.sort((a, b) => a[1] - b[1])
  return { trees, rocks, peaks }
}
const inPeak = (P, x, y) => P.some((p) => Math.abs(x - p.x) < p.a * 0.86 && y < p.y + 4 && y > p.y - p.h * (1 - Math.abs(x - p.x) / p.a) - 3)
/** Хребты там, где они стоят на карте мира: рисунком старых карт, дальние мельче */
function ridges(S, W, H, env, busy, G, gw, gh, r) {
  const P = [], free = (x, y, a, h) => { for (let j = Math.floor((y - h) / G); j <= Math.floor((y + 8) / G); j++) for (let i = Math.floor((x - a) / G); i <= Math.floor((x + a) / G); i++) if (i >= 0 && j >= 0 && i < gw && j < gh && busy[j * gw + i]) return false; return true }
  for (let i = 0; i < 5200 && P.length < 260; i++) {
    const x = r() * W, y = 90 + r() * (H - 60), m = env('m', x, y); if (r() > (m - 0.3) * 1.6) continue
    const a = 26 + 62 * m * (0.5 + r() * 0.6) * (i < 1600 ? 1 : 0.6), h = a * (1.05 + r() * 0.5)
    if (!free(x, y, a * 0.85, h * 0.8) || P.some((p) => Math.abs(p.x - x) < (p.a + a) * 0.56 && Math.abs(p.y - y) < Math.max(p.h, h) * 0.42)) continue
    P.push({ x, y, a, h, k: [r(), r(), r(), r(), r()], snow: m > 0.8 })
  }
  return P.sort((p, q) => p.y - q.y)
}
export const peak = ({ x, y, a, h, k, snow }, L, look) => {
  const f = (v) => v.toFixed(1), tx = x + (k[0] - 0.5) * a * 0.3, l = x - a * (0.42 + k[1] * 0.12), r = x + a * (0.4 + k[2] * 0.14), ly = y - h * (0.4 + k[3] * 0.14), ry = y - h * (0.42 + k[4] * 0.14), color = look === 'color'
  return `<path d="M${f(x - a)} ${f(y)}L${f(l)} ${f(ly)}L${f(tx)} ${f(y - h)}L${f(r)} ${f(ry)}L${f(x + a)} ${f(y)}Q${f(x)} ${f(y + a * 0.09)} ${f(x - a)} ${f(y)}Z" fill="${color ? '#aaa08a' : L.block}" stroke="${color ? '#4f463a' : L.rim}" stroke-width="2.2" stroke-linejoin="round"/><path d="M${f(tx)} ${f(y - h)}L${f(r)} ${f(ry)}L${f(x + a)} ${f(y)}L${f(tx + a * 0.12)} ${f(y)}L${f(tx - a * 0.05)} ${f(y - h * 0.38)}L${f(tx + a * 0.07)} ${f(y - h * 0.66)}Z" fill="#3d3429" opacity="0.42"/>` +
    (snow || k[1] > 0.45 ? `<path d="M${f(tx)} ${f(y - h)}L${f(tx - a * 0.17)} ${f(y - h * 0.74)}L${f(tx - a * 0.05)} ${f(y - h * 0.79)}L${f(tx + a * 0.05)} ${f(y - h * 0.7)}L${f(tx + a * 0.17)} ${f(y - h * 0.76)}Z" fill="#f4f1e8" opacity="0.9"/>` : '')
}

/** Исполинская ива сверху: двенадцать локонов вокруг середины, крона шире площадки. */
function crown(site) {
  const R = site.L * 0.62, blob = (r, k, d, fill) => { let s = ''; for (let i = 0; i < k; i++) { const a = (i / k) * 6.283 + d, x = site.x + Math.cos(a) * r, y = site.y + Math.sin(a) * r; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(R * 0.3).toFixed(1)}" fill="${fill}" stroke="#6f8a68" stroke-width="1"/>` } return s }
  return `<g opacity="0.93"><circle cx="${(site.x + 5).toFixed(1)}" cy="${(site.y + 7).toFixed(1)}" r="${R.toFixed(1)}" fill="#20301c" opacity="0.28"/>${blob(R * 0.76, 12, 0, '#a9bf9c')}${blob(R * 0.42, 7, 0.4, '#bccfb0')}${blob(R * 0.06, 2, 0.9, '#d3e0ca')}</g>`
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

/** Виды карты: одни и те же линии, разные краски */
export const LOOK = {
  color: { sea: '#3f7188', shoal: '#9cc3c9', river: '#3f7188', wood: ['#4c6a33', '#5d7a3a', '#6f8238'], leaf: '#8fa351', street: '#e2d6b4', rim: '#8a7a58', town: '#cfc199', block: '#d8cba4', wall: '#3b342d', square: '#eadfbe', field: ['#c2b56c', '#a9a45c', '#cfae6a', '#93a058'], garden: '#7f9752', ink: '#2a1d12', halo: '#efe4c6' },
  parchment: { land: '#e6d5ac', sea: '#c9bd98', shoal: '#a99a72', river: '#bfb088', wood: ['#b7a878', '#c2b384', '#ab9b6b'], leaf: '#d6c99b', street: '#f3e8c9', rim: '#a08a5c', town: '#dcc99c', block: '#e2d1a6', wall: '#54432c', square: '#f6edd2', field: ['#d9c795', '#cfbc88', '#dccb9c', '#cdbb86'], garden: '#cbbd88', roof: ['#a98a5c', '#b59768', '#9c7d50'], site: '#6d4426', ink: '#3b2814', halo: '#f0e3bf' },
  ink: { land: '#fbfaf5', sea: '#e3e9ea', shoal: '#5c6668', river: '#e3e9ea', wood: ['#ffffff', '#ffffff', '#ffffff'], leaf: '#ffffff', street: '#ffffff', rim: '#777', town: '#f3f1ea', block: '#f7f5ee', wall: '#111', square: '#fff', field: ['#fbfaf5', '#f5f3ea', '#fbfaf5', '#f1efe6'], garden: '#eef0e6', roof: ['#d6d3ca', '#c9c6bc', '#e0ddd4'], site: '#3a3a3a', ink: '#111', halo: '#ffffff' },
  night: { land: '#232c34', sea: '#122230', shoal: '#33505f', river: '#122230', wood: ['#1c2a26', '#203029', '#1a2622'], leaf: '#2c3d34', street: '#5b5a50', rim: '#1a1d20', town: '#343534', block: '#3b3a35', wall: '#0c0e11', square: '#6b6655', field: ['#2f372f', '#2a332c', '#333a2f', '#28302b'], garden: '#28352b', roof: ['#e0a94c', '#6b5a46', '#d08c3a', '#54493c', '#7d6343'], site: '#f0c869', ink: '#f2dfae', halo: '#161c22' }
}
LOOK.districts = { ...LOOK.color, wood: ['#9aa583', '#a3ad8b', '#929d7b'], leaf: '#b3bb9c' }
LOOK.age = { ...LOOK.districts }
export const DISTRICT_COLORS = ['#a8443a', '#3f7a8c', '#b98a34', '#6c8a45', '#7c5a8c', '#bf6d3c', '#4b6aa0', '#8a8455']
export const AGE_COLORS = ['', '', '', '#5b1f1a', '#8f3228', '#c06a3a', '', '#dba75a', '#8c9a56']

/** Что уже построено к шагу step: дороги, рынок, дома… */
export const shown = (city, step) => (b) => step === undefined || step === null || (b ?? 4) <= step
const inkRoof = (f) => { // конёк и тёмный скат: дома читаются объёмом
  const r = pairs(f); if (r.length !== 4) return null
  const l = (a, b) => Math.hypot(r[a][0] - r[b][0], r[a][1] - r[b][1]), k = l(0, 1) >= l(1, 2) ? 0 : 1, m = (a, b) => [(r[a][0] + r[b][0]) / 2, (r[a][1] + r[b][1]) / 2]
  const A = m((k + 1) % 4, (k + 2) % 4), B = m((k + 3) % 4, k), side = r[k][1] + r[(k + 1) % 4][1] > r[(k + 2) % 4][1] + r[(k + 3) % 4][1] ? [k, (k + 1) % 4] : [(k + 2) % 4, (k + 3) % 4]
  const [p, q] = side.map((i) => r[i]), near = Math.hypot(q[0] - A[0], q[1] - A[1]) < Math.hypot(q[0] - B[0], q[1] - B[1]) ? [A, B] : [B, A], c = (v) => v.map((x) => x.toFixed(1)).join(' ')
  return [`M${c(p)}L${c(q)}L${c(near[0])}L${c(near[1])}Z`, `M${c(A)}L${c(B)}`]
}

export function drawPlan(city, { STYLES, labels = true, frame = false, step = null, look = 'color', land: soil, part = null, wild = null } = {}) {
  const { w: W, h: H, scene: S } = city, L = LOOK[look] ?? LOOK.color, at = shown(city, step), ok = (i) => at(city.born?.[i]), pal = L.roof ?? roofs(city, STYLES), full = step === null || step >= 8
  // part: 'base' — всё без подписей, 'names' — только подписи; wild забирает деревья и горы, чтобы нарисовать их самому
  let { trees, rocks, peaks = [] } = part === 'names' ? { trees: [], rocks: [], peaks: [] } : wilds(city, step)
  if (wild) { wild({ trees, peaks }); trees = []; peaks = [] }
  const land = soil ? blend(soil, '#cfc7a0', 0.28) : L.land ?? LAND[city.options.land], siteAt = new Map(S.sites.map((q) => [q.b, q]))
  const line = (q, color, add = 0, extra = '') => `<path d="${path(q.r, false)}" fill="none" stroke="${color}" stroke-width="${(q.w + add).toFixed(1)}" stroke-linejoin="round" ${extra || 'stroke-linecap="round"'}/>`
  const tower = Math.max(4.5, S.tower * S.s * 0.85), wallColor = S.style === 'fjord' && !L.roof ? '#4c3826' : L.wall, small = Math.max(15, Math.min(26, 12 + S.s * 3)), walls = at(6) ? S.walls : []
  const roads = S.roads.filter((q) => at(q.born)), bridges = S.bridges.filter((q) => at(q.born ?? 2)), squares = at(2) ? S.squares : [], dist = at(4) ? S.dist : [], sites = S.sites.filter((q) => ok(q.b))
  const list = city.buildings.map((b, i) => [b, i]).filter(([, i]) => ok(i)), txt = (x, y, t, size, extra, fill = L.ink) => text(x, y, t, size, extra, fill, L.halo)
  let shade = '', ridge = ''
  for (const [b, i] of list) { const k = siteAt.get(i)?.kind; if (k === 'whitecitadel' || k === 'graveyard' || k === 'quarry') continue; const q = inkRoof(b.slice(2)); if (q) (shade += q[0]), (ridge += q[1]) }
  // подписи не налезают друг на друга: сначала кварталы и главные места, мелкие уступают
  const used = [], room = (x, y, w, h) => { const a = [x - w / 2, y - h, x + w / 2, y + h * 0.25]; if (used.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1])) return false; used.push(a); return true }
  const names = []
  if (labels && part !== 'base') {
    room(W / 2, 66, city.name.length * 40, 60)
    const mark = (q, size, extra) => { const h = Math.max(q.L, q.W) / 2, w = q.name.length * size * 0.52; for (const y of [q.y - h - 5, q.y + h + size, q.y + size * 0.3]) if (room(q.x, y, w, size)) return names.push(txt(q.x, y.toFixed(1), q.name, size.toFixed(1), extra)) }
    for (const q of sites) if (q.name && !OUTSIDE[q.kind]) mark(q, small, 'font-style="italic"')
    if (at(5)) for (const q of city.districts) { if (!q.name) continue; const size = small * 1.12, w = q.name.length * (size * 0.72 + 3); for (const dy of [0, 26, -26, 52, -52]) if (room(q.x, q.y + dy, w, size)) { names.push(txt(q.x, q.y + dy, q.name.toUpperCase(), size.toFixed(1), 'letter-spacing="3" font-weight="bold" opacity="0.8"')); break } }
    for (const q of sites) if (q.name && OUTSIDE[q.kind]) mark(q, small * 0.82, 'font-style="italic" opacity="0.85"')
  }
  const fill = (i) => (look === 'districts' ? (city.buildings[i][0] < 0 ? '#9b8f78' : DISTRICT_COLORS[city.buildings[i][0] % DISTRICT_COLORS.length]) : look === 'age' ? AGE_COLORS[city.born?.[i] ?? 4] || '#8f3228' : null)
  const lettering = labels && part !== 'base' ? `<g class="names" pointer-events="none">${names.join('')}
${txt(W / 2, 66, city.name, 56, 'font-weight="bold" letter-spacing="6"')}</g>
<g transform="translate(${W - 86} ${H - 92})" pointer-events="none"><circle r="44" fill="${L.halo}" opacity="0.6"/><path d="M0 -40L9 0L0 40L-9 0Z" fill="${L.ink}"/><path d="M0 -40L9 0L-9 0Z" fill="#a8323a"/><path d="M-40 0L0 7L40 0L0 -7Z" fill="${L.ink}" opacity="0.6"/></g>
<g transform="translate(60 ${H - 46})" pointer-events="none"><path d="M0 -8V0H${(100 * S.s).toFixed(1)}V-8" fill="none" stroke="${L.ink}" stroke-width="3"/>${txt((50 * S.s).toFixed(1), -10, '100 м', 20)}</g>` : ''
  if (part === 'names') return lettering
  return `<defs>${[0, 45, 90, 135].map((a, i) => `<pattern id="furrow${a}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><rect width="7" height="7" fill="${L.field[i]}"/><path d="M0 0V7" stroke="#3a2c10" stroke-opacity="0.2" stroke-width="2.2"/></pattern>`).join('')}<clipPath id="leaf"><rect width="${W}" height="${H}"/></clipPath></defs>
<g clip-path="url(#leaf)"><rect class="ground" width="${W}" height="${H}" fill="${land}"/>
${S.water.length > 1 ? S.water.map((r) => [34, 16, 6].map((w, k) => `<path d="${path(r)}" fill="none" stroke="${L.shoal}" stroke-width="${w}" stroke-opacity="${[0.2, 0.35, 1][k]}"/>`).join('')).join('') + S.water.map((r, i) => `<path data-water="${i}" d="${path(r)}" fill="${L.sea}"/>`).join('') : S.water.map((r, i) => `<path data-water="${i}" d="${path(r)}" fill="${L.sea}" stroke="${L.shoal}" stroke-width="5"/>${[16, 34, 58].map((w, k) => `<path d="${path(r)}" fill="none" stroke="${L.shoal}" stroke-width="${w}" stroke-opacity="${0.16 - k * 0.04}" pointer-events="none"/>`).join('')}`).join('')}
${full ? S.fields.map((r, i) => `<path data-field="${i}" d="${path(r)}" fill="url(#furrow${[0, 45, 90, 135][i % 4]})" stroke="${L.rim}" stroke-width="1.2"/>`).join('') : ''}
${rocks.map(([x, y, r]) => `<path d="M${(x - r).toFixed(1)} ${(y + r * 0.5).toFixed(1)}L${x.toFixed(1)} ${(y - r * 0.9).toFixed(1)}L${(x + r).toFixed(1)} ${(y + r * 0.5).toFixed(1)}Z" fill="${look === 'color' ? '#9a9284' : L.block}" stroke="${L.rim}"/>`).join('')}${peaks.map((p) => peak(p, L, look)).join('')}
${S.rivers.map((q) => line(q, L.shoal, 6, 'stroke-linecap="butt"')).join('')}${S.rivers.length ? S.water.map((r) => `<path d="${path(r)}" fill="${L.sea}" pointer-events="none"/>`).join('') : ''}
${S.outline && walls.length ? `<path d="${path(S.outline)}" fill="${L.town}"/>` : ''}
${at(4) ? S.greens.map((r, i) => !at(S.greenBorn?.[i]) ? '' : `<path data-green="${i}" d="${path(r)}" fill="${L.garden}" stroke="${L.rim}" stroke-opacity="0.6" stroke-width="1"/>`).join('') : ''}
${roads.map((q) => line(q, L.rim, 3)).join('')}${dist.map((r) => `<path d="${path(r)}" fill="${L.block}" fill-opacity="0.45" pointer-events="none"/>`).join('')}${roads.map((q) => line(q, L.street)).join('')}
${squares.map((r, i) => `<path data-square="${i}" d="${path(r)}" fill="${L.square}" stroke="${L.rim}" stroke-width="1.4"/>`).join('')}
${S.rivers.map((q) => line(q, L.river)).join('')}
${full ? S.planks.map((q) => line(q, '#6b4f33', 0, 'stroke-linecap="butt"')).join('') : ''}
${bridges.map((q) => line(q, '#4a4038', 3, 'stroke-linecap="butt"') + line(q, '#c3b89d', 0, 'stroke-linecap="butt"')).join('')}
<path d="${list.map(([b]) => path(b.slice(2))).join('')}" transform="translate(${(S.s * 0.9).toFixed(1)} ${(S.s * 1.2).toFixed(1)})" fill="#1c1208" opacity="0.22" pointer-events="none"/>
<g class="houses">${list.map(([b, i]) => { const [f, st, sw] = buildingFill(city, pal, i, siteAt, L.site); return `<path data-b="${i}" d="${path(b.slice(2))}" fill="${fill(i) ?? f}" stroke="${L.roof ? L.ink : st}" stroke-width="${sw}"/>` }).join('')}</g>
<path d="${shade}" fill="#160c04" opacity="0.2" pointer-events="none"/><path d="${ridge}" fill="none" stroke="#fff4d8" stroke-opacity="0.35" stroke-width="0.9" pointer-events="none"/>
<g pointer-events="none">${sites.filter((q) => q.kind === 'whitecitadel').map(citadel).join('')}${sites.filter((q) => q.kind === 'worldtree').map(crown).join('')}</g>
<g class="walls" pointer-events="none">${walls.map((q) => line(q, wallColor) + pairs(q.r).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${tower.toFixed(1)}" fill="${wallColor}" stroke="#1c1814"/>`).join('')).join('')}
${walls.length ? S.gates.map((g) => `<path d="M${g.x - g.dy * g.w * 0.7} ${g.y + g.dx * g.w * 0.7}L${g.x + g.dy * g.w * 0.7} ${g.y - g.dx * g.w * 0.7}" stroke="#d8b872" stroke-width="${(S.walls[0].w * 1.25).toFixed(1)}"/>`).join('') : ''}</g>
<g pointer-events="none"><path d="${trees.map(([x, y, r]) => `M${(x + r + r * 0.4).toFixed(1)} ${(y + r * 0.5).toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0`).join('')}" fill="#141c0c" opacity="0.24"/>${trees.map(([x, y, r, k]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${L.wood[k]}" stroke="${look === 'ink' || look === 'parchment' ? L.rim : '#2c3d1c'}" stroke-width="0.9"/>`).join('')}${look === 'ink' ? '' : `<path d="${trees.map(([x, y, r]) => { const q = r * 0.42; return `M${(x - r * 0.25 + q).toFixed(1)} ${(y - r * 0.3).toFixed(1)}a${q.toFixed(1)} ${q.toFixed(1)} 0 1 0 ${(-2 * q).toFixed(1)} 0a${q.toFixed(1)} ${q.toFixed(1)} 0 1 0 ${(2 * q).toFixed(1)} 0` }).join('')}" fill="${L.leaf}" opacity="0.55"/>`}</g>
${lettering}</g>${frame ? `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" fill="none" stroke="#2a1d12" stroke-width="5"/><rect x="15" y="15" width="${W - 30}" height="${H - 30}" fill="none" stroke="#2a1d12" stroke-width="1.5"/>` : ''}`
}
const blend = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
export const planFile = (city, STYLES, labels, look, step) => `<svg xmlns="http://www.w3.org/2000/svg" width="${city.w * 2}" height="${city.h * 2}" viewBox="0 0 ${city.w} ${city.h}">${drawPlan(city, { STYLES, labels, frame: true, look, step })}</svg>`
export { PLACES }
