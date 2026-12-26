// Объёмный вид: облёт мышью и прогулка от первого лица.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { buildCity, LOOKS } from './engine/city3d.js'
import { tidings } from './city/news.js'
import { folkOf, lookOf, settlementOf } from './city/make.js'

export class View3D {
  constructor(host, on) {
    this.host = host; this.on = on
    this.st = { mode: 'orbit', hour: 13, weather: 'clear', labels: true, tour: false, dirty: true, x: 0, y: 0 }
    this.mobile = matchMedia('(pointer: coarse)').matches
    this.keys = new Set(); this.walk = { yaw: 0, pitch: 0, y: 0, vy: 0 }
  }
  start() {
    if (this.gl) return
    const gl = (this.gl = new THREE.WebGLRenderer({ antialias: !this.mobile, powerPreference: 'high-performance', preserveDrawingBuffer: true }))
    gl.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.15 : 1.75))
    gl.shadowMap.enabled = true
    gl.shadowMap.type = this.mobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap
    gl.shadowMap.autoUpdate = false
    gl.outputColorSpace = THREE.SRGBColorSpace
    gl.toneMapping = THREE.ACESFilmicToneMapping
    this.host.append(gl.domElement)
    this.cam = new THREE.PerspectiveCamera(58, 1, 0.25, 12000)
    const orbit = (this.orbit = new OrbitControls(this.cam, gl.domElement))
    Object.assign(orbit, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.49, minDistance: 8, screenSpacePanning: false, autoRotateSpeed: 0.68 })
    new ResizeObserver(() => this.resize()).observe(this.host)
    this.resize(); this.input()
    this.last = performance.now()
    const loop = (now) => { requestAnimationFrame(loop); this.frame(now) }
    requestAnimationFrame(loop)
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight
    if (!w || !h) return
    this.gl.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix()
    if (this.city) this.gl.render(this.city.scene, this.cam) // смена размера стирает кадр
  }
  build(city, keep) {
    this.start()
    const o = city.options, look = lookOf(o)
    for (const k of Object.keys(LOOKS)) delete LOOKS[k]
    if (look) LOOKS[o.culture] = look
    const plan = structuredClone(city)
    if (city.floors) plan.scene.floors = city.floors
    // без границ квартала дом остаётся сам по себе, а не в несуществующем квартале
    const next = buildCity(plan, 'city-' + o.seed, { mobile: this.mobile, maxTexture: this.gl.capabilities.maxTextureSize, places: [], state: '', culture: '', population: folkOf(city), settlement: settlementOf(city), news: tidings(city) })
    this.city?.dispose()
    this.city = next
    next.setLabels(this.st.labels)
    this.orbit.maxDistance = Math.max(500, next.radius * 5)
    if (!keep || !this.placed) {
      const aim = new THREE.Vector3(next.center[0], next.heightAt(...next.center), next.center[1])
      this.st.mode = 'orbit'; this.orbit.enabled = true
      // смотрим на сам город, а не на весь лист с полями
      const k = next.k, c = city.scene.outline ?? city.buildings.map((b) => b.slice(2, 4)).flat(), xs = c.filter((_, i) => i % 2 === 0), ys = c.filter((_, i) => i % 2)
      const x = (Math.min(...xs) + Math.max(...xs)) / 2 / k, z = (Math.min(...ys) + Math.max(...ys)) / 2 / k, r = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 / k
      aim.set(x, next.heightAt(x, z), z)
      const d = Math.max(70, r * 1.75 / Math.min(1, this.cam.aspect)), g = city.scene.gates.find((q) => q.main) ?? { dx: 0.5, dy: 0.8 }, a = Math.atan2(g.dy, g.dx) + 0.5
      this.cam.position.set(x + Math.cos(a) * d, aim.y + d * 0.62, z + Math.sin(a) * d); this.cam.lookAt(aim); this.orbit.target.copy(aim); this.orbit.update(); this.placed = true
    }
    this.st.dirty = true
    return next
  }
  /** Точка плана под курсором: луч идёт по рельефу, пока не уйдёт под землю */
  ground(ray) {
    const p = ray.origin.clone(), d = ray.direction, c = this.city; let t = 0, last = 0
    for (let i = 0; i < 900; i++) { const y = p.y - c.heightAt(p.x, p.z); if (y < 0) break; last = t; t += Math.max(0.4, y * 0.35); if (t > 6000) return null; p.copy(ray.origin).addScaledVector(d, t) }
    for (let i = 0; i < 12; i++) { const m = (last + t) / 2; p.copy(ray.origin).addScaledVector(d, m); p.y < c.heightAt(p.x, p.z) ? (t = m) : (last = m) }
    return [p.x * c.k, p.z * c.k]
  }
  /** Прозрачный дом на месте будущей постройки */
  ghost(ring, floors = 2, ok = true) {
    if (this.shade) { this.shade.removeFromParent(); this.shade.children.forEach((m) => m.geometry.dispose()); this.shade = null }
    if (!ring || !this.city) return
    const k = this.city.k, r = ring.map(([x, y]) => [x / k, y / k]), y = Math.min(...r.map((q) => this.city.heightAt(...q))) - 0.3, h = floors * 3 + 0.6, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1])
    const P = [], v = (q, t) => [q[0], y + t, q[1]], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), A = v(mid(r[0], r[1]), h + w * 0.45), B = v(mid(r[2], r[3]), h + w * 0.45)
    for (let i = 0; i < 4; i++) quad(v(r[i], 0), v(r[(i + 1) % 4], 0), v(r[(i + 1) % 4], h), v(r[i], h))
    quad(v(r[0], h), A, B, v(r[3], h)); quad(v(r[1], h), v(r[2], h), B, A); P.push(...v(r[0], h), ...v(r[1], h), ...A, ...v(r[2], h), ...v(r[3], h), ...B)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    const color = ok ? '#8fe08a' : '#ff6b4a', body = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, fog: false }))
    const e = new THREE.EdgesGeometry(g, 20), edge = new THREE.LineSegments(e, new THREE.LineBasicMaterial({ color: ok ? '#e8ffd8' : '#ffd8cc', fog: false }))
    this.shade = new THREE.Group(); this.shade.add(body, edge); this.city.scene.add(this.shade)
  }
  set(k, v) {
    this.st[k] = v; this.st.dirty = true
    if (k === 'labels') this.city?.setLabels(v)
    if (k === 'mode' && this.city) v === 'walk' ? this.enter() : v === 'fly' ? this.fly() : this.leave()
  }
  fly() {
    const e = new THREE.Euler().setFromQuaternion(this.cam.quaternion, 'YXZ')
    this.walk.yaw = e.y; this.walk.pitch = e.x; this.orbit.enabled = false; this.cam.position.y = Math.max(this.cam.position.y, this.city.heightAt(this.cam.position.x, this.cam.position.z) + 4)
  }
  enter() {
    const [x, z] = this.city.spawn(), w = this.walk
    w.y = this.city.heightAt(x, z); w.vy = 0
    this.cam.position.set(x, w.y + 1.68, z); this.city.streetView(this.cam)
    w.pitch = this.cam.rotation.x; w.yaw = this.cam.rotation.y; this.orbit.enabled = false
  }
  leave() {
    const d = this.cam.getWorldDirection(new THREE.Vector3()), p = this.cam.position, r = Math.max(40, Math.min(this.city.radius, 120))
    this.orbit.target.set(p.x + d.x * r, this.city.heightAt(p.x, p.z), p.z + d.z * r)
    p.set(p.x - d.x * 30, Math.max(p.y, this.orbit.target.y + 40), p.z - d.z * 30)
    this.cam.up.set(0, 1, 0); this.orbit.enabled = true; this.orbit.update()
  }
  /** Навести облёт на здание */
  look(i) {
    const p = this.city?.buildingTop(i)
    if (!p || this.st.mode !== 'orbit') return
    const d = this.cam.position.clone().sub(this.orbit.target); d.setLength(Math.min(d.length(), 130))
    this.orbit.target.set(p[0], p[1] * 0.6, p[2]); this.cam.position.copy(this.orbit.target).add(d)
  }
  input() {
    const el = this.gl.domElement, field = (t) => /INPUT|TEXTAREA|SELECT/.test(t?.tagName)
    const ray = (e) => { const b = el.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam); return r.ray }
    addEventListener('keydown', (e) => { if (field(e.target) || e.ctrlKey || e.metaKey || !this.host.clientWidth) return; if (this.st.mode === 'orbit' && !/^(Key[WASDQE]|Arrow)/.test(e.code)) return; this.keys.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (this.st.mode === 'walk' && e.code === 'Space' && !this.walk.vy) this.walk.vy = 4.6 })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', () => this.keys.clear())
    let down = null, moved = 0, carry = null, grab = null, from = null
    const at = (e) => this.ground(ray(e))
    el.addEventListener('pointerdown', (e) => {
      down = [e.clientX, e.clientY, performance.now(), e.pointerId]; moved = 0
      if (this.st.mode !== 'orbit') return el.setPointerCapture(e.pointerId)
      // дом под курсором тащится сразу, пустое место вращает камеру; издалека, где дома мелкие, тащится только выбранный
      if (this.city && e.button === 0 && this.on.canDrag?.()) { const r = ray(e), i = this.city.pick(r.origin, r.direction), p = i == null ? null : at(e); if (p && (i === this.selected || Math.hypot(p[0] / this.city.k - this.cam.position.x, p[1] / this.city.k - this.cam.position.z) < 320)) { grab = i; carry = p; from = [e.clientX, e.clientY]; if (carry) { this.orbit.enabled = false; el.setPointerCapture(e.pointerId) } } }
    }, true)
    let wait = false
    el.addEventListener('pointermove', (e) => {
      if (carry && from) { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) return; from = null; if (grab !== this.selected) this.on.grab?.(grab) }
      if (carry) { const p = at(e); if (p) this.on.drag?.(p, carry), (carry = p); moved += 1; return }
      if (!down) { if (this.city && e.pointerType === 'mouse' && this.on.placing?.() && !wait) { wait = true; requestAnimationFrame(() => { wait = false; this.on.hover?.(at(e), e.altKey) }) } return }
      if (down[3] !== e.pointerId) return
      const dx = e.clientX - down[0], dy = e.clientY - down[1]; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy))
      if (this.st.mode !== 'orbit') { const k = this.st.mode === 'fly' ? 0.003 : 0.0042; this.walk.yaw -= dx * k; this.walk.pitch = Math.max(-1.45, Math.min(1.45, this.walk.pitch - dy * k)); down[0] = e.clientX; down[1] = e.clientY; if (Math.abs(dx) + Math.abs(dy) > 2) moved = 99 }
    })
    el.addEventListener('pointerleave', () => this.on.hover?.(null))
    el.addEventListener('wheel', (e) => { if (this.st.mode !== 'fly' || !this.city) return; e.preventDefault(); this.cam.position.addScaledVector(this.cam.getWorldDirection(new THREE.Vector3()), -e.deltaY * 0.06) }, { passive: false })
    const up = (e) => {
      if (carry) { carry = null; this.orbit.enabled = this.st.mode === 'orbit'; if (!from) { down = null; return this.on.drop?.(moved > 0) } from = null }
      const click = down && moved < 6 && performance.now() - down[2] < 450; down = null
      if (!click || !this.city || e.type !== 'pointerup' || e.button) return
      const r = ray(e)
      if (this.on.placing?.()) return this.on.place?.(at(e), e.altKey)
      const who = this.city.pickPerson(r.origin, r.direction)
      if (who) return this.on.person?.(who)
      if (this.city.toggleGate(r.origin, r.direction)) return
      this.on.pick?.(this.city.pick(r.origin, r.direction))
    }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  frame(now) {
    const dt = Math.min(0.08, (now - this.last) / 1000), city = this.city; this.last = now
    if (!city || document.hidden || !this.host.clientWidth) return
    const { st, cam, orbit, keys, walk: w } = this
    const has = (a) => (keys.has(a) ? 1 : 0)
    if (st.mode === 'orbit') {
      const f = has('KeyW') + has('ArrowUp') - has('KeyS') - has('ArrowDown'), r = has('KeyD') + has('ArrowRight') - has('KeyA') - has('ArrowLeft')
      if (f || r) { const d = cam.position.clone().sub(orbit.target), v = d.length() * dt * 0.75, a = Math.atan2(d.x, d.z), mx = (-Math.sin(a) * f + Math.cos(a) * r) * v, mz = (-Math.cos(a) * f - Math.sin(a) * r) * v; orbit.target.x += mx; orbit.target.z += mz; cam.position.x += mx; cam.position.z += mz }
      orbit.autoRotate = st.tour; orbit.update(dt)
      const low = city.heightAt(cam.position.x, cam.position.z) + 1.5; if (cam.position.y < low) cam.position.y = low
    } else if (st.mode === 'fly') {
      const f = has('KeyW') + has('ArrowUp') - has('KeyS') - has('ArrowDown') - st.y, r = has('KeyD') + has('ArrowRight') - has('KeyA') - has('ArrowLeft') + st.x, u = has('KeyE') + has('Space') - has('KeyQ')
      cam.rotation.order = 'YXZ'; cam.rotation.set(w.pitch, w.yaw, 0)
      const p = cam.position, high = Math.max(6, p.y - city.heightAt(p.x, p.z)), v = (keys.has('ShiftLeft') ? 3.2 : 1) * Math.min(160, 10 + high * 0.8) * dt, d = cam.getWorldDirection(new THREE.Vector3())
      this.v ??= new THREE.Vector3(); this.v.lerp(new THREE.Vector3(d.x * f + Math.cos(w.yaw) * r, d.y * f + u, d.z * f - Math.sin(w.yaw) * r).multiplyScalar(v), Math.min(1, dt * 7)); p.add(this.v)
      const R = city.radius * 6, cx = city.center[0], cz = city.center[1], l = Math.hypot(p.x - cx, p.z - cz); if (l > R) (p.x = cx + ((p.x - cx) * R) / l), (p.z = cz + ((p.z - cz) * R) / l)
      p.y = Math.min(R, Math.max(city.heightAt(p.x, p.z) + 1.6, p.y))
    } else {
      w.yaw += (has('ArrowLeft') - has('ArrowRight')) * dt * 1.5
      let f = has('KeyW') + has('ArrowUp') - has('KeyS') - has('ArrowDown') - st.y, r = has('KeyD') - has('KeyA') + st.x
      const l = Math.hypot(f, r); if (l > 1) (f /= l), (r /= l)
      const v = (keys.has('ShiftLeft') ? 8.5 : 4) * dt, sy = Math.sin(w.yaw), cy = Math.cos(w.yaw), mx = (-sy * f + cy * r) * v, mz = (-cy * f - sy * r) * v, p = cam.position
      const free = (x, z) => city.floorAt(x + Math.sign(mx || 1) * 0.35, z, w.y) !== null && city.floorAt(x, z + Math.sign(mz || 1) * 0.35, w.y) !== null && city.floorAt(x, z, w.y) !== null
      if (free(p.x + mx, p.z)) p.x += mx
      if (free(p.x, p.z + mz)) p.z += mz
      const g = city.floorAt(p.x, p.z, w.y) ?? city.heightAt(p.x, p.z)
      if (!w.vy && w.y > g && w.y - g < 0.5) w.y = g
      if (w.y > g + 0.01 || w.vy) { w.vy -= 12 * dt; w.y += w.vy * dt; if (w.y <= g) (w.y = g), (w.vy = 0) } else w.y = g
      p.y = w.y + 1.68; cam.rotation.order = 'YXZ'; cam.rotation.set(w.pitch, w.yaw, 0)
    }
    const focus = (st.mode === 'orbit' ? orbit.target : cam.position).clone(); focus.y = st.mode === 'walk' ? 0 : 99
    if (city.takeDirty()) st.dirty = true
    if (st.dirty || (st.mode !== 'orbit' && focus.distanceTo(this.shadowAt ?? focus) > 45)) {
      city.setTime(st.hour, focus, st.weather, true); this.gl.toneMappingExposure = city.exposure(); this.shadowAt = focus; st.dirty = false; this.gl.shadowMap.needsUpdate = true
    }
    city.tick(dt, now / 1000, cam)
    city.setHighlight(null, this.selected ?? null)
    this.gl.render(city.scene, cam)
    this.on.frame?.(city, cam)
  }
  shot() { this.gl.render(this.city.scene, this.cam); return new Promise((ok) => this.gl.domElement.toBlob(ok, 'image/png')) }
}
