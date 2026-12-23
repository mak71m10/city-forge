// Правки города: каждая меняет сам объект города, поэтому план, 3D и файл всегда совпадают.
import { inside, mid, pairs } from './make.js'
import { PLACES } from './options.js'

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
export function add(city, x, y, { kind = '', L = 9, W = 11, turn = 0 }) {
  const s = city.scene.s, c = Math.cos(turn), n = Math.sin(turn), i = city.buildings.length
  const ring = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => { const a = (u * L * s) / 2, b = (v * W * s) / 2; return [x + a * c - b * n, y + a * n + b * c] })
  city.buildings.push([-1, kind ? 1 : 0, ...ring.flat().map(rd)])
  put(city, i, ring)
  if (kind) {
    city.scene.sites.push({ kind, name: PLACES[kind], b: i, r: ring.flat().map(rd), x: rd(x), y: rd(y), fx: -n, fy: c, L: rd(L * s), W: rd(W * s) })
    city.landmarks.push({ b: i, name: PLACES[kind] })
  }
  return i
}
export function copy(city, i) {
  const q = siteOf(city, i), [x, y] = centre(city, i), [L, W] = sizeOf(city, i)
  const j = add(city, x + W * city.scene.s + 8, y + 8, { kind: q?.kind ?? '', L, W, turn: angle(city, i) })
  if (q) rename(city, j, q.name)
  return j
}
export function remove(city, i) {
  city.buildings.splice(i, 1)
  const shift = (list) => list.filter((q) => q.b !== i).map((q) => (q.b > i ? { ...q, b: q.b - 1 } : q))
  city.scene.sites = shift(city.scene.sites)
  city.landmarks = shift(city.landmarks)
}
export function rename(city, i, name) {
  for (const q of [...city.scene.sites, ...city.landmarks]) if (q.b === i) q.name = name
}
/** Обычный дом ↔ примечательное место */
export function setKind(city, i, kind) {
  const [x, y] = centre(city, i), [L, W] = sizeOf(city, i), turn = angle(city, i)
  remove(city, i)
  return add(city, x, y, { kind, L, W, turn })
}
export const clashes = (city, i) => {
  const A = ringOf(city, i), [cx, cy] = mid(A), far = Math.max(...A.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) + 120
  return city.buildings.some((_, j) => { if (j === i) return false; const B = ringOf(city, j); return Math.hypot(B[0][0] - cx, B[0][1] - cy) < far && overlap(A, B) })
}
function overlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1, pr = (R) => R.map((p) => p[0] * nx + p[1] * ny), u = pr(A), v = pr(B)
    if (Math.max(...u) - Math.min(...v) < 0.8 * l || Math.max(...v) - Math.min(...u) < 0.8 * l) return false
  }
  return true
}

// ---- дороги и стены ----
export function addRoad(city, pts, w = 5) { if (pts.length > 1) city.scene.roads.push({ r: pts.flat().map(rd), w: rd(w * city.scene.s) }) }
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
}
export function dropWall(city) { city.scene.walls = []; city.scene.gates = []; city.scene.citadel = -1; delete city.scene.outline }
