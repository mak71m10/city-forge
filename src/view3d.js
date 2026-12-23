// Объёмный вид: облёт мышью и прогулка от первого лица.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { buildCity, LOOKS } from './engine/city3d.js'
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
    // без границ квартала дом остаётся сам по себе, а не в несуществующем квартале
    const next = buildCity(plan, 'city-' + o.seed, { mobile: this.mobile, maxTexture: this.gl.capabilities.maxTextureSize, places: [], state: '', culture: '', population: folkOf(city), settlement: settlementOf(city) })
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
  set(k, v) {
    this.st[k] = v; this.st.dirty = true
    if (k === 'labels') this.city?.setLabels(v)
    if (k === 'mode' && this.city) v === 'walk' ? this.enter() : this.leave()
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
    addEventListener('keydown', (e) => { if (field(e.target) || this.st.mode !== 'walk') return; this.keys.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.code === 'Space' && !this.walk.vy) this.walk.vy = 4.6 })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', () => this.keys.clear())
    let down = null, moved = 0
    el.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY, performance.now(), e.pointerId]; moved = 0; if (this.st.mode === 'walk') el.setPointerCapture(e.pointerId) })
    el.addEventListener('pointermove', (e) => {
      if (!down || down[3] !== e.pointerId) return
      const dx = e.clientX - down[0], dy = e.clientY - down[1]; moved += Math.abs(dx) + Math.abs(dy)
      if (this.st.mode === 'walk') { this.walk.yaw -= dx * 0.0042; this.walk.pitch = Math.max(-1.45, Math.min(1.45, this.walk.pitch - dy * 0.0042)); down[0] = e.clientX; down[1] = e.clientY }
    })
    el.addEventListener('pointerup', (e) => {
      const click = down && moved < 6 && performance.now() - down[2] < 450; down = null
      if (!click || !this.city) return
      const r = ray(e), who = this.city.pickPerson(r.origin, r.direction)
      if (who) return this.on.person?.(who)
      if (this.city.toggleGate(r.origin, r.direction)) return
      this.on.pick?.(this.city.pick(r.origin, r.direction))
    })
  }
  frame(now) {
    const dt = Math.min(0.08, (now - this.last) / 1000), city = this.city; this.last = now
    if (!city || document.hidden || !this.host.clientWidth) return
    const { st, cam, orbit, keys, walk: w } = this
    if (st.mode === 'orbit') { orbit.autoRotate = st.tour; orbit.update(dt) } else {
      const has = (a) => (keys.has(a) ? 1 : 0)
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
    const focus = (st.mode === 'orbit' ? orbit.target : cam.position).clone(); focus.y = st.mode === 'orbit' ? 99 : 0
    if (city.takeDirty()) st.dirty = true
    if (st.dirty || (st.mode === 'walk' && focus.distanceTo(this.shadowAt ?? focus) > 45)) {
      city.setTime(st.hour, focus, st.weather, true); this.gl.toneMappingExposure = city.exposure(); this.shadowAt = focus; st.dirty = false; this.gl.shadowMap.needsUpdate = true
    }
    city.tick(dt, now / 1000, cam)
    city.setHighlight(null, this.selected ?? null)
    this.gl.render(city.scene, cam)
  }
  shot() { this.gl.render(this.city.scene, this.cam); return new Promise((ok) => this.gl.domElement.toBlob(ok, 'image/png')) }
}
