// Правки города: каждая меняет сам объект города, поэтому план, 3D и файл всегда совпадают.
import { inside, mid, pairs } from './make.js'
import { OUTSIDE_ONE, PLACES } from './options.js'

/** Имена всего, что можно поставить */
export const NAMES = { ...PLACES, ...OUTSIDE_ONE }

const rd = (v) => Math.round(v * 10) / 10
export const ringOf = (city, i) => pairs(city.buildings[i].slice(2))
export const centre = (city, i) => mid(ringOf(city, i))
export const siteOf = (city, i) => city.scene.sites.find((q) => q.b === i)
const put = (city, i, ring) => { const b = city.buildings[i]; city.buildings[i] = [city.scene.dist.findIndex((d) => inside(mid(ring), pairs(d))), b[1], ...ring.flat().map(rd)] }

/** Общая правка: сдвиг, поворот и размер вокруг середины здания. */
export function transform(city, i, { dx = 0, dy = 0, turn = 0, along = 1, across = 1 }) {
  const ring = ringOf(city, i), [cx, cy] = mid(ring), c = Math.cos(turn), s = Math.sin(turn), a = angle(city, i), ca = Math.cos(a), sa = Math.sin(a)
  const f = ([x, y]) => {
    let u = (x - cx) * ca + (y - cy) * sa, v = -(x - cx) * sa + (y - cy) * ca
    u *= along; v *= across
    const X = u * ca - v * sa, Y = u * sa + v * ca
    return [cx + dx + X * c - Y * s, cy + dy + X * s + Y * c]
  }
  put(city, i, ring.map(f))
  const q = siteOf(city, i)
  if (!q) return
  q.r = pairs(q.r).map(f).flat().map(rd)
  ;[q.x, q.y] = f([q.x, q.y]).map(rd)
  ;[q.fx, q.fy] = [q.fx * c - q.fy * s, q.fx * s + q.fy * c]
  q.L = rd(q.L * along); q.W = rd(q.W * across)
}
/** Направление длинной оси: у примечательных мест — вдоль фасада, у домов — вдоль первой стены. */
export function angle(city, i) {
  const q = siteOf(city, i)
  if (q) return Math.atan2(q.fx, -q.fy)
  const [a, b] = ringOf(city, i)
  return Math.atan2(b[1] - a[1], b[0] - a[0])
}
export function sizeOf(city, i) {
  const s = city.scene.s, q = siteOf(city, i)
  if (q) return [q.L / s, q.W / s]
  const r = ringOf(city, i), a = angle(city, i), pr = (x, y) => r.map((p) => p[0] * x + p[1] * y), w = pr(Math.cos(a), Math.sin(a)), d = pr(-Math.sin(a), Math.cos(a))
  return [(Math.max(...w) - Math.min(...w)) / s, (Math.max(...d) - Math.min(...d)) / s]
}
export function add(city, x, y, { kind = '', L = 9, W = 11, turn = 0, born = 8, floors = 2, id = null }) {
  const s = city.scene.s, c = Math.cos(turn), n = Math.sin(turn), i = city.buildings.length
  const ring = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => { const a = (u * L * s) / 2, b = (v * W * s) / 2; return [x + a * c - b * n, y + a * n + b * c] })
  city.buildings.push([-1, kind ? 1 : 0, ...ring.flat().map(rd)])
  put(city, i, ring)
  city.born?.push(born); city.floors?.push(floors); city.ids?.push(id ?? Math.max(0, ...city.ids) + 1)
  if (kind) {
    city.scene.sites.push({ kind, name: NAMES[kind], b: i, r: ring.flat().map(rd), x: rd(x), y: rd(y), fx: -n, fy: c, L: rd(L * s), W: rd(W * s) })
    city.landmarks.push({ b: i, name: NAMES[kind] })
  }
  return i
}
export function copy(city, i) {
  const q = siteOf(city, i), [x, y] = centre(city, i), [L, W] = sizeOf(city, i)
  const j = add(city, x + W * city.scene.s + 8, y + 8, { kind: q?.kind ?? '', L, W, turn: angle(city, i), floors: city.floors?.[i] })
  if (q) rename(city, j, q.name)
  return j
}
export function remove(city, i) {
  city.buildings.splice(i, 1); city.born?.splice(i, 1); city.floors?.splice(i, 1); city.ids?.splice(i, 1)
  const shift = (list) => list.filter((q) => q.b !== i).map((q) => (q.b > i ? { ...q, b: q.b - 1 } : q))
  city.scene.sites = shift(city.scene.sites)
  city.landmarks = shift(city.landmarks)
}
export function rename(city, i, name) {
  for (const q of [...city.scene.sites, ...city.landmarks]) if (q.b === i) q.name = name
}
/** Обычный дом ↔ примечательное место */
export function setKind(city, i, kind) {
  const [x, y] = centre(city, i), [L, W] = sizeOf(city, i), turn = angle(city, i), born = city.born?.[i], floors = city.floors?.[i], id = city.ids?.[i]
  remove(city, i)
  return add(city, x, y, { kind, L, W, turn, born, floors, id })
}
export const clashes = (city, i) => blocked(city, ringOf(city, i), i)
const blocked = (city, A, i = -1) => {
  const [cx, cy] = mid(A), far = Math.max(...A.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) + 120
  return city.buildings.some((_, j) => { if (j === i) return false; const B = ringOf(city, j); return Math.hypot(B[0][0] - cx, B[0][1] - cy) < far && overlap(A, B) })
}
function overlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, pr = (R) => R.map((p) => p[0] * nx + p[1] * ny), u = pr(A), v = pr(B)
    if (Math.max(...u) - Math.min(...v) < 0.8 * l || Math.max(...v) - Math.min(...u) < 0.8 * l) return false
  }
  return true
}

/** Вода под точкой: река, канал, пруд или море */
export function wetAt(city, p) {
  const S = city.scene
  return S.water.some((w) => inside(p, pairs(w))) || S.rivers.some((q) => { const r = pairs(q.r); for (let i = 1; i < r.length; i++) if (foot(p, r[i - 1], r[i]).d < q.w / 2) return true; return false })
}
/** Куда встанет дом, если отпустить его здесь: у улицы он сам поворачивается фасадом и прижимается к обочине. */
export function spot(city, p, { L, W, turn = null, free = false }) {
  const s = city.scene.s, road = free ? null : nearLine(city.scene.roads, p, W * s * 0.5 + 16 * s)
  let [x, y] = p, a = turn ?? 0, snapped = false
  if (road && turn === null) {
    const q = city.scene.roads[road.k], dx = road.p[0] - x, dy = road.p[1] - y, l = Math.hypot(dx, dy)
    if (l > 0.5) { a = Math.atan2(dy, dx) - Math.PI / 2; const d = q.w / 2 + 0.8 * s + (W * s) / 2; x = road.p[0] - (dx / l) * d; y = road.p[1] - (dy / l) * d; snapped = true }
  }
  const c = Math.cos(a), n = Math.sin(a), ring = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => [x + (u * L * s * c) / 2 - (v * W * s * n) / 2, y + (u * L * s * n) / 2 + (v * W * s * c) / 2])
  const near = nearLine(city.scene.roads, [x, y], 1), why = [...ring, [x, y]].some((q) => wetAt(city, q)) ? 'Здесь вода' : blocked(city, ring) ? 'Здесь уже стоит дом' : near ? 'Здесь дорога' : ''
  return { x, y, turn: a, ring, ok: !why, why, snapped }
}

// ---- дороги, вода и участки ----
export const ROADS = { path: ['Тропа', 2.6], street: ['Улица', 5], high: ['Тракт', 8], river: ['Река', 16], canal: ['Канал', 7] }
/** Дорога через воду сама становится мостом. */
export function addRoad(city, pts, type = 'street') {
  if (pts.length < 2) return
  const S = city.scene, w = rd(ROADS[type][1] * S.s), push = (list, r) => r.length > 1 && list.push({ r: r.flat().map(rd), w, kind: 'hand', born: 5 })
  if (type === 'river' || type === 'canal') return void push(S.rivers, pts)
  let run = [pts[0]], from = null
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (1.5 * S.s)))
    for (let k = 1; k <= n; k++) {
      const m = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], wet = wetAt(city, m)
      if (wet && !from) { from = [a[0] + ((b[0] - a[0]) * Math.max(0, k - 2)) / n, a[1] + ((b[1] - a[1]) * Math.max(0, k - 2)) / n]; run.push(from); push(S.roads, run) } else if (!wet && from) { push(S.bridges, [from, m]); from = null; run = [m] }
    }
    if (!from) run.push(b)
  }
  if (!from) push(S.roads, run)
}
export const AREAS = { fields: 'Поле', greens: 'Сад', squares: 'Площадь', water: 'Пруд' }
export function addArea(city, kind, pts) { if (pts.length > 2) { city.scene[kind].push(pts.flat().map(rd)); if (kind === 'greens') city.scene.greenBorn?.push(8) } }
export function dropArea(city, kind, i) { city.scene[kind].splice(i, 1); if (kind === 'greens') city.scene.greenBorn?.splice(i, 1) }
/** Граница кварталов тянется мягко: соседние кварталы идут следом, щелей не остаётся. */
export function pullDistricts(city, p, d, reach) {
  city.scene.dist = city.scene.dist.map((r) => pairs(r).map(([x, y]) => { const k = Math.max(0, 1 - (Math.hypot(x - p[0], y - p[1]) / reach) ** 2) ** 2; return [rd(x + d[0] * k), rd(y + d[1] * k)] }).flat())
}
/** После перекройки каждый дом узнаёт свой квартал. */
export function settleDistricts(city) { const D = city.scene.dist.map(pairs); city.buildings.forEach((b, i) => { const c = centre(city, i); let k = D.findIndex((d, j) => j && inside(c, d)); if (k < 0) k = D[0] && inside(c, D[0]) ? 0 : -1; b[0] = k }) }
/** Город таким, каким он был к шагу step: лишнее убрано, номера зданий пересчитаны. */
export function cityAt(city, step) {
  if (step === null || step >= 8) return city
  const c = structuredClone(city), S = c.scene, at = (b) => (b ?? 4) <= step, map = new Map(), keep = []
  c.buildings.forEach((b, i) => { if (at(c.born?.[i])) { map.set(i, keep.length); keep.push(i) } })
  for (const k of ['buildings', 'born', 'floors', 'ids']) if (c[k]) c[k] = keep.map((i) => c[k][i])
  const re = (l) => l.filter((q) => map.has(q.b)).map((q) => ({ ...q, b: map.get(q.b) }))
  S.sites = re(S.sites); c.landmarks = re(c.landmarks); S.roads = S.roads.filter((q) => at(q.born)); S.bridges = S.bridges.filter((q) => at(q.born ?? 2)); S.fields = []; S.planks = []
  if (S.greenBorn) S.greens = S.greens.filter((_, i) => at(S.greenBorn[i]))
  if (step < 6) (S.walls = []), (S.gates = []), delete S.outline
  if (step < 4) (S.greens = []), (S.dist = []), (S.droof = [])
  if (step < 2) S.squares = []
  return c
}

// ---- стены ----
export function nearLine(list, p, gap = 14) {
  let best = null
  list.forEach((q, k) => { const r = pairs(q.r); for (let i = 1; i < r.length; i++) { const h = foot(p, r[i - 1], r[i]); if (h.d < Math.max(gap, q.w / 2) && (!best || h.d < best.d)) best = { k, i: i - 1, ...h } } })
  return best
}
function foot(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), q = [a[0] + dx * t, a[1] + dy * t]; return { d: Math.hypot(q[0] - p[0], q[1] - p[1]), t, p: q } }

/** Узлы внешней стены без повтора первого. */
export const wallNodes = (city) => { const r = pairs(city.scene.walls[0]?.r ?? []); return r.length > 1 && Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.5 ? r.slice(0, -1) : r }
export function setWall(city, nodes) {
  const S = city.scene, old = wallNodes(city)
  // ворота едут вместе со своим отрезком стены
  const hold = S.gates.map((g) => { let b = null; old.forEach((a, i) => { const h = foot([g.x, g.y], a, old[(i + 1) % old.length]); if (!b || h.d < b.d) b = { ...h, i } }); return b })
  if (S.walls[0]) S.walls[0].r = [...nodes, nodes[0]].flat().map(rd)
  else S.walls.push({ r: [...nodes, nodes[0]].flat().map(rd), w: rd(6 * S.s) })
  S.outline = nodes.flat().map(rd)
  if (nodes.length === old.length) S.gates.forEach((g, k) => { const h = hold[k]; if (h && h.d < 30) place(city, g, h.i, h.t) })
}
function place(city, g, i, t) {
  const n = wallNodes(city), a = n[i], b = n[(i + 1) % n.length], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  let dx = (b[1] - a[1]) / l, dy = -(b[0] - a[0]) / l
  if (inside([x + dx * 6, y + dy * 6], n)) (dx = -dx), (dy = -dy)
  Object.assign(g, { x: rd(x), y: rd(y), dx, dy })
}
export function toggleGate(city, p) {
  const S = city.scene, k = S.gates.findIndex((g) => Math.hypot(g.x - p[0], g.y - p[1]) < 24)
  if (k >= 0) return void S.gates.splice(k, 1)
  const n = wallNodes(city)
  let best = null
  n.forEach((a, i) => { const h = foot(p, a, n[(i + 1) % n.length]); if (!best || h.d < best.d) best = { ...h, i } })
  if (!best || best.d > 40) return
  const g = { w: rd(8 * S.s), main: S.gates.length ? 0 : 1 }
  place(city, g, best.i, Math.max(0.15, Math.min(0.85, best.t)))
  S.gates.push(g)
}
/** Обвести все дома новой стеной. */
export function ringWall(city) {
  const [cx, cy] = mid(city.buildings.map((_, i) => centre(city, i))), n = 18, far = new Array(n).fill(0)
  city.buildings.forEach((_, i) => ringOf(city, i).forEach(([x, y]) => { const a = Math.floor(((Math.atan2(y - cy, x - cx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * n) % n; far[a] = Math.max(far[a], Math.hypot(x - cx, y - cy)) }))
  const pad = 16 * city.scene.s
  setWall(city, far.map((_, i) => { const r = Math.max(far[(i + n - 1) % n], far[i]) + pad, a = (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] }))
  // где дорога проходит сквозь новую стену, там и ворота; самая широкая дорога ведёт к главным
  const S = city.scene, ring = wallNodes(city), hits = []
  for (const q of S.roads) for (let i = 0; i + 3 < q.r.length; i += 2) {
    const [ax, ay, bx, by] = q.r.slice(i, i + 4)
    ring.forEach(([px, py], k) => {
      const [qx, qy] = ring[(k + 1) % ring.length], d = (bx - ax) * (qy - py) - (by - ay) * (qx - px); if (Math.abs(d) < 1e-6) return
      const t = ((px - ax) * (qy - py) - (py - ay) * (qx - px)) / d, u = ((px - ax) * (by - ay) - (py - ay) * (bx - ax)) / d
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) hits.push({ p: [ax + (bx - ax) * t, ay + (by - ay) * t], w: q.w })
    })
  }
  S.gates = []
  hits.sort((a, b) => b.w - a.w).forEach((h) => { if (S.gates.length < 8 && !S.gates.some((g) => Math.hypot(g.x - h.p[0], g.y - h.p[1]) < 60 * S.s)) toggleGate(city, h.p) })
}
export function dropWall(city) { city.scene.walls = []; city.scene.gates = []; city.scene.citadel = -1; delete city.scene.outline }
