// Портной: считает фигуру и одежду жителя в отдельном потоке. Файл собран автоматически, править его руками не нужно.

import * as T2 from "three";
import meta from "../assets/folk/folk.json";
function pattern(l) {
  let bits = Math.imul(l.seed ^ l.seed >>> 16, 2146121005);
  bits = Math.imul(bits ^ bits >>> 15, 2221713035) >>> 0;
  const { cut, calling, role } = l;
  const guard = role === "guard", rich = calling === "знать";
  const priest = ["монах", "жрица", "священник"].includes(calling);
  const artisan = calling.startsWith("ремеслен"), apron = artisan || role === "vendor";
  const cape = guard || rich || priest || cut === "clan" || cut === "north" && bits % 4 === 0;
  const vest = guard || rich || cut === "coast" || (bits >>> 5) % 3 === 1;
  const skirt = !!l.skirt;
  const hem = skirt ? 0.48 + 0.15 * ((bits >>> 7) % 5) / 4 : apron ? 0.293 + 0.055 * (bits % 3) : { north: 0.185, coast: 0.117, south: 0.21, east: 0.24, clan: 0.157 }[cut] + 0.033 * ((bits >>> 9) % 4);
  const flare = 0.012 * ((bits >>> 15) % 6);
  const sleeve = artisan || cut === "south" ? 5 : cut === "clan" ? 7 : 10;
  const fullness = (cut === "east" || priest ? 0.023 : 4e-3) + 4e-3 * ((bits >>> 20) % 4);
  const hood = priest || !guard && !rich && cut === "north" && !apron && (bits >>> 13) % 4 === 1;
  const hat = guard ? "helm" : hood ? "hood" : cut === "east" ? "cone" : cut === "south" ? "wrap" : role === "vendor" || rich ? "brim" : cut === "coast" || bits % 5 === 1 ? "cap" : "";
  const bag = !guard && role !== "child" && (bits >>> 18) % 3 !== 0;
  return { guard, priest, rich, artisan, apron, cape, vest, hem, flare, sleeve, fullness, hat, bag };
}
import * as T from "three";
var HULL_COLS = 24;
var v = new T.Vector3();
var mt = new T.Matrix4();
var ma = new T.Matrix4();
var mb = new T.Matrix4();
var M = meta;
var BONE = Object.fromEntries(M.bones.map((b, i) => [b, i]));
var K = M.verts;
var FOLK_BONES = M.bones;
var FREE = [[M.bones.length, 1]];
var dice = (seed) => {
  let s = (Math.imul(seed ^ 1540483477, 2654435761) ^ seed >>> 13) >>> 0;
  return () => {
    s = s + 1831565813 >>> 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
var ELF = /* @__PURE__ */ new Set(["high-elves", "wood-elves", "dark-elves", "eleons", "eluins", "reig"]);
var BRUTE = /* @__PURE__ */ new Set(["orcs", "ogres", "trolls", "goblins"]);
var part = () => ({ pos: [], nor: [], uv: [], col: [], si: [], sw: [], idx: [] });
var rgb = (hex, k = 1) => {
  const c = new T2.Color(hex);
  return [c.r * k, c.g * k, c.b * k];
};
var mix = (a, b, k) => "#" + new T2.Color(a).lerp(new T2.Color(b), k).getHexString();
function shapeFolk(l, fine, buf2) {
  const I16 = (r) => new Int16Array(buf2, r[0], r[1]), U16 = (r) => new Uint16Array(buf2, r[0], r[1]), F32 = (r) => new Float32Array(buf2, r[0], r[1]), U8 = (r) => new Uint8Array(buf2, r[0], r[1]);
  const R = dice(l.seed), race = l.race, id = race.id, feats = race.feats ?? [];
  const child = l.role === "child";
  const female = l.role === "woman" || l.role !== "man" && l.role !== "guard" && R() < (child ? 0.5 : 0.35);
  const old = !child && l.role !== "guard" && R() < 0.16;
  const P = pattern(l);
  const mixOf = {};
  const elf = ELF.has(id), brute = BRUTE.has(id), dwarf = id === "dwarves";
  if (child) mixOf[female ? "girl" : "boy"] = 1;
  else {
    const m = female ? "woman" : "man", fat = elf ? 0 : Math.max(0, R() * 1.5 - 0.75), strong = Math.max(0, R() * (l.role === "guard" ? 1.2 : 0.9) - 0.2), thin = Math.max(0, R() * 1.1 - 0.6) + (elf ? 0.45 : 0);
    const own = dwarf ? female ? "dwarfess" : "dwarf" : brute ? female ? "orcess" : "orc" : "";
    const free = own ? 0.22 : 1;
    let rest = 1;
    for (const [n, w] of [[m + "Fat", fat * (1 - thin)], [m + "Strong", strong * 0.7], [m + "Thin", thin * (1 - fat)], [m + "Old", old ? 0.75 : 0]]) {
      const x = Math.min(rest, w) * (own ? 0 : 1);
      if (x > 0.01) {
        mixOf[n] = x;
        rest -= x;
      }
    }
    if (own) {
      mixOf[own] = 1 - free;
      rest = free;
    }
    mixOf[m] = rest;
  }
  const V = new Float32Array(K * 3), J = {};
  for (const n in mixOf) {
    const a = I16(M.figures[n]), w = mixOf[n] / M.q;
    for (let i = 0; i < V.length; i++) V[i] += a[i] * w;
    for (const j in M.joints[n]) {
      const q = J[j] ??= [0, 0, 0];
      for (let c = 0; c < 3; c++) q[c] += M.joints[n][j][c] * mixOf[n];
    }
  }
  const face = (name, x) => {
    const pair = M.face[name], r = x > 0 ? pair[0] : pair[1];
    if (!r || Math.abs(x) < 0.02) return;
    const ix = U16(r[0]), d = I16(r[1]), w = Math.abs(x) / M.q;
    for (let i = 0; i < ix.length; i++) {
      const o = ix[i] * 3;
      V[o] += d[i * 3] * w;
      V[o + 1] += d[i * 3 + 1] * w;
      V[o + 2] += d[i * 3 + 2] * w;
    }
  };
  const any = (s) => (R() + R() + R() - 1.5) * s;
  const bold = child ? 0.45 : elf ? 0.55 : 1;
  for (const n of ["noseLong", "noseWide", "noseHump", "noseUp", "noseBig", "chinWide", "chinLong", "chinOut", "jaw", "cheekBones", "cheekFull", "brow", "browLow", "forehead", "eyeBig", "eyeWide", "eyeSlant", "eyeOpen", "lips", "lipLow", "mouthWide", "smile", "headRound", "headFat", "headLong", "earBig"]) face(n, any((n === "headLong" || n === "forehead" ? 0.45 : 0.85) * bold));
  face("earOut", -0.4);
  if (elf) {
    face("earPoint", 1);
    face("earTall", 1.15 + R() * 0.7);
    face("earBack", 0.75);
    face("eyeSlant", 0.55);
    face("cheekBones", 0.5);
    face("chinWide", -0.45);
    face("noseWide", -0.35);
    face("eyeBig", 0.35);
    if (!female) face("chinLong", 0.25);
  }
  if (feats.includes("earsBig")) {
    face("earBig", 1.6);
    face("earPoint", 0.8);
    face("earOut", 0.8);
  }
  if (feats.includes("earsLong") && !elf) {
    face("earPoint", 1);
    face("earTall", 1.3);
  }
  if (id === "orcs" || id === "goblins") {
    face("earPoint", 1);
    face("earTall", 0.7);
    face("earBack", 0.4);
  }
  if (id === "gnomes") {
    face("noseBig", 0.9);
    face("cheekFull", 0.7);
    face("headRound", 0.6);
  }
  if (old) face("old", 0.5);
  if (female && !child) {
    face("lips", 0.35);
    face("lipLow", 0.3);
    face("eyeBig", 0.25);
  }
  const wi = U8(M.wi), ww = U8(M.ww), along = U8(M.along), flag = U8(M.flag);
  const main = (i) => wi[i * 4], t = (i) => along[i] / 150 - 0.25;
  const NECK = BONE.neck, TRUNK = BONE.trunk;
  const isArm = (b) => b === BONE.armL || b === BONE.armR, isFore = (b) => b === BONE.foreL || b === BONE.foreR;
  const isHip = (b) => b === BONE.hipL || b === BONE.hipR, isKnee = (b) => b === BONE.kneeL || b === BONE.kneeR, isFoot = (b) => b === BONE.footL || b === BONE.footR;
  const big = child ? 1.06 : id === "gnomes" ? 1.24 : id === "goblins" ? 1.2 : 1;
  if (big !== 1) for (let i = 0; i < K; i++) {
    let w = 0;
    for (let c = 0; c < 4; c++) if (wi[i * 4 + c] === NECK) w += ww[i * 4 + c] / 255;
    if (w) for (let c = 0; c < 3; c++) V[i * 3 + c] += (V[i * 3 + c] - J.neck[c]) * (big - 1) * w;
  }
  const N = new Float32Array(K * 3);
  const facesOf = (name, lod2) => {
    const m = M.meshes[name];
    return { tri: U16(m.lods[lod2]), src: U16(m.src), uv: F32(m.tex) };
  };
  const normals = (v2, n, tri, src) => {
    for (let i = 0; i < tri.length; i += 3) {
      const a = src[tri[i]] * 3, b = src[tri[i + 1]] * 3, c = src[tri[i + 2]] * 3;
      const ux = v2[b] - v2[a], uy = v2[b + 1] - v2[a + 1], uz = v2[b + 2] - v2[a + 2], wx = v2[c] - v2[a], wy = v2[c + 1] - v2[a + 1], wz = v2[c + 2] - v2[a + 2];
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
      for (const q of [a, b, c]) {
        n[q] += x;
        n[q + 1] += y;
        n[q + 2] += z;
      }
    }
  };
  const unit = (n) => {
    for (let i = 0; i < n.length; i += 3) {
      const s = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= s;
      n[i + 1] /= s;
      n[i + 2] /= s;
    }
  };
  const lod = fine ? 0 : 1;
  const body = facesOf("body", lod), tights = facesOf("tights", lod), skirt = facesOf("skirt", lod);
  for (const f of [body, tights, skirt]) normals(V, N, f.tri, f.src);
  unit(N);
  const skin = part(), hair = part(), cloth = part();
  const vert = (p, x, y, z, nx, ny, nz, u, v2, c, src) => {
    p.pos.push(x, y, z);
    p.nor.push(nx, ny, nz);
    p.uv.push(u, v2);
    p.col.push(...c);
    if (typeof src === "number") for (let q = 0; q < 4; q++) {
      p.si.push(wi[src * 4 + q]);
      p.sw.push(ww[src * 4 + q] / 255);
    }
    else for (let q = 0; q < 4; q++) {
      p.si.push(src[q]?.[0] ?? 0);
      p.sw.push(src[q]?.[1] ?? 0);
    }
    return p.pos.length / 3 - 1;
  };
  const long = !!l.skirt, sleeveT = P.sleeve <= 5 ? 0.12 : P.sleeve <= 7 ? 0.5 : 0.9;
  let neckR = 0;
  for (let q = 0; q < K; q++) if (main(q) === NECK && !flag[q] && Math.abs(V[q * 3 + 1] - J.neck[1] - 0.03 * J.neck[1]) < 0.02) neckR = Math.max(neckR, Math.abs(V[q * 3]));
  neckR = (neckR || 0.065) + (P.priest || P.guard ? 0.012 : 0.02 + 0.014 * R());
  const cutout = (A, i, down) => Math.max(neckY - down - (A[i * 3 + 2] - J.neck[2]) * 0.55 - A[i * 3 + 1], Math.hypot(A[i * 3], (A[i * 3 + 2] - J.neck[2]) * 0.9) - neckR - down - Math.max(0, A[i * 3 + 1] - J.neck[1] - 0.02) * 4);
  const neckY = J.neck[1] + (P.priest || P.guard ? 0.03 : 4e-3 - 0.022 * R()), ruff = (i, down = 0) => cutout(V, i, down);
  const pale = new T2.Color(l.skin).getHSL({ h: 0, s: 0, l: 0 }).l, tone = rgb(mix(l.skin, "#d08c6a", Math.max(0, pale - 0.62) * 2), (0.84 - Math.max(0, pale - 0.6) * 0.55) / Math.pow(170 / 255, 2.2));
  const page = (female ? 1 : 0) + (old ? 2 : 0), pu = page % 2, pv = page >> 1;
  {
    const map = /* @__PURE__ */ new Map(), cover = hairStyle().cover;
    for (let i = 0; i < body.tri.length; i += 3) {
      const a = [body.tri[i], body.tri[i + 1], body.tri[i + 2]], s = a.map((q) => body.src[q]);
      if (!s.some((q) => {
        const b = main(q);
        return b === NECK || b === TRUNK && ruff(q) < 0.06 || isFore(b) && t(q) > sleeveT - 0.16;
      })) continue;
      if (cover && !elf && s.every((q) => flag[q])) continue;
      for (const q of a) {
        let v2 = map.get(q);
        if (v2 === void 0) {
          const o = body.src[q] * 3;
          const s0 = body.src[q], b0 = main(s0), deep = b0 === TRUNK || isArm(b0) ? Math.max(0, Math.min(0.03, ruff(s0) * 0.7)) : isFore(b0) ? Math.max(0, Math.min(0.012, (sleeveT - t(s0)) * 0.1)) : 0;
          map.set(q, v2 = vert(skin, V[o] - N[o] * deep, V[o + 1] - N[o + 1] * deep, V[o + 2] - N[o + 2] * deep, N[o], N[o + 1], N[o + 2], (body.uv[q * 2] + pu) / 2, (1 - body.uv[q * 2 + 1] + pv) / 2 * 0.8, tone, body.src[q]));
        }
        skin.idx.push(v2);
      }
    }
  }
  function worn(name, p, col2, uvOf, bend) {
    const m = M.meshes[name], bind = U16(m.bind), wt = F32(m.wt), off = F32(m.off), n = bind.length / 3;
    const v2 = new Float32Array(n * 3), nn = new Float32Array(n * 3), span = m.span.map(([a, b], c) => Math.abs(V[a * 3 + c] - V[b * 3 + c]));
    for (let i = 0; i < n; i++) {
      const q = [0, 0, 0];
      for (let c = 0; c < 3; c++) q[c] = V[bind[i * 3] * 3 + c] * wt[i * 3] + V[bind[i * 3 + 1] * 3 + c] * wt[i * 3 + 1] + V[bind[i * 3 + 2] * 3 + c] * wt[i * 3 + 2] + off[i * 3 + c] * span[c];
      bend?.(q);
      v2.set(q, i * 3);
    }
    const f = { tri: U16(m.lods[Math.min(lod, m.lods.length - 1)]), src: U16(m.src), uv: F32(m.tex) };
    normals(v2, nn, f.tri, f.src);
    unit(nn);
    const map = /* @__PURE__ */ new Map();
    for (const q of f.tri) {
      let id2 = map.get(q);
      if (id2 === void 0) {
        const s = f.src[q], o = s * 3, [a, b] = uvOf(f.uv[q * 2], f.uv[q * 2 + 1]);
        const low = Math.max(0, Math.min(1, (J.neck[1] + 0.05 - v2[o + 1]) / 0.16));
        map.set(q, id2 = vert(p, v2[o], v2[o + 1], v2[o + 2], nn[o], nn[o + 1], nn[o + 2], a, b, col2(v2[o + 1], a, b), [[NECK, 1 - low * 0.85], [TRUNK, low * 0.85]]));
      }
      p.idx.push(id2);
    }
  }
  const tile = (n) => (u, v2) => [(n % 4 + 4e-3 + Math.min(1, Math.max(0, u)) * 0.992) / 4, ((n >> 2) + 4e-3 + (1 - Math.min(1, Math.max(0, v2))) * 0.992) / 4];
  const strand = (hex, k = 1) => {
    const c = rgb(hex, k * 0.78 / Math.pow(128 / 255, 2.2));
    return () => c;
  };
  const eye = Math.floor(R() * 4);
  worn("eyes", skin, () => [1, 1, 1], (u, v2) => [(eye + u) / 4, 0.8 + (1 - v2) * 0.2]);
  const tint = old ? mix(l.hair, "#c9c6c2", 0.7) : l.hair;
  worn("lashes", hair, strand("#1a1512"), tile(15));
  if (!race.bald || id === "tsions") worn(female ? "browA" : R() < 0.5 ? "browA" : "browB", hair, strand(mix(tint, "#1c140f", 0.35)), tile(female ? 13 : 14));
  let top = 0, hx = 0, hz0 = 9, hz1 = -9;
  for (let i = 0; i < K; i++) if (main(i) === NECK && !flag[i]) {
    const y = V[i * 3 + 1];
    if (y > top) top = y;
    if (y > J.head[1] + 0.06) {
      hx = Math.max(hx, Math.abs(V[i * 3]));
      hz0 = Math.min(hz0, V[i * 3 + 2]);
      hz1 = Math.max(hz1, V[i * 3 + 2]);
    }
  }
  const hz = (hz1 - hz0) / 2, cz = (hz1 + hz0) / 2, brow = J.head[1] + (top - J.head[1]) * 0.5;
  const hat = child ? "" : P.hat;
  function hairStyle() {
    if (race.bald) return { name: "", cover: false };
    const r = dice(l.seed ^ 47)();
    const list = child ? female ? ["tail", "braid", "bangs", "smooth"] : ["short2", "messy", "short3", "short4"] : elf ? female ? ["long", "braid", "tail", "long"] : ["long", "tail", "long", "short1"] : female ? ["braid", "tail", "long", "smooth", "braid", "tail", "long", "bangs"] : dwarf ? ["short2", "tail", "messy", "braid"] : ["short1", "short2", "short3", "short4", "messy", "short2", "short1", old ? "" : "tail"];
    const pick = list[Math.floor(r * list.length)], name = P.hat === "helm" && !child && !["short1", "short2", "short3", "short4"].includes(pick) ? "short2" : pick;
    return { name, cover: !!name && !!M.meshes[name].cover };
  }
  const style = hairStyle(), hatRim = hat === "hood" ? 9 : brow + (hat === "helm" ? 5e-3 : 0.025);
  const press = (q) => {
    if (!hat) return;
    if (q[1] > hatRim - 0.02) {
      const h = Math.min(1, Math.max(0, (q[1] - hatRim) / Math.max(0.03, top - hatRim))), r = Math.sqrt(Math.max(0.02, 1 - h * h)) * 0.99, d = Math.hypot(q[0] / hx, (q[2] - cz) / hz);
      if (d > r) {
        q[0] *= r / d;
        q[2] = cz + (q[2] - cz) * r / d;
      }
      q[1] = Math.min(q[1], top - 4e-3);
    }
  };
  if (style.name && hat !== "hood") {
    const s = M.meshes[style.name].tile;
    worn(style.name, hair, strand(tint), tile(s), press);
  }
  const bearded = !female && !child && (dwarf || feats.includes("beard") || !elf && !brute && !race.bald && R() < 0.42);
  let shag = null;
  if (bearded) {
    const full = dwarf ? 1 : feats.includes("beard") ? 0.35 + R() * 0.4 : R() * 0.3, chin = J.head[1] - 0.05 * big;
    const grow = (wide2, down, out) => (q) => {
      const d = Math.max(0, chin + 0.03 - q[1]);
      q[0] *= 1 + wide2 * Math.min(1, d * 9);
      q[1] -= d * down;
      q[2] += out * Math.min(1, d * 12) - Math.max(0, d * down - 0.12) * 0.25;
    };
    worn("beard", hair, strand(tint), tile(11), grow(0.45 * full, 1.1 * full, 0.012 + 0.03 * full));
    if (full > 0.3) shag = { full, chin };
    worn("moustache", hair, strand(tint), tile(12), dwarf ? (q) => {
      q[0] *= 1.22;
      q[1] -= Math.abs(q[0]) * 0.35;
      q[2] += 6e-3;
    } : void 0);
  }
  const weave = 9;
  const wrinkle = (x, y, z) => Math.sin(x * 41 + y * 23 + l.seed % 7) * Math.sin(y * 37 - z * 29) * 0.5 + Math.sin(y * 61 + x * 17) * 0.3;
  const near = /* @__PURE__ */ new Map();
  for (let i = 0; i < tights.tri.length; i += 3) for (let e = 0; e < 3; e++) {
    const x = tights.src[tights.tri[i + e]], y = tights.src[tights.tri[i + (e + 1) % 3]];
    for (const [u, v2] of [[x, y], [y, x]]) {
      let q = near.get(u);
      if (!q) near.set(u, q = /* @__PURE__ */ new Set());
      q.add(v2);
    }
  }
  const loose = (out, times) => {
    let D = Float32Array.from(V);
    for (const i of near.keys()) {
      const d = out(i);
      for (let c = 0; c < 3; c++) D[i * 3 + c] += N[i * 3 + c] * d;
    }
    for (let n = 0; n < times; n++) {
      const E = Float32Array.from(D);
      for (const [i, q] of near) {
        const b = main(i), k = b === TRUNK ? 0.62 : isArm(b) ? 0.42 : 0.25, o = i * 3;
        let x = 0, y = 0, z = 0;
        for (const j of q) {
          x += D[j * 3];
          y += D[j * 3 + 1];
          z += D[j * 3 + 2];
        }
        E[o] += (x / q.size - D[o]) * k;
        E[o + 1] += (y / q.size - D[o + 1]) * k * 0.4;
        E[o + 2] += (z / q.size - D[o + 2]) * k;
        const gap = (E[o] - V[o]) * N[o] + (E[o + 1] - V[o + 1]) * N[o + 1] + (E[o + 2] - V[o + 2]) * N[o + 2], least = b === TRUNK && V[o + 1] < neckY - 0.13 ? -0.03 : out(i) * 0.55;
        if (gap < least) for (let c = 0; c < 3; c++) E[o + c] += N[o + c] * (least - gap);
      }
      D = E;
    }
    for (const S of ["L", "R"]) {
      const a = J["shoulder" + S], m = J["elbow" + S], b = J["wrist" + S];
      const seg = (p, q, o) => {
        const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, k = ((D[o] - p[0]) * d[0] + (D[o + 1] - p[1]) * d[1] + (D[o + 2] - p[2]) * d[2]) / L2, c = [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
        return [k, Math.hypot(D[o] - c[0], D[o + 1] - c[1], D[o + 2] - c[2]), c];
      };
      const up = [], lo = [], mine = [];
      for (const i of near.keys()) {
        const x = main(i), fore = x === BONE["fore" + S];
        if (!fore && x !== BONE["arm" + S]) continue;
        const [k, q, c] = seg(fore ? m : a, fore ? b : m, i * 3);
        if (!fore && k > 0.55 && k < 0.85) up.push(q);
        if (fore && k > 0.6 && k < 0.85) lo.push(q);
        mine.push([i, fore ? 1 + k : k, q, c]);
      }
      if (!up.length || !lo.length) continue;
      const mean = (z) => z.reduce((x, y) => x + y, 0) / z.length, r0 = mean(up) * 1, r1 = Math.max(mean(lo), r0 * 0.62);
      for (const [i, k, q, c] of mine) {
        const want = r0 + (r1 - r0) * Math.max(0, Math.min(1, (k - 0.6) / 1.15)), hold = Math.max(0, Math.min(1, (k - 0.12) / 0.4)) * (k > 1.9 ? Math.max(0, 1 - (k - 1.9) * 8) : 1) * 0.82, z = q > 1e-5 ? (q + (want - q) * hold) / q : 1;
        for (let e = 0; e < 3; e++) D[i * 3 + e] = c[e] + (D[i * 3 + e] - c[e]) * z;
      }
    }
    return D;
  };
  function sew(c) {
    const f = c.from === "tights" ? tights : skirt, map = /* @__PURE__ */ new Map(), base = rgb(c.hex), start = cloth.idx.length, field = /* @__PURE__ */ new Map();
    const F = (s) => {
      let v2 = field.get(s);
      if (v2 === void 0) field.set(s, v2 = c.take(s) || 1e-6);
      return v2;
    };
    const edges = /* @__PURE__ */ new Map(), name = [], first = cloth.pos.length / 3;
    const id2 = (q2) => {
      const key = "v" + q2;
      let v2 = map.get(key);
      if (v2 !== void 0) return v2;
      const s = f.src[q2], o = s * 3, d = c.out(s), D = c.over;
      const p = D ? [D[o] + N[o] * d, D[o + 1] + N[o + 1] * d, D[o + 2] + N[o + 2] * d] : [V[o] + N[o] * d, V[o + 1] + N[o + 1] * d, V[o + 2] + N[o + 2] * d];
      const w = wrinkle(V[o], V[o + 1], V[o + 2]) * (c.soft ?? 4e-3);
      for (let x = 0; x < 3; x++) p[x] += N[o + x] * Math.max(0, w);
      c.shape?.(s, p);
      const shade = 0.95 + 0.035 * Math.max(-1, Math.min(1, w / 4e-3)) - (main(s) === TRUNK && N[o + 1] < 0.2 ? Math.max(0, 0.14 - Math.abs(Math.abs(V[o]) - 0.17) * 3) : 0);
      map.set(key, v2 = vert(cloth, p[0], p[1], p[2], N[o], N[o + 1], N[o + 2], f.uv[q2 * 2] * weave, f.uv[q2 * 2 + 1] * weave, [base[0] * shade, base[1] * shade, base[2] * shade], c.weigh?.(p) ?? s));
      name[v2 - first] = String(s);
      return v2;
    };
    const cut = (i, j, k, mark) => {
      const [m, n] = [name[i - first], name[j - first]], key = (m < n ? m + "_" + n : n + "_" + m) + mark, own = (i < j ? i + "_" + j : j + "_" + i) + mark;
      let v2 = map.get(own);
      if (v2 !== void 0) return v2;
      const at = (arr, z, c2) => arr[i * z + c2] * (1 - k) + arr[j * z + c2] * k;
      const w = /* @__PURE__ */ new Map();
      for (let q2 = 0; q2 < 4; q2++) {
        w.set(cloth.si[i * 4 + q2], (w.get(cloth.si[i * 4 + q2]) ?? 0) + cloth.sw[i * 4 + q2] * (1 - k));
        w.set(cloth.si[j * 4 + q2], (w.get(cloth.si[j * 4 + q2]) ?? 0) + cloth.sw[j * 4 + q2] * k);
      }
      const top4 = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum2 = top4.reduce((x, y) => x + y[1], 0) || 1;
      map.set(own, v2 = vert(cloth, at(cloth.pos, 3, 0), at(cloth.pos, 3, 1), at(cloth.pos, 3, 2), 0, 0, 0, at(cloth.uv, 2, 0), at(cloth.uv, 2, 1), [at(cloth.col, 3, 0), at(cloth.col, 3, 1), at(cloth.col, 3, 2)], top4.map(([x, y]) => [x, y / sum2])));
      name[v2 - first] = key;
      return v2;
    };
    const clip = (poly, keep, mark) => {
      const out = [];
      for (let e = 0; e < poly.length; e++) {
        const [v2, x] = poly[e], [w, y] = poly[(e + 1) % poly.length], g = keep(x), h = keep(y);
        if (g > 0) out.push(poly[e]);
        if (g > 0 !== h > 0) {
          const k = g / (g - h);
          out.push([cut(v2, w, k, mark), x + (y - x) * k]);
        }
      }
      return out;
    };
    for (let i = 0; i < f.tri.length; i += 3) {
      const v3 = [F(f.src[f.tri[i]]), F(f.src[f.tri[i + 1]]), F(f.src[f.tri[i + 2]])];
      if (Math.max(...v3) <= 0 || c.band !== void 0 && Math.min(...v3) >= c.band) continue;
      let ring = clip([0, 1, 2].map((e) => [id2(f.tri[i + e]), v3[e]]), (x) => x, "a");
      if (c.band !== void 0) ring = clip(ring, (x) => c.band - x, "b");
      const poly = ring.map((x) => x[0]);
      for (let e = 2; e < poly.length; e++) cloth.idx.push(poly[0], poly[e - 1], poly[e]);
      for (let e = 0; e < poly.length; e++) {
        const x = poly[e], y = poly[(e + 1) % poly.length], r = name[y - first] + ":" + name[x - first];
        if (edges.has(r)) edges.delete(r);
        else edges.set(name[x - first] + ":" + name[y - first], [x, y]);
      }
    }
    const sum = /* @__PURE__ */ new Map(), q = cloth.pos, last = cloth.pos.length / 3;
    for (let i = start; i < cloth.idx.length; i += 3) {
      const [a, b, d] = [cloth.idx[i] * 3, cloth.idx[i + 1] * 3, cloth.idx[i + 2] * 3];
      const ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], wx = q[d] - q[a], wy = q[d + 1] - q[a + 1], wz = q[d + 2] - q[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
      for (const e of [a, b, d]) {
        const k2 = name[e / 3 - first], o = sum.get(k2);
        if (o) {
          o[0] += x;
          o[1] += y;
          o[2] += z;
        } else sum.set(k2, [x, y, z]);
      }
    }
    for (let v2 = first; v2 < last; v2++) {
      const n = sum.get(name[v2 - first]);
      if (!n) continue;
      const s = Math.hypot(...n) || 1;
      for (let c2 = 0; c2 < 3; c2++) cloth.nor[v2 * 3 + c2] = n[c2] / s;
    }
    if (fine) for (const [a, b] of edges.values()) {
      const inner = [a, b].map((v2) => {
        const x = v2 * 3, s = [0, 1, 2, 3].map((z) => [cloth.si[v2 * 4 + z], cloth.sw[v2 * 4 + z]]);
        return vert(cloth, q[x] - cloth.nor[x] * 0.012, q[x + 1] - cloth.nor[x + 1] * 0.012, q[x + 2] - cloth.nor[x + 2] * 0.012, -cloth.nor[x], -cloth.nor[x + 1], -cloth.nor[x + 2], 0, 0, [cloth.col[x] * 0.55, cloth.col[x + 1] * 0.55, cloth.col[x + 2] * 0.55], s);
      });
      cloth.idx.push(b, a, inner[0], b, inner[0], inner[1]);
    }
  }
  const leather = ["#4a3222", "#3a281c", "#5a4030"][l.seed % 3];
  const legs = mix(["#4a4036", "#5b5348", "#3d3a3a", "#6a5a44"][(l.seed >>> 3) % 4], l.cloth, 0.12);
  const linen = "#d8ceb6", main1 = l.cloth, second = l.sash;
  const hipY = J.hipL[1], waist = hipY + (J.neck[1] - hipY) * (female ? 0.27 : 0.2);
  const legL = hipY - J.ankleL[1];
  const hemK = long ? P.priest ? 0.97 : 0.8 + 0.14 * R() : female ? 0.72 + 0.2 * R() : child ? 0.3 : P.artisan ? 0.2 : 0.24 + 0.24 * R();
  const hemY = hipY - legL * hemK;
  sew({ from: "tights", take: (i) => isHip(main(i)) || isKnee(main(i)) || main(i) === TRUNK ? hipY + 0.03 - V[i * 3 + 1] : -0.1, over: loose(() => 8e-3, 3), out: () => 0, hex: legs, soft: 4e-3 });
  const boot = P.guard || P.rich ? 0.22 : 0.48 + 0.2 * R(), bootF = (i) => isFoot(main(i)) ? 0.5 : isKnee(main(i)) ? t(i) - boot : -0.5;
  const sole = (i, p) => {
    if (isFoot(main(i)) && p[1] < 0.02) p[1] = Math.max(-2e-3, p[1] - 6e-3);
  };
  sew({ from: "tights", take: bootF, out: () => 0.015, hex: leather, soft: 3e-3, shape: sole });
  sew({ from: "tights", take: (i) => bootF(i) + 0.01, band: 0.13, out: () => 0.023, hex: mix(leather, "#8a6a48", 0.45), soft: 2e-3 });
  const bodice = 0.014 + P.fullness * 0.3;
  const wide = loose((i) => isFore(main(i)) ? bodice * 0.75 + (P.priest ? 0.03 : 3e-3) * Math.max(0, t(i)) : isArm(main(i)) ? bodice * 0.8 : bodice, fine ? 18 : 8);
  const collar = (i, down = 0) => cutout(wide, i, down);
  const reach = (i) => {
    const L = wide[i * 3] > 0, a = L ? J.elbowL : J.elbowR, b = L ? J.wristL : J.wristR, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return ((wide[i * 3] - a[0]) * d[0] + (wide[i * 3 + 1] - a[1]) * d[1] + (wide[i * 3 + 2] - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
  };
  const coat = (i) => {
    const b = main(i);
    return isArm(b) ? Math.min(0.5, collar(i), (sleeveT - reach(i)) * 0.25) : isFore(b) ? Math.min(collar(i), (sleeveT - reach(i)) * 0.25) : b === TRUNK || b === NECK ? collar(i) : 0.4;
  };
  sew({ from: "tights", take: (i) => coat(i) + 0.013, band: 0.05, over: wide, out: () => -6e-3, hex: P.guard ? "#6d6f73" : linen, soft: 2e-3 });
  sew({ from: "tights", take: (i) => Math.min(coat(i), V[i * 3 + 1] - (hipY - 0.01)), over: wide, out: () => 0, hex: main1, soft: 25e-4 });
  const edged = R() < 0.4;
  if (P.priest || (P.rich || P.guard || edged) && !P.vest) sew({ from: "tights", take: (i) => coat(i) + 1e-3, band: 0.027, over: wide, out: () => 4e-3, hex: l.trim, soft: 25e-4 });
  const profile = (y) => {
    const bins = new Float32Array(24), done = new Uint8Array(24);
    for (const slack of [0.012, 0.035]) for (let i = 0; i < cloth.pos.length; i += 3) if (Math.abs(cloth.pos[i + 1] - y) < slack && Math.abs(cloth.pos[i]) < 0.32) {
      const b = main4(i / 3);
      if (b === TRUNK || b === BONE.hipL || b === BONE.hipR) {
        const a = Math.atan2(cloth.pos[i], cloth.pos[i + 2]), q = Math.floor((a + Math.PI) / (2 * Math.PI) * 24) % 24;
        if (slack > 0.02 && done[q]) continue;
        bins[q] = Math.max(bins[q], Math.hypot(cloth.pos[i], cloth.pos[i + 2]));
        if (slack < 0.02) done[q] = 1;
      }
    }
    for (let i = 0; i < 24; i++) if (!bins[i]) bins[i] = bins[(i + 23) % 24] || bins[(i + 1) % 24] || 0.15;
    return (a) => {
      const x = (a + Math.PI) / (2 * Math.PI) * 24 - 0.5, i = Math.floor(x), k2 = x - i;
      return bins[(i + 24) % 24] * (1 - k2) + bins[(i + 25) % 24] * k2;
    };
  };
  function main4(v2) {
    let b = 0;
    for (let q = 1; q < 4; q++) if (cloth.sw[v2 * 4 + q] > cloth.sw[v2 * 4 + b]) b = q;
    return cloth.si[v2 * 4 + b];
  }
  const girth = profile(waist);
  const sheets = [];
  const levels = 9, hull = { y0: hipY - 0.02, dy: (J.neck[1] - 0.05 - hipY + 0.02) / (levels - 1), levels, ring: new Float32Array(levels * HULL_COLS), leg: [0.08, 0.06, 0.055, 0.045], arm: 0.05 };
  for (let q = 0; q < levels; q++) {
    const y = hull.y0 + q * hull.dy, f = profile(y);
    for (let e = 0; e < HULL_COLS; e++) hull.ring[q * HULL_COLS + e] = f((e + 0.5) / HULL_COLS * 2 * Math.PI - Math.PI) + (P.vest && !P.priest && y > waist ? 0.012 : 0) - (y < hipY + 0.02 ? 0 : 2e-3);
  }
  {
    const thick = (up, a, b, k0, k1) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ll = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, all = [];
      for (let i = 0; i < K; i++) {
        if (main(i) !== up || flag[i]) continue;
        const x = V[i * 3] - a[0], y = V[i * 3 + 1] - a[1], z = V[i * 3 + 2] - a[2], k = (x * d[0] + y * d[1] + z * d[2]) / ll;
        if (k > k0 && k < k1) all.push(Math.hypot(x - d[0] * k, y - d[1] * k, z - d[2] * k));
      }
      all.sort((x, y) => x - y);
      return all.length ? all[Math.floor(all.length * 0.84)] : 0.06;
    };
    hull.leg = [thick(BONE.hipL, J.hipL, J.kneeL, 0.2, 0.4) + 6e-3, thick(BONE.hipL, J.hipL, J.kneeL, 0.85, 1.05) + 0.012, thick(BONE.kneeL, J.kneeL, J.ankleL, 0.2, 0.42) + 0.02, thick(BONE.kneeL, J.kneeL, J.ankleL, 0.8, 1) + 0.024];
    hull.arm = thick(BONE.armL, J.shoulderL, J.elbowL, 0.4, 0.8) + bodice;
  }
  const drape = (cols2, rows, closed, at, hold, layers, shade, arms) => {
    const rest = new Float32Array(cols2 * rows * 3), h = new Float32Array(rows), fc = closed ? cols2 * 2 : cols2 * 2 - 1, fr = rows * 2 - 1, node = [], off = [], first = cloth.pos.length / 3;
    for (let y = 0; y < rows; y++) {
      h[y] = hold(y);
      for (let x = 0; x < cols2; x++) rest.set(at(y, x), (y * cols2 + x) * 3);
    }
    const put = (y, x, o, c2, k) => {
      const q = shade(x / 2, y / 2) * k, n = y * fc + x % fc, a = (Math.min(rows - 1, y >> 1) * cols2 + (x >> 1) % cols2) * 3;
      node.push(n);
      off.push(o);
      return vert(cloth, rest[a], rest[a + 1], rest[a + 2], 0, 0, 1, x / fc * (closed ? 5 : 3), y * 0.12, [c2[0] * q, c2[1] * q, c2[2] * q], FREE);
    };
    for (const l2 of layers) {
      const c2 = rgb(l2.hex), y0 = l2.rows[0], y1 = Math.min(fr - 1, l2.rows[1]), x0 = l2.cols?.[0] ?? 0, x1 = l2.cols?.[1] ?? (closed ? fc : fc - 1), over = l2.off > 1e-3, w2 = x1 - x0 + 1, base2 = cloth.pos.length / 3;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(y, (x + fc * 2) % (fc * 2) === fc && closed ? fc : (x % fc + fc) % fc, over && (y === y0 && y0 > 0 || l2.cols && (y === y1 || x === x0 || x === x1)) ? 15e-4 : l2.off, c2, 1);
      for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < w2 - 1; x++) {
        const a = base2 + y * w2 + x;
        cloth.idx.push(a, a + w2, a + 1, a + 1, a + w2, a + w2 + 1);
      }
    }
    const c = rgb(layers[0].hex), w = closed ? fc + 1 : fc, base = cloth.pos.length / 3, most = Math.max(...layers.filter((l2) => !l2.cols && l2.rows[1] >= fr - 1).map((l2) => l2.off));
    for (const [y, o] of [[fr - 1, most], [fr - 1, -7e-3], [fr - 2, -7e-3]]) for (let x = 0; x < w; x++) put(y, x, o, c, 0.6);
    for (let y = 0; y < 2; y++) for (let x = 0; x < w - 1; x++) {
      const a = base + y * w + x;
      cloth.idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
    sheets.push({ cols: cols2, rows, closed, rest, hold: h, node: Uint16Array.from(node), off: Float32Array.from(off), first, arms });
  };
  const robe = long || female, folds = fine ? 6 + l.seed % 4 : 4, ph = l.seed % 6, slope = (robe ? 0.17 : 0.2) + P.flare * 1.1 + (female ? 0.04 : 0);
  const skirtR = (y, a) => {
    const d = waist - y, k = d / (waist - hemY), leg = Math.abs(J.hipL[0] * Math.sin(a)) + hull.leg[0] + 0.02;
    const body2 = y > hipY - 0.02 ? profileAt(y, a) + 0.014 : leg;
    return Math.max(girth(a) + 5e-3 + slope * d, girth(a) + 5e-3 + (body2 - girth(a) - 5e-3) * Math.min(1, d / 0.17) ** 0.8) + k * (robe ? 1.4 : 1) * (0.017 * Math.sin(a * folds + ph) + 8e-3 * Math.sin(a * (folds + 3) + ph * 2));
  };
  function profileAt(y, a) {
    const h = Math.max(0, Math.min(levels - 1.001, (y - hull.y0) / hull.dy)), q = Math.floor(h), x = (a + Math.PI) / (2 * Math.PI) * HULL_COLS - 0.5 + HULL_COLS, i = Math.floor(x), kx = x - i, g = (l2) => hull.ring[l2 * HULL_COLS + i % HULL_COLS] * (1 - kx) + hull.ring[l2 * HULL_COLS + (i + 1) % HULL_COLS] * kx;
    return g(q) * (1 - h + q) + g(q + 1) * (h - q);
  }
  {
    const nc = fine ? 28 : 16, nr = Math.max(5, Math.min(18, Math.round((waist - hemY) / (fine ? 0.06 : 0.1)) + 1)), fr = nr * 2 - 1, mid = nc, wide2 = Math.round(nc * 0.2), layers = [{ hex: main1, rows: [0, fr - 1], off: 0 }];
    if (P.apron && !P.priest) layers.push({ hex: P.artisan ? mix(leather, "#8a6a4a", 0.5) : linen, rows: [0, Math.round((fr - 1) * 0.82)], cols: [mid - wide2, mid + wide2], off: 8e-3 });
    if (P.rich || P.priest || R() < 0.35) layers.push({ hex: l.trim, rows: [fr - 2, fr - 1], off: 45e-4 });
    drape(
      nc,
      nr,
      true,
      (y, x) => {
        const a = x / nc * 2 * Math.PI - Math.PI, h = waist - (waist - hemY) * y / (nr - 1), q = skirtR(h, a);
        return [Math.sin(a) * q, h, Math.cos(a) * q];
      },
      (y) => {
        const d = (waist - hemY) * y / (nr - 1);
        return y ? Math.max(0, 1 - d / (waist - hipY - 0.01)) * 0.7 : 1;
      },
      layers,
      (x, y) => 0.95 + 0.06 * Math.sin(x / nc * 2 * Math.PI * folds - Math.PI * folds + ph) * (y / nr),
      false
    );
  }
  if (P.vest && !P.priest) {
    const shX = J.shoulderL[0] * 0.98;
    let tw = new Float32Array(K);
    for (const i of near.keys()) for (let c = 0; c < 4; c++) if (wi[i * 4 + c] === TRUNK) tw[i] += ww[i * 4 + c] / 255;
    for (let n = 0; n < 6; n++) {
      const q = Float32Array.from(tw);
      for (const [i, z] of near) {
        let x = 0;
        for (const e of z) x += tw[e];
        q[i] = tw[i] * 0.35 + x / z.size * 0.65;
      }
      tw = q;
    }
    const open = (i) => {
      const x = Math.abs(wide[i * 3]), y = wide[i * 3 + 1];
      return Math.min(collar(i, 0.014), y - (waist - 8e-3), shX + (J.shoulderL[1] - y) * 0.3 - x, (tw[i] - 0.3) * 0.3, wide[i * 3 + 2] > 0 ? x - 0.032 - Math.max(0, y - waist) * 0.06 : 1);
    };
    sew({ from: "tights", take: open, over: wide, out: () => 9e-3, hex: P.guard ? "#5a4232" : second, soft: 25e-4 });
    sew({ from: "tights", take: (i) => open(i) + 5e-4, band: 0.012, over: wide, out: () => 0.0125, hex: l.trim, soft: 25e-4 });
  }
  const surface = (rows, cols2, at, hex, w, arc = [-Math.PI, Math.PI], close = true, to = cloth, uvOf = (u, v2) => [u * 3, v2 * 2]) => {
    const base = to.pos.length / 3, P2 = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c <= cols2; c++) P2.push(new T2.Vector3(...at(r, arc[0] + (arc[1] - arc[0]) * c / cols2)));
    const n = P2.map(() => new T2.Vector3()), tri = [];
    for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < cols2; c++) {
      const a = r * (cols2 + 1) + c;
      tri.push(a, a + cols2 + 1, a + 1, a + 1, a + cols2 + 1, a + cols2 + 2);
    }
    const e1 = new T2.Vector3(), e2 = new T2.Vector3();
    for (let i = 0; i < tri.length; i += 3) {
      e1.subVectors(P2[tri[i + 1]], P2[tri[i]]);
      e2.subVectors(P2[tri[i + 2]], P2[tri[i]]);
      e1.cross(e2);
      for (let q = 0; q < 3; q++) n[tri[i + q]].add(e1);
    }
    if (close) for (let r = 0; r < rows; r++) {
      const a = r * (cols2 + 1), b = a + cols2;
      n[a].add(n[b]);
      n[b].copy(n[a]);
    }
    P2.forEach((p, i) => {
      const q = n[i].normalize(), h = rgb(typeof hex === "string" ? hex : hex(Math.floor(i / (cols2 + 1))));
      vert(to, p.x, p.y, p.z, q.x, q.y, q.z, ...uvOf(i % (cols2 + 1) / cols2, Math.floor(i / (cols2 + 1)) / (rows - 1)), h, w);
    });
    for (const i of tri) to.idx.push(base + i);
  };
  const cols = fine ? 32 : 16, headW = [[NECK, 1]], trunkW = [[TRUNK, 1]];
  if (!P.priest || R() < 0.5) {
    const y = waist + 2e-3, r = (a) => girth(a) + (P.vest && !P.priest ? 0.011 : -2e-3), h = P.guard ? 0.024 : 0.018, o = 0.012;
    surface(4, cols, (q, a) => {
      const e = [4e-3, o, o, 4e-3][q], yy = y + [-h, -h * 0.8, h * 0.8, h][q];
      return [Math.sin(a) * (r(a) + e), yy, Math.cos(a) * (r(a) + e)];
    }, P.priest ? l.trim : leather, trunkW);
    if (!P.priest) {
      const z = r(0) + o + 4e-3;
      surface(4, 4, (q, a) => {
        const s = [1e-3, 0.021, 0.021, 0.013][q] * 1.35, c = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
        return [Math.sin(a) / c * s, y + Math.cos(a) / c * s, z + [3e-3, 3e-3, 0, 3e-3][q]];
      }, "#b8923f", trunkW, [-Math.PI * 0.75, Math.PI * 1.25]);
    }
    if (P.bag) {
      const a = 1.5 + R() * 0.3, far = skirtR(y - 0.1, a) + 0.045, x = Math.sin(a) * far, z = Math.cos(a) * far;
      surface(6, 10, (q, b) => {
        const s = [0.01, 0.035, 0.047, 0.05, 0.04, 4e-3][q];
        return [x + Math.sin(b) * s * 0.75, y - [0, 0.012, 0.045, 0.08, 0.105, 0.112][q], z + Math.cos(b) * s];
      }, mix(leather, "#7a5a3a", 0.4), trunkW);
    }
  }
  if (P.cape && !child && hat !== "hood") {
    const y1 = J.neck[1] - 0.02, y0 = hipY - legL * (P.rich || P.guard ? 0.72 : 0.5), sh = J.shoulderL[0] + 0.02;
    const back = /* @__PURE__ */ new Map(), cellOf = (x, y) => Math.round(x / 0.03) + 40 + Math.round(y / 0.03) * 100;
    for (let i = 0; i < cloth.pos.length; i += 3) if (Math.abs(cloth.pos[i]) < sh + 0.05) for (let e = -1; e <= 1; e++) for (let g = -1; g <= 1; g++) {
      const c = cellOf(cloth.pos[i] + e * 0.03, cloth.pos[i + 1] + g * 0.03);
      back.set(c, Math.min(back.get(c) ?? 9, cloth.pos[i + 2]));
    }
    const nc = fine ? 14 : 9, nr = fine ? 12 : 7, fr = nr * 2 - 1, layers = [{ hex: mix(second, "#2a2622", 0.15), rows: [0, fr - 1], off: 0 }];
    if (P.rich || P.guard) layers.push({ hex: l.trim, rows: [fr - 2, fr - 1], off: 45e-4 });
    drape(nc, nr, false, (q, c) => {
      const a = Math.PI * (0.52 + 0.96 * c / (nc - 1));
      const k0 = q / (nr - 1), y = y1 - (y1 - y0) * Math.pow(k0, 1.15), s = Math.min(1, k0 * 5.5), w = 0.075 + (sh - 0.055) * Math.sqrt(s) + 0.05 * k0, f = Math.sin(a * 6 + ph) * 0.02 * k0;
      const x = Math.sin(a) * (w + f), yy = y - Math.abs(Math.sin(a)) * 0.05 * s, z = Math.cos(a) * (0.085 + 0.075 * Math.min(1, s) + 0.07 * k0 + f) - 4e-3;
      return [x, yy, Math.min(z, (back.get(cellOf(x, yy)) ?? 9) - 0.014)];
    }, (q) => [1, 0.75, 0.35, 0.1][q * (fine ? 1 : 2)] ?? 0, layers, (x) => 0.94 + 0.06 * Math.sin(x * 1.9), true);
    surface(4, 8, (q, b) => {
      const s = [2e-3, 0.012, 0.016, 0.011][q];
      return [Math.sin(b) * s, y1 - 0.055 + Math.cos(b) * s, 0.105 + [0.01, 8e-3, 0, -0.01][q]];
    }, "#b8923f", trunkW);
  }
  if (shag) {
    const { full, chin } = shag, bins = new Float32Array(25), A = dwarf ? 1.4 : 1.22;
    for (let i = 0; i < K; i++) if (main(i) === NECK && Math.abs(V[i * 3 + 1] - chin - 0.012) < 0.022 && !flag[i]) {
      const a = Math.atan2(V[i * 3], V[i * 3 + 2] - cz), q = Math.round((a + A) / (2 * A) * 24);
      if (q >= 0 && q < 25) bins[q] = Math.max(bins[q], Math.hypot(V[i * 3], V[i * 3 + 2] - cz));
    }
    for (let i = 1; i < 25; i++) if (!bins[i]) bins[i] = bins[i - 1] || hx;
    for (let i = 23; i >= 0; i--) if (!bins[i]) bins[i] = bins[i + 1];
    const rad = (a) => {
      const x = (a + A) / (2 * A) * 24, i = Math.max(0, Math.min(23, Math.floor(x)));
      return bins[i] * (1 - x + i) + bins[i + 1] * (x - i);
    };
    const L = 0.03 + 0.24 * full, n = fine ? 14 : 7;
    for (const [lay, uShift] of fine ? [[0, 0], [1, 0.37]] : [[0, 0]]) surface(n, fine ? 44 : 18, (q, a) => {
      const k0 = q / (n - 1), side = Math.abs(a) / A, lock = Math.sin(a * 23 + lay * 2 + Math.sin(k0 * 5 + a * 3)) * 6e-3 * Math.min(1, k0 * 3) + Math.sin(a * 51 + lay) * 3e-3 * Math.min(1, k0 * 3);
      const y0 = chin + 0.018 + Math.pow(side, 1.7) * 0.06, len = L * (0.32 + 0.68 * Math.pow(Math.cos(side * 1.45), 0.7)) * (1 - lay * 0.22), taper = 1 - 0.42 * k0 * k0 * Math.min(1, full + 0.2);
      const r = rad(a) + 4e-3 + lay * 7e-3 + (0.014 + 0.028 * full) * Math.sin(Math.min(1, k0 * 1.5) * Math.PI * 0.5) * (1 - side * 0.85) + lock * (1 - side * 0.6);
      return [Math.sin(a) * r * taper, y0 - len * k0, cz + Math.cos(a) * r * (1 - 0.1 * k0) + 0.02 * full * k0];
    }, mix(tint, "#1a120c", lay ? 0.05 : 0.3), [[NECK, 0.8], [TRUNK, 0.2]], [-A, A], false, hair, (u, v2) => tile(10)(0.04 + (u * 0.9 + uShift) % 1 * 0.52, 0.99 - v2 * 0.97));
    const k1 = 0.78 / Math.pow(128 / 255, 2.2);
    for (let i = hair.col.length - (fine ? 2 * n * 45 : n * 19) * 3; i < hair.col.length; i++) hair.col[i] *= k1;
  }
  const dome = (rows, hex, tiltZ = 0, squash = 1) => surface(rows.length, cols, (q, a) => {
    const [r, h] = rows[q];
    return [Math.sin(a) * hx * r, hatRim + (top - hatRim) * h - Math.cos(a) * tiltZ * r, cz + Math.cos(a) * hz * r * squash];
  }, hex, headW);
  if (hat === "helm") {
    dome([[1.06, -0.05], [1.13, -0.02], [1.13, 0.14], [1.1, 0.16], [1.09, 0.4], [1, 0.72], [0.78, 0.98], [0.42, 1.16], [0.1, 1.27], [1e-3, 1.3]], (r) => r < 3 ? "#c9a24a" : "#9aa2a8");
    if (fine) surface(6, 6, (q, b) => {
      const s = [4e-3, 0.011, 0.012, 0.012, 0.01, 2e-3][q];
      return [Math.sin(b) * s, brow + 0.03 - q * 0.017, cz + hz * 1.13 + Math.cos(b) * 5e-3];
    }, "#aab2b8", headW);
    surface(6, cols, (q, a) => [Math.sin(a) * (hx * 1.07 + q * 0.012), hatRim - q * 0.034 - 4e-3, cz - 0.01 + Math.cos(a) * (hz * 1.05 + q * 6e-3)], "#6f7680", [[NECK, 0.7], [TRUNK, 0.3]], [Math.PI * 0.32, Math.PI * 1.68], false);
  } else if (hat === "cap") dome([[1.03, -0.12], [1.12, -0.06], [1.15, 0.12], [1.13, 0.2], [1.17, 0.6], [1, 1], [0.6, 1.22], [1e-3, 1.28]], (r) => r < 3 ? mix(second, "#cdbb9a", 0.35) : second);
  else if (hat === "brim") dome([[1.05, 0.02], [1.72, -0.1], [1.76, -0.06], [1.7, -0.02], [1.12, 0.12], [1.1, 0.24], [1.08, 0.3], [1.04, 0.85], [0.92, 1.12], [0.5, 1.24], [1e-3, 1.22]], (r) => r === 4 || r === 5 ? l.trim : mix(second, "#3a2c22", 0.45), 0.012);
  else if (hat === "cone") dome([[2.05, -0.12], [2.08, -0.09], [1.4, 0.35], [0.7, 0.95], [0.12, 1.42], [1e-3, 1.46]], "#c2a264");
  else if (hat === "wrap") {
    dome([[1.02, -0.1], [1.2, -0.04], [1.3, 0.16], [1.2, 0.36], [1.26, 0.5], [1.22, 0.76], [0.98, 0.98], [1, 1.08], [0.6, 1.3], [1e-3, 1.34]], (r) => r % 3 === 0 ? mix(second, "#000000", 0.15) : second, 0.014);
  } else if (hat === "hood") {
    const wrap = (a, b) => {
      const s = Math.sign(a), open = Math.PI * (0.27 - 0.265 * Math.max(0, Math.min(1, (b - 0.42) / 0.38)));
      return s * (Math.PI - (Math.PI - Math.abs(a)) / (Math.PI * 0.73) * (Math.PI - open));
    };
    const y0 = J.neck[1] - 0.03, n = fine ? 16 : 9, H = top + 0.034 - y0;
    surface(n, cols, (q, a) => {
      const k0 = q / (n - 1), h = 1 - k0, y = y0 + H * h, b = Math.max(0, (y - J.neck[1]) / (top - J.neck[1]));
      const r = b > 0 ? 1.21 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, b - 0.42) / 0.6, 2.6))) : 1 + (1 - Math.max(0, (y - y0) / (J.neck[1] - y0))) * Math.max(0.1, (neckR + 0.035) / hx - 1);
      return [Math.sin(wrap(a, b)) * hx * r, y, cz * Math.min(1, b + 0.3) - 4e-3 + Math.cos(wrap(a, b)) * hz * r * (Math.cos(wrap(a, b)) > 0 && b > 0.3 ? 1.07 : 1)];
    }, (r) => r === n - 1 ? l.trim : mix(main1, "#1e1a18", 0.18), [[NECK, 0.6], [TRUNK, 0.4]], [-Math.PI * 1.73, -Math.PI * 0.27], false);
  }
  if (feats.includes("tusks")) for (const s of [-1, 1]) surface(5, 6, (q, a) => {
    const r = [75e-4, 7e-3, 55e-4, 3e-3, 4e-4][q] * (brute ? 1.3 : 1), o = J.head;
    return [s * (0.024 + q * 25e-4) + Math.sin(a) * r, o[1] - 0.012 + q * 0.011, hz1 - 0.012 + q * 2e-3 + Math.cos(a) * r];
  }, "#e8dfc6", headW);
  if (feats.includes("horns") || feats.includes("hornsBig")) for (const s of [-1, 1]) {
    const g = feats.includes("hornsBig") ? 1.6 : 1;
    surface(9, 9, (q, a) => {
      const k0 = q / 8, r = 0.019 * g * (1 - k0) + 6e-4, w = k0 * 2.1;
      return [s * (hx * 0.55 + Math.sin(w) * 0.06 * g) + Math.sin(a) * r, top - 0.03 + (1 - Math.cos(w)) * 0.055 * g + Math.cos(a) * r * 0.5, cz + hz * 0.45 - k0 * 0.12 * g + Math.cos(a) * r];
    }, (r) => r % 2 ? "#3a2e2a" : "#4c3d36", headW);
  }
  if (feats.includes("tail")) surface(12, 8, (q, a) => {
    const k0 = q / 11, r = 0.026 * (1 - k0 * 0.75) * (q === 11 ? 0.05 : 1), w = k0 * 2.4;
    return [Math.sin(k0 * 5) * 0.06 * k0 + Math.sin(a) * r, hipY + 0.02 - Math.sin(Math.min(w, 1.6)) * 0.5 * k0 - k0 * 0.1 + Math.cos(a) * r * 0.6, -0.13 - k0 * 0.42 + Math.cos(a) * r];
  }, l.skin, trunkW);
  const parts = [skin, hair, cloth], total = parts.reduce((s, p) => s + p.pos.length / 3, 0), groups = [];
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), col = new Float32Array(total * 3), si = new Uint8Array(total * 4), sw = new Uint8Array(total * 4), idx = new Uint32Array(parts.reduce((s, p) => s + p.idx.length, 0));
  let v0 = 0, i0 = 0;
  parts.forEach((p, m) => {
    pos.set(p.pos, v0 * 3);
    nor.set(p.nor, v0 * 3);
    uv.set(p.uv, v0 * 2);
    col.set(p.col, v0 * 3);
    si.set(p.si, v0 * 4);
    for (let i = 0; i < p.sw.length; i++) sw[v0 * 4 + i] = Math.round(p.sw[i] * 255);
    for (let i = 0; i < p.idx.length; i++) idx[i0 + i] = p.idx[i] + v0;
    groups.push([i0, p.idx.length, m]);
    v0 += p.pos.length / 3;
    i0 += p.idx.length;
  });
  for (const s of sheets) s.first += (skin.pos.length + hair.pos.length) / 3;
  return { pos, nor, uv, col, si, sw, idx, groups, J, hipY, height: top, spear: P.guard, fine, sheets, hull };
}
var buf = null;
var me = self;
me.onmessage = (e) => {
  const { data: d } = e;
  if (d.buf) {
    buf = d.buf;
    return;
  }
  try {
    const s = shapeFolk(d.look, d.fine, buf);
    me.postMessage({ id: d.id, shape: s }, [s.pos, s.nor, s.uv, s.col, s.si, s.sw, s.idx].map((a) => a.buffer));
  } catch (err) {
    me.postMessage({ id: d.id, shape: null });
  }
};
