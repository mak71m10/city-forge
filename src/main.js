import './style.css'
import Worker from './city/worker.js?worker'
import { STYLES, RACES, weatherNames } from './engine/city3d.js'
import { MON_SIZE } from './city/shape.js'
import * as opt from './city/options.js'
import { inside, pairs } from './city/make.js'
import { drawPlan, planFile, path, buildingFill, roofs } from './city/plan.js'
import { tidings } from './city/news.js'
import * as edit from './city/edit.js'
import { houseOf, floorPlan, hasRooms } from './city/house.js'
import { View3D } from './view3d.js'

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)]
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const main = $('main'), sheet = $('#sheet'), side = $('#side'), card = $('#card'), tip = $('#tip'), busy = $('#busy')
let o = { ...opt.DEFAULTS, seed: seedWord() }, city = null, sel = null, tool = 'move', stale = false, draft = []
let past = [], next = []
// step — показанный шаг роста (null — готовый город), look — краски плана, ghost — будущая постройка под курсором
let step = null, look = 'color', ghost = null, turnBy = null, playing = 0
const view = new View3D($('#stage'), {
  pick: (i) => { if (step !== null) return; if (tool === 'erase' && i !== null) { remember(); edit.remove(city, i); select(null); return changed() } select(i); if (i !== null) focusOn(i) },
  canDrag: () => tool === 'move' && step === null, placing: () => tool === 'house' && step === null && !!city,
  hover: (p, free) => { if (tool === 'house') aim(p, free) }, place: (p, free) => { if (p) { aim(p, free); build() } },
  grab: (i) => select(i),
  drag: (p, from) => { if (!view.moving) { remember(); view.moving = true } edit.transform(city, sel, { dx: p[0] - from[0], dy: p[1] - from[1] }); live(); view.ghost(edit.ringOf(city, sel), city.floors?.[sel], !edit.clashes(city, sel)) },
  drop: (moved) => { view.moving = false; if (!moved) return view.ghost(null); drawCard(); changed() },
  frame: caption,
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
  ${select_('walls', opt.WALLS, 'Стены')}${select_('castle', opt.CASTLES, 'Замок')}${select_('wonder', opt.WONDERS, 'Чудо города')}
  ${o.wonder !== 'none' ? '<p class="note">Огромная постройка посередине. Чем больше город, тем она выше.</p>' : ''}
  ${o.castle === 'white' ? '<p class="note">Цитадель займёт середину города, улицы лягут кольцами. Нужно от 250 домов.</p>' : ''}
  <div class="checks"><label><input type="checkbox" data-k="temple" ${o.temple ? 'checked' : ''}>Храм</label><label><input type="checkbox" data-k="hall" ${o.hall ? 'checked' : ''}>Ратуша</label>
  ${opt.EXTRA.map((k) => `<label><input type="checkbox" data-extra="${k}" ${o.extra.includes(k) ? 'checked' : ''}>${opt.PLACES[k]}</label>`).join('')}</div>
  <h2>За стеной</h2>
  ${select_('around', opt.AROUND, 'Округа')}
  <div class="checks">${Object.entries(opt.OUTSIDE).map(([k, n]) => `<label><input type="checkbox" data-out="${k}" ${o.outside.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div>
  <h2>Облик домов</h2>
  ${select_('roof', opt.ROOFS, 'Крыша')}${select_('roofMat', opt.ROOF_MATS, 'Кровля')}${select_('wallMat', opt.WALL_MATS, 'Стены домов')}
  ${['roofColor', 'wallColor'].map((k, i) => `<div class="row"><span>${['Цвет крыш', 'Цвет стен'][i]}</span><span class="color"><input type="color" data-k="${k}" aria-label="${['Цвет крыш', 'Цвет стен'][i]}" value="${o[k] || (STYLES[o.culture]?.[i ? 'plaster' : 'roof'] ?? ['#8f5e48'])[0]}"><button data-clear="${k}" ${o[k] ? '' : 'disabled'}>По культуре</button></span></div>`).join('')}
  <h2>Жители</h2>
  ${RACES.map((q) => `<label class="row"><span>${q.name}</span><span class="val"><input type="range" data-folk="${q.id}" min="0" max="100" value="${folk.get(q.id) ?? 0}"><output>${folk.get(q.id) ?? 0}</output></span></label>`).join('')}
  <p class="note"><button data-a="folk" ${o.folk ? '' : 'disabled'}>Состав по культуре</button></p>
  ${city ? `<h2>Кварталы</h2>${city.districts.map((q, i) => `<label class="row"><span>Квартал ${i + 1}</span><input data-quarter="${i}" value="${esc(q.name)}" title="${esc(q.why ?? '')}"></label>${q.why ? `<p class="note">${esc(q.why)}</p>` : ''}`).join('')}
  <h2>Глашатай</h2><p class="note">Одна строка — одна весть. Пусто — вести сочинит сам город.</p><textarea id="news" rows="4" spellcheck="false" placeholder="Слушайте, жители!">${esc((city.news ?? []).join('\n'))}</textarea>` : ''}`
  side.scrollTop = top
}
// облик и жители меняются на готовом городе, остальное вступает в силу при новом построении
const LIVE = new Set(['roof', 'roofMat', 'wallMat', 'roofColor', 'wallColor', 'culture', 'forest'])
function setOption(k, v) {
  o[k] = v
  if (['water', 'land'].includes(k)) o.hand = null
  if (k === 'size') o.houses = opt.SIZES[v].houses
  if (k === 'houses') o.size = Object.entries(opt.SIZES).reduce((a, b) => (Math.abs(b[1].houses - v) < Math.abs(a[1].houses - v) ? b : a))[0]
  if (city && LIVE.has(k)) { remember(); city.options[k] = v; if (k === 'culture') { city.scene.style = v; city.options.folk = o.folk } if (k === 'forest') city.scene.forest = +v; changed() }
}
side.addEventListener('input', (e) => { const t = e.target; if (t.type === 'range') t.parentElement.querySelector('output').textContent = t.dataset.k === 'axis' ? t.value + '°' : t.dataset.k === 'forest' ? Math.round(t.value * 100 / 0.6) + '%' : t.value })
side.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset
  if (t.id === 'news') { remember(); city.news = t.value.split('\n').map((q) => q.trim()).filter(Boolean).slice(0, 20); view.city?.setNews?.(tidings(city)); return store() }
  if (d.out) { o.outside = t.checked ? [...o.outside, d.out] : o.outside.filter((k) => k !== d.out); return }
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
  if (b.dataset.a === 'again') { o.seed = seedWord(); o.name = ''; o.hand = null; make() }
  if (b.dataset.a === 'luck') { o = { ...opt.randomOptions(undefined, seedWord()) }; make() }
})

// ---------- построение ----------
let worker = null, job = 0
const wait = (on, t = 'Строю город') => { busy.firstElementChild.textContent = t; busy.classList.toggle('on', on) }
// в закрытой вкладке кадров нет, поэтому дольше 0,3 с их не ждём
const paint = () => new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok, 30)); setTimeout(ok, 300) })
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
function load(c) { upgrade(c); city = c; step = null; stopPlay(); o = { ...opt.DEFAULTS, ...c.options, name: '' }; $('#name').value = c.name; select(null, false); draft = []; redraw(); fit(); drawSide(); drawStory(); store(); if (c.notes?.length) say(c.notes.join('. ')) }
/** Города, сохранённые прошлой версией, открываются как есть, только без истории роста */
function upgrade(c) { const n = c.buildings.length; c.floors ??= Array(n).fill(2); c.ids ??= Array.from({ length: n }, (_, i) => i); c.born ??= Array(n).fill(4) }
async function build3d(keep = true) {
  stale = false; $('#fresh').hidden = true
  if (main.dataset.view === 'plan') { stale = true; return wait(false) }
  wait(true, keep ? 'Обновляю 3D' : 'Строю город'); await paint()
  const t = performance.now()
  try { view.ghost(null); view.build(edit.cityAt(city, step), keep); view.selected = step === null ? sel : null } catch (e) { console.error(e); say('3D не построилось: ' + e.message) }
  took = performance.now() - t; wait(false)
}
let timer = 0, took = 0
/** После правки: план сразу, 3D — само, если город небольшой, иначе по кнопке. */
function changed(plan = true) {
  if (plan) redraw()
  store(); stale = true; clearTimeout(timer)
  if (main.dataset.view === 'plan') return
  if (city.buildings.length < 700) timer = setTimeout(() => (dragging ? changed(false) : build3d()), took > 2000 ? 3500 : 900)
  else $('#fresh').hidden = false
}
$('#fresh').onclick = () => build3d()
const remember = () => { past.push(JSON.stringify(city)); if (past.length > 40) past.shift(); next = []; buttons() }
const buttons = () => { $('#undo').disabled = !past.length; $('#redo').disabled = !next.length }
function travel(from, to) { if (!from.length) return; to.push(JSON.stringify(city)); city = JSON.parse(from.pop()); o = { ...opt.DEFAULTS, ...city.options }; $('#name').value = city.name; select(null); changed(); drawSide(); drawStory(); buttons() }
$('#undo').onclick = () => travel(past, next); $('#redo').onclick = () => travel(next, past)
let storing = 0
const store = () => { clearTimeout(storing); storing = setTimeout(() => { try { localStorage.setItem('city-forge', JSON.stringify(city)) } catch { /* город больше, чем вмещает браузер */ } }, 600) }
let tipTimer = 0
function say(t) { clearTimeout(tipTimer); if (main.dataset.view === 'city') { $('#who').textContent = t; $('#who').hidden = false; tipTimer = setTimeout(() => ($('#who').hidden = true), 5000) } else { tip.textContent = t; tipTimer = setTimeout(hint, 5000) } }

// ---------- план ----------
let box = { x: 0, y: 0, w: 2048, h: 1400 }, dragging = null
const NS = 'http://www.w3.org/2000/svg', hands = document.createElementNS(NS, 'g')
function redraw() { sheet.innerHTML = drawPlan(city, { STYLES, step, look }); sheet.append(hands); handles() }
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
  if (ghost) s += `<g pointer-events="none"><path d="${path(ghost.ring.flat())}" fill="${ghost.ok ? '#8fe08a' : '#ff6b4a'}" fill-opacity="0.5" stroke="${ghost.ok ? '#f4ffe8' : '#ffd8cc'}" stroke-width="${2.5 * u}"/><path d="M${ghost.ring[0]}L${ghost.ring[1]}" stroke="#fff3c4" stroke-width="${5 * u}"/></g>`
  if (tool === 'base' && city.seedPlan) {
    const A = anchors(), dot = (p, k, n, color) => `<g data-anchor="${k}" style="cursor:grab"><circle cx="${p[0]}" cy="${p[1]}" r="${13 * u}" fill="${color}" stroke="#fff3c4" stroke-width="${2.5 * u}"/><text x="${p[0]}" y="${p[1] - 20 * u}" font-size="${14 * u}" text-anchor="middle" fill="#fff" stroke="#10251d" stroke-width="${4 * u}" paint-order="stroke" font-family="Georgia, serif">${n}</text></g>`
    if (A.river) s += `<path d="${path(A.river.flat(), false)}" fill="none" stroke="#bfe6f2" stroke-width="${2 * u}" stroke-dasharray="${7 * u}" pointer-events="none"/>${A.river.map((p, i) => (i % 3 === 1 ? dot(p, 'river:' + i, i === 1 ? 'Река' : '', '#3f8aa8') : '')).join('')}`
    s += A.roads.map((p, i) => `<path d="M${A.market}L${p}" stroke="#fff3c4" stroke-width="${1.5 * u}" stroke-dasharray="${6 * u}" pointer-events="none"/>` + dot(p, 'roads:' + i, 'Дорога', '#a87a3a')).join('')
    if (A.castle) s += dot(A.castle, 'castle', 'Замок', '#7b3b33')
    s += dot(A.market, 'market', 'Рынок', '#d0a052')
  }
  if (tool === 'quarter') s += city.scene.dist.map((d) => `<path d="${path(d)}" fill="#fff3c4" fill-opacity="0.06" stroke="#fff3c4" stroke-width="${2.5 * u}" pointer-events="none"/>`).join('')
  if (draft.length) s += `<path d="${path(draft.flat(), false)}" fill="none" stroke="#fff3c4" stroke-width="${3 * u}" stroke-dasharray="${8 * u} ${5 * u}" pointer-events="none"/>${draft.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${4 * u}" fill="#fff3c4" pointer-events="none"/>`).join('')}`
  hands.innerHTML = s
}
function select(i, card_ = true) { sel = i; view.selected = i; handles(); if (card_ || i === null) drawCard() }
const KIND_LIST = { '': 'Обычный дом', ...opt.PLACES, ...opt.OUTSIDE_ONE }
function drawCard() {
  card.hidden = sel === null || !city?.buildings[sel]
  if (card.hidden) return
  const q = edit.siteOf(city, sel), [L, W] = edit.sizeOf(city, sel), turn = Math.round((edit.angle(city, sel) * 180) / Math.PI), h = houseOf(city, sel)
  card.innerHTML = `<h2>${esc(h.name)}</h2>${h.why ? `<p class="note">${esc(h.why)}</p>` : ''}${q ? `<label class="row"><span>Имя</span><input data-c="name" value="${esc(q.name)}"></label>` : ''}
  <label class="row"><span>Что это</span><select data-c="kind">${Object.entries(KIND_LIST).map(([k, n]) => `<option value="${k}" ${(q?.kind ?? '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="row"><span>Этажей</span><input type="number" min="1" max="9" data-c="floors" value="${h.floors}"></label><label class="row"><span>Фасад, м</span><input type="number" min="3" max="200" step="0.5" data-c="L" value="${L.toFixed(1)}"></label><label class="row"><span>Глубина, м</span><input type="number" min="3" max="200" step="0.5" data-c="W" value="${W.toFixed(1)}"></label><label class="row"><span>Поворот, °</span><input type="number" step="5" data-c="turn" value="${turn}"></label>
  ${edit.clashes(city, sel) ? '<p class="bad">Стоит на соседнем доме</p>' : ''}${h.folk.length ? `<p class="note">Живут: ${h.folk.length}. Хозяин: ${esc(h.folk[0].name)}, ${h.job}.</p>` : ''}<div class="acts">${hasRooms(h.kind) ? '<button data-c="home" class="main">План дома</button>' : ''}<button data-c="copy">Копия</button><button data-c="look">Показать в 3D</button><button data-c="del">Удалить</button></div>`
}
card.addEventListener('change', (e) => {
  const k = e.target.dataset.c, v = e.target.value; remember()
  if (k === 'floors') city.floors[sel] = Math.max(1, Math.min(9, Math.round(+v || 1)))
  if (k === 'name') edit.rename(city, sel, v)
  if (k === 'kind') { sel = edit.setKind(city, sel, v); if (v) grow(sel, v) }
  if (k === 'L' || k === 'W') { const s = edit.sizeOf(city, sel), n = Math.max(3, Math.min(200, +v || 8)); edit.transform(city, sel, k === 'L' ? { along: n / s[0] } : { across: n / s[1] }) }
  if (k === 'turn') edit.transform(city, sel, { turn: ((+v || 0) * Math.PI) / 180 - edit.angle(city, sel) })
  select(sel); changed()
})
/** Примечательное место получает свой обычный размер. */
const usual = (kind) => { if (!kind) return [9, 11]; const k = opt.OUTSIDE[kind] ? 1 : Math.max(0.55, Math.min(1, city.buildings.length / 500 + 0.3)), key = kind === 'townhall' ? 'hall' : kind; return (MON_SIZE[key] ?? [16, 11]).map((v) => Math.max(8, Math.round(v * k))) }
function grow(i, kind) { const s = edit.sizeOf(city, i), n = usual(kind); edit.transform(city, i, { along: n[0] / s[0], across: n[1] / s[1] }) }
card.addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.c
  if (k === 'del') { remember(); edit.remove(city, sel); select(null); changed() }
  if (k === 'copy') { remember(); const j = edit.copy(city, sel); select(j); changed() }
  if (k === 'home') openHome(sel)
  if (k === 'look') { if (main.dataset.view === 'plan') setView('both').then(() => view.look(sel)); else view.look(sel) }
})

const ICON = {
  move: 'M12 3v18M3 12h18M12 3l-3 3m3-3l3 3M12 21l-3-3m3 3l3-3M3 12l3-3m-3 3l3 3M21 12l-3-3m3 3l-3 3', house: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6', road: 'M8 3L5 21M16 3l3 18M12 4v3m0 4v3m0 4v3', area: 'M4 7l9-3 7 6-3 9-10 1zM8 9l8 8M6 13l5 5M11 6l8 8',
  wall: 'M4 21V7h3v3h3V7h4v3h3V7h3v14zM4 14h16', gate: 'M5 21V9l7-5 7 5v12M9 21v-7a3 3 0 0 1 6 0v7', quarter: 'M4 4h16v16H4zM4 12l8-2 8 3M12 10l-1 10', base: 'M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11zM12 7.5a2.5 2.5 0 1 0 .01 0', erase: 'M8 20h12M5 15l9-10 6 5-8 10H9z'
}
const TOOLS = { move: 'Двигать', house: 'Дом', road: 'Дорога', area: 'Участок', wall: 'Стена', gate: 'Ворота', quarter: 'Кварталы', base: 'Основа', erase: 'Стереть' }
const HINT = {
  move: 'Тяните дом, чтобы переставить. Кружок поворачивает, пустое место двигает лист. В 3D дом тащится так же, пустое место вращает вид.', house: 'Ведите курсор: видно, куда встанет дом. У улицы он сам повернётся фасадом. R поворачивает, Alt отключает прилипание.', road: 'Щёлкайте по точкам. Двойной щелчок или Enter заканчивает. Через воду дорога пройдёт мостом.',
  area: 'Обойдите участок щелчками. Двойной щелчок или Enter замыкает его.', gate: 'Щёлкните по стене: ворота появятся или исчезнут.', quarter: 'Тяните границу квартала: соседние подвинутся следом.', erase: 'Щёлкните по дому, дороге, полю, саду или пруду, чтобы убрать.',
  base: 'Передвиньте рынок, реку, замок или дорогу, и город вырастет заново вокруг них. Ручные правки домов при этом пропадут.'
}
let brush = '', way = 'street', plot = 'fields'
const choose = (id, list, now, label) => `<select id="${id}" aria-label="${label}">${Object.entries(list).map(([k, n]) => `<option value="${k}" ${k === now ? 'selected' : ''}>${Array.isArray(n) ? n[0] : n}</option>`).join('')}</select>`
function drawTools() {
  const more = tool === 'house' ? choose('brush', KIND_LIST, brush, 'Что поставить') : tool === 'road' ? choose('way', edit.ROADS, way, 'Что провести') : tool === 'area' ? choose('plot', edit.AREAS, plot, 'Какой участок') : tool === 'wall' && city ? (city.scene.walls.length ? '<button data-t="drop">Снести стены</button>' : '<button data-t="ring">Обвести город стеной</button>') : tool === 'base' && o.hand ? '<button data-t="unhand">Вернуть как было</button>' : ''
  $('.tools').innerHTML = Object.entries(TOOLS).map(([k, n]) => `<button data-t="${k}" class="${tool === k ? 'on' : ''}" title="${HINT[k] ?? n}"><svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>${n}</button>`).join('') + (more ? `<div class="more">${more}</div>` : '')
  sheet.dataset.tool = tool; hint()
}
function hint() { tip.textContent = step !== null ? 'Показан рост города. Чтобы править, вернитесь к последнему шагу.' : HINT[tool] ?? (city?.scene.walls.length ? 'Тяните узлы стены. Светлая точка добавит узел, двойной щелчок уберёт.' : 'У города нет стен.') }

// ---------- призрак будущего дома ----------
function aim(p, free = false) {
  if (!p || tool !== 'house' || !city) { if (!ghost) return; ghost = null } else { const [L, W] = usual(brush); ghost = { ...edit.spot(city, p, { L, W, turn: turnBy, free }), L, W, p, free } }
  handles(); if (main.dataset.view !== 'plan') view.ghost(ghost?.ring, brush ? 3 : 2, ghost?.ok)
}
function build() {
  if (!ghost) return
  if (!ghost.ok) return say(ghost.why + ', дом не поставить.')
  remember(); const g = ghost, i = edit.add(city, g.x, g.y, { kind: brush, L: g.L, W: g.W, turn: g.turn, floors: brush ? 3 : 2 }); ghost = null; view.ghost(null); select(i); changed()
}

// ---------- основа: рынок, река, дороги и замок ----------
let pull = null
const anchors = () => pull ?? structuredClone(city.seedPlan)
async function regrow() {
  const A = pull, q = city.seedPlan, [mx, my] = A.market, m = (p) => [(p[0] - mx) / q.s, (p[1] - my) / q.s].map((v) => Math.round(v * 10) / 10)
  o.hand = { ...(A.river ? { river: A.river.map(m) } : {}), roads: A.roads.map(m), ...(A.castle ? { castle: m(A.castle) } : {}) }; o.name = city.name
  await make(); pull = null; drawTools(); handles()
}

// ---------- как вырос город ----------
function drawStory() {
  const S = city?.story ?? [], el = $('#story'); el.hidden = !S.length; if (!S.length) return
  const now = step ?? 8, q = S.find((x) => x.step === now) ?? S.at(-1)
  el.innerHTML = `<button data-s="play" class="round" aria-label="${playing ? 'Пауза' : 'Показать рост города'}"><svg viewBox="0 0 24 24"><path d="${playing ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'}"/></svg></button>
  <div class="steps">${S.map((x) => `<button data-s="${x.step}" class="${x.step < now ? 'past' : x.step === now ? 'on' : ''}" title="${esc(x.title)}"><i></i><span>${esc(x.title)}</span></button>`).join('')}</div><p><b>${esc(q.title)}.</b> ${esc(q.text)}</p>`
}
function goStep(n) { if (n === (step ?? 8)) return; step = n >= 8 ? null : n; select(null); ghost = null; redraw(); drawStory(); hint(); stale = true; clearTimeout(timer); if (!playing && main.dataset.view !== 'plan') { if (city.buildings.length < 1300) timer = setTimeout(() => build3d(), 500); else $('#fresh').hidden = false } }
function stopPlay() { clearInterval(playing); playing = 0 }
$('#story').addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.s; if (k === undefined || !city) return
  if (k !== 'play') { stopPlay(); return goStep(+k) }
  if (playing) { stopPlay(); drawStory(); if (main.dataset.view !== 'plan') build3d(); return }
  let n = step === null ? -1 : step; playing = setInterval(tick, 2600); tick()
  function tick() { n++; if (n >= 8) stopPlay(); goStep(n); drawStory() }
})

// ---------- дом изнутри ----------
function openHome(i, level = 0) {
  const h = houseOf(city, i), d = $('#home')
  d.innerHTML = `<header><h2>${esc(h.name)}</h2><button data-h="close" aria-label="Закрыть">Закрыть</button></header>
  <div class="floors">${h.floors > 1 ? Array.from({ length: h.floors }, (_, k) => `<button data-h="${k}" class="${k === level ? 'on' : ''}">${k + 1} этаж</button>`).join('') : ''}<span></span><button data-h="png">Картинка PNG</button><button data-h="svg">Вектор SVG</button></div>
  <div class="inside"><div class="draw">${floorPlan(h, level)}</div><div class="folk"><p>${h.L.toFixed(1)} × ${h.W.toFixed(1)} м, этажей: ${h.floors}</p>${h.why ? `<p class="note">${esc(h.why)}</p>` : ''}${h.folk.length ? `<h3>Кто живёт</h3><ul>${h.folk.map((q) => `<li><b>${esc(q.name)}</b> ${q.role}</li>`).join('')}</ul>` : ''}</div></div>`
  d.onclick = async (e) => {
    const k = e.target === d ? 'close' : e.target.closest('button')?.dataset.h; if (k === undefined) return
    if (k === 'close') return d.close()
    if (k === 'svg') return save(new Blob([floorPlan(h, level)], { type: 'image/svg+xml' }), `${h.name}, ${level + 1} этаж.svg`)
    if (k === 'png') { const t = floorPlan(h, level), [, , w, v] = t.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); return save(await raster(t, Math.min(4000, w * 90), Math.min(4000, w * 90) * v / w), `${h.name}, ${level + 1} этаж.png`) }
    openHome(i, +k)
  }
  if (!d.open) d.showModal()
}
$('.tools').addEventListener('click', (e) => {
  const t = e.target.closest('button')?.dataset.t; if (!t) return
  if (t === 'unhand') { o.hand = null; o.name = city.name; make().then(drawTools); return }
  if (t === 'drop' || t === 'ring') { remember(); t === 'drop' ? edit.dropWall(city) : edit.ringWall(city); changed() } else { finishRoad(); tool = t; ghost = null; turnBy = null; view.ghost(null); select(null); if (step !== null) goStep(8) }
  drawTools(); handles()
})
$('.tools').addEventListener('change', (e) => { const { id, value } = e.target; if (id === 'brush') brush = value; if (id === 'way') way = value; if (id === 'plot') plot = value })
function finishRoad() { const d = draft; draft = []; if (tool === 'area' ? d.length > 2 : d.length > 1) { remember(); tool === 'area' ? edit.addArea(city, plot, d) : edit.addRoad(city, d, way); changed() } handles() }

const fingers = new Map(); let pinch = 0
sheet.addEventListener('pointerdown', (e) => {
  if (!city) return
  sheet.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); sheet.focus({ preventScroll: true })
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dragging?.saved) { past.pop(); buttons() } dragging = null; return }
  const p = point(e), t = e.target, d = t.dataset, b = d.b !== undefined ? +d.b : null, pan = { type: 'pan', from: [e.clientX, e.clientY], box: { ...box }, moved: 0, hit: b, p }
  if (e.button === 1 || e.button === 2 || step !== null) dragging = pan
  else if (t.closest?.('[data-anchor]')) { pull = structuredClone(city.seedPlan); dragging = { type: 'anchor', k: t.closest('[data-anchor]').dataset.anchor } }
  else if (tool === 'quarter' && city.scene.dist.length) { remember(); dragging = { type: 'quarter', last: p, at: p, saved: true } }
  else if (tool === 'house') { aim(p, e.altKey); dragging = { type: 'ghost' } }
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
  if (!dragging) { if (tool === 'house' && step === null && e.pointerType === 'mouse') aim(point(e), e.altKey); return }
  const p = point(e), g = dragging
  if (g.type === 'ghost') return aim(p, e.altKey)
  if (g.type === 'anchor') { const [k, i] = g.k.split(':'); if (i === undefined) pull[k] = p; else if (k === 'river') { const d = [p[0] - pull.river[+i][0], p[1] - pull.river[+i][1]]; pull.river = pull.river.map((q, j) => { const f = Math.max(0, 1 - Math.abs(j - i) / 3); return [q[0] + d[0] * f, q[1] + d[1] * f] }) } else pull[k][+i] = p; return handles() }
  if (g.type === 'quarter') { edit.pullDistricts(city, g.last, [p[0] - g.last[0], p[1] - g.last[1]], Math.max(60, 95 * unit())); g.last = p; return handles() }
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
  if (g.type === 'ghost') { if (e.type === 'pointerup') build(); return }
  if (g.type === 'anchor') return void regrow()
  if (g.type === 'quarter') { edit.settleDistricts(city); return changed() }
  drawCard(); changed()
}
sheet.addEventListener('pointerup', release); sheet.addEventListener('pointercancel', release)
function click(p, hit) {
  if (step !== null) return
  if (tool === 'move') return select(hit)
  if (tool === 'road' || tool === 'area') { draft.push(p); handles() }
  if (tool === 'gate') { remember(); edit.toggleGate(city, p); changed() }
  if (tool === 'erase') {
    if (hit !== null) { remember(); edit.remove(city, hit); select(null); return changed() }
    const r = edit.nearLine(city.scene.roads, p); if (r) { remember(); city.scene.roads.splice(r.k, 1); return changed() }
    const a = areaAt(p); if (a) { remember(); edit.dropArea(city, ...a); return changed() }
    const w = edit.nearLine(city.scene.rivers, p); if (w && city.scene.rivers[w.k].kind === 'hand') { remember(); city.scene.rivers.splice(w.k, 1); changed() }
  }
}
const areaAt = (p) => { for (const k of ['greens', 'fields', 'squares', 'water']) { const i = city.scene[k].findIndex((r) => inside(p, pairs(r)) && !(k === 'water' && city.options.water === 'sea' && !city.scene.water.indexOf(r))); if (i >= 0) return [k, i] } return null }
sheet.addEventListener('pointerleave', () => { if (!dragging) aim(null) })
sheet.addEventListener('dblclick', (e) => { if (tool === 'road' || tool === 'area') { draft.pop(); finishRoad() } if (tool === 'wall' && e.target.dataset.n !== undefined) { const n = edit.wallNodes(city); if (n.length > 4) { remember(); n.splice(+e.target.dataset.n, 1); keepGates(n); changed() } } })
sheet.addEventListener('contextmenu', (e) => e.preventDefault())
sheet.addEventListener('wheel', (e) => { e.preventDefault(); if (city) zoom(Math.exp(-e.deltaY * 0.0014), point(e)) }, { passive: false })
$('.zoom').onclick = (e) => { const z = e.target.dataset.z; if (z && city) +z ? zoom(+z) : fit() }
addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !city) return
  const c = e.ctrlKey || e.metaKey
  if (c && e.code === 'KeyZ') { e.preventDefault(); return e.shiftKey ? travel(next, past) : travel(past, next) }
  if (c && e.code === 'KeyY') { e.preventDefault(); return travel(next, past) }
  if (view.st.mode === 'walk' && main.dataset.view !== 'plan') return
  if (e.code === 'KeyR' && ghost) { turnBy = ghost.turn + ((e.shiftKey ? -15 : 15) * Math.PI) / 180; return aim(ghost.p, ghost.free) }
  if (e.code === 'Enter') finishRoad()
  if (e.code === 'Escape') { draft = []; turnBy = null; select(null); aim(null) }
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
  if (['orbit', 'fly', 'walk'].includes(m)) { if (m === view.st.mode) return; view.set('mode', m); { const on = m !== 'walk'; view.set('labels', on); $('.bar [data-m=labels]')?.classList.toggle('on', on) } $$('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.m === m)); $('#stick').hidden = !(m !== 'orbit' && view.mobile); { const w = $('#who'); w.textContent = view.mobile ? (m === 'orbit' ? 'Палец вращает, два пальца двигают' : 'Ведите пальцем, чтобы осмотреться') : { orbit: 'Мышь вращает, колесо приближает, W A S D двигают', fly: 'W A S D: лететь, Q и E: ниже и выше, мышь: смотреть, Shift: быстрее', walk: 'W A S D: идти, мышь: смотреть, Shift: бег, пробел: прыжок' }[m]; w.hidden = false; setTimeout(() => (w.hidden = true), 6000) } }
  else { view.set(m, !view.st[m]); e.target.classList.toggle('on', view.st[m]) }
})
const stick = $('#stick')
const lean = (e) => { const b = stick.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - b.left - 55) / 45)), y = Math.max(-1, Math.min(1, (e.clientY - b.top - 55) / 45)); view.st.x = x; view.st.y = y; stick.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)` }
stick.onpointerdown = (e) => { stick.setPointerCapture(e.pointerId); lean(e) }; stick.onpointermove = (e) => { if (stick.hasPointerCapture(e.pointerId)) lean(e) }; stick.onpointerup = stick.onpointercancel = () => { view.st.x = view.st.y = 0; stick.firstElementChild.style.transform = '' }

$('#look').innerHTML = Object.entries(opt.LOOKS2D).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')
$('#look').onchange = (e) => { look = e.target.value; if (city) redraw() }

// ---------- глашатай: маленькая подпись над тем, кто сейчас говорит ----------
const cry = $('#cry')
function caption(world, cam) {
  const near = view.st.mode === 'orbit' ? view.orbit.target : cam.position, c = world.crying?.(near); let on = false
  if (c) {
    const p = view.point ??= cam.position.clone(); p.set(c.x, c.y, c.z)
    if (cam.position.distanceTo(p) < 70) {
      p.project(cam); on = p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95
      if (on) { if (cry.dataset.key !== c.text) { cry.dataset.key = c.text; cry.firstElementChild.textContent = c.who; cry.lastElementChild.textContent = c.text } cry.style.transform = `translate(${((p.x + 1) / 2) * view.host.clientWidth}px, ${((1 - p.y) / 2) * view.host.clientHeight}px) translate(-50%, -100%)` }
    }
  }
  cry.classList.toggle('on', on)
}

const save = (blob, ext) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${city.name}. ${ext}`.replace(/^(.*)\. (json|png|svg|glb|stl|city\.json)$/, '$1.$2').replace(/[\\/:*?"<>|]/g, ''); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000) }
async function raster(svg, w, h) {
  const img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url })
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url)
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}
const png = (labels) => raster(planFile(city, STYLES, labels, look, step), city.w * 2, city.h * 2)
async function ready() { if (stale || !view.city) { if (main.dataset.view === 'plan') await setView('both'); else await build3d(true) } }
$('#files').addEventListener('click', async (e) => {
  const f = e.target.dataset.f; if (!f) return
  $('#files').open = false
  if (f === 'open') return $('#file').click()
  if (!city) return
  try {
    if (f === 'save') return save(new Blob([JSON.stringify(city)], { type: 'application/json' }), 'city.json')
    if (f === 'svg') return save(new Blob([planFile(city, STYLES, true, look, step)], { type: 'image/svg+xml' }), 'svg')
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
if (kept?.format === 'city-forge' && kept.version <= 2) { load(kept); build3d(false) } else make()
if (import.meta.env.DEV) Object.assign(window, { forge: { view, get city() { return city }, make, setO: (q) => Object.assign(o, q), edit } })
