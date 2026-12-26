// Сквозная проверка редактора на сервере разработки: await import('/test/tools.js'); await tools()
const F = window.forge, $ = (s) => document.querySelector(s), wait = (ms) => new Promise((r) => setTimeout(r, ms)), sheet = $('#sheet')
const at = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(sheet.getScreenCTM()); return [q.x, q.y] }
const fire = (type, x, y, target, o = {}) => { const [cx, cy] = at(x, y); (target ?? document.elementFromPoint(cx, cy) ?? sheet).dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: cx, clientY: cy, pointerId: 1, button: 0, pointerType: 'mouse', ...o })) }
const tap = (x, y, t) => { fire('pointerdown', x, y, t); fire('pointerup', x, y, sheet) }
const drag = (a, b, t) => { fire('pointerdown', ...a, t); for (let i = 1; i <= 6; i++) fire('pointermove', a[0] + ((b[0] - a[0]) * i) / 6, a[1] + ((b[1] - a[1]) * i) / 6, sheet); fire('pointerup', ...b, sheet) }
const mode = (t) => $(`.tools [data-t=${t}]`).click(), pick = (id, v) => { const s = $('#' + id); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })) }
const mid = (b) => { let x = 0, y = 0, n = 0; for (let i = 2; i < b.length; i += 2) { x += b[i]; y += b[i + 1]; n++ } return [x / n, y / n] }
window.tools = async () => {
  const out = [], ok = (n, v, more = '') => out.push(`${v ? 'да ' : 'НЕТ'} ${n} ${more}`), S = () => F.city.scene
  $('[data-v=plan]').click(); await wait(500); $('[data-z="0"]').click(); await wait(200)
  sheet.setPointerCapture = () => {}
  // дома
  mode('erase'); let n = F.city.buildings.length, el = sheet.querySelector('[data-b="40"]'); tap(...mid(F.city.buildings[40]), el); ok('стереть дом', F.city.buildings.length === n - 1)
  $('#undo').click(); ok('отменить', F.city.buildings.length === n); $('#redo').click(); ok('вернуть', F.city.buildings.length === n - 1); $('#undo').click()
  mode('move'); const i = 60, c0 = mid(F.city.buildings[i]); el = sheet.querySelector(`[data-b="${i}"]`); drag(c0, [c0[0] + 25, c0[1] + 12], el); const c1 = mid(F.city.buildings[i]); ok('тащить дом', Math.hypot(c1[0] - c0[0] - 25, c1[1] - c0[1] - 12) < 4, c1.map((v, k) => (v - c0[k]).toFixed(1)).join()); $('#undo').click()
  // дорога и её удаление
  const g = S().fields[0] ?? S().greens[0], [w, h] = [F.city.w, F.city.h]
  mode('road'); n = S().roads.length; tap(w * 0.04, h * 0.04, sheet); tap(w * 0.1, h * 0.05, sheet); tap(w * 0.14, h * 0.09, sheet); dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); ok('провести дорогу', S().roads.length === n + 1)
  mode('erase'); tap(w * 0.1, h * 0.05, sheet); ok('стереть дорогу', S().roads.length === n)
  // участки
  for (const k of [...(mode('area'), $('#plot').options)].map((q) => q.value)) { mode('area'); pick('plot', k); const s0 = JSON.stringify([S().fields.length, S().greens.length, S().squares.length, S().water.length, S().rivers.length, S().forest?.length]); tap(w * 0.03, h * 0.9, sheet); tap(w * 0.09, h * 0.9, sheet); tap(w * 0.09, h * 0.96, sheet); tap(w * 0.03, h * 0.96, sheet); dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter' })); const s1 = JSON.stringify([S().fields.length, S().greens.length, S().squares.length, S().water.length, S().rivers.length, S().forest?.length]); ok('участок ' + k, s0 !== s1, s0 + ' → ' + s1); mode('erase'); tap(w * 0.06, h * 0.93, sheet); ok('стереть участок ' + k, JSON.stringify([S().fields.length, S().greens.length, S().squares.length, S().water.length, S().rivers.length, S().forest?.length]) === s0) }
  // стены и ворота
  mode('wall'); n = F.edit.wallNodes(F.city).length; const nd = sheet.querySelector('[data-n]'); if (nd) { const p = F.edit.wallNodes(F.city)[+nd.dataset.n]; drag(p, [p[0] + 30, p[1]], nd); const q = F.edit.wallNodes(F.city)[+nd.dataset.n]; ok('двигать узел стены', Math.abs(q[0] - p[0] - 30) < 3) }
  $('.tools [data-t=drop]')?.click(); ok('снести стены', !S().walls.length); $('.tools [data-t=ring]')?.click(); ok('обвести стеной', !!S().walls.length)
  mode('gate'); n = S().gates.length; const W = F.edit.wallNodes(F.city); tap((W[0][0] + W[1][0]) / 2, (W[0][1] + W[1][1]) / 2, sheet); ok('ворота', S().gates.length !== n, n + ' → ' + S().gates.length)
  // кварталы
  mode('quarter'); const d0 = JSON.stringify(S().dist); drag([w * 0.5, h * 0.5], [w * 0.5 + 40, h * 0.5 + 20], sheet); ok('граница квартала', d0 !== JSON.stringify(S().dist))
  // дом с призраком
  mode('house'); n = F.city.buildings.length; fire('pointermove', w * 0.06, h * 0.08, sheet); ok('призрак', !!F.view.city && !!sheet.querySelector('g.hand, .handles, #hands') || sheet.innerHTML.includes('ghost')); fire('pointerdown', w * 0.06, h * 0.08, sheet); fire('pointerup', w * 0.06, h * 0.08, sheet); ok('поставить дом', F.city.buildings.length === n + 1)
  // план дома изнутри
  mode('move'); tap(...mid(F.city.buildings[10]), sheet.querySelector('[data-b="10"]')); await wait(100); const open = [...document.querySelectorAll('#card button')].find((b) => /нутри|план/i.test(b.textContent)); open?.click(); await wait(200); ok('дом изнутри', $('#home').open && !!$('#home svg'), $('#home h2')?.textContent); if ($('#home').open) $('#home').close()
  // основа
  mode('base'); const a = sheet.querySelector('[data-anchor=market]'), m = F.city.seedPlan?.market; if (a && m) { const was = m.slice(), nm = F.city; drag(m, [m[0] + 60, m[1] + 30], a.firstElementChild ?? a); for (let k = 0; k < 60 && F.city === nm; k++) await wait(250); ok('перенести рынок', F.city !== nm) } else ok('основа', false)
  // файлы
  const got = [], mk = URL.createObjectURL, cl = HTMLAnchorElement.prototype.click; let last = null
  URL.createObjectURL = (b) => { last = b; return mk(b) }; HTMLAnchorElement.prototype.click = function () { got.push([this.download, last.size]) }
  for (const f of ['png', 'svg', 'bare', 'save', 'shot', 'glb', 'stl']) { const k = got.length; $(`#files [data-f=${f}]`).click(); for (let t = 0; t < 240 && got.length === k; t++) await wait(250); ok('файл ' + f, got.length > k && got.at(-1)[1] > 2000, got.at(-1)?.join(' ')) ; for (let t = 0; t < 40 && $('#busy').classList.contains('on'); t++) await wait(100) }
  URL.createObjectURL = mk; HTMLAnchorElement.prototype.click = cl
  // рост города
  $('[data-v=plan]').click(); await wait(300); const all = sheet.querySelectorAll('[data-b]').length; $('#story [data-s="2"]').click(); await wait(200); const few = sheet.querySelectorAll('[data-b]').length; $('#story [data-s="8"]').click(); await wait(200); ok('рост города', few < all && sheet.querySelectorAll('[data-b]').length === all, few + ' из ' + all)
  delete sheet.setPointerCapture
  return out.join('\n')
}
