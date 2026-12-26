// Помощник для осмотра в 3D на сервере разработки: await import('/test/look.js')
const F = window.forge, wait = (ms) => new Promise((r) => setTimeout(r, ms)), ready = async (old) => { for (let i = 0; i < 80 && (!F.view.city || F.view.city === old); i++) await wait(300); await wait(1200) }
window.see = async (tx, ty, tz, x, y, z) => { const v = F.view, dx = tx - x, dy = ty - y, dz = tz - z; document.querySelector('[data-m=fly]').click(); v.cam.position.set(x, y, z); v.walk.yaw = Math.atan2(-dx, -dz); v.walk.pitch = Math.atan2(dy, Math.hypot(dx, dz)); await wait(1800) }
window.site = async (kind, d = 26, h = 12, n = 0) => { const k = F.view.city.k, s = F.city.scene.sites.filter((q) => q.kind === kind)[n]; if (!s) return F.city.scene.sites.map((q) => q.kind).join(); const x = s.x / k, z = s.y / k, y = F.view.city.heightAt(x, z); await see(x, y + 3, z, x + s.fx * d + s.fy * d * 0.4, y + h, z + s.fy * d - s.fx * d * 0.4); return s.kind }
window.over = async (d = 380, h = 150) => { const c = F.view.city.center, y = F.view.city.heightAt(...c); await see(c[0], y, c[1], c[0] - d * 0.7, y + h, c[1] + d * 0.7) }
window.town = async (q) => { const old = F.view.city; F.setO({ hand: null, ...q }); await F.make(); await ready(old); return F.city.name + ' ' + F.city.buildings.length }
window.start = async () => { document.querySelector('[data-v=city]').click(); await ready() }
// Ревизия висящих предметов: запоминает каждый брусок и бочку, склеивает касающиеся и ищет группы без опоры на землю или дом
const REC = []; let patched = false
// Предметы, вошедшие друг в друга или в чужой дом: сравнивает повёрнутые брусья разных мастеров глубже 12 см
const deep = (a, b) => { let m = Math.min(a.y + a.h - b.y, b.y + b.h - a.y); for (const r of [a.rot, a.rot + Math.PI / 2, b.rot, b.rot + Math.PI / 2]) { const c = Math.cos(r), s = Math.sin(r), half = (o) => Math.abs(o.sx * (Math.cos(o.rot) * c + Math.sin(o.rot) * s)) + Math.abs(o.sz * (-Math.sin(o.rot) * c + Math.cos(o.rot) * s)); m = Math.min(m, half(a) + half(b) - Math.abs((a.x - b.x) * c + (a.z - b.z) * s)) } return m }
const clashes = (L, cells, homes, grid, key) => {
  const seen = new Set(), out = new Map(), who = (o) => o.at.split(' < ').map((q) => q.split(':')[0]).filter((q) => q !== 'box' && !/^(at|line|quad)$/.test(q))[0] || o.at, put = (k, o, d) => { const q = out.get(k) || out.set(k, { n: 0, pair: k, deep: 0 }).get(k); q.n++; if (d > q.deep) { q.deep = +d.toFixed(2); q.spot = [o.x, o.y, o.z].map((v) => +v.toFixed(1)) } }
  for (const list of cells.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = L[list[i]], b = L[list[j]]; if (Math.abs(a.x - b.x) > a.hx + b.hx || Math.abs(a.z - b.z) > a.hz + b.hz) continue
    const wa = who(a), wb = who(b); if (wa === wb) continue
    if (Math.abs(a.x) < 20 && Math.abs(a.z) < 20) continue // заготовки моделей лежат в начале координат
    if (/buildQuays|gatehouse|buildWalls|tower|citadel|bridge/i.test(a.at) && /buildQuays|gatehouse|buildWalls|tower|citadel|bridge/i.test(b.at)) continue
    if (/buildHouse/.test(a.at) && /buildHouse/.test(b.at)) continue
    const id = Math.min(list[i], list[j]) * 1e6 + Math.max(list[i], list[j]); if (seen.has(id)) continue; seen.add(id)
    const d = deep(a, b); if (d > 0.12) put([a.at, b.at].sort().join('  ×  '), a, d)
  }
  return [...out.values()].sort((a, b) => b.n - a.n)
}
window.audit = async (q) => {
  const { Bucket } = await import('/src/engine/city3d.js')
  if (!patched) {
    patched = true
    const { box, cyl } = Bucket.prototype
    const keep = (x, y, z, hx, hz, h, col, kind, sx, sz, rot) => REC.push({ x, y, z, hx, hz, h, col, kind, sx, sz, rot, at: new Error().stack.split('\n').slice(3, 6).map((s) => (s.match(/at (\S+).*?:(\d+):\d+\)?$/) || []).slice(1).join(':')).join(' < ') })
    Bucket.prototype.box = function (x, y, z, sx, sy, sz, col, rot = 0) { const c = Math.abs(Math.cos(rot)), n = Math.abs(Math.sin(rot)); keep(x, y, z, (sx * c + sz * n) / 2, (sx * n + sz * c) / 2, sy, col, 'box', sx / 2, sz / 2, rot); return box.apply(this, arguments) }
    Bucket.prototype.cyl = function (x, y, z, r, h, n, col, r2 = r) { const m = Math.max(r, r2); keep(x, y, z, m, m, h, col, 'cyl', m * 0.85, m * 0.85, 0); return cyl.apply(this, arguments) }
  }
  REC.length = 0
  if (q) await town(q)
  const v = F.view.city, k = v.k, H = v.heightAt, L = REC.slice(), up = L.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  const homes = F.city.buildings.map((b) => { const p = []; for (let i = 2; i < b.length; i += 2) p.push([b[i] / k, b[i + 1] / k]); return p })
  const grid = new Map(), key = (x, z) => Math.floor(x / 8) * 9973 + Math.floor(z / 8)
  homes.forEach((p, i) => { const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { const g = key(c[0] + a * 8, c[1] + b * 8); (grid.get(g) || grid.set(g, []).get(g)).push(i) } })
  const nearHome = (x, z, r) => (grid.get(key(x, z)) || []).some((i) => { const p = homes[i]; let inside = false, best = 1e9; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const [x1, z1] = p[a], [x2, z2] = p[b]; if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) inside = !inside; const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2 || 1))); best = Math.min(best, Math.hypot(x - x1 - (x2 - x1) * t, z - z1 - (z2 - z1) * t)) } return inside || best < r })
  const cells = new Map(); L.forEach((o, i) => { for (let a = Math.floor((o.x - o.hx) / 4); a <= Math.floor((o.x + o.hx) / 4); a++) for (let b = Math.floor((o.z - o.hz) / 4); b <= Math.floor((o.z + o.hz) / 4); b++) { const g = a * 9973 + b; (cells.get(g) || cells.set(g, []).get(g)).push(i) } })
  const E = 0.1
  for (const list of cells.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = L[list[i]], b = L[list[j]]; if (Math.abs(a.x - b.x) < a.hx + b.hx + E && Math.abs(a.z - b.z) < a.hz + b.hz + E && a.y < b.y + b.h + E && b.y < a.y + a.h + E) up[find(list[i])] = find(list[j]) }
  const held = new Set()
  L.forEach((o, i) => { const g = Math.max(H(o.x, o.z), H(o.x - o.hx, o.z - o.hz), H(o.x + o.hx, o.z + o.hz), H(o.x - o.hx, o.z + o.hz), H(o.x + o.hx, o.z - o.hz)); if (o.y < g + 0.08 || nearHome(o.x, o.z, Math.min(1.3, Math.max(o.hx, o.hz) + 0.35))) held.add(find(i)) })
  const bad = new Map(); L.forEach((o, i) => { if (!held.has(find(i))) { const q = bad.get(o.at) || bad.set(o.at, { n: 0, at: o.at, spot: [o.x, o.y, o.z].map((v) => +v.toFixed(1)), over: +(o.y - H(o.x, o.z)).toFixed(1), col: o.col }).get(o.at); q.n++ } })
  // зубцы, ходы стен и набережные стоят на кладке из плоскостей: она в ревизию не попадает
  for (const at of [...bad.keys()]) if (/crenel|crown|gatehouse|gallery|buildWalls|buildQuays|farms/.test(at)) bad.delete(at)
  return { all: L.length, clash: clashes(L, cells, homes, grid, key), bad: [...bad.values()].sort((a, b) => b.n - a.n) }
}
// Взгляд пешехода: n-я точка улиц не дальше r метров от середины
window.walkby = async (n = 0, r = 90, up = 2.2) => { const v = F.view.city, k = v.k, c = v.center, P = []; for (const q of F.city.scene.roads) for (let i = 0; i + 5 < q.r.length; i += 2) { const a = [q.r[i] / k, q.r[i + 1] / k], b = [q.r[i + 4] / k, q.r[i + 5] / k], d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (d < r && d > 25 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 3) P.push([a, b]) } const [a, b] = P[Math.floor((n * 0.618034 % 1) * P.length)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [a[0] + (b[0] - a[0]) / l * 14, a[1] + (b[1] - a[1]) / l * 14]; await see(t[0], v.heightAt(...t) + 2, t[1], a[0], v.heightAt(...a) + up, a[1]) }

// Ревизия нескольких городов в фоне: await sweep([...]) потом window.found
window.sweep = (list) => { window.found = null; const out = []; (async () => { for (const q of list) { const a = await audit(q), short = (s) => s.replace(/https?:\S+?city3d\.js\?t=\d+/g, '~'); out.push(q.culture + ' ' + (q.seed ?? '') + ' предметов ' + a.all, ...a.bad.slice(0, 8).map((x) => '  висит ' + x.n + ' +' + x.over + ' @' + x.spot + ' ' + short(x.at)), ...a.clash.slice(0, 14).map((x) => '  внутри ' + x.n + ' ' + x.deep + ' @' + x.spot + ' ' + short(x.pair))) } window.found = out.join('\n') })(); return 'пошло' }
