// Прогон планировщика: все формы, улицы, воды и размеры. Дома не должны пересекаться, а город — получаться пустым.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { makeCity, pairs } from '../src/city/make.js'
import { CULTURES, DEFAULTS, FORMS, STREETS, SIZES, randomOptions } from '../src/city/options.js'
const sat = (A, B) => { for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0]; const pr = (R) => R.map((p) => p[0] * nx + p[1] * ny), u = pr(A), v = pr(B), l = Math.hypot(nx, ny) || 1; if (Math.max(...u) - Math.min(...v) < 3 * l || Math.max(...v) - Math.min(...u) < 3 * l) return false } return true }
// варианты делятся между четырьмя потоками
const PARTS = 4
if (isMainThread) {
  const res = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: i, argv: process.argv.slice(2) }).on('message', ok).on('error', no))))
  const bad = res.reduce((s, q) => s + q.bad, 0)
  console.log(`городов ${res.reduce((s, q) => s + q.n, 0)}, плохих ${bad}, самый долгий ${Math.max(...res.map((q) => q.slow)).toFixed(0)} мс, культур ${Object.keys(CULTURES).length}`)
  process.exit(bad ? 1 : 0)
}
let bad = 0, n = 0, slow = 0, turn = 0
const run = (label, o) => {
  if (turn++ % PARTS !== workerData) return
  const t = performance.now()
  let c
  try { c = makeCity({ ...DEFAULTS, ...o }) } catch (e) { bad++; return console.log('ОШИБКА', label, e.message) }
  const ms = performance.now() - t; slow = Math.max(slow, ms); n++
  c.scene.droof = 0
  const text = JSON.stringify(c), B = c.buildings.map((b) => pairs(b.slice(2))), cells = new Map(); let cross = 0
  B.forEach((r, i) => { const x = Math.floor(r[0][0] / 60), y = Math.floor(r[0][1] / 60); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of cells.get(`${x + a},${y + b}`) ?? []) if (sat(r, B[j])) cross++; const k = `${x},${y}`; cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i]) })
  const want = o.houses ?? DEFAULTS.houses, ok = c.buildings.length > want * 0.55 && c.buildings.length < want * 1.6 && cross <= 2 && !/null/.test(text) && c.born.length === c.buildings.length && c.floors.length === c.buildings.length && c.story.length > 5
  if (!ok) bad++
  if (!ok || process.argv.includes('-v')) console.log(ok ? 'ок ' : 'НЕТ', label, `домов ${c.buildings.length} из ${want}, пересечений ${cross}, мест ${c.landmarks.length}, ворот ${c.scene.gates.length}, ${ms.toFixed(0)} мс`)
}
for (const form of Object.keys(FORMS)) for (const streets of Object.keys(STREETS)) for (const water of ['none', 'river', 'sea']) run(`${form}/${streets}/${water}`, { form, streets, water, seed: 'a' })
for (const size of Object.keys(SIZES)) for (const castle of ['none', 'castle', 'white']) run(`${size}/${castle}`, { houses: SIZES[size].houses, size, castle, seed: 'b', walls: 'high' })
for (let i = 0; i < 60; i++) run(`случайный ${i}`, randomOptions(undefined, i))
parentPort.postMessage({ bad, n, slow })
