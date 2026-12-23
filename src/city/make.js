// Настройки → город. Город хранится одним объектом: его рисует план, строит 3D и сохраняет файл.
import { layout, KINDS } from '../engine/layouts.js'
import { CULTURES, PLACES, QUARTERS, WET_QUARTERS, rng, townName } from './options.js'

export const W = 2048
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y }, 0) / 2)
export const mid = (r) => { let x = 0, y = 0; for (const p of r) (x += p[0]), (y += p[1]); return [x / r.length, y / r.length] }
export const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [u, v] = r[j]; if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) c = !c } return c }
const near = (p, ring) => Math.min(...ring.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))
export const pairs = (flat) => { const r = []; for (let i = 0; i + 1 < flat.length; i += 2) r.push([flat[i], flat[i + 1]]); return r }

const WALL_RANK = { wall: 1, high: 3, huge: 4 }

export function makeCity(input) {
  const o = { ...input }, seed = o.seed || 'город'
  const r = rng('name' + seed + o.culture)
  const name = o.name?.trim() || townName(o.culture, r)
  const village = o.houses < 60 && o.walls === 'auto' || o.houses < 30
  // ей нужен город вокруг: в маленьком поселении встаёт обычный замок
  const white = o.castle === 'white' && o.houses >= 250
  if (o.castle === 'white' && !white) o.castle = 'castle'
  // цитадель стоит в самой середине на своей площади, поэтому улицы вокруг неё — кольцами
  const keepR = white ? Math.max(38, Math.min(75, 24 + Math.sqrt(o.houses) * 1.5)) : 0
  const streets = white ? 'rings' : o.streets
  const walls = o.walls === 'none' ? 0 : o.walls === 'auto' ? Number(o.houses >= 110) : 1
  KINDS.clear()
  const marks = []
  const mark = (kind, rule) => { const n = PLACES[kind]; KINDS.set(n, kind === 'townhall' ? 'hall' : kind); marks.push([n, kind, rule]) }
  if (o.temple) mark('cathedral', 'temple')
  if (o.hall && !village) mark('townhall', 'plaza')
  if (o.castle === 'castle' && !village) mark('castle', 'citadel')
  const RULE = { shipyard: 'water', lighthouse: 'shore', warehouse: 'gate', fort: 'edge', darktower: 'edge', arena: 'edge', bank: 'center', palace: 'center' }
  if (!village) for (const k of o.extra) mark(k, RULE[k] ?? 'any')

  const quarters = [...QUARTERS].sort((a, b) => rng(seed + a)() - rng(seed + b)()).slice(0, o.houses > 700 ? 8 : o.houses > 250 ? 6 : o.houses > 90 ? 4 : 1)
  const wet = o.water !== 'none'
  const grow = {
    type: village ? 'village' : o.water === 'sea' ? 'port' : o.water === 'river' ? 'river' : o.land === 'rocky' ? 'hill' : 'cross',
    houses: o.houses, seed, form: o.form, formSeed: seed, pattern: streets, lots: o.lots, stretch: +o.stretch, axis: +o.axis, roads: +o.roads, walls, water: 20, minHouses: village ? Math.round(o.houses * 0.8) : undefined, keep: white ? keepR * 2 + 26 : undefined,
    outside: walls ? 0.14 : 0.1, layout: village ? (wet ? 'fishing' : { rings: 'round', bends: 'cluster', grid: 'street', terrace: 'terrace', shore: 'street', canal: 'street' }[streets]) : undefined
  }
  const src = layout({ slug: 'g' + seed, style: o.culture, grow, landmarks: marks, districts: quarters, gen: { citadel: Number(o.castle === 'castle' && !village), walls, temple: Number(o.temple) } })
  return toCity(src, { o: { ...o, seed, name }, name, wet, keepR, walls, quarters })
}

function toCity(J, { o, name, wet, keepR, walls: walled, quarters }) {
  const f = (id) => J.features.find((x) => x.id === id), flip = (r) => r.map(([x, y]) => [x, -y])
  const polys = (id) => (f(id)?.coordinates ?? []).map((p) => flip(p[0])), geoms = (id) => f(id)?.geometries ?? []
  const vals = f('values'), town = f('town')
  // ратуша и храм нужны планировщику для площади; если их не просили, участки остаются пустыми
  const drop = new Set((town?.sites ?? []).filter((q) => (q.kind === 'cathedral' && !o.temple) || (q.kind === 'townhall' && !o.hall)).map((q) => q.b))
  const raw = [...polys('buildings').map((r) => ({ r, special: 0 })), ...polys('prisms').map((r) => ({ r, special: 1 }))]
  const index = new Map(), all = []
  raw.forEach((b, i) => { if (!drop.has(i)) { index.set(i, all.length); all.push(b) } })
  if (keepR) all.push({ r: Array.from({ length: 16 }, (_, i) => [keepR * Math.cos((i * Math.PI) / 8), keepR * Math.sin((i * Math.PI) / 8)]), special: 1 })

  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  const take = (r) => { for (const [x, y] of r) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)) }
  all.forEach((b) => take(b.r))
  geoms('walls').forEach((g) => take(flip(g.coordinates[0])))
  const c0 = [(x0 + x1) / 2, (y0 + y1) / 2], rad = Math.max(x1 - x0, y1 - y0) / 2
  for (const w of polys('water')) take(w.filter((p) => Math.hypot(p[0] - c0[0], p[1] - c0[1]) < rad * 1.45))
  const pad = Math.max(60, Math.max(x1 - x0, y1 - y0) * 0.16)
  x0 -= pad; x1 += pad; y0 -= pad; y1 += pad
  // кадр не вытягивается в полоску
  const want = Math.max((y1 - y0) / (x1 - x0), 0.62), grow = (x1 - x0) * want - (y1 - y0)
  if (grow > 0) (y0 -= grow / 2), (y1 += grow / 2)
  const wide = (y1 - y0) / 1.15 - (x1 - x0)
  if (wide > 0) (x0 -= wide / 2), (x1 += wide / 2)

  const s = W / (x1 - x0), H = Math.round((y1 - y0) * s), rd = (v) => Math.round(v * 10) / 10
  const at = ([x, y]) => [rd((x - x0) * s), rd((y - y0) * s)], P = (r) => r.map(at), fl = (r) => P(r).flat()
  const line = (g) => ({ r: fl(flip(g.coordinates)), w: rd((g.width ?? 5) * s) })
  const walls = geoms('walls').map((g) => ({ r: fl(flip(g.coordinates[0])), w: rd((g.width ?? 7) * s) }))
  const rivers = geoms('rivers').map(line), water = polys('water').map(fl)
  const dist = geoms('districts').map((g) => P(flip(g.coordinates[0]))).sort((a, b) => area(b) - area(a))
  const wets = [...water, ...rivers.map((q) => q.r)].map(pairs)
  const names = [...quarters], sea = [...WET_QUARTERS]
  const order = new Map([...dist].sort((a, b) => wets.length ? Math.min(...wets.map((w) => near(mid(a), w))) - Math.min(...wets.map((w) => near(mid(b), w))) : 0).map((q, i) => [q, i]))
  const districts = dist.map((q) => { const [x, y] = mid(q); return { name: wet && dist.length > 3 && order.get(q) === 0 ? sea[0] : names.shift() ?? 'Слобода', x: rd(x), y: rd(y) } })

  const buildings = all.map((b) => { const r = P(b.r), c = mid(r); return [dist.findIndex((q) => inside(c, q)), b.special, ...r.slice(0, near(r[0], [r.at(-1)]) < 0.2 ? -1 : undefined).flat()] })
  const landmarks = [], sites = []
  for (const q of town?.sites ?? []) {
    if (!index.has(q.b)) continue
    const b = index.get(q.b), [x, y] = at(flip([q.p])[0]), kind = q.kind === 'landmark' ? KINDS.get(q.name) ?? 'hall' : q.kind
    const n = q.name || PLACES[kind] || ''
    sites.push({ kind, name: n, b, r: fl(flip(q.r)), x, y, fx: q.front[0], fy: -q.front[1], L: rd(q.L * s), W: rd(q.W * s) })
    landmarks.push({ b, name: n })
  }
  if (keepR) {
    const b = all.length - 1, [x, y] = at([0, 0])
    sites.push({ kind: 'whitecitadel', name: PLACES.whitecitadel, b, r: buildings[b].slice(2), x, y, fx: 0, fy: 1, L: rd(keepR * 2 * s), W: rd(keepR * 2 * s) })
    landmarks.push({ b, name: PLACES.whitecitadel })
  }
  return {
    format: 'city-forge', version: 1, name, options: { ...o, name: undefined }, w: W, h: H, districts, buildings, landmarks,
    scene: {
      s: +s.toFixed(4), metric: true, style: o.culture, forest: +o.forest, ...(o.land === 'hills' ? { hills: 1 } : o.land === 'rocky' ? { rocky: 1 } : {}),
      ...(WALL_RANK[o.walls] ? { grand: WALL_RANK[o.walls] } : {}), dense: 1, scale: town?.scale ?? (o.houses < 60 ? 'village' : 'city'), lots: o.lots, pattern: town?.pattern ?? o.streets,
      tower: vals.towerRadius ?? 6, droof: districts.map(() => null), citadel: walls.length > (town?.walls ?? walled) ? walls.length - 1 : -1,
      dist: dist.map((q) => q.flat()), water, fields: polys('fields').map(fl), greens: polys('greens').map(fl), squares: keepR ? [] : polys('squares').map(fl),
      walls, roads: geoms('roads').map(line), rivers, planks: geoms('planks').map(line), bridges: geoms('bridges').map(line),
      outline: town ? fl(flip(town.outline)) : undefined,
      gates: (town?.gates ?? []).map((g) => { const [x, y] = at(flip([g.p])[0]); return { x, y, dx: g.dir[0], dy: -g.dir[1], w: rd(g.w * s), main: g.main } }),
      sites, earth: fl(flip(f('earth').coordinates[0]))
    }
  }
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
