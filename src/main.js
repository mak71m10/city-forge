import './style.css'
import Worker from './city/worker.js?worker'
import { STYLES, RACES, weatherNames } from './engine/city3d.js'
import { MON_SIZE } from './engine/layouts.js'
import * as opt from './city/options.js'
import { drawPlan, planFile, path, buildingFill, roofs } from './city/plan.js'
import * as edit from './city/edit.js'
import { View3D } from './view3d.js'

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)]
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const main = $('main'), sheet = $('#sheet'), side = $('#side'), card = $('#card'), tip = $('#tip'), busy = $('#busy')
let o = { ...opt.DEFAULTS, seed: seedWord() }, city = null, sel = null, tool = 'move', stale = false, draft = []
let past = [], next = []
const view = new View3D($('#stage'), {
  pick: (i) => { select(i); if (i !== null) focusOn(i) },
  person: (p) => say(`${p.name ?? p.race ?? 'Житель'}${p.role ? ', ' + p.role : ''}`)
})
function seedWord() { return Math.random().toString(36).slice(2, 8) }

// ---------- настройки ----------
const select_ = (k, list, label) => `<label class="row"><span>${label}</span><select data-k="${k}">${Object.entries(list).map(([v, n]) => `<option value="${v}" ${String(o[k]) === v ? 'selected' : ''}>${esc(n.name ?? n)}</option>`).join('')}</select></label>`
const range = (k, label, min, max, step, show = (v) => v) => `<label class="row"><span>${label}</span><span class="val"><input type="range" data-k="${k}" data-num min="${min}" max="${max}" step="${step}" value="${o[k]}"><output>${show(o[k])}</output></span></label>`
const FORM_ICON = { round: 'M4 14a12 8 0 1 0 24 0a12 8 0 1 0-24 0', blob: 'M6 10Q10 3 17 7T27 10Q29 18 21 20T8 22Q2 17 6 10Z', square: 'M6 5H26V23H6Z', triangle: 'M16 3L28 23H4Z', hexagon: 'M10 4H22L28 14L22 24H10L4 14Z', star: 'M16 2L19 11L29 11L21 16L24 25L16 19L8 25L11 16L3 11L13 11Z', bean: 'M7 6Q16 12 25 6Q31 14 25 22Q16 27 7 22Q1 14 7 6Z', drop: 'M4 14Q8 4 17 6L29 14L17 22Q8 24 4 14Z', cross: 'M12 4H20V10H28V18H20V24H12V18H4V10H12Z' }
const folkNow = () => new Map((o.folk || opt.CULTURES[o.culture].folk).split(',').map((q) => q.split(':')).map(([k, v]) => [k, +v]))
function drawSide() {
  const top = side.scrollTop, folk = folkNow(), village = o.houses < 60
  side.innerHTML = `<div class="go"><button class="main" data-a="make">Построить город</button><button data-a="again">Другой вариант</button><button data-a="luck">Случайный город</button></div>
  <h2>Город</h2>
  ${select_('culture', opt.CULTURES, 'Культура')}<p class="note">${opt.CULTURES[o.culture].note}</p>
  ${select_('size', opt.SIZES, 'Размер')}<p class="note">${opt.SIZES[o.size].folk}</p>
  ${range('houses', 'Домов', 15, 2500, 5)}
  <label class="row"><span>Зерно</span><input data-k="seed" value="${esc(o.seed)}" spellcheck="false"></label>
  <h2>Форма</h2>
  <div class="forms">${Object.entries(opt.FORMS).map(([k, n]) => `<button data-form="${k}" class="${o.form === k ? 'on' : ''}"><svg width="32" height="28"><path d="${FORM_ICON[k]}"/></svg>${n}</button>`).join('')}</div>
  ${select_('streets', opt.STREETS, 'Улицы')}${range('stretch', 'Вытянутость', 1, 2.6, 0.05)}${range('axis', 'Поворот', -90, 90, 1, (v) => v + '°')}${range('roads', 'Дорог', 2, 4, 1)}${select_('lots', opt.LOTS, 'Застройка')}
  <h2>Местность</h2>
  ${select_('water', opt.WATERS, 'Вода')}${select_('land', opt.LANDS, 'Рельеф')}${range('forest', 'Лес', 0, 0.6, 0.02, (v) => Math.round(v * 100 / 0.6) + '%')}
  <h2>Стены и места</h2>
  ${select_('walls', opt.WALLS, 'Стены')}${select_('castle', opt.CASTLES, 'Замок')}
  ${village ? '<p class="note">В деревне остаётся только храм.</p>' : ''}${o.castle === 'white' ? '<p class="note">Цитадель займёт середину города, улицы лягут кольцами. Нужно от 250 домов.</p>' : ''}
  <div class="checks"><label><input type="checkbox" data-k="temple" ${o.temple ? 'checked' : ''}>Храм</label><label><input type="checkbox" data-k="hall" ${o.hall ? 'checked' : ''}>Ратуша</label>
  ${opt.EXTRA.map((k) => `<label><input type="checkbox" data-extra="${k}" ${o.extra.includes(k) ? 'checked' : ''}>${opt.PLACES[k]}</label>`).join('')}</div>
  <h2>Облик домов</h2>
  ${select_('roof', opt.ROOFS, 'Крыша')}${select_('roofMat', opt.ROOF_MATS, 'Кровля')}${select_('wallMat', opt.WALL_MATS, 'Стены домов')}
  ${['roofColor', 'wallColor'].map((k, i) => `<div class="row"><span>${['Цвет крыш', 'Цвет стен'][i]}</span><span class="color"><input type="color" data-k="${k}" aria-label="${['Цвет крыш', 'Цвет стен'][i]}" value="${o[k] || (STYLES[o.culture]?.[i ? 'plaster' : 'roof'] ?? ['#8f5e48'])[0]}"><button data-clear="${k}" ${o[k] ? '' : 'disabled'}>По культуре</button></span></div>`).join('')}
  <h2>Жители</h2>
  ${RACES.map((q) => `<label class="row"><span>${q.name}</span><span class="val"><input type="range" data-folk="${q.id}" min="0" max="100" value="${folk.get(q.id) ?? 0}"><output>${folk.get(q.id) ?? 0}</output></span></label>`).join('')}
  <p class="note"><button data-a="folk" ${o.folk ? '' : 'disabled'}>Состав по культуре</button></p>
  ${city ? `<h2>Кварталы</h2>${city.districts.map((q, i) => `<label class="row"><span>Квартал ${i + 1}</span><input data-quarter="${i}" value="${esc(q.name)}"></label>`).join('')}` : ''}`
  side.scrollTop = top
}
// облик и жители меняются на готовом городе, остальное вступает в силу при новом построении
const LIVE = new Set(['roof', 'roofMat', 'wallMat', 'roofColor', 'wallColor', 'culture', 'forest'])
function setOption(k, v) {
  o[k] = v
  if (k === 'size') o.houses = opt.SIZES[v].houses
  if (k === 'houses') o.size = Object.entries(opt.SIZES).reduce((a, b) => (Math.abs(b[1].houses - v) < Math.abs(a[1].houses - v) ? b : a))[0]
  if (city && LIVE.has(k)) { remember(); city.options[k] = v; if (k === 'culture') { city.scene.style = v; city.options.folk = o.folk } if (k === 'forest') city.scene.forest = +v; changed() }
}
side.addEventListener('input', (e) => { const t = e.target; if (t.type === 'range') t.parentElement.querySelector('output').textContent = t.dataset.k === 'axis' ? t.value + '°' : t.dataset.k === 'forest' ? Math.round(t.value * 100 / 0.6) + '%' : t.value })
side.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset
  if (d.quarter) { remember(); city.districts[+d.quarter].name = t.value; return changed() }
  if (d.extra) o.extra = t.checked ? [...o.extra, d.extra] : o.extra.filter((k) => k !== d.extra)
  else if (d.folk) { const f = folkNow(); f.set(d.folk, +t.value); o.folk = [...f].filter(([, v]) => v > 0).map((q) => q.join(':')).join(',') || 'humans:100'; if (city) { remember(); city.options.folk = o.folk; changed(false) } }
  else if (d.k) setOption(d.k, t.type === 'checkbox' ? t.checked : 'num' in d ? +t.value : t.value)
  drawSide()
})
side.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.form) { o.form = b.dataset.form; drawSide() }
  if (b.dataset.clear) { setOption(b.dataset.clear, ''); drawSide() }
  if (b.dataset.a === 'folk') { o.folk = ''; if (city) { remember(); city.options.folk = ''; changed(false) } drawSide() }
  if (b.dataset.a === 'make') make()
  if (b.dataset.a === 'again') { o.seed = seedWord(); o.name = ''; make() }
  if (b.dataset.a === 'luck') { o = { ...opt.randomOptions(undefined, seedWord()) }; make() }
})

// ---------- построение ----------
let worker = null, job = 0
const wait = (on, t = 'Строю город') => { busy.firstElementChild.textContent = t; busy.classList.toggle('on', on) }
const paint = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 30)))
async function make() {
  side.classList.remove('open'); wait(true)
  worker?.terminate(); worker = new Worker()
  const id = ++job
  const res = await new Promise((ok) => { worker.onmessage = (e) => ok(e.data); worker.onerror = (e) => ok({ id, error: e.message }); worker.postMessage({ id, options: o }) })
  if (id !== job) return
  if (res.error) { wait(false); return say('Город не получился: ' + res.error + '. Попробуйте другое зерно.') }
  if (city) remember()
  load(res.city)
  await build3d(false)
}
function load(c) { city = c; o = { ...opt.DEFAULTS, ...c.options, name: '' }; $('#name').value = c.name; select(null, false); draft = []; redraw(); fit(); drawSide(); store() }
async function build3d(keep = true) {
  stale = false; $('#fresh').hidden = true
  if (main.dataset.view === 'plan') { stale = true; return wait(false) }
  wait(true, keep ? 'Обновляю 3D' : 'Строю город'); await paint()
  try { view.build(city, keep); view.selected = sel } catch (e) { console.error(e); say('3D не построилось: ' + e.message) }
  wait(false)
}
let timer = 0
/** После правки: план сразу, 3D — само, если город небольшой, иначе по кнопке. */
function changed(plan = true) {
  if (plan) redraw()
  store(); stale = true; clearTimeout(timer)
  if (main.dataset.view === 'plan') return
  if (city.buildings.length < 500) timer = setTimeout(() => (dragging ? changed(false) : build3d()), 900)
  else $('#fresh').hidden = false
}
$('#fresh').onclick = () => build3d()
const remember = () => { past.push(JSON.stringify(city)); if (past.length > 40) past.shift(); next = []; buttons() }
const buttons = () => { $('#undo').disabled = !past.length; $('#redo').disabled = !next.length }
function travel(from, to) { if (!from.length) return; to.push(JSON.stringify(city)); city = JSON.parse(from.pop()); o = { ...opt.DEFAULTS, ...city.options }; $('#name').value = city.name; select(null); changed(); drawSide(); buttons() }
$('#undo').onclick = () => travel(past, next); $('#redo').onclick = () => travel(next, past)
let storing = 0
const store = () => { clearTimeout(storing); storing = setTimeout(() => { try { localStorage.setItem('city-forge', JSON.stringify(city)) } catch { /* город больше, чем вмещает браузер */ } }, 600) }
let tipTimer = 0
function say(t) { clearTimeout(tipTimer); if (main.dataset.view === 'city') { $('#who').textContent = t; $('#who').hidden = false; tipTimer = setTimeout(() => ($('#who').hidden = true), 5000) } else { tip.textContent = t; tipTimer = setTimeout(hint, 5000) } }

// ---------- план ----------
let box = { x: 0, y: 0, w: 2048, h: 1400 }, dragging = null
const NS = 'http://www.w3.org/2000/svg', hands = document.createElementNS(NS, 'g')
function redraw() { sheet.innerHTML = drawPlan(city, { STYLES }); sheet.append(hands); handles() }
const frameBox = () => sheet.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`)
function fit() { const w = sheet.clientWidth || 800, h = sheet.clientHeight || 600, k = Math.max(city.w / w, city.h / h) * 1.02; box = { w: w * k, h: h * k, x: city.w / 2 - (w * k) / 2, y: city.h / 2 - (h * k) / 2 }; frameBox(); handles() }
function zoom(f, at = [box.x + box.w / 2, box.y + box.h / 2]) { const w = Math.max(120, Math.min(city.w * 3, box.w / f)), k = w / box.w; box = { x: at[0] - (at[0] - box.x) * k, y: at[1] - (at[1] - box.y) * k, w, h: box.h * k }; frameBox(); handles() }
const point = (e) => { const b = sheet.getBoundingClientRect(); return [box.x + ((e.clientX - b.left) / b.width) * box.w, box.y + ((e.clientY - b.top) / b.height) * box.h] }
const unit = () => box.w / (sheet.clientWidth || 800)
new ResizeObserver(() => { if (!city || !sheet.clientWidth) return; const k = box.w / (sheet.dataset.w || sheet.clientWidth); sheet.dataset.w = sheet.clientWidth; box.w = sheet.clientWidth * k; box.h = sheet.clientHeight * k; frameBox() }).observe(sheet)
function focusOn(i) { const [x, y] = edit.centre(city, i); if (x < box.x || y < box.y || x > box.x + box.w || y > box.y + box.h) { box.x = x - box.w / 2; box.y = y - box.h / 2; frameBox() } }

function handles() {
  if (!city) return
  const u = unit(); let s = ''
  if (sel !== null && city.buildings[sel]) {
    const bad = edit.clashes(city, sel), color = bad ? '#ff6b4a' : '#fff3c4', [x, y] = edit.centre(city, sel), a = edit.angle(city, sel), [, W] = edit.sizeOf(city, sel), r = (W / 2) * city.scene.s + 26 * u
    const hx = x - Math.sin(a) * r, hy = y + Math.cos(a) * r
    s = `<path d="${path(city.buildings[sel].slice(2))}" fill="${color}" fill-opacity="0.35" stroke="${color}" stroke-width="${2.5 * u}" pointer-events="none"/><path d="M${x} ${y}L${hx} ${hy}" stroke="${color}" stroke-width="${1.5 * u}" pointer-events="none"/><circle data-h="turn" cx="${hx}" cy="${hy}" r="${8 * u}" fill="#d0a052" stroke="#20170c" stroke-width="${1.5 * u}" style="cursor:grab"/>`
  }
  if (tool === 'wall') {
    const n = edit.wallNodes(city)
    s += n.map(([x, y], i) => { const b = n[(i + 1) % n.length]; return `<circle data-add="${i}" cx="${(x + b[0]) / 2}" cy="${(y + b[1]) / 2}" r="${5 * u}" fill="#efe4c6" stroke="#20170c" stroke-width="${u}" style="cursor:copy"/>` }).join('')
    s += n.map(([x, y], i) => `<circle data-n="${i}" cx="${x}" cy="${y}" r="${8 * u}" fill="#d0a052" stroke="#20170c" stroke-width="${1.5 * u}" style="cursor:move"/>`).join('')
  }
  if (draft.length) s += `<path d="${path(draft.flat(), false)}" fill="none" stroke="#fff3c4" stroke-width="${3 * u}" stroke-dasharray="${8 * u} ${5 * u}" pointer-events="none"/>${draft.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${4 * u}" fill="#fff3c4" pointer-events="none"/>`).join('')}`
  hands.innerHTML = s
}
function select(i, card_ = true) { sel = i; view.selected = i; handles(); if (card_ || i === null) drawCard() }
const KIND_LIST = { '': 'Обычный дом', ...opt.PLACES }
function drawCard() {
  card.hidden = sel === null || !city?.buildings[sel]
  if (card.hidden) return
  const q = edit.siteOf(city, sel), [L, W] = edit.sizeOf(city, sel), turn = Math.round((edit.angle(city, sel) * 180) / Math.PI)
  card.innerHTML = `<h2>${esc(q?.name || 'Дом')}</h2>${q ? `<label class="row"><span>Имя</span><input data-c="name" value="${esc(q.name)}"></label>` : ''}
  <label class="row"><span>Что это</span><select data-c="kind">${Object.entries(KIND_LIST).map(([k, n]) => `<option value="${k}" ${(q?.kind ?? '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="row"><span>Фасад, м</span><input type="number" min="3" max="200" step="0.5" data-c="L" value="${L.toFixed(1)}"></label><label class="row"><span>Глубина, м</span><input type="number" min="3" max="200" step="0.5" data-c="W" value="${W.toFixed(1)}"></label><label class="row"><span>Поворот, °</span><input type="number" step="5" data-c="turn" value="${turn}"></label>
  ${edit.clashes(city, sel) ? '<p class="bad">Стоит на соседнем доме</p>' : ''}<div class="acts"><button data-c="copy">Копия</button><button data-c="look">Показать в 3D</button><button data-c="del">Удалить</button></div>`
}
card.addEventListener('change', (e) => {
  const k = e.target.dataset.c, v = e.target.value; remember()
  if (k === 'name') edit.rename(city, sel, v)
  if (k === 'kind') { sel = edit.setKind(city, sel, v); if (v) grow(sel, v) }
  if (k === 'L' || k === 'W') { const s = edit.sizeOf(city, sel), n = Math.max(3, Math.min(200, +v || 8)); edit.transform(city, sel, k === 'L' ? { along: n / s[0] } : { across: n / s[1] }) }
  if (k === 'turn') edit.transform(city, sel, { turn: ((+v || 0) * Math.PI) / 180 - edit.angle(city, sel) })
  select(sel); changed()
})
/** Примечательное место получает свой обычный размер. */
const usual = (kind) => { const k = Math.max(0.55, Math.min(1, city.buildings.length / 500 + 0.3)), key = kind === 'townhall' ? 'hall' : kind; return (MON_SIZE[key] ?? [16, 11]).map((v) => Math.max(8, Math.round(v * k))) }
function grow(i, kind) { const s = edit.sizeOf(city, i), n = usual(kind); edit.transform(city, i, { along: n[0] / s[0], across: n[1] / s[1] }) }
card.addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.c
  if (k === 'del') { remember(); edit.remove(city, sel); select(null); changed() }
  if (k === 'copy') { remember(); const j = edit.copy(city, sel); select(j); changed() }
  if (k === 'look') { if (main.dataset.view === 'plan') setView('both').then(() => view.look(sel)); else view.look(sel) }
})

const TOOLS = { move: 'Двигать', house: 'Поставить дом', road: 'Дорога', wall: 'Стена', gate: 'Ворота', erase: 'Стереть' }
const HINT = { move: 'Тяните дом, чтобы переставить. Кружок поворачивает. Пустое место двигает лист.', road: 'Щёлкайте по точкам дороги. Двойной щелчок заканчивает её.', gate: 'Щёлкните по стене: ворота появятся или исчезнут.', erase: 'Щёлкните по дому или дороге, чтобы убрать.' }
let brush = ''
function drawTools() {
  $('.tools').innerHTML = Object.entries(TOOLS).map(([k, n]) => `<button data-t="${k}" class="${tool === k ? 'on' : ''}">${n}</button>`).join('') + (tool === 'house' ? `<select id="brush" style="pointer-events:auto" aria-label="Что поставить">${Object.entries(KIND_LIST).map(([k, n]) => `<option value="${k}" ${k === brush ? 'selected' : ''}>${n}</option>`).join('')}</select>` : '') + (tool === 'wall' && city ? (city.scene.walls.length ? '<button data-t="drop">Снести стены</button>' : '<button data-t="ring">Обвести город стеной</button>') : '')
  sheet.dataset.tool = tool; hint()
}
function hint() { tip.textContent = HINT[tool] ?? (tool === 'house' ? 'Щёлкните по плану, где поставить здание.' : city?.scene.walls.length ? 'Тяните узлы стены. Светлая точка добавит узел, двойной щелчок уберёт.' : 'У города нет стен.') }
$('.tools').addEventListener('click', (e) => {
  const t = e.target.closest('button')?.dataset.t; if (!t) return
  if (t === 'drop' || t === 'ring') { remember(); t === 'drop' ? edit.dropWall(city) : edit.ringWall(city); changed() } else { finishRoad(); tool = t; select(null) }
  drawTools(); handles()
})
$('.tools').addEventListener('change', (e) => { brush = e.target.value })
function finishRoad() { if (draft.length > 1) { remember(); edit.addRoad(city, draft); draft = []; changed() } draft = []; handles() }

const fingers = new Map(); let pinch = 0
sheet.addEventListener('pointerdown', (e) => {
  if (!city) return
  sheet.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); sheet.focus({ preventScroll: true })
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dragging?.saved) { past.pop(); buttons() } dragging = null; return }
  const p = point(e), t = e.target, d = t.dataset, b = d.b !== undefined ? +d.b : null, pan = { type: 'pan', from: [e.clientX, e.clientY], box: { ...box }, moved: 0, hit: b, p }
  if (e.button === 1 || e.button === 2) dragging = pan
  else if (d.h === 'turn') { remember(); dragging = { type: 'turn', saved: true } }
  else if (d.n !== undefined) { remember(); dragging = { type: 'node', i: +d.n, saved: true } }
  else if (d.add !== undefined) { remember(); const n = edit.wallNodes(city); n.splice(+d.add + 1, 0, p); keepGates(n); dragging = { type: 'node', i: +d.add + 1, saved: true } }
  else if (tool === 'move' && b !== null) { select(b); dragging = { type: 'move', last: p, start: p, moved: false } }
  else dragging = pan
  sheet.classList.toggle('pan', dragging.type === 'pan')
})
// новый узел меняет счёт отрезков, поэтому ворота просто остаются на своих местах
function keepGates(n) { const g = structuredClone(city.scene.gates); edit.setWall(city, n); city.scene.gates = g }
sheet.addEventListener('pointermove', (e) => {
  if (!city) return
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY])
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(l / pinch, point({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 })); pinch = l; return }
  if (!dragging) return
  const p = point(e), g = dragging
  if (g.type === 'pan') { const k = unit(), dx = e.clientX - g.from[0], dy = e.clientY - g.from[1]; g.moved = Math.max(g.moved, Math.hypot(dx, dy)); if (g.moved > 4) { box.x = g.box.x - dx * k; box.y = g.box.y - dy * k; frameBox() } }
  if (g.type === 'move') {
    if (!g.moved && Math.hypot(p[0] - g.start[0], p[1] - g.start[1]) < 3 * unit()) return
    if (!g.moved) { remember(); g.moved = g.saved = true }
    edit.transform(city, sel, { dx: p[0] - g.last[0], dy: p[1] - g.last[1] }); g.last = p; live()
  }
  if (g.type === 'turn') { const [x, y] = edit.centre(city, sel); let a = Math.atan2(p[1] - y, p[0] - x) - Math.PI / 2; if (e.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12); edit.transform(city, sel, { turn: a - edit.angle(city, sel) }); live() }
  if (g.type === 'node') { const n = edit.wallNodes(city); n[g.i] = p; edit.setWall(city, n); const w = sheet.querySelector('.walls path'); w?.setAttribute('d', path(city.scene.walls[0].r, false)); handles() }
})
const live = () => { const el = sheet.querySelector(`[data-b="${sel}"]`), b = city.buildings[sel]; el?.setAttribute('d', path(b.slice(2))); const [f] = buildingFill(city, roofs(city, STYLES), sel); el?.setAttribute('fill', f); handles() }
const release = (e) => {
  fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0
  const g = dragging; dragging = null; sheet.classList.remove('pan')
  if (!g || !city) return
  if (g.type === 'pan') { if (g.moved <= 4 && e.type === 'pointerup' && e.button === 0) click(g.p, g.hit); return }
  if (g.type === 'move' && !g.moved) return drawCard()
  drawCard(); changed()
}
sheet.addEventListener('pointerup', release); sheet.addEventListener('pointercancel', release)
function click(p, hit) {
  if (tool === 'move') return select(hit)
  if (tool === 'house') { remember(); const [L, W] = brush ? usual(brush) : [8 + Math.random() * 3, 9 + Math.random() * 3]; const i = edit.add(city, ...p, { kind: brush, L, W, turn: streetTurn(p) }); select(i); changed() }
  if (tool === 'road') { draft.push(p); handles() }
  if (tool === 'gate') { remember(); edit.toggleGate(city, p); changed() }
  if (tool === 'erase') {
    if (hit !== null) { remember(); edit.remove(city, hit); select(null); return changed() }
    const r = edit.nearLine(city.scene.roads, p); if (r) { remember(); city.scene.roads.splice(r.k, 1); changed() }
  }
}
/** Новый дом сразу встаёт фасадом к ближайшей улице. */
function streetTurn(p) { const r = edit.nearLine(city.scene.roads, p, 160); return r ? Math.atan2(r.p[1] - p[1], r.p[0] - p[0]) - Math.PI / 2 : 0 }
sheet.addEventListener('dblclick', (e) => { if (tool === 'road') { draft.pop(); finishRoad() } if (tool === 'wall' && e.target.dataset.n !== undefined) { const n = edit.wallNodes(city); if (n.length > 4) { remember(); n.splice(+e.target.dataset.n, 1); keepGates(n); changed() } } })
sheet.addEventListener('contextmenu', (e) => e.preventDefault())
sheet.addEventListener('wheel', (e) => { e.preventDefault(); if (city) zoom(Math.exp(-e.deltaY * 0.0014), point(e)) }, { passive: false })
$('.zoom').onclick = (e) => { const z = e.target.dataset.z; if (z && city) +z ? zoom(+z) : fit() }
addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !city) return
  const c = e.ctrlKey || e.metaKey
  if (c && e.code === 'KeyZ') { e.preventDefault(); return e.shiftKey ? travel(next, past) : travel(past, next) }
  if (c && e.code === 'KeyY') { e.preventDefault(); return travel(next, past) }
  if (view.st.mode === 'walk' && main.dataset.view !== 'plan') return
  if (e.code === 'Enter') finishRoad()
  if (e.code === 'Escape') { draft = []; select(null) }
  if (sel === null) return
  if (/Delete|Backspace/.test(e.code)) { remember(); edit.remove(city, sel); select(null); changed() }
  if (e.code === 'KeyR') { remember(); edit.transform(city, sel, { turn: ((e.shiftKey ? -15 : 15) * Math.PI) / 180 }); select(sel); changed() }
  if (c && e.code === 'KeyD') { e.preventDefault(); remember(); select(edit.copy(city, sel)); changed() }
})

// ---------- вид, 3D и файлы ----------
async function setView(v) {
  main.dataset.view = v; $$('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === v))
  if (!city) return
  await paint(); if (v !== 'city') fit()
  if (v !== 'plan' && (stale || !view.city)) await build3d(!!view.city)
}
$('#views').onclick = (e) => e.target.dataset.v && setView(e.target.dataset.v)
$('#menu').onclick = () => side.classList.toggle('open')
$('#name').onchange = (e) => { if (!city) return; remember(); city.name = o.name = e.target.value.trim() || 'Город'; changed() }
$('#weather').innerHTML = Object.entries(weatherNames).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')
$('#weather').onchange = (e) => view.set('weather', e.target.value)
$('#hour').oninput = (e) => { const h = +e.target.value; $('#clock').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; view.set('hour', h) }
$('.bar').addEventListener('click', (e) => {
  const m = e.target.dataset.m; if (!m || !view.city) return
  if (m === 'walk') { const on = view.st.mode !== 'walk'; view.set('mode', on ? 'walk' : 'orbit'); e.target.classList.toggle('on', on); $('#stick').hidden = !(on && view.mobile); if (on) { const w = $('#who'); w.textContent = view.mobile ? 'Ведите пальцем, чтобы осмотреться' : 'W A S D — идти, мышь — смотреть, Shift — бег'; w.hidden = false; setTimeout(() => (w.hidden = true), 6000) } }
  else { view.set(m, !view.st[m]); e.target.classList.toggle('on', view.st[m]) }
})
const stick = $('#stick')
const lean = (e) => { const b = stick.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - b.left - 55) / 45)), y = Math.max(-1, Math.min(1, (e.clientY - b.top - 55) / 45)); view.st.x = x; view.st.y = y; stick.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)` }
stick.onpointerdown = (e) => { stick.setPointerCapture(e.pointerId); lean(e) }; stick.onpointermove = (e) => { if (stick.hasPointerCapture(e.pointerId)) lean(e) }; stick.onpointerup = stick.onpointercancel = () => { view.st.x = view.st.y = 0; stick.firstElementChild.style.transform = '' }

const save = (blob, ext) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${city.name.replace(/[\\/:*?"<>|]/g, '')}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000) }
async function png(labels) {
  const img = new Image(), url = URL.createObjectURL(new Blob([planFile(city, STYLES, labels)], { type: 'image/svg+xml' }))
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url })
  const c = document.createElement('canvas'); c.width = city.w * 2; c.height = city.h * 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url)
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
async function ready() { if (stale || !view.city) { if (main.dataset.view === 'plan') await setView('both'); else await build3d(true) } }
$('#files').addEventListener('click', async (e) => {
  const f = e.target.dataset.f; if (!f) return
  $('#files').open = false
  if (f === 'open') return $('#file').click()
  if (!city) return
  try {
    if (f === 'save') return save(new Blob([JSON.stringify(city)], { type: 'application/json' }), 'city.json')
    if (f === 'svg') return save(new Blob([planFile(city, STYLES, true)], { type: 'image/svg+xml' }), 'svg')
    if (['glb', 'stl', 'shot'].includes(f)) await ready()
    wait(true, 'Готовлю файл'); await paint()
    if (f === 'png' || f === 'bare') save(await png(f === 'png'), 'png')
    if (f === 'shot') save(await view.shot(), 'вид.png')
    if (f === 'glb' || f === 'stl') { const x = await import('./export3d.js'); save(f === 'glb' ? await x.toGLB(view.city, city.name) : x.toSTL(view.city), f) }
  } catch (err) { console.error(err); say('Файл не получился: ' + err.message) } finally { wait(false) }
})
$('#file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return
  try { const c = JSON.parse(await f.text()); if (c.format !== 'city-forge' || !Array.isArray(c.buildings) || !c.scene) throw Error('это не город из этой программы'); if (city) remember(); load(c); await build3d(false) } catch (err) { say('Не открылось: ' + err.message) }
}
document.addEventListener('click', (e) => { if (!e.target.closest('#files')) $('#files').open = false; if (!e.target.closest('aside, #menu')) side.classList.remove('open') })

// ---------- запуск ----------
drawSide(); drawTools(); buttons()
main.dataset.view = innerWidth < 1080 ? 'plan' : 'both'
$$('#views button').forEach((b) => b.classList.toggle('on', b.dataset.v === main.dataset.view))
let kept = null
try { kept = JSON.parse(localStorage.getItem('city-forge')) } catch { /* испорченная запись не мешает начать заново */ }
if (kept?.format === 'city-forge' && kept.version === 1) { load(kept); build3d(false) } else make()
if (import.meta.env.DEV) Object.assign(window, { forge: { view, get city() { return city }, make, setO: (q) => Object.assign(o, q), edit } })
