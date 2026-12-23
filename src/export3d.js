// Город → GLB и STL. Движок рисует своими материалами и копиями деталей; для файла всё собирается в обычную сетку с цветом вершин.
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

const LIVE = /житель|птиц|кошк|голуб|факел|стяги|person|human/i
function collect(scene, { people = false } = {}) {
  scene.updateMatrixWorld(true)
  const parts = [], m = new THREE.Matrix4(), one = new THREE.Matrix4(), box = new THREE.Vector3()
  const visit = (o) => {
    if (!o.visible || (!people && LIVE.test(o.name)) || o.isLight || o.isSprite || o.isPoints || o.isLine) return
    // из уровней детализации берём самый подробный
    if (o.isLOD) { if (o.levels[0]) o.levels[0].object.visible = true; for (const c of o.levels.length ? [o.levels[0].object] : []) visit(c); return }
    if (o.isMesh && o.geometry?.attributes.position && !o.isSkinnedMesh) {
      const mat = Array.isArray(o.material) ? o.material[0] : o.material
      const sky = o.geometry.type === 'SphereGeometry' && (o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius > 800
      if (!sky && mat && mat.visible !== false && !(mat.transparent && mat.opacity < 0.3) && mat.blending !== THREE.AdditiveBlending) {
        if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, one); if (Math.abs(one.determinant()) < 1e-9) continue; parts.push({ g: o.geometry, mat, m: m.multiplyMatrices(o.matrixWorld, one).clone(), tint: o.instanceColor ? new THREE.Color().fromArray(o.instanceColor.array, i * 3) : null }) }
        else parts.push({ g: o.geometry, mat, m: o.matrixWorld.clone(), tint: null, solo: !!mat.map && !!o.geometry.attributes.uv && !o.geometry.attributes.aFac })
      }
    }
    o.children.forEach(visit)
  }
  visit(scene)
  void box
  return parts
}
const count = (g) => { const n = g.index ? g.index.count : g.attributes.position.count, r = g.drawRange; return Math.max(0, Math.min(n, r.start + r.count) - r.start) }
/** Слить части в сетки не больше миллиона вершин. */
function* merged(parts, max = 900000) {
  let group = [], n = 0
  for (const p of parts) { const c = count(p.g); if (!c) continue; if (n + c > max) { yield bake(group, n); group = []; n = 0 } group.push(p); n += c }
  if (n) yield bake(group, n)
}
function bake(group, n) {
  const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), nor = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color()
  let k = 0
  for (const { g, mat, m, tint } of group) {
    const P = g.attributes.position, N = g.attributes.normal, C = mat.vertexColors ? g.attributes.color : null, from = g.drawRange.start, len = count(g), flip = m.determinant() < 0
    nm.getNormalMatrix(m)
    for (let q = 0; q < len; q++, k++) {
      const w = flip ? q - (q % 3) + [0, 2, 1][q % 3] : q, i = g.index ? g.index.getX(from + w) : from + w
      v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, k * 3)
      if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, k * 3)
      c.copy(mat.color ?? c.setRGB(1, 1, 1))
      if (C) c.setRGB(c.r * C.getX(i), c.g * C.getY(i), c.b * C.getZ(i))
      if (tint) c.multiply(tint)
      col[k * 4] = Math.min(255, c.r * 255); col[k * 4 + 1] = Math.min(255, c.g * 255); col[k * 4 + 2] = Math.min(255, c.b * 255); col[k * 4 + 3] = 255
    }
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 4, true))
  return out
}
export async function toGLB(city3d, name, opts) {
  const parts = collect(city3d.scene, opts), root = new THREE.Group(); root.name = name
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, name: 'Город' })
  let i = 0
  for (const g of merged(parts.filter((p) => !p.solo))) { const mesh = new THREE.Mesh(g, paint); mesh.name = 'Город ' + ++i; root.add(mesh) }
  // земля и вода сохраняют свою нарисованную текстуру
  for (const p of parts.filter((q) => q.solo && q.mat.map.image)) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: p.mat.map, color: p.mat.color, roughness: 1, metalness: 0, side: THREE.DoubleSide }))
    for (const k of ['position', 'normal', 'uv']) if (p.g.attributes[k]) mesh.geometry.setAttribute(k, p.g.attributes[k])
    mesh.geometry.setIndex(p.g.index); mesh.applyMatrix4(p.m); mesh.name = 'Земля'; root.add(mesh)
  }
  const data = await new Promise((ok, no) => new GLTFExporter().parse(root, ok, no, { binary: true, maxTextureSize: 4096 }))
  root.traverse((o) => { if (o.isMesh && o.material === paint) o.geometry.dispose() })
  return new Blob([data], { type: 'model/gltf-binary' })
}
/** STL для печати: миллиметры, ось Z вверх; size — ширина модели. */
export function toSTL(city3d, size = 200) {
  const parts = collect(city3d.scene), scale = size / Math.max(...city3d.size), bufs = []
  let tris = 0
  for (const g of merged(parts)) {
    const p = g.attributes.position.array, n = p.length / 9, buf = new ArrayBuffer(n * 50), d = new DataView(buf)
    for (let t = 0; t < n; t++) for (let q = 0; q < 3; q++) { const i = t * 9 + q * 3, o = t * 50 + 12 + q * 12; d.setFloat32(o, p[i] * scale, true); d.setFloat32(o + 4, -p[i + 2] * scale, true); d.setFloat32(o + 8, p[i + 1] * scale, true) }
    bufs.push(buf); tris += n; g.dispose()
  }
  const head = new ArrayBuffer(84); new DataView(head).setUint32(80, tris, true)
  return new Blob([head, ...bufs], { type: 'model/stl' })
}
