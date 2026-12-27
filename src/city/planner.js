// Планировка: город растёт по причинам, а не рассыпается по листу.
// Место (вода, склон) → дороги к соседям → рынок на их скрещении → замок, храм и мастерские там, где им выгодно →
// улицы от дорог → дома вдоль улиц, сначала ближние к рынку → стены по тому, что выросло → посад за воротами → округа.
// Всё в метрах, рынок — в начале координат. У каждого шага и здания остаётся объяснение, почему оно здесь.
import { MON_SIZE, shapeOf } from './shape.js'
import { PLACES, OUTSIDE, WONDER_KINDS, rng, wonderOf } from './options.js'

const { PI, cos, sin, atan2, max, min, abs, round, sqrt, floor, ceil } = Math
const hypot = (x, y) => sqrt(x * x + y * y) // встроенная Math.hypot в разы медленнее
const clamp = (v, a, b) => max(a, min(b, v))
const wrap = (a) => a - 2 * PI * round(a / (2 * PI))
const lerp = (a, b, t) => a + (b - a) * t
export const UP = 3.6 // в эту сторону объёмный вид поднимает склон

// ---------- геометрия ----------
export const rect = (x, y, L, W, a) => { const c = cos(a), n = sin(a); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => [x + (u * L * c - v * W * n) / 2, y + (u * L * n + v * W * c) / 2]) }
export const foot = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = [a[0] + dx * t, a[1] + dy * t]; return { d: hypot(q[0] - p[0], q[1] - p[1]), p: q, t } }
export const cuts = (a, b, c, d) => { const r = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (abs(r) < 1e-9) return null; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / r, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / r; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null }
export const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [u, v] = r[j]; if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) c = !c } return c }
/** Пересекаются ли выпуклые фигуры, с запасом pad */
export function hit(A, B, pad = 0) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], l = hypot(b[1] - a[1], a[0] - b[0]) || 1, nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9
    for (const p of A) { const v = p[0] * nx + p[1] * ny; if (v < a0) a0 = v; if (v > a1) a1 = v }
    for (const p of B) { const v = p[0] * nx + p[1] * ny; if (v < b0) b0 = v; if (v > b1) b1 = v }
    if (a1 + pad <= b0 || b1 + pad <= a0) return false
  }
  return true
}
/** Расстояние от отрезка до прямоугольника */
const segRect = (a, b, r, enough = 1e9) => {
  if (enough < 1e8) { const [x0, y0, x1, y1] = box(r); if (max(a[0], b[0]) < x0 - enough || min(a[0], b[0]) > x1 + enough || max(a[1], b[1]) < y0 - enough || min(a[1], b[1]) > y1 + enough) return enough }
  if (inside(a, r) || inside(b, r)) return 0
  let d = 1e9
  for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if (cuts(a, b, p, q) !== null) return 0; d = min(d, foot(p, a, b).d, foot(a, p, q).d, foot(b, p, q).d) }
  return d
}
const lineLen = (r) => r.reduce((s, p, i) => (i ? s + hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0)
/** Точка и направление на ломаной через s метров от начала */
const along = (r, s) => { for (let i = 1; i < r.length; i++) { const l = hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (s <= l || i === r.length - 1) { const t = l ? min(1, s / l) : 0; return { p: [lerp(r[i - 1][0], r[i][0], t), lerp(r[i - 1][1], r[i][1], t)], a: atan2(r[i][1] - r[i - 1][1], r[i][0] - r[i - 1][0]) } } s -= l } return { p: r[0], a: 0 } }
const soften = (r, n = 2) => { for (let k = 0; k < n; k++) { const q = [r[0]]; for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]]; q.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)], [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]) } q.push(r.at(-1)); r = q } return r }
/** Плавная линия через узлы */
export const curve = (P, step = 12) => { const out = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], n = max(1, ceil(hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))) } } out.push(P.at(-1)); return out }

/** Соседи по клеткам: отрезки улиц и дома ищутся рядом, а не по всему городу */
class Cells {
  constructor(size) { this.size = size; this.map = new Map() }
  each(x0, y0, x1, y1, f) { const s = this.size; for (let i = floor(x0 / s); i <= floor(x1 / s); i++) for (let j = floor(y0 / s); j <= floor(y1 / s); j++) f(i * 73856093 ^ j * 19349663) }
  add(o, x0, y0, x1, y1) { this.each(x0, y0, x1, y1, (k) => { const a = this.map.get(k); a ? a.push(o) : this.map.set(k, [o]) }) }
  near(x0, y0, x1, y1) { const s = new Set(); this.each(x0, y0, x1, y1, (k) => { const a = this.map.get(k); if (a) for (const o of a) s.add(o) }); return s }
}
const box = (r) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of r) { a = min(a, x); b = min(b, y); c = max(c, x); d = max(d, y) } return [a, b, c, d] }

/** Гладкий шум: лёгкие изгибы улиц и неровности склона */
function noise(r) { const G = Array.from({ length: 1024 }, () => r() * 2 - 1), at = (i, j) => G[((i * 57 + j * 131) % 1024 + 1024) % 1024], f = (t) => t * t * (3 - 2 * t); return (x, y) => { const i = floor(x), j = floor(y), u = f(x - i), v = f(y - j); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v) } }

/** Русло с карты: изгибы в долях города, рынок на своём берегу, концы уходят за край */
function realRiver(F, R, d0) {
  const n = [F.side[0], F.side[1]]
  // у слияния линия реки загибается в чужое русло: хвост с резким изломом отрезаем
  const bent = (a, b, c) => abs(wrap(atan2(a[1] - b[1], a[0] - b[0]) - atan2(b[1] - c[1], b[0] - c[0]))) > 0.6
  F = { ...F, pts: F.pts.slice() }; for (let q = 0; q < 2 && F.pts.length > 7; q++) { const p = F.pts; if (hypot(...p.at(-1)) > 0.8) p.pop(); if (hypot(...p[0]) > 0.8) p.shift() }
  for (let q = 0; q < 6 && F.pts.length > 5; q++) { const p = F.pts; if (bent(p.at(-1), p.at(-2), p.at(-4))) p.pop(); if (bent(p[0], p[1], p[3])) p.shift() }
  for (let k = 1; k >= 0; k -= 0.2) {
    const P = F.pts.map(([x, y]) => { const t = x * -n[1] + y * n[0], v = x * n[0] + y * n[1]; return [(-n[1] * t + n[0] * v * k) * R + n[0] * d0, (n[0] * t + n[1] * v * k) * R + n[1] * d0] })
    for (const [i, j] of [[0, min(3, P.length - 1)], [P.length - 1, max(0, P.length - 4)]]) { const a = atan2(P[i][1] - P[j][1], P[i][0] - P[j][0]), e = [P[i][0] + cos(a) * R * 5, P[i][1] + sin(a) * R * 5]; i ? P.push(e) : P.unshift(e) }
    if (k <= 0 || P.every((p, i) => !i || foot([0, 0], P[i - 1], p).d > d0 * 0.86)) return P
  }
}

// ---------- один прогон роста с заданным размахом города ----------
const AROUND = { near: 0.55, mid: 1, wide: 1.8 }
function grow(o, R, spec) {
  const N = o.houses, rnd = rng('grow' + o.seed), nz = noise(rng('field' + o.seed)), village = N < 60, hand = o.hand ?? {}
  const UP_AT = o.up ?? UP, axis = o.toWater !== undefined ? o.toWater - PI / 2 : (o.axis * PI) / 180, form = shapeOf({ form: o.form, seed: o.seed }), slope = o.land === 'rocky' ? 1 : o.land === 'hills' ? 0.5 : 0
  const up = [cos(UP_AT), sin(UP_AT)], U = [cos(axis), sin(axis)], notes = []
  let V = [-U[1], U[0]]; if (o.toWater === undefined && V[0] * up[0] + V[1] * up[1] > 0) V = [-V[0], -V[1]] // вода лежит под городом, а не над ним
  const uv = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v]
  const mSide = village ? 15 : clamp(13 + sqrt(N) * 0.95, 17, 46), white = spec.keepR

  // --- 1. Место ---
  const rivers = [], waters = [], wid = clamp(11 + R * 0.055, 11, 30), pads = []
  const ph = rnd() * 6.28, bend = R * (0.1 + rnd() * 0.08), lam = R * (0.42 + rnd() * 0.2)
  let shore = null, back = null, flow = null
  if (o.water === 'river' || hand.flow) {
    let P = hand.river
    if (hand.flow) P = realRiver(hand.flow, R, hand.flow.gap ? R * (1.02 + hand.flow.gap) + wid : wid / 2 + mSide * 0.62 + 12 + white)
    else if (!P) { P = []; const d0 = wid / 2 + mSide * 0.62 + 12 + white, far = R * 3.6; for (let t = -far; t <= far; t += R * 0.3) P.push(uv(t, d0 + bend * (sin(t / lam + ph) - sin(ph)) + abs(t) * 0.1 * sin(ph * 3))) }
    const w = wid * (hand.flow?.w ?? 1), a = P[0], b = P.at(-1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    rivers.push({ r: curve(P), w, nodes: P }); flow = hand.flow ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : U
  }
  if (o.water === 'sea') {
    // gap — от окраины до воды, в размерах города: на карте мира берег в стороне, значит и здесь тоже
    const d0 = hand.shore?.gap ? R * (1.02 + hand.shore.gap) : R * 0.34 + mSide * 0.6 + white, soft = (t) => { const q = min(2.4, abs(t) / R); return d0 + R * 0.13 * q * q + bend * 0.45 * (sin(t / lam + ph) - sin(ph)) }
    // берег с карты: изгибы настоящие, но рынок и порт воду не теряют и в неё не падают
    const real = (list, base) => (t) => { const q = clamp(t / R / list.step + (list.v.length - 1) / 2, 0, list.v.length - 1.001), i = floor(q), v = lerp(list.v[i], list.v[i + 1], q - i) * R; return base + (v < 0 ? max(v, -base * 0.45 * (1 - min(1, abs(t) / R / 1.5)) - max(0, abs(t) / R - 0.5) * R * 6) : v) + bend * 0.2 * (sin(t / lam + ph) - sin(ph)) }
    const f = hand.shore ? real(hand.shore, d0) : soft
    const P = []; for (let t = -R * 7; t <= R * 7; t += 14) P.push(uv(t, f(t)))
    shore = { f, line: P }; waters.push([...P, uv(R * 7, R * 9), uv(-R * 7, R * 9)])
    if (hand.back) { const g = real(hand.back, R * (1.1 + (hand.back.gap ?? 0.15))), B = []; for (let t = -R * 7; t <= R * 7; t += 14) B.push(uv(t, -g(t))); back = (t) => -g(t); waters.push([...B, uv(R * 7, -R * 9), uv(-R * 7, -R * 9)]) }
  }
  // река кончается в море, а не течёт по его дну
  if (shore && rivers.length) { const dry = ([x, y]) => { const t = x * U[0] + y * U[1], v = x * V[0] + y * V[1]; return min(shore.f(t) - v, back ? v - back(t) : 1e9) > -wid * 0.3 }, r = rivers[0].r; let i = 0, best = 1e9; r.forEach((p, k) => { const d = hypot(p[0], p[1]); if (d < best && dry(p)) (best = d), (i = k) }); let a = i, b = i; while (a > 0 && dry(r[a - 1])) a--; while (b < r.length - 1 && dry(r[b + 1])) b++; rivers[0].r = r.slice(max(0, a - 1), b + 2) }
  if (o.streets === 'canal') {
    const a = R * 0.4 + white * 0.5, e = R * 5, w = clamp(R * 0.035, 5, 9)
    for (const v of o.water === 'none' ? [-a, a] : [-a]) rivers.push({ r: curve([uv(-e, v * 1.9), uv(-R * 1.4, v * 1.25), uv(-R * 0.5, v), uv(0, v * 0.95), uv(R * 0.5, v), uv(R * 1.4, v * 1.2), uv(e, v * 2.1)]), w, canal: 1 })
    for (const u of [-R * 0.52, R * 0.5]) rivers.push({ r: curve([uv(u, -a * 1.02), uv(u * 1.05, 0), uv(u, o.water === 'none' ? a * 1.02 : wid + mSide * 0.6 + 6)]), w, canal: 1 })
  }
  const wetCells = new Cells(40)
  rivers.forEach((q) => { for (let i = 1; i < q.r.length; i++) { const b = box([q.r[i - 1], q.r[i]]); wetCells.add({ a: q.r[i - 1], b: q.r[i], w: q.w, q }, b[0] - 40, b[1] - 40, b[2] + 40, b[3] + 40) } })
  /** Метры до воды; в воде — меньше нуля. Дальше 40 м точность не нужна. */
  const wet = (p, main = false) => { let d = 60; for (const s of wetCells.near(p[0], p[1], p[0], p[1])) if (!main || !s.q.canal) d = min(d, foot(p, s.a, s.b).d - s.w / 2); if (shore) { const t = p[0] * U[0] + p[1] * U[1], v = p[0] * V[0] + p[1] * V[1]; d = min(d, shore.f(t) - v); if (back) d = min(d, v - back(t)) } return d }
  const river = rivers.find((q) => !q.canal)
  /** По ту ли сторону реки от рынка: счёт пересечений прямой */
  const bankOf = new Map(), across = (p) => { if (!river) return false; const key = round(p[0] / 4) * 20011 + round(p[1] / 4), old = bankOf.get(key); if (old !== undefined) return old; const v = overRiver(p); bankOf.set(key, v); return v }
  const overRiver = (p) => { let c = 0; for (let i = 1; i < river.r.length; i++) if (cuts([0, 0], p, river.r[i - 1], river.r[i]) !== null) c++; return c % 2 === 1 }
  const rise = (p) => (p[0] * up[0] + p[1] * up[1]) / R
  const root = sqrt(clamp(o.stretch, 1, 3))
  /** Насколько место далеко от рынка с учётом формы, реки и подъёма: 1 — край города */
  const reach = (p) => { const u = (p[0] * U[0] + p[1] * U[1]) / root, v = (p[0] * V[0] + p[1] * V[1]) * root; return (hypot(u, v) / form(atan2(v, u)) / R) * (across(p) ? 1.2 : 1) * (1 + slope * 0.1 * max(0, rise(p))) }

  // --- 2. Дороги к соседям: путь обходит крутизну и переходит реку один раз ---
  const segs = new Cells(24), streets = [], sites = []
  const addStreet = (r, w, t, kind, why) => { const s = { r, w, t, kind, why, id: streets.length }; streets.push(s); for (let i = 1; i < r.length; i++) { const b = box([r[i - 1], r[i]]), m = w / 2 + 24; segs.add({ a: r[i - 1], b: r[i], s }, b[0] - m, b[1] - m, b[2] + m, b[3] + m) } return s }
  /** Ближайшая улица не дальше 24 м */
  const nearest = (p, skip) => { let best = null; for (const q of segs.near(p[0], p[1], p[0], p[1])) if (q.s !== skip) { const f = foot(p, q.a, q.b); if (!best || f.d < best.d) best = { ...f, s: q.s, a: atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]) } } return best }
  const nearestAny = (p, only) => { let best = null; for (const s of streets) if (!only || only(s)) for (let i = 1; i < s.r.length; i++) { const f = foot(p, s.r[i - 1], s.r[i]); if (!best || f.d < best.d) best = { ...f, s, i } } return best }

  let M = [0, 0]
  const keep = white ? { x: 0, y: 0, r: white } : null
  const ends = []
  if (hand.roads?.length) for (const e of hand.roads) { const a0 = atan2(e[1], e[0]); if (!hand.real) { ends.push(a0); continue } for (const d of [0, 0.12, -0.12, 0.25, -0.25, 0.4, -0.4, 0.55, -0.55]) { const a = a0 + d; if ([1.5, 1.8, 2.1].every((m) => wet([cos(a) * R * m, sin(a) * R * m], true) > (m > 1.5 ? 4 : 14)) || (abs(d) > 0.3 && wet([cos(a) * R * 1.5, sin(a) * R * 1.5], true) > 14)) { if (!ends.some((b) => abs(wrap(a - b)) < 0.4)) ends.push(a); break } } }
  if (!ends.length) {
    const spin = rnd() * 6.28, want = clamp(o.roads, 1, 6)
    for (let k = 0; k < want; k++) {
      let best = null
      for (let i = 0; i < 40; i++) {
        const a = spin + (i / 40) * 2 * PI, p = [cos(a) * R * 1.6, sin(a) * R * 1.6], gap = ends.length ? min(...ends.map((e) => abs(wrap(a - e)))) : 2
        if (wet(p, true) < 14 || (shore && wet([p[0] * 0.8, p[1] * 0.8]) < 20)) continue
        let v = min(gap, (2 * PI) / want) - slope * 0.9 * max(0, cos(a - UP_AT) - 0.25) * 2 + rnd() * 0.25
        if (river) v += k === 0 ? (across(p) ? -0.5 : 0.3) : k === 1 ? (across(p) ? 1.6 : 0) : 0
        if (gap < 0.5) v -= 3
        if (!best || v > best.v) best = { a, v }
      }
      if (best) ends.push(best.a)
    }
  }
  if (keep) { const a = ends[0] ?? 0, d = white + 12 + mSide / 2; M = [cos(a) * d, sin(a) * d] }
  const far = R * max(2.5, 1.6 + spec.around), g = max(8, R / 20), n = ceil((far * 1.15) / g), size = 2 * n + 1
  const height = (x, y) => (slope ? slope * (0.13 * (x * up[0] + y * up[1]) + 26 * nz(x / 90 + 40, y / 90) * clamp((hypot(x, y) / R - 0.9) * 1.2, 0, 1)) : 0)
  const H = new Float32Array(size * size), WD = new Float32Array(size * size), NZ = new Float32Array(size * size), closed = new Uint8Array(size * size)
  const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]].map(([a, b]) => [a, b, hypot(a, b) * g])
  let HV = new Float64Array(1 << 14), HK = new Int32Array(1 << 14)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const x = (i - n) * g, y = (j - n) * g; H[j * size + i] = height(x, y); WD[j * size + i] = wet([x, y], true); NZ[j * size + i] = 0.35 * abs(nz((i) * 0.21 + 9, (j) * 0.21)) }
  const used = new Uint8Array(size * size)
  const route = (from, to) => {
    const id = (p) => clamp(round(p[1] / g) + n, 0, size - 1) * size + clamp(round(p[0] / g) + n, 0, size - 1), A = id(from), B = id(to), cost = new Float32Array(size * size).fill(1e9), prev = new Int32Array(size * size).fill(-1)
    let count = 0
    closed.fill(0)
    const push = (v, k) => { if (count + 1 >= HV.length) { const a = new Float64Array(HV.length * 2), b = new Int32Array(HV.length * 2); a.set(HV); b.set(HK); HV = a; HK = b } let i = count++; while (i) { const p = (i - 1) >> 1; if (HV[p] <= v) break; HV[i] = HV[p]; HK[i] = HK[p]; i = p } HV[i] = v; HK[i] = k }
    const pop = () => { const t = HK[0], v = HV[--count], k = HK[count]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= count) break; if (c + 1 < count && HV[c + 1] < HV[c]) c++; if (v <= HV[c]) break; HV[i] = HV[c]; HK[i] = HK[c]; i = c } HV[i] = v; HK[i] = k; return t }
    const bx = (B % size) - n, by = floor(B / size) - n
    cost[A] = 0; push(0, A)
    while (count) {
      const k = pop(); if (k === B) break
      if (closed[k]) continue
      closed[k] = 1
      const i = k % size, j = floor(k / size)
      for (const [a, b, l] of STEPS) {
        const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= size || y >= size) continue
        const q = y * size + x; if (closed[q]) continue
        const climb = abs(H[q] - H[k]) / l
        if (shore && WD[q] < 14) continue
        if (keep && hypot((x - n) * g, (y - n) * g) < white + 8) continue
        const c = cost[k] + l * (used[q] ? 0.72 : 1) * (1 + climb * 9) + (WD[q] < 5 ? l * 5 : WD[q] < 12 ? l * 0.7 : 0) + l * NZ[q]
        if (c < cost[q]) { cost[q] = c; prev[q] = k; push(c + hypot(x - n - bx, y - n - by) * g * 0.72, q) }
      }
    }
    const P = []; for (let k = B; k >= 0; k = prev[k]) { P.push([((k % size) - n) * g, (floor(k / size) - n) * g]); if (k === A) break }
    return P.reverse()
  }
  const roads = [], TO = ['в столицу', 'к соседнему городу', 'к перевалу', 'к пристани', 'в сёла', 'к монастырю']
  ends.sort((a, b) => (river ? Number(across([cos(a) * far, sin(a) * far])) - Number(across([cos(b) * far, sin(b) * far])) : 0))
  ends.forEach((a, k) => {
    let P = route(M, [cos(a) * far, sin(a) * far]); if (P.length < 3) return
    P[0] = M
    // за бродом дорога не обрывается на берегу, а идёт дальше
    if (hand.real && wet(P.at(-1), true) < 45) { const e = P.at(-1), l = hypot(e[0], e[1]) || 1, q = (m) => [e[0] + (e[0] / l) * R * m, e[1] + (e[1] / l) * R * m]; if ([0.3, 0.7, 1.2].every((m) => wet(q(m), true) > 5)) for (const m of [0.3, 0.7, 1.2]) P.push(q(m)) }
    for (const p of P) used[clamp(round(p[1] / g) + n, 0, size - 1) * size + clamp(round(p[0] / g) + n, 0, size - 1)] = 1
    P = soften(P.filter((_, i) => i === 0 || i === P.length - 1 || i % 2 === 0), 2)
    // общий участок дорог не рисуем дважды: новая дорога отходит от старой развилкой
    if (roads.length) { let last = 0; P.forEach((p, i) => { const f = nearestAny(p, (s) => s.kind === 'main'); if (f && f.d < 9) last = i }); if (last) { const f = nearestAny(P[last], (s) => s.kind === 'main'); P = [f.p, ...P.slice(last + 1)] } }
    if (P.length > 2) roads.push(addStreet(P, village ? 4.6 : clamp(5 + N / 260, 5.5, 8.5), 0, 'main', `Дорога ${TO[k % TO.length]}. ${slope ? 'Идёт там, где подъём положе.' : 'Идёт кратчайшим путём.'}`))
  })

  // --- 3. Рынок на скрещении дорог ---
  const ma = roads[0] ? along(roads[0].r, mSide * 0.6).a : axis
  const market = keep || !roads.length || mSide ? rect(M[0], M[1], mSide * (1.1 + rnd() * 0.25), mSide * (0.8 + rnd() * 0.2), ma).map(([x, y]) => [x + (rnd() - 0.5) * mSide * 0.14, y + (rnd() - 0.5) * mSide * 0.14]) : []
  const mBig = market.map(([x, y]) => { const l = hypot(x - M[0], y - M[1]) || 1; return [x + ((x - M[0]) / l) * 2, y + ((y - M[1]) / l) * 2] })
  addStreet([...mBig, mBig[0]], 4, 0, 'square')
  if (keep) addStreet(Array.from({ length: 33 }, (_, i) => [cos((i * PI) / 16) * (white + 7), sin((i * PI) / 16) * (white + 7)]), 6, 0.05, 'square')

  // --- 4. Большие здания занимают место раньше домов: каждое ищет свою выгоду ---
  const free = (r, pad, roadPad = 1.2) => {
    if (r.some((p, i) => { const q = r[(i + 1) % r.length]; return wet(p) < 3 || wet([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]) < 3 })) return false
    if (keep && segRect([0, 0], [0.1, 0], r) < white + 12) return false
    if (hit(r, market, 1) || sites.some((s) => hit(r, s.r, pad))) return false
    const b = box(r); for (const q of segs.near(b[0], b[1], b[2], b[3])) if (segRect(q.a, q.b, r, q.s.w / 2 + roadPad) < q.s.w / 2 + roadPad) return false
    return true
  }
  const dMarket = (p) => (inside(p, market) ? 0 : min(...market.map((a, i) => foot(p, a, market[(i + 1) % 4]).d)))
  const facing = (p, to) => atan2(to[1] - p[1], to[0] - p[0]) - PI / 2
  const spots = (L, W, zone) => {
    const out = [], put = (p, a) => out.push({ x: p[0], y: p[1], a })
    if (zone !== 'out') for (let i = 0; i < 4; i++) { const a = mBig[i], b = mBig[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; let nx = uy, ny = -ux; if ((a[0] - M[0]) * nx + (a[1] - M[1]) * ny < 0) (nx = -nx), (ny = -ny); for (let s = -L * 0.4; s <= l + L * 0.4; s += 3) { const p = [a[0] + ux * s + nx * (3.6 + W / 2), a[1] + uy * s + ny * (3.6 + W / 2)]; put(p, atan2(-ny, -nx) - PI / 2) } }
    for (const q of roads) for (let s = 6, l = lineLen(q.r); s < l; s += zone === 'out' ? 13 : 8) { const { p, a } = along(q.r, s), e = reach(p); if (zone === 'out' ? e < 1.12 || e > 1.1 + spec.around : e > 1) continue; for (const d of [-1, 1]) for (const back of zone === 'out' ? [4, 26, 60] : [2.2]) { const t = q.w / 2 + back + W / 2, c = [p[0] - sin(a) * t * d, p[1] + cos(a) * t * d]; put(c, a + (d > 0 ? PI : 0)) } }
    const bank = shore ? shore.line : river?.r
    if (bank) for (let s = 0, l = lineLen(bank); s < l; s += 9) { const { p, a } = along(bank, s); if (hypot(p[0], p[1]) > R * 2.3) continue; for (const d of [-1, 1]) { const t = (shore ? 0 : river.w / 2) + 4 + W / 2, c = [p[0] - sin(a) * t * d, p[1] + cos(a) * t * d]; if (wet(c) > 0) put(c, a + (d > 0 ? 0 : PI)) } }
    for (let i = 0; i < (zone === 'out' ? 320 : 220); i++) { const a = rnd() * 6.283, d = sqrt(rnd()) * R * (zone === 'out' ? 1.15 + spec.around : 1.1), p = [cos(a) * d, sin(a) * d]; put(p, facing(p, M) + (rnd() - 0.5) * 0.3) }
    return out
  }
  const place = (kind, zone, rule, L, W, extra = {}) => {
    let best = null
    for (const q of spots(L, W, zone)) {
      const p = [q.x, q.y], e = reach(p); if (zone === 'out' ? e < 1.1 : e > 0.99) continue
      const v = rule({ p, e, m: dMarket(p), w: wet(p) - W / 2, up: rise(p), down: flow ? (p[0] * flow[0] + p[1] * flow[1]) / R : -rise(p), road: () => nearestAny(p, (s) => s.kind === 'main')?.d ?? 99 }) + rnd() * 0.12
      if ((best && v <= best.v) || v < -50) continue
      const r = rect(q.x, q.y, L, W, q.a); if (!free(r, zone === 'out' ? 6 : 3)) continue
      best = { ...q, v, r, e }
    }
    if (!best) return null
    const s = { kind, x: best.x, y: best.y, a: best.a, L, W, r: best.r, e: best.e, ...extra }
    sites.push(s); lane(s, zone === 'out' ? 3 : 4); return s
  }
  /** Проезд от крыльца к ближайшей улице */
  const lane = (s, w) => {
    const d = s.W / 2 + 1.6, p = [s.x - sin(s.a) * d, s.y + cos(s.a) * d], f = nearestAny(p, (q) => q.kind !== 'lane' || true)
    if (!f || f.d < 5 || f.d > R * 1.2) return
    const r = []; for (let i = 0, k = max(1, ceil(f.d / 14)); i <= k; i++) { const t = i / k; r.push([lerp(p[0], f.p[0], t) + (i && i < k ? nz(p[0] + i, 7) * 3 : 0), lerp(p[1], f.p[1], t) + (i && i < k ? nz(p[1] + i, 3) * 3 : 0)]) }
    for (let i = 1; i < r.length; i++) if (wet(r[i]) < 1 || sites.some((q) => q !== s && segRect(r[i - 1], r[i], q.r) < w / 2 + 0.5) || (keep && hypot(r[i][0], r[i][1]) < white + 4)) return
    addStreet(r, w, s.e, 'lane')
  }
  const k = clamp(N / 520 + 0.36, 0.42, 1), dim = (kind) => (MON_SIZE[kind === 'townhall' ? 'hall' : kind] ?? [16, 11]).map((v) => max(8, v * k))
  let temple = null
  const RULE = {
    castle: [(q) => slope * q.up * 1.6 + (q.w > 3 && q.w < 22 ? 0.7 : 0) + 0.8 * q.e - (q.road() < 34 ? 0.9 : 0) - (q.e > 0.86 ? 0.5 : 0), () => (slope ? 'На высоком месте: отсюда видно и дороги, и город.' : river || shore ? 'У воды: с одной стороны замок защищает она сама.' : 'На краю города: у замка свой выход, если восстанут горожане.')],
    cathedral: [(q) => -q.m / 22, () => 'У рынка: сюда и так сходится весь город.'],
    townhall: [(q) => -q.m / 18, () => 'На рынке: здесь судят, взвешивают товар и берут пошлину.'],
    market: [(q) => -q.m / 16, () => 'У площади: торг идёт и в дождь.'],
    belltower: [(q) => -q.m / 26, () => 'Бой часов должен слышать весь рынок.'],
    longhouse: [(q) => -q.m / 26, () => 'В середине поселения: здесь собираются все.'],
    bank: [(q) => -q.m / 30 - q.e * 0.4, () => 'В двух шагах от рынка и подальше от ворот.'],
    academy: [(q) => (temple ? -hypot(q.p[0] - temple.x, q.p[1] - temple.y) / 70 : -abs(q.e - 0.4) * 2) - (q.m < 14 ? 0.7 : 0), () => 'Рядом с храмом: первые учителя вышли из него.'],
    palace: [(q) => slope * q.up - abs(q.e - 0.55) * 2 - max(0, q.down) * 0.6, () => 'Выше по течению и ветру, подальше от кожевен.'],
    fort: [(q) => -abs(q.e - 0.82) * 3 - q.road() / 90, () => 'У ворот: стража первой встречает врага.'],
    arena: [(q) => -abs(q.e - 0.84) * 3 - max(0, q.w < 12 ? 0.3 : 0), () => 'На краю: ближе к рынку столько земли не выкупить.'],
    factory: [(q) => -abs(q.e - 0.8) * 2 + q.down * 0.7 - (q.w < 25 ? 0 : 0.5), () => 'Ниже по течению: дым и грязная вода уходят от города.'],
    warehouse: [(q) => (river || shore ? -max(0, q.w - 3) / 14 - abs(q.e - 0.4) : -q.road() / 50 - abs(q.e - 0.82) * 2), () => (river || shore ? 'У воды: товар не возят через весь город.' : 'У дороги: возы разгружают сразу за воротами.')],
    shipyard: [(q) => (q.w > 8 ? -90 : -abs(q.e - 0.7) * 1.5 + q.down * 0.3), () => 'На берегу: корабль нужно спустить на воду.'],
    lighthouse: [(q) => (q.w > 12 ? -90 : q.e * 1.6), () => 'На самом краю берега: огонь видно раньше всего.'],
    darktower: [(q) => q.e * 1.4 - (q.road() < 40 ? 0.8 : 0) + slope * q.up * 0.5, () => 'На отшибе: соседи не любят вспышек по ночам.']
  }
  const pin = (kind, p, L, W) => { const a = facing(p, M), r = rect(p[0], p[1], L, W, a); if (!free(r, 3, 0.5)) return null; const s = { kind, x: p[0], y: p[1], a, L, W, r, e: reach(p), why: 'Вы поставили его здесь сами.' }; sites.push(s); lane(s, 4); return s }
  for (const q of o.plots ?? []) {
    // именные здания мира: у каждого своё место, прежняя сторона города сохраняется
    const [L, W] = [q.L, q.W], at = [q.at[0] * R, q.at[1] * R], out = q.zone === 'out', keepAt = (p) => -hypot(p.p[0] - at[0], p.p[1] - at[1]) / R
    const rule = q.near === 'water' && (river || shore) ? (p) => keepAt(p) * 0.6 - max(0, p.w - 4) / 9 : RULE[q.rule] && q.rule !== 'plot' ? (p) => RULE[q.rule][0](p) + keepAt(p) * 0.35 : keepAt
    let s = null
    for (const k of [1, 0.8, 0.62, 0.45]) if ((s = place(q.kind, out ? 'out' : 'in', rule, max(6, L * k), max(5, W * k), { plot: q, why: '' }))) break
    if (!s) for (const k of [0.8, 0.5]) if ((s = place(q.kind, 'out', rule, max(6, L * k), max(5, W * k), { plot: q, why: '' }))) break
    if (!s) notes.push(q.name)
    if (q.kind === 'cathedral') temple = s
  }
  for (const kind of spec.kinds) {
    const [L, W] = dim(kind), [rule, why] = RULE[kind] ?? (WONDER_KINDS.includes(kind) ? [(q) => -q.m / 9 - q.e * 0.6, () => 'В самой середине: город рос вокруг него, и видно его с любой дороги.'] : null) ?? [(q) => -abs(q.e - 0.5), () => '']
    if (['shipyard', 'lighthouse'].includes(kind) && !river && !shore) { notes.push(`${PLACES[kind]}: нужна река или море.`); continue }
    const s = (hand[kind] && pin(kind, hand[kind], L, W)) || place(kind, 'in', rule, L, W, { why: why() }) || place(kind, 'in', rule, L * 0.7, W * 0.7, { why: why() })
    if (!s) notes.push(`${PLACES[kind]}: не нашлось свободного места.`)
    if (kind === 'cathedral') temple = s
  }

  // Набережная: улица по обоим берегам. Прерывается у зданий, которым нужна сама вода, и у мостов не раздваивается.
  if (N >= 150) for (const q of rivers) for (const side of [-1, 1]) {
    let r = []
    const l = lineLen(q.r), off = q.w / 2 + (q.canal ? 3.4 : 5.2), W = q.canal ? 3.4 : 4.6
    const lay = () => { if (r.length > 4) { const s = addStreet(soften(r, 1), W, min(...r.map(reach)) * 0.9 + 0.08, 'quay', q.canal ? 'Вдоль канала: товар выгружают прямо к дверям.' : 'Набережная: каменный берег не размывает, и лодки разгружают у самых домов.'); s.canal = !!q.canal } r = [] }
    for (let d = 0; d <= l; d += 7) {
      const { p, a } = along(q.r, d), c = [p[0] - sin(a) * off * side, p[1] + cos(a) * off * side]
      if (reach(c) > 0.97 || wet(c) < off - q.w / 2 - 1.2 || inside(c, mBig) || (keep && hypot(c[0], c[1]) < white + 12) || sites.some((s) => segRect(c, r.at(-1) ?? c, s.r) < W / 2 + 0.8)) { lay(); continue }
      if (r.length && hypot(c[0] - r.at(-1)[0], c[1] - r.at(-1)[1]) < 3) continue
      r.push(c); if (r.length > 14) { const e = c; lay(); r = [e] }
    }
    lay()
  }

  // --- 5. Улицы: ветвятся от дорог, ближние к рынку — раньше ---
  const lots = { row: { deep: 34, wide: 68 }, court: { deep: 46, wide: 60 }, yards: { deep: 50, wide: 84 } }[o.lots] ?? { deep: 36, wide: 68 }
  /** Куда тянутся длинные улицы в этом месте */
  const field = (p) => {
    const t = atan2(p[1], p[0]) + PI / 2
    switch (o.streets) {
      case 'grid': case 'canal': return axis
      case 'terrace': return UP_AT + PI / 2 + nz(p[0] / 150, p[1] / 150) * 0.35
      case 'shore': return axis + (shore || river ? 0 : nz(p[0] / 190, p[1] / 190) * 0.3)
      case 'rings': return t
      default: return t + nz(p[0] / 75, p[1] / 75) * 0.95
    }
  }
  const turnTo = (f, a) => { let b = 9; for (let i = 0; i < 4; i++) { const d = wrap(f + (i * PI) / 2 - a); if (abs(d) < abs(b)) b = d } return b }
  const seeds = []
  const sow = (s) => {
    const l = lineLen(s.r); if (s.kind === 'square' && s.t === 0) { mBig.forEach((p) => { const a = atan2(p[1] - M[1], p[0] - M[0]); if (reach(p) < 1) seeds.push({ p, a, s, e: reach(p) }) }); if (!keep) return }
    for (let d = 14 + rnd() * 14; d < l - 5;) {
      const { p, a } = along(s.r, d), e = reach(p); if (e > 1) { d += 20; continue }
      const f = field(p)
      let gap = lots.wide
      for (const side of [-1, 1]) { const dir = a + (side * PI) / 2, long = abs(cos(dir - f)) > 0.72; gap = (long ? lots.deep : lots.wide) * (village ? 1.3 : 1); if (wet(p) > 2) seeds.push({ p, a: dir, s, e: e + rnd() * 0.05 }) }
      d += gap * (0.86 + rnd() * 0.3)
    }
  }
  // переправы: на реке — через 200 м, на каналах — через каждые 60
  for (const q of rivers) for (let d = 20 + rnd() * 30, l = lineLen(q.r), step = q.canal ? 62 : 190; d < l; d += step * (0.85 + rnd() * 0.3)) {
    const { p, a } = along(q.r, d); if (reach(p) > (q.canal ? 0.85 : 0.72) || (!q.canal && N < 250)) continue
    const f = nearest(p); if (f && f.d < (q.canal ? 22 : 24)) continue
    if (!q.canal && nearestAny(p).d < 60) continue
    const h = q.w / 2 + 12, r = [-1, 0, 1].map((v) => [p[0] - sin(a) * h * v, p[1] + cos(a) * h * v])
    if (wet(r[0]) < 2 || wet(r[2]) < 2 || sites.some((s) => segRect(r[0], r[2], s.r) < 4) || hit(rect(p[0], p[1], h * 2, 5, a + PI / 2), market, 3) || (keep && hypot(p[0], p[1]) < white + 22)) continue
    const s = addStreet(r, 4.6, reach(p), 'bridge'); seeds.push({ p: r[0], a: atan2(r[0][1] - r[1][1], r[0][0] - r[1][0]), s, e: reach(r[0]) }, { p: r[2], a: atan2(r[2][1] - r[1][1], r[2][0] - r[1][0]), s, e: reach(r[2]) })
  }
  streets.slice().forEach(sow)
  const laneW = village ? 3.4 : o.lots === 'yards' ? 4 : 4.2
  while (seeds.length && streets.length < 900) {
    let bi = 0; for (let i = 1; i < seeds.length; i++) if (seeds[i].e < seeds[bi].e) bi = i
    const q = seeds[bi]; seeds[bi] = seeds.at(-1); seeds.pop()
    const r = [q.p]; let a = q.a, p = q.p, joined = false, bad = false, len = 0
    a += clamp(turnTo(field(p), a), -0.3, 0.3)
    const limit = o.streets === 'rings' || o.streets === 'grid' ? 330 : 210
    while (len < limit) {
      a += clamp(turnTo(field(p), a), -1, 1) * 0.22 + (o.streets === 'bends' ? nz(p[0] / 26 + 5, p[1] / 26) * 0.13 : 0)
      const n2 = [p[0] + cos(a) * 6, p[1] + sin(a) * 6]
      if (wet(n2) < laneW / 2 + 3.5 || reach(n2) > 1 || sites.some((s) => segRect(p, n2, s.r) < laneW / 2 + 1.6) || (keep && hypot(n2[0], n2[1]) < white + 4) || inside(n2, market)) break
      const f = nearest(n2, len < 20 ? q.s : null)
      if (f && len < 20 && f.d < 17 && abs(sin(f.a - a)) < 0.75) { bad = true; break }
      if (f && f.d < 8.5) { r.push(f.p); joined = true; len += 6; break }
      if (f && len > 20 && f.d < lots.deep * 0.52 && abs(sin(f.a - a)) < 0.42) break
      r.push(n2); p = n2; len += 6
    }
    if (bad || len < 20 || (!joined && len < 32)) continue
    sow(addStreet(r, laneW - (len < 60 ? 0.8 : 0), max(q.e, q.s.t), 'street'))
  }

  // --- 6. Дома вдоль улиц, фасадом к дороге ---
  const homes = [], grid = new Cells(16), greens = []
  const fits = (r, wetPad = 2.6, roadPad = 0.45) => {
    if (r.some((p) => wet(p) < wetPad) || (keep && r.some((p) => hypot(p[0], p[1]) < white + 10.5))) return false
    const b = box(r)
    if (hit(r, market, 1.6) || sites.some((s) => abs(s.x - r[0][0]) < 90 && abs(s.y - r[0][1]) < 90 && hit(r, s.r, 1.4))) return false
    for (const h of grid.near(...b)) if (hit(r, h.r, 0.05)) return false
    for (const q of segs.near(...b)) if (segRect(q.a, q.b, r, q.s.w / 2 + roadPad) < q.s.w / 2 + roadPad) return false
    return true
  }
  const settle = (r, e, extra) => { const h = { r, e, ...extra }; homes.push(h); grid.add(h, ...box(r)); return h }
  const yards = o.lots === 'yards' || village, pad = spec.walled && (shore || river) ? (shore ? 13 : 6.5) : 3
  const build = (s, from, to, zone) => {
    const l = lineLen(s.r)
    for (const side of [-1, 1]) for (let d = 1.5 + rnd() * 2; d < l - 4;) {
      const e0 = reach(along(s.r, d).p)
      if (zone === 'in' ? e0 > 1 : e0 < from || e0 > to) { d += 6; continue }
      const rich = e0 < 0.45, F = yards ? 7.5 + rnd() * 4.5 : rich ? 6.2 + rnd() * 3 : 6.6 + rnd() * 4.6, D = yards ? 6.5 + rnd() * 3 : rich ? 10 + rnd() * 3.4 : 8.6 + rnd() * 3
      if (zone === 'in' ? rnd() < max(0, e0 - 0.62) * 0.5 : rnd() < 0.22) { d += F * 0.8; continue }
      const A = along(s.r, d).p, B = along(s.r, min(l, d + F)).p, a = atan2(B[1] - A[1], B[0] - A[0]), back = s.w / 2 + 0.8 + (yards || zone === 'out' ? 1 + rnd() * 3 : rnd() * 0.25) + D / 2
      const x = (A[0] + B[0]) / 2 - sin(a) * back * side, y = (A[1] + B[1]) / 2 + cos(a) * back * side, r = rect(x, y, F - 0.12, D, a + (side > 0 ? PI : 0))
      if ((zone === 'in' && reach([x, y]) > 1.02) || !fits(r, zone === 'in' && spec.walled ? pad : 3)) { d += 1.6; continue }
      const h = settle(r, max(s.t * 0.9, e0), { x, y, a: a + (side > 0 ? PI : 0), L: F, W: D })
      if (yards || (zone === 'out' && rnd() < 0.7)) { const t = D / 2 + 1 + 5.5, gr = rect(x - sin(a) * t * side, y + cos(a) * t * side, F * 1.15, 10, a); if (fits(gr, 3, 1)) { greens.push({ r: gr, e: h.e }); grid.add({ r: gr }, ...box(gr)) } }
      d += F + (yards ? 3.5 + rnd() * 6 : zone === 'out' ? 2 + rnd() * 6 : rnd() < 0.13 ? 2.6 : 0.08)
    }
  }
  const order = streets.slice().sort((a, b) => a.t - b.t || a.id - b.id)
  for (const s of order) if (s.kind !== 'bridge') build(s, 0, 1, 'in')
  // дворы: в середине города пустое место за домом быстро застраивают
  if (!yards) for (const h of homes.slice()) {
    if (rnd() > (o.lots === 'court' ? 0.95 : 0.8 - h.e * 0.75)) continue
    const L = o.lots === 'court' ? h.L : 4.6 + rnd() * 2.6, W = 4.8 + rnd() * 2.4, t = h.W / 2 + W / 2 + (o.lots === 'court' ? 0.1 : 1.6 + rnd() * 2)
    const x = h.x + sin(h.a) * t, y = h.y - cos(h.a) * t, r = rect(x, y, L - 0.1, W, h.a); if (reach([x, y]) < 1.02 && fits(r, spec.walled ? pad : 3, 1)) settle(r, min(1, h.e + 0.22), { x, y, a: h.a, L, W, back: 1 })
  }
  return { o, R, N, rnd, nz, homes, greens, streets, roads, sites, market, M, keep, rivers, waters, river, shore, wet, reach, across, rise, place, free, fits, build, settle, segs, grid, addStreet, nearestAny, along, flow, uv, U, V, slope, notes, village, hand, k, dMarket }
}

// ---------- город целиком ----------
export function planCity(o) {
  const N = o.houses, village = N < 60, walled = o.walls === 'none' ? 0 : o.walls === 'auto' ? Number(N >= 110) : 1
  const white = o.castle === 'white' && N >= 250 ? clamp(24 + sqrt(N) * 1.5, 38, 75) : 0
  const wonder = white ? null : wonderOf(o)
  const kinds = [...(wonder ? [wonder] : []), ...(o.castle !== 'none' && !white ? ['castle'] : []), ...(o.temple ? ['cathedral'] : []), ...(o.hall ? ['townhall'] : []), ...o.extra.filter((k) => PLACES[k])]
  const k = clamp(N / 520 + 0.36, 0.42, 1), big = (o.plots ?? []).reduce((s, q) => s + (q.zone === 'out' ? 0 : (q.L + 8) * (q.W + 8)), 0) + kinds.reduce((s, q) => { const [L, W] = MON_SIZE[q === 'townhall' ? 'hall' : q] ?? [16, 11]; return s + (L * k + 8) * (W * k + 8) }, 0)
  const around = AROUND[o.around] ?? 1, spec = { kinds, walled, keepR: white, around }, out = N < 90 ? 0 : walled ? 0.13 : 0.08, need = round(N * (1 - out))
  let R = sqrt((need * ({ row: 118, court: 122, yards: 330 }[o.lots] ?? 120) * (village ? 1.25 : 1) + big * 1.4) / PI) + white * 0.75, C = null
  for (let i = 0, lo = 0; i < 9; i++) {
    const c = grow(o, R, spec), n = c.homes.length
    if (n >= need && (!C || C.homes.length < need || R < C.R)) C = c
    else if (!C || (C.homes.length < need && n > C.homes.length)) C = c
    if (n >= need && n <= need * 1.09) break
    if (n < need) lo = max(lo, R)
    const next = R * clamp(sqrt((need * 1.045) / max(1, n)), 0.82, 1.35)
    R = next <= lo ? lo * 1.03 : next
  }
  const { homes, streets, roads, sites, market, wet, reach, rnd } = C
  // лишние дома — самые дальние
  homes.sort((a, b) => a.e - b.e); homes.splice(need)
  homes.forEach((h) => (h.born = h.e < 0.42 ? 4 : 5)); sites.forEach((s) => (s.born = 3))

  // --- 7. Стены по тому, что выросло ---
  let wall = null, gates = []
  const pts = [...homes.flatMap((h) => h.r), ...sites.flatMap((s) => s.r), ...market, ...(C.keep ? rect(0, 0, white * 2.3, white * 2.3, 0) : [])], c0 = [0, 1].map((j) => pts.reduce((s, p) => s + p[j], 0) / pts.length)
  const lanes = streets.filter((s) => s.kind !== 'main').flatMap((s) => s.r).filter((p) => reach(p) < 1.05 && wet(p) > 0)
  const n = clamp(round((C.R * 6.6) / 40), 9, 44)
  let far = new Array(n).fill(0)
  const push = (p, extra) => { const a = ((atan2(p[1] - c0[1], p[0] - c0[0]) / (2 * PI)) * n + n) % n, d = hypot(p[0] - c0[0], p[1] - c0[1]) + extra; for (const i of [floor(a) % n, ceil(a) % n]) far[i] = max(far[i], d) }
  pts.forEach((p) => push(p, 0)); lanes.forEach((p) => push(p, 1))
  for (let q = 0; q < 2; q++) far = far.map((v, i) => max(v, (far[(i + n - 1) % n] + far[(i + 1) % n]) * 0.47, C.R * 0.25))
  const off = (walled ? 8.5 : 4) / cos(PI / n)
  let ring = far.map((v, i) => { const a = (i / n) * 2 * PI, at = (d) => [c0[0] + cos(a) * d, c0[1] + sin(a) * d]; let d = v + off; if (C.shore) while (d > 10 && wet(at(d)) < 5) d -= 1; return at(d) })
  if (walled) {
    for (const s of roads) for (let i = 1; i < s.r.length; i++) for (let j = 0; j < ring.length; j++) {
      const a = ring[j], b = ring[(j + 1) % ring.length], t = cuts(s.r[i - 1], s.r[i], a, b); if (t === null) continue
      const g = [lerp(s.r[i - 1][0], s.r[i][0], t), lerp(s.r[i - 1][1], s.r[i][1], t)]; if (gates.some((q) => hypot(q.p[0] - g[0], q.p[1] - g[1]) < 40) || wet(g) < 8) continue
      let dir = atan2(s.r[i][1] - s.r[i - 1][1], s.r[i][0] - s.r[i - 1][0]); if (cos(dir) * (g[0] - c0[0]) + sin(dir) * (g[1] - c0[1]) < 0) dir += PI
      const wallA = atan2(b[1] - a[1], b[0] - a[0]), e = clamp(wrap(dir + PI / 2 - wallA + (cos(dir + PI / 2 - wallA) < 0 ? PI : 0)), -0.5, 0.5) + wallA
      gates.push({ p: g, a: dir, e, w: s.w + 1, main: gates.length ? 0 : 1, road: s })
    }
    // у ворот стена встаёт поперёк дороги
    for (const g of gates) {
      const A = [g.p[0] - cos(g.e) * 13, g.p[1] - sin(g.e) * 13], B = [g.p[0] + cos(g.e) * 13, g.p[1] + sin(g.e) * 13], ang = (p) => atan2(p[1] - c0[1], p[0] - c0[0])
      ring = ring.filter((p) => p.gate || hypot(p[0] - g.p[0], p[1] - g.p[1]) > 24); A.gate = B.gate = 1; ring.push(A, B); ring.sort((p, q) => ang(p) - ang(q))
    }
    wall = ring
    for (const s of streets) if (s.kind === 'main') for (const g of gates) if (g.road === s) s.gate = g
    // дома, которые стена задела бы у ворот, не строят
    for (let i = homes.length - 1; i >= 0; i--) for (let j = 0; j < ring.length; j++) if (segRect(ring[j], ring[(j + 1) % ring.length], homes[i].r) < 4) { homes.splice(i, 1); break }
  }
  const outside = (r, pad) => !wall || (r.every((p) => !inside(p, ring)) && ring.every((a, i) => segRect(a, ring[(i + 1) % ring.length], r) > pad))

  // --- 8. Посад за воротами ---
  const suburb = N - homes.length
  if (suburb > 0) {
    const before = homes.length, keep = C.fits
    for (const s of roads) C.build(s, wall ? 0.7 : 1, 1.75, 'out')
    const extra = homes.splice(before).filter((h) => outside(h.r, 13) && (wall || h.e > 0.98)).sort((a, b) => a.e - b.e).slice(0, suburb)
    extra.forEach((h) => { h.born = 7; h.suburb = 1; homes.push(h) })
    C.greens = C.greens.filter((q) => outside(q.r, 9) || q.r.every((p) => inside(p, ring)))
  }
  const busy = homes.map((h) => h.r)

  // --- 9. Округа: каждый промысел у своего сырья ---
  const farms = [], NEAR = {
    inn: [(q) => -q.road() / 12 - abs(q.e - 1.28) * 3, 'У дороги за воротами: сюда успевают те, кто не попал в город до закрытия.'],
    farm: [(q) => -abs(q.e - 1.5) * 1.2 - q.road() / 70 - C.slope * max(0, q.up) * 0.8 - farms.reduce((s, f) => s + max(0, 1.4 - hypot(f.x - q.p[0], f.y - q.p[1]) / (C.R * 0.6)), 0), 'Посреди своих полей, но с дорогой на рынок.'],
    barn: [(q) => (farms[0] ? -min(...farms.map((f) => abs(hypot(f.x - q.p[0], f.y - q.p[1]) - 26))) / 12 : -abs(q.e - 1.4)), 'Рядом с хутором: зерно не возят дважды.'],
    cowshed: [(q) => (farms[0] ? -min(...farms.map((f) => abs(hypot(f.x - q.p[0], f.y - q.p[1]) - 30))) / 14 : -abs(q.e - 1.4)), 'У хутора и выгона.'],
    pigsty: [(q) => (farms[0] ? -min(...farms.map((f) => abs(hypot(f.x - q.p[0], f.y - q.p[1]) - 34))) / 14 : -abs(q.e - 1.4)) + q.down * 0.2, 'С подветренной стороны от жилья.'],
    mill: [(q) => q.up * 0.5 - abs(q.e - 1.35) * 1.6 + (q.w > 30 ? 0.3 : 0), 'На открытом месте, где ветер ничто не держит.'],
    watermill: [(q) => (q.w > 6 ? -90 : -q.down * 0.7 - abs(q.e - 1.25) * 1.5), 'Выше города по течению: колесу нужна чистая быстрая вода.'],
    tannery: [(q) => (C.river || C.shore ? -max(0, q.w - 4) / 10 : 0) + q.down * 1.1 - abs(q.e - 1.25), 'Ниже по течению: запах и грязная вода не идут в город.'],
    sawmill: [(q) => (C.river ? -max(0, q.w - 4) / 14 : 0) - abs(q.e - 1.6) - q.road() / 160, 'У кромки леса: брёвна тяжелее досок.'],
    mine: [(q) => q.up * 1.5 - abs(q.e - 1.75) * 0.8, 'У подножия гор: жила выходит здесь на поверхность.'],
    quarry: [(q) => q.up * 1.3 - abs(q.e - 1.55), 'Камень для стен брали как можно ближе.'],
    smithy: [(q) => -q.road() / 14 - abs(q.e - 1.18) * 3, 'За воротами: от горна не загорится город, а подкова нужна каждому возу.'],
    granary: [(q) => (farms[0] ? -min(...farms.map((f) => abs(hypot(f.x - q.p[0], f.y - q.p[1]) - 22))) / 14 : -q.road() / 40), 'На столбах, чтобы не добрались мыши.'],
    graveyard: [(q) => -abs(q.e - 1.3) * 2 - abs(q.road() - 40) / 60 - (q.w < 25 ? 0.6 : 0), 'За чертой города и подальше от воды.']
  }
  C.free0 = C.free
  const list = (o.outside ?? []).filter((q) => OUTSIDE[q]), fs = list.includes('farm') ? clamp(round(N / 110), 1, 6) : 0
  const queue = [...new Array(fs).fill('farm'), ...list.filter((q) => q !== 'farm')]
  if (fs > 2) for (const q of ['barn', 'cowshed', 'pigsty', 'mill']) if (list.includes(q)) for (let i = 1; i < min(3, fs / 1.6); i++) queue.push(q)
  for (const kind of queue) {
    if (kind === 'watermill' && !C.river) { C.notes.push('Водяная мельница: нужна река.'); continue }
    const [L, W] = MON_SIZE[kind], [rule, why] = NEAR[kind]
    const s = C.place(kind, 'out', (q) => { const r = rect(q.p[0], q.p[1], L + 6, L + 6, 0); return !outside(r, 14) || [...C.grid.near(...box(r))].some((h) => hit(r, h.r, 3)) ? -99 : rule(q) }, L, W, { why, born: 8 })
    if (!s) C.notes.push(`${OUTSIDE[kind]}: не нашлось свободного места.`)
    else if (kind === 'farm') farms.push(s)
  }
  const born = new Set(sites.filter((s) => s.born === 8))
  // проезды к округе не должны резать дома и стену
  for (let i = streets.length - 1; i >= 0; i--) { const s = streets[i]; if (s.kind === 'lane' && s.e !== 0 && s.t > 1.05) { s.born = 8; if (busy.some((h) => s.r.some((p, j) => j && abs(p[0] - h[0][0]) < 60 && segRect(s.r[j - 1], p, h) < 1.6)) || (wall && s.r.some((p, j) => j && ring.some((a, m) => cuts(s.r[j - 1], p, a, ring[(m + 1) % ring.length]) !== null)))) streets.splice(i, 1) } }
  const fields = [], fieldN = round(clamp(N / 16, village ? 6 : 8, 44) * sqrt(around) * (o.fields ?? 1))
  for (let i = 0; i < 1400 && fields.length < fieldN; i++) {
    const f = farms.length && rnd() < 0.7 ? farms[floor(rnd() * farms.length)] : null, a = rnd() * 6.283, d = f ? 22 + rnd() * 95 : C.R * (1.15 + rnd() * 0.95 * around), p = [(f?.x ?? 0) + cos(a) * d, (f?.y ?? 0) + sin(a) * d], e = reach(p)
    if (e < 1.12 || e > 1.2 + 1.1 * around || (C.slope && C.rise(p) > (C.slope > 0.7 ? 0.5 : 1.3))) continue
    const q = C.nearestAny(p); if (q.d > 130) continue
    const A = q.s.r[q.i - 1], B = q.s.r[q.i], r = rect(p[0], p[1], 38 + rnd() * 50, 20 + rnd() * 16, atan2(B[1] - A[1], B[0] - A[0]) + (rnd() < 0.3 ? PI / 2 : 0))
    if (i < 900 && !f && fields.length > 3 && !fields.some((h) => hypot(h[0][0] - p[0], h[0][1] - p[1]) < 95)) continue
    // поле длинное: река может пройти между его углами
    if ([0.17, 0.33, 0.5, 0.67, 0.83].some((u) => [0.25, 0.5, 0.75].some((v) => C.wet([0, 1].map((c) => (r[0][c] * (1 - u) + r[1][c] * u) * (1 - v) + (r[3][c] * (1 - u) + r[2][c] * u) * v)) < 5))) continue
    if (!C.free(r, 2.5, 3) || !outside(r, 16) || busy.some((h) => hit(r, h, 5)) || fields.some((h) => hit(r, h, 1.5)) || C.greens.some((h) => hit(r, h.r, 2))) continue
    fields.push(r)
  }

  // --- пристани ---
  const planks = []
  if (C.shore && !o.hand?.shore?.gap) for (let t = -C.R * 0.62, m = 0; t <= C.R * 0.62 && m < 8; t += clamp(C.R * 0.24, 26, 60)) { const v = C.shore.f(t), L = 20 + rnd() * 14; planks.push({ r: [C.uv(t, v - 4), C.uv(t + 2, v + L)], w: village ? 2.8 : 4.2 }); m++ }
  else if (C.river) for (let d = 0, l = lineLen(C.river.r), last = -99; d < l; d += 8) { const { p, a } = along(C.river.r, d); if (reach(p) > 0.85 || d - last < 74 || rnd() < 0.6) continue; const side = C.across([p[0] - sin(a) * C.river.w, p[1] + cos(a) * C.river.w]) ? -1 : 1, h = C.river.w / 2, q = (v) => [p[0] - sin(a) * v * side, p[1] + cos(a) * v * side]; if (C.nearestAny(p).d < 14 || busy.some((b) => segRect(q(h + 3), q(h * 0.35), b) < 1)) continue; planks.push({ r: [q(h + 2.5), q(h * 0.35)], w: 2.8 }); last = d }

  return { ...C, homes, wall, ring, gates, fields, planks, c0, walled, farms, born, story: tell(C, { N, homes, gates, walled, planks, fields, farms, sites, village, suburb }) }
}

// ---------- рассказ по шагам ----------
function tell(C, q) {
  const o = C.o, river = !!C.river, sea = !!C.shore, S = []
  const add = (step, title, text) => S.push({ step, title, text })
  add(0, 'Место', [sea ? 'Бухта закрыта от ветра, глубина подходит к самому берегу.' : river ? 'Река даёт воду, рыбу и дорогу для барж. Здесь её удобнее всего перейти.' : 'Воды рядом нет, поселение живёт от дорог и колодцев.', o.land === 'rocky' ? 'С одной стороны встаёт гора: оттуда не нападут.' : o.land === 'hills' ? 'Склон сухой, весной его не топит.' : 'Земля ровная, пашня начинается сразу за домами.'].join(' '))
  add(1, 'Дороги', `${C.roads.length} ${C.roads.length === 1 ? 'дорога пришла' : 'дороги пришли'} раньше домов. ${o.land === 'plain' ? 'Они идут коротким путём' : 'Они огибают крутизну'}${river ? ' и сходятся к переправе.' : '.'}`)
  add(2, 'Рынок', `Где дороги встретились, встали возы. ${river ? 'Перед мостом все ждут, поэтому торг начался здесь.' : sea ? 'Рядом причалы: товар с воды продают сразу.' : 'Так появилась площадь.'}`)
  const names = q.sites.filter((s) => s.born === 3).map((s) => PLACES[s.kind]?.toLowerCase()).filter(Boolean)
  if (names.length || C.keep) add(3, 'Власть, вера, ремесло', `Большим зданиям нужно много земли, поэтому они заняли места раньше домов: ${[...(C.keep ? ['белая цитадель'] : []), ...new Set(names)].join(', ')}. Щёлкните здание, чтобы узнать, почему оно именно там.`)
  const old = q.homes.filter((h) => h.born === 4).length
  add(4, q.village ? 'Первые дворы' : 'Старый город', `Первые ${old} домов встали ближе всего к рынку. ${q.village ? 'У каждого двор и огород.' : 'Место у площади дорогое, поэтому фасады узкие, а дома длинные.'}`)
  const more = q.homes.filter((h) => h.born === 5).length
  if (more) add(5, 'Рост', `Ещё ${more} домов. Улицы отходят от дорог и держатся на расстоянии двух участков друг от друга. ${{ rings: 'Новые улицы идут вокруг рынка кольцами.', bends: 'Их никто не чертил: они повторяют старые тропы.', grid: 'Кварталы нарезал землемер, поэтому они прямые.', terrace: 'Длинные улицы идут поперёк склона: по ним легко везти воз.', shore: 'Длинные улицы идут вдоль берега, короткие спускаются к воде.', canal: 'Между улицами прорыли каналы, товар возят лодками.' }[o.streets]}`)
  if (q.walled) add(6, 'Стены', `Стену повели по краю того, что уже построено. Ворот ${q.gates.length}: по одним на каждую дорогу.`)
  if (q.suburb > 0) add(7, 'Посад', `Внутри стало тесно${q.walled ? ', а за стеной не берут городской налог' : ''}. ${q.suburb} домов вытянулись вдоль дорог.`)
  add(8, 'Округа', `Город кормят ${q.fields.length} полей${q.farms.length ? ` и хутора: ${q.farms.length}` : ''}. Каждый промысел встал у своего сырья.`)
  return S
}
