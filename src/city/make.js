// Настройки → город. Город хранится одним объектом: его рисует план, строит 3D и сохраняет файл.
import { planCity, cuts, inside } from './planner.js'
import { CASTLE_KINDS, CULTURES, OUTSIDE_ONE, PLACES, QUARTERS, WET_QUARTERS, rng, townName } from './options.js'

export { inside }
export const W = 2048
const { PI, cos, sin, hypot, atan2, max, min, round } = Math
export const mid = (r) => { let x = 0, y = 0; for (const p of r) (x += p[0]), (y += p[1]); return [x / r.length, y / r.length] }
export const pairs = (flat) => { const r = []; for (let i = 0; i + 1 < flat.length; i += 2) r.push([flat[i], flat[i + 1]]); return r }
const WALL_RANK = { wall: 1, high: 3, huge: 4 }

export function makeCity(input) {
  const o = { ...input, seed: input.seed || 'город', outside: input.outside ?? [] }
  o.name = o.name?.trim() || townName(o.culture, rng('name' + o.seed + o.culture))
  // цитадели нужен город вокруг: в маленьком поселении встаёт обычный замок
  if (o.castle === 'white' && o.houses < 250) o.castle = 'castle'
  return toCity(planCity(o), o)
}

/** Кварталы: старый город вокруг рынка и доли между дорогами. Имя даёт то, что рядом. */
function quarters(C, o) {
  const N = o.houses, [cx, cy] = C.c0, reachOf = (a) => { const d = [cos(a) * 1e4 + cx, sin(a) * 1e4 + cy]; let t = 1; C.ring.forEach((p, i) => { const k = cuts([cx, cy], d, p, C.ring[(i + 1) % C.ring.length]); if (k !== null) t = min(t, k) }); return t * 1e4 }
  const arc = (a, b, k) => { const n = max(2, Math.ceil((b - a) / 0.16)); return Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n, d = reachOf(t) * k; return [cx + cos(t) * d, cy + sin(t) * d] }) }
  if (o.quarters?.length) {
    // названия кварталов заданы: каждый остаётся на своей стороне города
    const Q = o.quarters.map((q, i) => ({ ...q, i })), c = Q.length > 2 || Q.length === 1 ? Q.reduce((b, q) => (q.d < b.d ? q : b)) : null, rest = Q.filter((q) => q !== c).sort((a, b) => a.d - b.d), out = new Array(Q.length), full = 2 * PI
    if (c) out[c.i] = { name: c.name, ring: arc(0, full - 0.16, rest.length ? 0.42 : 0.97), why: '', core: 1 }
    const half = rest.length > 8 ? Math.floor(rest.length * 0.4) : 0
    for (const [list, k0, k1] of half ? [[rest.slice(0, half), 0.425, 0.68], [rest.slice(half), 0.685, 0.975]] : [[rest, c ? 0.425 : 0.02, 0.975]]) {
      const n = list.length, s = list.map((q) => ({ q, a: (q.a + 4 * PI) % full })).sort((a, b) => a.a - b.a); if (!n) continue
      const base = s[0].a, at = s.map((p, i) => (p.a + base + (i * full) / n) / 2)
      s.forEach((p, i) => { const a = (at[i] + (i ? at[i - 1] : at[n - 1] - full)) / 2, b = (at[i] + (i + 1 < n ? at[i + 1] : at[0] + full)) / 2, e = n === 1 ? a + full - 0.16 : b; out[p.q.i] = { name: p.q.name, ring: [...arc(a, e, k1), ...arc(a, e, k0).reverse()], why: '' } })
    }
    return out
  }
  if (N < 90) return [{ name: N < 60 ? '' : 'Слобода', ring: arc(0, 2 * PI - 0.16, 0.97), why: '' }]
  const want = N > 700 ? 7 : N > 250 ? 5 : 3, norm = (a) => (a + 4 * PI) % (2 * PI)
  let cut = C.roads.map((s) => { const p = s.r.find((q) => hypot(q[0] - cx, q[1] - cy) > C.R * 0.6) ?? s.r.at(-1); return norm(atan2(p[1] - cy, p[0] - cx)) }).sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 0.35)
  if (!cut.length) cut = [0]
  while (cut.length < want) { let b = 0, g = 0; cut.forEach((a, i) => { const d = (cut[(i + 1) % cut.length] - a + 2 * PI) % (2 * PI) || 2 * PI; if (d > g) (g = d), (b = i) }); cut.splice(b + 1, 0, norm(cut[b] + g / 2)); cut.sort((a, b2) => a - b2) }
  const list = [{ name: 'Старый город', ring: arc(0, 2 * PI - 0.16, 0.42), why: 'Самые первые дома, вокруг рынка.' }]
  cut.forEach((a, i) => { let b = cut[(i + 1) % cut.length]; if (b <= a) b += 2 * PI; list.push({ ring: [...arc(a, b, 0.975), ...arc(a, b, 0.425).reverse()] }) })
  const near = (q, kind) => C.sites.some((s) => s.kind === kind && inside([s.x, s.y], q.ring)), used = new Set(['Старый город'])
  const give = (q, name, why) => { if (q.name || used.has(name)) return; used.add(name); q.name = name; q.why = why }
  const wetness = (q) => q.ring.filter((p) => C.wet(p) < 26).length / q.ring.length, mids = (q) => mid(q.ring)
  for (const q of list.slice(1)) if (near(q, 'castle') || near(q, 'palace')) give(q, 'Верхний город', 'Рядом с замком селится знать и те, кто ей служит.')
  if (C.river || C.shore) { const l = list.slice(1).filter((q) => !q.name).sort((a, b) => wetness(b) - wetness(a)); WET_QUARTERS.forEach((n, i) => { if (l[i] && wetness(l[i]) > 0.12) give(l[i], n, 'У воды: рыбаки, грузчики и склады.') }) }
  if (C.flow || C.slope) { const l = list.slice(1).filter((q) => !q.name).sort((a, b) => { const f = (q) => { const [x, y] = mids(q); return C.flow ? x * C.flow[0] + y * C.flow[1] : -C.rise([x, y]) }; return f(b) - f(a) }); if (l[0]) give(l[0], 'Кожевники', 'Ниже всех по течению и ветру: запах уходит из города.') }
  for (const q of list.slice(1)) { if (near(q, 'cathedral')) give(q, 'Храмовый', 'Дома вокруг храма: певчие, писцы, паломники.'); if (near(q, 'fort')) give(q, 'Казарменный', 'Здесь стоит стража.'); if (near(q, 'academy')) give(q, 'Школьный', 'Рядом академия, комнаты сдают ученикам.'); if (near(q, 'bank')) give(q, 'Монетный', 'Рядом банк, живут менялы.') }
  const main = C.gates.find((g) => g.main); if (main) { const q = list.slice(1).filter((x) => !x.name).sort((a, b) => hypot(mids(a)[0] - main.p[0], mids(a)[1] - main.p[1]) - hypot(mids(b)[0] - main.p[0], mids(b)[1] - main.p[1]))[0]; if (q) give(q, 'Торговый', 'У главных ворот: сюда сворачивают обозы.') }
  const rest = QUARTERS.filter((n) => !used.has(n)), r = rng('q' + o.seed), WHY = { 'Ремесленный': 'Мастера одного дела селятся рядом: так проще держать цену.', 'Гончарный': 'Печам нужно место подальше от рынка.', 'Кузнечный': 'Кузницы держат вместе, чтобы не спалить весь город.', 'Садовый': 'Земля здесь дешевле, поэтому при домах есть сады.', 'Нижний город': 'Дальше от рынка жить дешевле.' }
  for (const q of list) if (!q.name) give(q, rest.splice(Math.floor(r() * rest.length), 1)[0] ?? 'Слобода', ''), (q.why ||= WHY[q.name] ?? 'Живут те, кому хватило места между дорогами.')
  return list
}

function toCity(C, o) {
  const dist = quarters(C, o), wide = max(18, C.R * 0.12)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  const take = (r) => { for (const [x, y] of r) (x0 = min(x0, x)), (x1 = max(x1, x)), (y0 = min(y0, y)), (y1 = max(y1, y)) }
  C.homes.forEach((h) => take(h.r)); C.sites.forEach((s) => take(s.r)); C.fields.forEach(take); C.planks.forEach((q) => take(q.r)); if (C.wall) take(C.wall)
  // вода в стороне от города всё равно должна попасть на лист
  if (C.shore && o.hand?.shore?.gap) take([C.uv(0, C.shore.f(0) + C.R * 0.28)])
  if (C.river && o.hand?.flow?.gap) { const p = C.river.r.reduce((a, b) => (hypot(b[0], b[1]) < hypot(a[0], a[1]) ? b : a)), l = hypot(p[0], p[1]) || 1; take([[p[0] * (1 + (C.R * 0.2) / l), p[1] * (1 + (C.R * 0.2) / l)]]) }
  x0 -= wide; x1 += wide; y0 -= wide; y1 += wide
  const wish = max((y1 - y0) / (x1 - x0), 0.62), gy = (x1 - x0) * wish - (y1 - y0)
  if (gy > 0) (y0 -= gy / 2), (y1 += gy / 2)
  const gx = (y1 - y0) / 1.15 - (x1 - x0)
  if (gx > 0) (x0 -= gx / 2), (x1 += gx / 2)
  const s = W / (x1 - x0), H = round((y1 - y0) * s), rd = (v) => round(v * 10) / 10
  const at = ([x, y]) => [rd((x - x0) * s), rd((y - y0) * s)], fl = (r) => r.map(at).flat(), line = (q) => ({ r: fl(q.r), w: rd(q.w * s) })
  // дороги уходят далеко за лист: в объёме они не обрываются у края карты
  const margin = max(350, max(x1 - x0, y1 - y0) * 0.6) * 1.12, far = hypot(x1 - x0, y1 - y0)
  for (const q of C.roads) { const r = q.r, a0 = r.at(-3) ?? r[0], b = r.at(-1); let a = atan2(b[1] - a0[1], b[0] - a0[0]), p = b, i = 0; const out = atan2(b[1], b[0]); while (i++ < 200 && min(p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1]) > -margin && hypot(p[0], p[1]) < far * 2.2) { a += (out - a - 2 * PI * round((out - a) / (2 * PI))) * 0.12 + sin(i / 5) * 0.05; const n = [p[0] + cos(a) * 18, p[1] + sin(a) * 18]; if (C.wet(n) < 6) break; r.push(n); p = n } }
  const born = (q) => (q.kind === 'main' ? 1 : q.kind === 'square' ? 2 : q.born ?? (q.kind === 'lane' ? 3 : q.t < 0.42 ? 4 : 5))
  const roads = [], bridges = []
  for (const q of C.streets) {
    // над водой дорога становится мостом
    let run = [], over = null
    const flush = () => { if (run.length > 1) roads.push({ ...line({ r: run, w: q.w }), kind: q.kind, born: born(q), ...(q.why ? { why: q.why } : {}) }); run = [] }
    q.r.forEach((p, i) => {
      if (!i) return void run.push(p)
      const a = q.r[i - 1], l = hypot(p[0] - a[0], p[1] - a[1]), n = max(1, Math.ceil(l / 1.5))
      for (let k = 1; k <= n; k++) {
        const t = k / n, m = [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t], d = C.wet(m)
        if (over === null && d < 1.6) { over = run.at(-1); if (hypot(over[0] - m[0], over[1] - m[1]) > 3) { const k0 = max(0, (k - 2) / n); over = [a[0] + (p[0] - a[0]) * k0, a[1] + (p[1] - a[1]) * k0]; run.push(over) } flush() }
        else if (over !== null && d >= 1.6) { bridges.push({ ...line({ r: [over, m], w: max(4, q.w) }), born: q.kind === 'main' ? 2 : born(q) }); over = null; run.push(m) }
      }
      if (over === null) run.push(p)
    })
    flush()
  }
  const dists = dist.map((q) => q.ring), buildings = [], birth = [], sites = [], landmarks = [], plots = {}
  const own = o.quarters?.length ? (c) => { const i = dist.findIndex((q) => !q.core && inside(c, q.ring)); return i >= 0 ? i : dist.findIndex((q) => q.core && inside(c, q.ring)) } : null
  const put = (r, special, b) => { const c = mid(r); if (own) { buildings.push([own(c), special, ...fl(r)]); birth.push(b); return } buildings.push([dists.findIndex((q, i) => i && inside(c, q)) >= 0 ? dists.findIndex((q, i) => i && inside(c, q)) : inside(c, dists[0]) ? 0 : -1, special, ...fl(r)]); birth.push(b) }
  for (const h of C.homes) put(h.r, 0, h.born)
  for (const q of C.sites) {
    const kind = q.kind === 'castle' && CASTLE_KINDS.includes(o.castle) ? o.castle : q.kind, name = PLACES[kind] ?? OUTSIDE_ONE[kind], [x, y] = at([q.x, q.y])
    const P = q.plot
    put(q.r, P ? P.special : 1, q.born)
    const b = buildings.length - 1, fx = -sin(q.a), fy = cos(q.a)
    if (P) { plots[P.id] = b; if (P.name) landmarks.push({ b, name: P.name }); if (P.site) sites.push({ kind: P.site, ...(P.name ? { name: P.name } : {}), b, r: fl(q.r), x, y, fx: +fx.toFixed(4), fy: +fy.toFixed(4), L: rd(q.L * s), W: rd(q.W * s) }); continue }
    sites.push({ kind, name, b, r: fl(q.r), x, y, fx: +fx.toFixed(4), fy: +fy.toFixed(4), L: rd(q.L * s), W: rd(q.W * s), why: q.why }); landmarks.push({ b, name })
  }
  if (C.keep) {
    const k = C.keep.r, r = Array.from({ length: 16 }, (_, i) => [k * cos((i * PI) / 8), k * sin((i * PI) / 8)]), [x, y] = at([0, 0]), l = hypot(...C.M) || 1
    put(r, 1, 3)
    const b = buildings.length - 1
    sites.push({ kind: 'whitecitadel', name: PLACES.whitecitadel, b, r: fl(r), x, y, fx: 0, fy: 1, L: rd(k * 2 * s), W: rd(k * 2 * s), why: 'В самой середине: город рос вокруг неё, а не наоборот.' }); landmarks.push({ b, name: PLACES.whitecitadel })
  }
  const big = 9000, castle = C.sites.find((q) => q.kind === 'castle')
  return {
    format: 'city-forge', version: 2, name: o.name, options: { ...o, plots: undefined, quarters: undefined, name: undefined, hand: o.hand ?? undefined }, w: W, h: H, districts: dist.map((q) => { const [x, y] = at(q === dist[0] && dist.length > 1 ? C.c0 : mid(q.ring)); return { name: q.name, why: q.why, x, y } }), buildings, born: birth, floors: storeys(o, buildings, birth, sites, at(C.c0), C.R * s), ids: buildings.map((_, i) => i), landmarks, ...(o.plots ? { plots } : {}), story: C.story, notes: C.notes,
    // опоры планировки: их можно перетащить, и город вырастет заново вокруг них
    seedPlan: { x0, y0, s, R: +C.R.toFixed(1), market: at(C.M), ...(C.river ? { river: C.river.nodes.map(at) } : {}), roads: C.roads.map((q) => at(q.r.find((p) => hypot(p[0], p[1]) > C.R * 1.35) ?? q.r.at(-1))), ...(castle ? { castle: at([castle.x, castle.y]) } : {}) },
    scene: {
      s: +s.toFixed(4), metric: true, style: o.culture, forest: +o.forest, ...(o.land === 'hills' ? { hills: 1 } : o.land === 'rocky' ? { rocky: 1 } : {}),
      ...(WALL_RANK[o.walls] ? { grand: WALL_RANK[o.walls] } : {}), dense: 1, scale: o.houses < 60 ? 'village' : 'city', lots: o.lots, pattern: o.streets,
      tower: 4.5, droof: dist.map(() => null), citadel: -1,
      dist: dists.map(fl), water: C.waters.map(fl), fields: C.fields.map(fl), greens: C.greens.map((q) => fl(q.r)), greenBorn: C.greens.map((q) => C.homes.reduce((b, h) => { const d = hypot(h.r[0][0] - q.r[0][0], h.r[0][1] - q.r[0][1]); return d < b[0] ? [d, h.born] : b }, [1e9, 5])[1]), squares: C.keep && !C.market.length ? [] : [fl(C.market)],
      walls: C.wall ? [{ r: fl([...C.wall, C.wall[0]]), w: rd(6 * s) }] : [], roads, rivers: C.rivers.map(line), planks: C.planks.map(line), bridges,
      outline: C.wall ? fl(C.wall) : undefined,
      gates: C.gates.map((g) => { const [x, y] = at(g.p); return { x, y, dx: +cos(g.e - PI / 2).toFixed(4) * (cos(g.e - PI / 2 - g.a) < 0 ? -1 : 1), dy: +sin(g.e - PI / 2).toFixed(4) * (cos(g.e - PI / 2 - g.a) < 0 ? -1 : 1), w: rd(g.w * s), main: g.main } }),
      sites, earth: fl([[-big, -big], [big, -big], [big, big], [-big, big], [-big, -big]])
    }
  }
}

/** Этажи: у рынка земля дорогая и дома тянутся вверх, на окраине и в деревне хватает одного-двух. */
const LOW = new Set(['norse', 'fjord', 'thatch', 'adobe', 'redclay', 'desert', 'grove', 'paper', 'yew'])
const TALL = { worldtree: 3, skytower: 9, greatdome: 2, ziggurat: 5, pagoda: 9, kinghall: 4, starspire: 8, meadhall: 2, clockwork: 7, throneportico: 2, basaltkeep: 7, bellloggia: 8, beaconabbey: 4, compasslight: 10, sevenarches: 3, brazierchurch: 4, shieldhall: 2, timbercrown: 4, astraldome: 5, claylantern: 7, vaultclock: 5, castle: 4, ring: 5, burg: 4, rampart: 2, spire: 6, whitecitadel: 6, palace: 3, townhall: 3, cathedral: 1, academy: 3, bank: 3, fort: 2, darktower: 6, belltower: 5, lighthouse: 5, inn: 2, farm: 1, barn: 1, cowshed: 1, pigsty: 1, granary: 2, mill: 3, watermill: 2, smithy: 1, sawmill: 1, tannery: 1, mine: 1, warehouse: 2, market: 1, arena: 2, factory: 2, shipyard: 1, longhouse: 1 }
function storeys(o, list, born, sites, [cx, cy], R) {
  const r = rng('floors' + o.seed), top = o.houses < 60 ? 1.7 : o.houses < 250 ? 2.6 : o.houses < 900 ? 3.4 : 4.3, low = LOW.has(o.culture) ? 1 : 0, kind = new Map(sites.map((q) => [q.b, q.kind]))
  return list.map((b, i) => { const k = kind.get(i); if (k) return TALL[k] ?? 2; const [x, y] = mid(pairs(b.slice(2))), far = min(1, hypot(x - cx, y - cy) / R); return max(1, min(5, round(top - low - far * (top - 1.5) * 0.9 + (r() - 0.5) * 1.3 - (born[i] >= 7 ? 0.8 : 0)))) })
}

/** Тип поселения для 3D: от него зависят высота стен и людность улиц. */
export const settlementOf = (city) => {
  const o = city.options
  return o.houses < 60 ? (o.water === 'none' ? 'village' : 'fishing') : o.water === 'sea' ? 'port' : o.size === 'capital' || o.castle === 'white' ? 'capital' : city.buildings.length > 170 ? 'city' : 'town'
}
export const folkOf = (city) => city.options.folk || CULTURES[city.options.culture].folk

/** Свой облик домов поверх культуры — в том виде, в каком его читает 3D-движок. */
export function lookOf(o) {
  const c = {}
  if (o.wallMat || o.wallColor) c['стены'] = { 'материал': o.wallMat || '', 'цвета': o.wallColor ? shades(o.wallColor) : [] }
  if (o.roof || o.roofMat || o.roofColor) c['крыша'] = { 'форма': o.roof || '', 'материал': o.roofMat || '', 'цвета': o.roofColor ? shades(o.roofColor) : [] }
  return Object.keys(c).length ? { 'стиль': o.culture, ...c } : null
}
export function shades(hex) {
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255]
  return [1, 0.88, 1.1, 0.95, 1.04].map((k) => '#' + ch.map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join(''))
}
