// 3D-движок поселений: собирает город из плана (дома, улицы, стены, вода, жители). Файл собран автоматически, править его руками не нужно.
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var init_define_import_meta_env = __esm({
  "<define:import.meta.env>"() {
  }
});
var flag_exports = {};
__export(flag_exports, {
  flagImage: () => flagImage
});
var flagImage;
var init_flag = __esm({
  "flag:flag"() {
    init_define_import_meta_env();
    flagImage = async () => null;
  }
});
init_define_import_meta_env();
init_define_import_meta_env();
init_define_import_meta_env();
var ramp = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function distances(xs, zs, mask) {
  const w = xs.length, h = zs.length;
  const d = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    d[j * w + i] = mask(xs[i], zs[j]) > 0.12 ? 0 : Infinity;
  for (const step2 of [1, -1]) {
    for (let j = step2 > 0 ? 0 : h - 1; j >= 0 && j < h; j += step2) {
      const dz = Math.abs(zs[j] - zs[j - step2]);
      for (let i = step2 > 0 ? 0 : w - 1; i >= 0 && i < w; i += step2) {
        const q = j * w + i, prev = q - step2 * w;
        if (!d[q]) continue;
        const dx = Math.abs(xs[i] - xs[i - step2]);
        if (dx) d[q] = Math.min(d[q], d[q - step2] + dx);
        if (!dz) continue;
        d[q] = Math.min(d[q], d[prev] + dz);
        if (dx) d[q] = Math.min(d[q], d[prev - step2] + Math.sqrt(dx * dx + dz * dz));
        const next = xs[i + step2] - xs[i];
        if (next) d[q] = Math.min(d[q], d[prev + step2] + Math.sqrt(next * next + dz * dz));
      }
    }
  }
  return d;
}
function shapeSlope({ xs, zs, heights, center: [cx, cz], radius, rocky, margin, noise, world, occupied, water }) {
  const clear = distances(xs, zs, occupied);
  const shore = water && distances(xs, zs, water);
  const dx = world(cx + 150, cz) - world(cx - 150, cz);
  const dz = world(cx, cz + 150) - world(cx, cz - 150);
  const angle = Math.hypot(dx, dz) > 0.25 ? Math.atan2(dz, dx) : 3.6;
  const ux = Math.cos(angle), uz = Math.sin(angle);
  const span = Math.max(85, Math.min(320, radius));
  const grade = rocky ? 0.135 : 0.065;
  const step2 = rocky ? 7 : 4;
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
    const q = j * xs.length + i, x = xs[i], z = zs[j];
    const edge = Math.min(x - xs[0], z - zs[0], xs[xs.length - 1] - x, zs[zs.length - 1] - z);
    const blend = ramp(0, margin * 0.62, edge);
    if (!blend || heights[q] < 0.4 || shore?.[q] === 0) continue;
    const u = (x - cx) * ux + (z - cz) * uz;
    const v2 = (z - cz) * ux - (x - cx) * uz;
    const bend = noise(x / 113, z / 113) - 0.5;
    const rise = (span * 1.18 + u + bend * 29) * grade;
    const terrace = rise - Math.sin(rise * 2 * Math.PI / step2) * step2 * (rocky ? 0.105 : 0.065);
    const free = ramp(5, rocky ? 88 : 120, clear[q]);
    let land = 1 + Math.max(0, terrace) + Math.min(10, Math.max(0, heights[q] - 1)) * 0.28;
    if (rocky) {
      const seam = v2 + 48 * bend + 15 * Math.sin(u / 51);
      const gully = 1 - ramp(3, 43, Math.abs(seam + span * 0.74));
      const ridge = 1 - Math.abs(2 * noise(u / 137 + 17, seam / 85) - 1);
      const spur = 1 - Math.abs(2 * noise(x / 48, z / 48 + 11) - 1);
      const crags = (ridge * ridge * 79 + spur * 23 + noise(x / 17, z / 17) * 9) * (0.66 + ramp(-70, 180, u));
      land += free * (crags * (1 - gully) - 31 * gully - 14);
    } else land += free * (bend * 19 + 7);
    if (shore) land = Math.min(land, 1 + Math.max(0, shore[q] - 5) * (grade * 1.45 + free * (rocky ? 0.96 : 0.16)));
    heights[q] += (Math.max(0.7, land) - heights[q]) * blend;
  }
}
function retainingWalls(roads, height, grid, paved, solid, stone) {
  for (const { r, w } of roads) for (let i = 1; i < r.length; i++) {
    const [x, z] = r[i - 1], dx = r[i][0] - x, dz = r[i][1] - z;
    const len = Math.hypot(dx, dz);
    if (len < 2) continue;
    const ux = dx / len, uz = dz / len, n = Math.ceil(len / 3), step2 = len / n;
    const rot = Math.atan2(dz, dx);
    for (const side of [-1, 1]) for (let j = 0; j < n; j++) {
      const d = (j + 0.5) * step2, a = x + d * ux, b = z + d * uz;
      const nx = -uz * side, nz = ux * side, offset = w * 0.5 + 0.55;
      const px = a + nx * offset, pz = b + nz * offset;
      const top = height(a, b), foot = height(px, pz);
      if (top - foot < 0.48 || foot < 0.35 || grid(px, pz) || paved(px + nx, pz + nz) > 0.3) continue;
      if ([-0.5, 0.5].some((t) => grid(px + ux * step2 * t, pz + uz * step2 * t))) continue;
      const low = Math.min(foot, height(px - ux * step2 / 2, pz - uz * step2 / 2), height(px + ux * step2 / 2, pz + uz * step2 / 2)) - 0.45;
      const bucket = solid(px, pz);
      bucket.box(px, low, pz, step2, top - low, 0.76, stone, rot);
      bucket.box(px, top, pz, step2 - 0.04, 0.16, 0.91, "#b7ac95", rot);
    }
  }
}
init_define_import_meta_env();
init_define_import_meta_env();
function steps(q) {
  const { ch, x, z, n, rot, base, len, heightAt, free, stone, dark } = q, co = Math.cos(rot), si = Math.sin(rot);
  const at = (s, d) => [x + co * s + n[0] * d, z + si * s + n[1] * d];
  const low = (s, d, w) => Math.min(heightAt(...at(s - w, d)), heightAt(...at(s + w, d)), heightAt(...at(s, d + 0.3)));
  if (base - low(0, 0.7, 0.5) < 0.12) return 0;
  const block = (s, d, top, w, deep, k) => {
    const [px, pz] = at(s, d), foot = Math.min(low(s, d, w / 2), top) - 0.35;
    ch.solid.box(px, foot, pz, w, top - 0.07 - foot, deep, k % 2 ? stone : dark, rot);
    ch.solid.box(px, top - 0.07, pz, w + 0.06, 0.07, deep + 0.05, stone, rot);
  };
  const RISE = 0.19, TREAD = 0.3;
  let run = 0;
  while (run < 16 && base - (run + 1) * RISE > low(0, 0.75 + run * TREAD, 0.6) + 0.04) run++;
  const open = Array.from({ length: Math.ceil((run * TREAD + 0.9) / 0.5) }, (_, i) => at(0, 0.5 + i * 0.5)).every((p) => free(...p));
  block(0, 0.36, base, 1.5, 0.74, 0);
  if (run < 3 || open) {
    for (let i = 0; i < run; i++) block(0, 0.75 + (i + 0.5) * TREAD, base - (i + 1) * RISE, 1.5, TREAD, i);
    return 0;
  }
  const side = heightAt(...at(2.4, 0.6)) >= heightAt(...at(-2.4, 0.6)) ? 1 : -1;
  for (let i = 0; i < 16; i++) {
    const s = side * (0.75 + (i + 0.5) * TREAD), top = base - (i + 1) * RISE;
    if (Math.abs(s) > len / 2 - 0.1 || top < low(s, 0.4, 0.15) + 0.04) break;
    block(s, 0.36, top, TREAD, 0.74, i);
  }
  return side;
}
function canopy({ ch, x, z, n, rot, base, timber, roof }, wide = 1.7) {
  const co = Math.cos(rot), si = Math.sin(rot), P = (s, d, y) => [x + co * s + n[0] * d, base + y, z + si * s + n[1] * d];
  const w = wide / 2, A = P(-w, 0, 2.95), B = P(w, 0, 2.95), C2 = P(w, 1.05, 2.55), D = P(-w, 1.05, 2.55), low = (v2) => [v2[0], v2[1] - 0.09, v2[2]];
  const both = (a, b, c, d, col) => {
    ch.solid.quad(a, b, c, d, col);
    ch.solid.quad(d, c, b, a, col);
  };
  both(A, B, C2, D, roof);
  both(low(A), low(B), low(C2), low(D), timber);
  both(D, C2, low(C2), low(D), timber);
  both(A, D, low(D), low(A), timber);
  both(B, C2, low(C2), low(B), timber);
  for (const s of [-w + 0.12, w - 0.12]) both(P(s - 0.05, 0.03, 2.02), P(s + 0.05, 0.03, 2.02), P(s + 0.05, 0.9, 2.54), P(s - 0.05, 0.9, 2.54), timber);
}
function porch(q) {
  const { ch, x, z, n, rot, base, heightAt, timber } = q, co = Math.cos(rot), si = Math.sin(rot);
  for (const s of [-1.15, 1.15]) {
    const px = x + co * s + n[0] * 1.35, pz = z + si * s + n[1] * 1.35, y = heightAt(px, pz) - 0.2;
    ch.solid.box(px, y, pz, 0.16, base + 2.6 - y, 0.16, timber, rot);
  }
  ch.solid.box(x + n[0] * 1.35, base + 2.5, z + n[1] * 1.35, 2.6, 0.16, 0.18, timber, rot);
  const P = (s, d, y) => [x + co * s + n[0] * d, base + y, z + si * s + n[1] * d];
  const A = P(-1.45, 0, 3.15), B = P(1.45, 0, 3.15), C2 = P(1.45, 1.65, 2.62), D = P(-1.45, 1.65, 2.62);
  ch.solid.quad(A, B, C2, D, q.roof);
  ch.solid.quad(D, C2, B, A, timber);
}
function haystack(b, x, z, heightAt, s = 1, turn = 0) {
  const rings = [[1.32, 0], [1.02, 0.12], [1.2, 0.55], [1.24, 0.95], [1.1, 1.4], [0.8, 1.82], [0.42, 2.12], [0.1, 2.26]], N = 12, y = heightAt(x, z);
  const at = (i, k) => {
    const a = i / N * 6.283 + turn, r = rings[k][0] * s * (1 + 0.07 * Math.sin(i * 2.7 + k * 1.3)), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    return [px, k ? y + rings[k][1] * s * (1 + 0.04 * Math.sin(i * 1.9)) : heightAt(px, pz) - 0.05, pz];
  };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < N; i++) b.quad(at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1), ["#b0924e", "#c7a85c", "#d2b56a", "#bd9d54"][(i * 3 + k * 5) % 4]);
  b.cyl(x, y + 2.1 * s, z, 0.05, 0.7 * s, 5, "#6e5334", 0.03);
}
var OUTSKIRT = ["farm", "barn", "cowshed", "pigsty", "mill", "watermill", "mine", "sawmill", "inn", "tannery", "graveyard", "quarry", "smithy", "granary", "ring", "burg", "rampart", "spire"];
var isOutskirt = (kind) => OUTSKIRT.includes(kind);
var WOOD = "#8a6240";
var DARK = "#543a28";
var PLANK = "#a67c50";
var THATCH = "#c2a05a";
var HAY = "#d8b64e";
var BEAM = "#4c3324";
var MUD = "#6d5439";
function buildOutskirt(kind, P, x, z, rot, L2, W, base, st, out, ground) {
  const c = Math.cos(rot), s = Math.sin(rot), X = (u, v2) => x + u * c - v2 * s, Z = (u, v2) => z + u * s + v2 * c;
  const at = (u, y, v2) => [X(u, v2), base + y, Z(u, v2)];
  let seed = Math.abs(Math.round(x * 31 + z * 17)) % 9973 + 3;
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const box2 = (u, y, v2, l, h, w, col, turn = 0) => P.solid.box(X(u, v2), base + y, Z(u, v2), l, h, w, col, rot + turn);
  const cyl = (u, y, v2, a, h, n, col, b = a, cap = true) => P.solid.cyl(X(u, v2), base + y, Z(u, v2), a, h, n, col, b, cap);
  const cone = (u, y, v2, a, h, n, col) => P.roof.cyl(X(u, v2), base + y, Z(u, v2), a, h, n, col, 0, false);
  const lit = (u, y, v2, l, h, w) => P.glow.box(X(u, v2), base + y, Z(u, v2), l, h, w, "#ffffff", rot);
  const face = (a, b, d, e, col) => {
    P.solid.quad(a, b, d, e, col);
    P.solid.quad(e, d, b, a, col, 0.8);
  };
  const bar = (a, b, t, col) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = Math.hypot(d[0], d[2]), n = q > 0.05 ? [-d[2] / q * t, 0, d[0] / q * t] : [t, 0, 0], up = q > 0.05 ? [0, t, 0] : [0, 0, t];
    const p = (e, i, j) => [e[0] + n[0] * i + up[0] * j, e[1] + up[1] * j, e[2] + n[2] * i + up[2] * j];
    for (const [i, j, k, l] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) face(p(a, i, j), p(a, k, l), p(b, k, l), p(b, i, j), col);
  };
  const gable = (u, y, v2, l, w, rise, col, wall, along = false, over = 0.6) => {
    const A = along ? w / 2 : l / 2, B = along ? l / 2 : w / 2, k = rise / B, p = (a, b, h) => along ? at(u + b, y + h, v2 + a) : at(u + a, y + h, v2 + b);
    for (const d of [-1, 1]) {
      const straw = col === THATCH, slope = Math.hypot(B + over, rise + over * k), rows = Math.max(3, Math.round(slope / (straw ? 0.95 : 0.52))), cols = Math.max(2, Math.round((A + over) * 2 / (straw ? 1.5 : 1.1))), lift = straw ? 0.16 : 0.07;
      for (let i = 0; i < rows; i++) {
        const f0 = i / rows, f1 = (i + 1) / rows, at0 = (f) => d * (B + over) * (1 - f), hh = (f) => -over * k + (rise + over * k) * f;
        for (let j = 0; j < cols; j++) {
          const a0 = -A - over + (A + over) * 2 * j / cols, a1 = -A - over + (A + over) * 2 * (j + 1) / cols, tone = 0.86 + r() * 0.26, y0 = hh(f0) + lift + (straw ? r() * 0.03 : 0);
          P.roof.quad(p(a0, at0(f0), y0), p(a1, at0(f0), y0), p(a1, at0(f1), hh(f1) + 0.02), p(a0, at0(f1), hh(f1) + 0.02), col, tone);
          P.roof.quad(p(a0, at0(f0), y0 - lift - 0.03), p(a1, at0(f0), y0 - lift - 0.03), p(a1, at0(f0), y0), p(a0, at0(f0), y0), col, 0.62);
        }
      }
      face(p(-A - over, d * (B + over), -over * k - 0.22), p(A + over, d * (B + over), -over * k - 0.22), p(A + over, 0, rise - 0.22), p(-A - over, 0, rise - 0.22), DARK);
      P.solid.tri(p(d * A, -B, 0), p(d * A, B, 0), p(d * A, 0, rise), wall);
      if (d > 0) for (let j = 0, m = Math.max(3, Math.round((A + over) / 0.6)); j < m; j++) {
        const u0 = -A - over + (A + over) * 2 * j / m, u1 = -A - over + (A + over) * 2 * (j + 0.94) / m;
        for (const q of [-1, 1]) P.roof.quad(p(u0, q * 0.24, rise - 0.24 * k + 0.12), p(u1, q * 0.24, rise - 0.24 * k + 0.12), p(u1, 0, rise + 0.2), p(u0, 0, rise + 0.2), col, 0.8);
      }
      for (const q of [-1, 1]) bar(p(d * (A + over), q * (B + over), -over * k - 0.1), p(d * (A + over), 0, rise - 0.08), 0.13, BEAM);
    }
  };
  const posts = (u, y, v2, l, h, w, step2, col = BEAM) => {
    const n = Math.max(1, Math.round(l / step2)), m = Math.max(1, Math.round(w / step2));
    for (const d of [-1, 1]) {
      for (let i = 0; i <= n; i++) box2(u - l / 2 + l * i / n, y, v2 + d * w / 2, 0.24, h, 0.2, col);
      for (let i = 1; i < m; i++) box2(u + d * l / 2, y, v2 - w / 2 + w * i / m, 0.2, h, 0.24, col);
      box2(u, y + h - 0.44, v2 + d * w / 2, l, 0.24, 0.22, col);
      box2(u, y + h * 0.48, v2 + d * w / 2, l, 0.18, 0.2, col);
    }
  };
  const window_ = (u, y, v2, w = 0.9, h = 1.1) => {
    box2(u, y - 0.12, v2, w + 0.3, h + 0.24, 0.1, BEAM);
    lit(u, y, v2 + 0.05, w, h, 0.1);
  };
  const door = (u, v2, w = 1.3, h = 2.2, col = DARK) => {
    box2(u, 0, v2, w + 0.34, h + 0.2, 0.12, BEAM);
    box2(u, 0, v2 + 0.06, w, h, 0.12, col);
  };
  const chimney = (u, y, v2, h, smoke = true) => {
    box2(u, y, v2, 1, h, 0.9, "#8d8072");
    box2(u, y + h, v2, 1.25, 0.25, 1.15, "#6f655b");
    if (smoke) out.smoke.push(at(u, y + h + 0.4, v2));
  };
  const fence = (pts, h = 1) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 2.2)), g = (q) => {
        const u = a[0] + (b[0] - a[0]) * q / n, v2 = a[1] + (b[1] - a[1]) * q / n;
        return [X(u, v2), Math.max(ground(X(u, v2), Z(u, v2)), base - 1.5), Z(u, v2)];
      };
      for (let q = 0; q <= n; q++) {
        const [px, py, pz] = g(q);
        P.solid.box(px, py - 0.3, pz, 0.2, h + 0.4, 0.2, WOOD, rot);
        if (q) for (const y of [0.42, 0.88]) {
          const o = g(q - 1);
          bar([o[0], o[1] + h * y, o[2]], [px, py + h * y, pz], 0.06, PLANK);
        }
      }
    }
  };
  const hay = (u, v2, q) => haystack(P.solid, X(u, v2), Z(u, v2), () => base, q * 0.9, u);
  const barrel2 = (u, v2) => {
    cyl(u, 0, v2, 0.38, 0.5, 8, WOOD, 0.46, false);
    cyl(u, 0.5, v2, 0.46, 0.5, 8, WOOD, 0.38);
  };
  const logs = (u, v2, l, n, turn = false) => {
    for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) {
      const o = (i - (n - row - 1) / 2) * 0.72, y = 0.34 + row * 0.62;
      bar(turn ? at(u + o, y, v2 - l / 2) : at(u - l / 2, y, v2 + o), turn ? at(u + o, y, v2 + l / 2) : at(u + l / 2, y, v2 + o), 0.29, i % 2 ? "#7d5a3c" : "#92683f");
    }
  };
  const beast = (u, v2, k, coat, spot, turn, pig2 = false) => {
    out.herd?.push({ x: X(u, v2), y: base, z: Z(u, v2), turn: turn - rot, k, pig: pig2, coat, spot });
  };
  const L22 = L2 / 2, W2 = W / 2;
  const cottage = (u, v2, l, w, h, rise, roof, along = false, high = 0) => {
    box2(u, -2, v2, l + 0.3, 3, w + 0.3, st.stone);
    box2(u, 1, v2, l, h - 1, w, st.wall);
    posts(u, 1, v2, l, h - 1, w, 2.1);
    if (high) {
      box2(u, h, v2, l + 0.7, high, w + 0.7, st.wall);
      posts(u, h, v2, l + 0.7, high, w + 0.7, 2.1);
      for (let i = 0; i < Math.round(l / 2.6); i++) window_(u - l / 2 + l * (i + 0.5) / Math.round(l / 2.6), h + 0.9, v2 + w / 2 + 0.4);
    }
    gable(u, h + high, v2, l + (high ? 0.7 : 0), w + (high ? 0.7 : 0), rise, roof, st.wall, along);
    return h + high + rise;
  };
  const stone = st.wall, merlon = (a, b, y) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)), turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      box2(a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f, 1.05, 1.15, 0.6, stone, turn);
    }
  };
  const rock = (u, v2, a, h, col, squash = 1) => {
    const n = 11, m = 5, g = [];
    for (let j = 0; j <= m; j++) {
      const t = j / m, k = Math.pow(1 - t, 0.55) * (1 + 0.12 * Math.sin(j * 2.4 + u)), row = [];
      for (let i = 0; i < n; i++) {
        const e = i / n * 6.283, q = a * k * (0.82 + r() * 0.36);
        row.push(at(u + Math.cos(e) * q, -2 + (h + 2) * Math.min(1, t * (0.92 + r() * 0.16)), v2 + Math.sin(e) * q * squash));
      }
      g.push(row);
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const i1 = (i + 1) % n;
      P.solid.quad(g[j][i1], g[j][i], g[j + 1][i], g[j + 1][i1], col, 0.8 + r() * 0.3);
    }
    const top = at(u, h * 1.03, v2);
    for (let i = 0; i < n; i++) P.solid.tri(g[m][(i + 1) % n], g[m][i], top, col, 1.05);
  };
  const curtain = (a, b, h, t = 2.2) => {
    box2((a[0] + b[0]) / 2, -3, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]), h + 3, t, stone, Math.atan2(b[1] - a[1], b[0] - a[0]));
    merlon(a, b, h);
  };
  const tower = (u, v2, q, h, spire, n = 14) => {
    cyl(u, -3, v2, q * 1.16, 5, n, st.stone, q, false);
    cyl(u, 2, v2, q, h - 2, n, stone);
    cyl(u, h - 1.4, v2, q, 1.4, n, stone, q * 1.18, false);
    cyl(u, h, v2, q * 1.18, 1.1, n, stone);
    if (spire) {
      cone(u, h + 1, v2, q * 1.36, q * 2.7, n, spire);
      box2(u, h + 1 + q * 2.6, v2, 0.1, 2.6, 0.1, BEAM);
      box2(u + 0.8, h + 2.2 + q * 2.6, v2, 1.5, 0.9, 0.05, st.banner);
    } else for (let i = 0; i < n; i += 2) {
      const a = i / n * 6.283;
      box2(u + Math.cos(a) * q * 1.08, h + 1.1, v2 + Math.sin(a) * q * 1.08, 0.7, 1, 0.9, stone, a);
    }
    for (let y = 4; y < h - 2; y += 4.5) for (const a of [0.4, 1.57, 2.7, 4.71]) lit(u + Math.cos(a) * q, y, v2 + Math.sin(a) * q, 0.42, 1.5, 0.42);
  };
  const arch = (u, v2, w, h) => {
    box2(u, 0, v2, w, h, 0.3, "#2b2320");
    for (let i = 0; i < 5; i++) box2(u - w / 2 + w * (i + 0.5) / 5, 0, v2 + 0.18, 0.12, h, 0.12, "#5d5650");
  };
  switch (kind) {
    case "farm": {
      const top = cottage(-L2 * 0.16, -W * 0.12, L2 * 0.62, W * 0.58, 3, 3.6, THATCH);
      door(-L2 * 0.2, -W * 0.12 + W * 0.29 + 0.2);
      window_(-L2 * 0.36, 1.3, -W * 0.12 + W * 0.29 + 0.15);
      window_(0, 1.3, -W * 0.12 + W * 0.29 + 0.15);
      chimney(L2 * 0.02, 3.4, -W * 0.2, 4);
      box2(L2 * 0.33, -2, -W * 0.05, L2 * 0.26, 4.4, W * 0.8, PLANK);
      posts(L2 * 0.33, 0, -W * 0.05, L2 * 0.26, 2.4, W * 0.8, 1.6);
      gable(L2 * 0.33, 2.4, -W * 0.05, L2 * 0.26, W * 0.8, 2.3, THATCH, PLANK, true);
      box2(L2 * 0.33, 0, W * 0.36, 1.9, 2, 0.14, DARK);
      hay(-L2 * 0.38, W * 0.44, 1.15);
      hay(-L2 * 0.24, W * 0.52, 0.85);
      barrel2(L2 * 0.12, W * 0.24);
      barrel2(L2 * 0.17, W * 0.3);
      cyl(L2 * 0.02, -0.4, W * 0.5, 0.75, 1.2, 9, st.stone);
      for (const d of [-0.7, 0.7]) box2(L2 * 0.02 + d, 0.6, W * 0.5, 0.14, 1.6, 0.14, BEAM);
      gable(L2 * 0.02, 2.1, W * 0.5, 1.4, 1.2, 0.6, THATCH, PLANK, false, 0.2);
      fence([[-L22 - 1, -W2], [-L22 - 1, W2 + 3], [-1.5, W2 + 3]]);
      fence([[2.4, W2 + 3], [L22 + 1.5, W2 + 3], [L22 + 1.5, -W2]]);
      return base + top;
    }
    case "barn": {
      const h = 4.6;
      box2(0, -2, 0, L2 * 0.94, 2.6, W * 0.9, st.stone);
      box2(0, 0.6, 0, L2 * 0.92, h - 0.6, W * 0.86, "#9a5a3c");
      posts(0, 0.6, 0, L2 * 0.92, h - 0.6, W * 0.86, 2.6, "#e0d2b4");
      gable(0, h, 0, L2 * 0.92, W * 0.86, 4.6, "#7b6a55", "#9a5a3c");
      for (const d of [-1, 1]) {
        box2(d * 1.25, 0, W * 0.43 + 0.15, 2.4, 3.4, 0.12, WOOD);
        bar(at(d * 0.15, 0.1, W * 0.43 + 0.28), at(d * 2.35, 3.3, W * 0.43 + 0.28), 0.1, "#e0d2b4");
        bar(at(d * 2.35, 0.1, W * 0.43 + 0.28), at(d * 0.15, 3.3, W * 0.43 + 0.28), 0.1, "#e0d2b4");
      }
      hay(L2 * 0.36, W2 + 1.2, 1.5);
      hay(L2 * 0.2, W2 + 2, 1);
      barrel2(-L2 * 0.3, W2 + 0.3);
      return base + h + 4.6;
    }
    case "cowshed": {
      box2(0, -2, -W * 0.36, L2 * 0.96, 4.7, 0.35, st.stone);
      for (const d of [-1, 1]) box2(d * L2 * 0.475, -2, -W * 0.05, 0.35, 4.7, W * 0.66, st.stone);
      box2(0, -1.9, -W * 0.05, L2 * 0.95, 2, W * 0.66, HAY);
      for (let i = 0; i <= 6; i++) {
        box2(-L2 * 0.47 + L2 * 0.94 * i / 6, 0, W * 0.27, 0.26, 2.7, 0.26, BEAM);
        if (i < 6) {
          box2(-L2 * 0.47 + L2 * 0.94 * (i + 0.5) / 6, 0.05, W * 0.24, L2 * 0.13, 0.7, 0.5, PLANK);
          if (i % 3 !== 2) beast(-L2 * 0.47 + L2 * 0.94 * (i + 0.5) / 6, -W * 0.03, 0.95, i % 2 ? "#8c5736" : "#e6dccb", i % 2 ? "#6d4028" : "#4a3a32", 1.57);
        }
      }
      gable(0, 2.7, -W * 0.05, L2 * 0.96, W * 0.66, 2.3, THATCH, PLANK);
      fence([[-L22, W * 0.3], [-L22, W2 + 6], [L22, W2 + 6], [L22, W * 0.3]]);
      beast(-L2 * 0.2, W2 + 2, 1, "#e6dccb", "#6d4028", 0.6);
      beast(L2 * 0.22, W2 + 3.4, 1, "#8c5736", "#e6dccb", 2.6);
      return base + 5;
    }
    case "pigsty": {
      box2(0, -2, -W * 0.22, L2 * 0.9, 3.7, W * 0.46, PLANK);
      posts(0, 0, -W * 0.22, L2 * 0.9, 1.7, W * 0.46, 1.8);
      gable(0, 1.7, -W * 0.22, L2 * 0.9, W * 0.46, 1.5, THATCH, PLANK);
      for (const d of [-0.28, 0, 0.28]) box2(L2 * d, 0, W * 0.02, 1, 1.1, 0.12, "#2b2320");
      box2(0, -0.5, W * 0.5, L2 * 0.88, 0.58, W * 0.9, MUD);
      fence([[-L2 * 0.45, 0], [-L2 * 0.45, W * 0.98], [L2 * 0.45, W * 0.98], [L2 * 0.45, 0]], 0.8);
      for (let i = 0; i < 6; i++) beast(-L2 * 0.33 + L2 * 0.132 * i, W * (0.3 + 0.45 * r()), 0.9 + r() * 0.2, "#e8b6a4", i % 3 ? "#e2a996" : "#6a5048", r() * 6.28, true);
      box2(L2 * 0.2, 0, W * 0.84, 2.2, 0.35, 0.55, WOOD);
      return base + 3.4;
    }
    case "mill": {
      const q = Math.min(L2, W) * 0.42, h = 11;
      cyl(0, -3, 0, q * 1.12, 4.4, 14, st.stone, q, false);
      cyl(0, 1.4, 0, q, h - 1.4, 14, st.wall, q * 0.7, false);
      cyl(0, 4.7, 0, q * 1.45, 0.25, 14, PLANK, q * 1.45);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283, e = q * 1.4;
        box2(Math.cos(a) * e, 4.9, Math.sin(a) * e, 0.13, 0.95, 0.13, WOOD, a);
        bar(at(Math.cos(a) * e, 5.8, Math.sin(a) * e), at(Math.cos(b) * e, 5.8, Math.sin(b) * e), 0.06, WOOD);
        if (i % 2) bar(at(Math.cos(a) * q * 1.35, 4.7, Math.sin(a) * q * 1.35), at(Math.cos(a) * q * 0.95, 2.6, Math.sin(a) * q * 0.95), 0.11, BEAM);
      }
      cyl(0, h, 0, q * 0.8, 0.6, 14, BEAM);
      cone(0, h + 0.55, 0, q * 0.95, 3.6, 14, THATCH);
      door(0, q * 1.02);
      window_(0, 6.4, q * 0.88, 0.8, 1);
      window_(0, 9, q * 0.78, 0.7, 0.8);
      bar(at(0, h + 1.2, 0), at(0, h + 1.2, q * 1.32), 0.24, BEAM);
      const hub = at(0, h + 1.2, q * 1.36);
      out.spin?.push({ x: hub[0], y: hub[1], z: hub[2], rot, r: 7.4 });
      for (let i = 0; i < 4; i++) box2(q * 1.3 + i % 2 * 0.8, i > 1 ? 0.45 : 0, q * 0.9 + i % 2 * 0.3, 0.8, 0.45, 0.5, "#e9dcc0", i);
      return base + h + 4;
    }
    case "watermill": {
      const top = cottage(0, W * 0.08, L2 * 0.8, W * 0.72, 3.4, 4, st.roof, false, 2.6);
      door(-L2 * 0.18, W * 0.44 + 0.2);
      window_(L2 * 0.14, 1.3, W * 0.44 + 0.15);
      chimney(L2 * 0.26, 6, W * 0.1, 3.6);
      let reach = W * 0.28 + 2;
      while (reach < 20 && ground(X(0, -reach), Z(0, -reach)) > -0.4) reach += 0.5;
      const v2 = -Math.min(reach, 19) - 1, hub = at(0, 2, v2), q = -W * 0.28 - v2;
      out.spin?.push({ x: hub[0], y: hub[1], z: hub[2], rot, r: 3.3, wheel: true });
      bar(at(0, 2, -W * 0.2), at(0, 2, v2 - 1.5), 0.22, BEAM);
      for (const e of [-1.35, 1.35]) for (const d of [-1, 1]) bar(at(d * 1.7, -3, v2 + e), at(0, 2.1, v2 + e), 0.17, BEAM);
      if (q > 2.6) {
        const n = Math.ceil(q / 2.2);
        for (let i = 0; i <= n; i++) for (const d of [-1, 1]) box2(d * 1.5, -3, v2 + 1.4 + (q - 1.6) * i / n, 0.24, 6.2, 0.24, BEAM);
        box2(0, 0.9, v2 + 1.4 + (q - 1.6) / 2, 3.2, 0.16, q - 1.4, PLANK);
        gable(0, 3.2, v2 + 1.4 + (q - 1.6) / 2, 3.2, q - 1.4, 1.3, st.roof, PLANK, true, 0.3);
      }
      for (let i = 0; i < 6; i++) box2(L2 * 0.3 + i % 3 * 0.75, i > 2 ? 0.5 : 0, W * 0.6, 0.7, 0.5, 0.5, "#e9dcc0", i * 0.7);
      return base + top;
    }
    case "mine": {
      for (const [u2, v2, q, h, e] of [[0, -W * 0.42, L2 * 0.36, 11, 0.8], [-L2 * 0.27, -W * 0.36, L2 * 0.22, 7.5, 0.9], [L2 * 0.28, -W * 0.38, L2 * 0.23, 8.5, 0.85], [-L2 * 0.12, -W * 0.2, L2 * 0.1, 5, 0.9], [L2 * 0.13, -W * 0.2, L2 * 0.1, 5.4, 0.9], [-L2 * 0.44, -W * 0.18, 2.2, 2.4, 1], [L2 * 0.46, -W * 0.1, 1.8, 1.9, 1]]) rock(u2, v2, q, h, r() < 0.5 ? "#8b8478" : "#7c766c", e);
      box2(0, -0.5, -W * 0.16, 5, 5, W * 0.12, "#756f65");
      box2(0, 0, -W * 0.1, 3.4, 3.2, 0.4, "#17120f");
      for (const d of [-1.8, 1.8]) box2(d, 0, -W * 0.07, 0.5, 3.4, 0.6, WOOD);
      box2(0, 3.3, -W * 0.07, 4.6, 0.55, 0.7, WOOD);
      gable(0, 3.8, 0, 4.6, 2.4, 1.1, PLANK, PLANK, true, 0.3);
      for (const d of [-0.5, 0.5]) box2(d, 0.02, W * 0.22, 0.12, 0.12, W * 0.64, "#57534e");
      for (let i = 0; i < 7; i++) box2(0, -0.06, -W * 0.05 + i * W * 0.09, 1.7, 0.12, 0.24, DARK);
      box2(0, 0.4, W * 0.3, 1.2, 0.8, 1.7, DARK);
      cyl(0, 1.1, W * 0.3, 0.55, 0.5, 6, "#9a8f86", 0.2);
      const u = L2 * 0.33;
      for (const d of [-1.3, 1.3]) for (const e of [-1.3, 1.3]) bar(at(u + d, -1, W * 0.1 + e), at(u + d * 0.35, 8, W * 0.1 + e * 0.35), 0.17, WOOD);
      box2(u, 7.9, W * 0.1, 1.6, 0.3, 1.6, DARK);
      bar(at(u, 7.6, W * 0.1), at(u, 0.4, W * 0.1), 0.04, "#2b2320");
      const wheel = at(u, 8.8, W * 0.1);
      out.spin?.push({ x: wheel[0], y: wheel[1], z: wheel[2], rot, r: 1.1, wheel: true });
      box2(-L2 * 0.36, -1.5, W * 0.22, 4.6, 4, 3.8, PLANK);
      posts(-L2 * 0.36, 0, W * 0.22, 4.6, 2.5, 3.8, 1.5);
      gable(-L2 * 0.36, 2.5, W * 0.22, 4.6, 3.8, 1.8, st.dark, PLANK);
      door(-L2 * 0.36, W * 0.22 + 2);
      for (let i = 0; i < 5; i++) cyl(L2 * 0.12 + r() * 3, -0.3, W * 0.38 + r() * 2, 0.6 + r() * 0.8, 0.7 + r() * 0.6, 6, i % 2 ? "#94867a" : "#a8794a", 0.2);
      return base + 9.4;
    }
    case "sawmill": {
      for (let i = 0; i <= 4; i++) for (const d of [-1, 1]) box2(-L2 * 0.42 + L2 * 0.6 * i / 4, -1, d * W * 0.3, 0.32, 4.6, 0.32, BEAM);
      gable(-L2 * 0.12, 3.6, 0, L2 * 0.62, W * 0.62, 2.6, st.dark, PLANK);
      box2(-L2 * 0.12, 0.7, 0, L2 * 0.5, 0.25, 1.4, PLANK);
      for (let i = 0; i < 5; i++) for (const d of [-0.5, 0.5]) box2(-L2 * 0.34 + L2 * 0.44 * i / 4, 0, d, 0.2, 0.75, 0.2, WOOD);
      bar(at(-L2 * 0.36, 1.25, 0), at(L2 * 0.12, 1.25, 0), 0.33, "#92683f");
      for (const d of [-0.9, 0.9]) box2(-L2 * 0.12, 0, d, 0.24, 3, 0.24, BEAM);
      box2(-L2 * 0.12, 1, 0, 0.05, 1.9, 0.5, "#c8ccd0");
      logs(L2 * 0.36, 0, 5, 5, true);
      logs(L2 * 0.1, W * 0.5, 6.5, 4);
      for (let i = 0; i < 7; i++) box2(-L2 * 0.32, i * 0.24, W * 0.5, 4.4, 0.14, 1.7, i % 2 ? "#d6b27c" : "#c9a26a", (r() - 0.5) * 0.05);
      cyl(-L2 * 0.12, -0.3, W * 0.22, 1.3, 0.9, 8, "#e2c48e", 0.1);
      return base + 6.3;
    }
    case "inn": {
      const top = cottage(-L2 * 0.1, -W * 0.08, L2 * 0.68, W * 0.66, 3.3, 4.2, st.roof, false, 2.8), v2 = W * 0.25 + 0.2;
      door(-L2 * 0.1, v2 + 0.05, 1.7, 2.4, "#7a3524");
      for (const d of [-0.34, -0.22, 0.04, 0.16]) window_(L2 * d, 1.2, v2, 1.1, 1.2);
      chimney(-L2 * 0.32, 6, -W * 0.12, 4.4);
      chimney(L2 * 0.12, 6, -W * 0.16, 3.8, false);
      for (const d of [-0.14, 0.02]) {
        gable(L2 * d - 1, 6.3, W * 0.12, 1.8, 2.2, 1.2, st.roof, st.wall, true, 0.2);
        window_(L2 * d - 1, 6.4, W * 0.12 + 1.14, 0.7, 0.8);
      }
      box2(L2 * 0.37, -2, -W * 0.08, L2 * 0.24, 4.6, W * 0.56, PLANK);
      posts(L2 * 0.37, 0, -W * 0.08, L2 * 0.24, 2.6, W * 0.56, 1.6);
      gable(L2 * 0.37, 2.6, -W * 0.08, L2 * 0.24, W * 0.56, 2, THATCH, PLANK, true);
      box2(L2 * 0.37, 0, W * 0.21, 2.2, 2.1, 0.14, "#2b2320");
      box2(-L2 * 0.4, 0, W2 + 1, 0.22, 4.2, 0.22, BEAM);
      bar(at(-L2 * 0.4, 4, W2 + 1), at(-L2 * 0.4 + 1.7, 4, W2 + 1), 0.08, BEAM);
      box2(-L2 * 0.4 + 1.1, 2.7, W2 + 1, 1.2, 1, 0.1, st.banner);
      for (const d of [-0.2, 0.12]) {
        box2(L2 * d, 0.72, W2 - 0.2, 2.2, 0.12, 0.9, PLANK);
        for (const e of [-0.9, 0.9]) {
          box2(L2 * d + e, 0, W2 - 0.2, 0.14, 0.75, 0.6, WOOD);
        }
        for (const e of [-0.8, 0.8]) box2(L2 * d, 0.4, W2 - 0.2 + e, 2, 0.1, 0.3, WOOD);
      }
      for (let i = 0; i < 4; i++) barrel2(L2 * 0.24 + i % 2 * 0.95, W * 0.32 + Math.floor(i / 2) * 0.95);
      return base + top;
    }
    case "tannery": {
      const top = cottage(-L2 * 0.22, -W * 0.14, L2 * 0.46, W * 0.6, 3.1, 2.9, st.dark);
      door(-L2 * 0.22, W * 0.16 + 0.2);
      chimney(-L2 * 0.34, 4, -W * 0.16, 3);
      for (let i = 0; i < 6; i++) {
        const u = L2 * 0.12 + i % 3 * 2.7, v2 = -W * 0.26 + Math.floor(i / 3) * 2.9;
        cyl(u, -0.6, v2, 1.05, 1.25, 12, WOOD);
        cyl(u, 0.66, v2, 0.9, 0.02, 12, ["#7b4a2c", "#a9683a", "#5b3b2a", "#8e8a5a", "#6e2f27", "#b58d52"][i]);
      }
      for (let i = 0; i < 5; i++) {
        const u = -L2 * 0.38 + i * L2 * 0.19, v2 = W * 0.46;
        for (const d of [-1, 1]) box2(u + d, 0, v2, 0.13, 2.4, 0.13, BEAM);
        box2(u, 2.25, v2, 2.2, 0.13, 0.13, BEAM);
        face(at(u - 0.8, 0.5, v2), at(u + 0.75, 0.42, v2), at(u + 0.62, 2.2, v2), at(u - 0.7, 2.2, v2), ["#c89a66", "#a8703f", "#d6b48a", "#8a5a38"][i % 4]);
      }
      return base + top;
    }
    case "graveyard": {
      const q = (a, b) => box2((a[0] + b[0]) / 2, -1.5, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.5, 2.5, 0.5, st.stone, Math.atan2(b[1] - a[1], b[0] - a[0]));
      q([-L22, -W2], [L22, -W2]);
      q([-L22, -W2], [-L22, W2]);
      q([L22, -W2], [L22, W2]);
      q([-L22, W2], [-1.7, W2]);
      q([1.7, W2], [L22, W2]);
      for (const d of [-1.8, 1.8]) box2(d, -1, W2, 0.7, 4, 0.7, st.stone);
      gable(0, 2.9, W2, 4.6, 1.6, 0.9, st.dark, WOOD, false, 0.3);
      box2(L2 * 0.28, -2, -W * 0.26, 4.6, 5.4, 4, st.wall);
      gable(L2 * 0.28, 3.4, -W * 0.26, 4.6, 4, 3.2, st.dark, st.wall, true);
      door(L2 * 0.28, -W * 0.26 + 2.05, 1.2, 2.2);
      for (let row = 0; row < 5; row++) for (let i = 0; i < 8; i++) {
        const u = -L2 * 0.43 + i * (L2 * 0.86) / 7.4, v2 = -W * 0.38 + row * W * 0.17;
        if (r() < 0.2 || Math.abs(u) < 1.3 || u > L2 * 0.1 && v2 < -W * 0.02) continue;
        const h = 0.7 + r() * 0.6, col = r() < 0.5 ? "#a5a096" : "#8b877e";
        box2(u, -0.3, v2, 0.75, h + 0.3, 0.2, col, (r() - 0.5) * 0.2);
        cyl(u, h - 0.02, v2, 0.36, 0.2, 7, col, 0.2);
        box2(u, -0.2, v2 + 0.9, 0.8, 0.32, 1.4, "#6c7a48");
      }
      return base + 6.6;
    }
    case "quarry": {
      const col = ["#b3a991", "#a39a84", "#c2b8a0"];
      for (const [u2, v3, q, h] of [[-L2 * 0.3, -W * 0.52, L2 * 0.24, 11], [L2 * 0.05, -W * 0.56, L2 * 0.3, 13.5], [L2 * 0.36, -W * 0.5, L2 * 0.2, 10], [-L2 * 0.5, -W * 0.3, L2 * 0.1, 6], [L2 * 0.52, -W * 0.28, L2 * 0.1, 5.5]]) rock(u2, v3, q, h, "#a89e88", 0.7);
      for (let i = 0; i < 4; i++) {
        const h = 2.2 + i * 2.1, v3 = -W * 0.1 - i * W * 0.11;
        for (let j = 0; j < 5; j++) box2(-L2 * 0.4 + L2 * 0.8 * j / 4 + (r() - 0.5), -3, v3 - r(), L2 * 0.21, h + 3 - (r() < 0.25 ? 1.3 : 0), W * 0.13, col[(i + j) % 3], (r() - 0.5) * 0.1);
      }
      for (let i = 0; i < 9; i++) {
        const u2 = -L2 * 0.38 + r() * L2 * 0.76, v3 = W * 0.12 + r() * W * 0.34;
        box2(u2, -0.2, v3, 1.5 + r(), 0.9 + r() * 0.5, 1.1, col[i % 3], r() * 3);
      }
      const u = L2 * 0.12, v2 = W * 0.16;
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094;
        bar(at(u + Math.cos(a) * 2, -0.5, v2 + Math.sin(a) * 2), at(u, 6.4, v2), 0.17, WOOD);
      }
      bar(at(u - 1.8, 5.2, v2), at(u + 4.6, 8.6, v2), 0.18, BEAM);
      bar(at(u + 4.5, 8.4, v2), at(u + 4.5, 2.6, v2), 0.04, "#2b2320");
      box2(u + 4.5, 1.6, v2, 1.5, 1, 1, col[0]);
      box2(-L2 * 0.36, -1, W * 0.36, 4, 3.4, 3.2, PLANK);
      posts(-L2 * 0.36, 0, W * 0.36, 4, 2.4, 3.2, 1.4);
      gable(-L2 * 0.36, 2.4, W * 0.36, 4, 3.2, 1.5, st.dark, PLANK);
      return base + 9;
    }
    case "smithy": {
      const top = cottage(-L2 * 0.2, 0, L2 * 0.5, W * 0.8, 3.2, 3.1, st.dark, true);
      door(-L2 * 0.2, W * 0.4 + 0.2);
      window_(-L2 * 0.37, 1.3, W * 0.4 + 0.15);
      for (const d of [-1, 1]) for (const u of [0.1, 0.44]) box2(L2 * u, -1, d * W * 0.34, 0.34, 3.9, 0.34, BEAM);
      gable(L2 * 0.26, 2.9, 0, L2 * 0.42, W * 0.76, 1.6, st.dark, PLANK);
      box2(L2 * 0.36, -1, -W * 0.16, 2, 2.1, 1.9, st.stone);
      lit(L2 * 0.36, 1.1, -W * 0.1, 1.3, 0.14, 1.2);
      chimney(L2 * 0.36, 1.5, -W * 0.28, 5.4);
      cyl(L2 * 0.2, 0, W * 0.12, 0.42, 0.7, 8, WOOD);
      box2(L2 * 0.2, 0.7, W * 0.12, 1.1, 0.34, 0.42, "#4a4a4e");
      barrel2(L2 * 0.1, W * 0.44);
      logs(L2 * 0.34, W * 0.52, 2.6, 3);
      return base + Math.max(top, 7);
    }
    case "granary": {
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
        cyl(a * L2 * 0.32, -1, b * W * 0.32, 0.3, 1.9, 7, st.stone, 0.22);
        cyl(a * L2 * 0.32, 0.9, b * W * 0.32, 0.55, 0.22, 9, st.stone, 0.3);
      }
      box2(0, 1.1, 0, L2 * 0.86, 3.2, W * 0.86, PLANK);
      posts(0, 1.1, 0, L2 * 0.86, 3.2, W * 0.86, 1.5);
      gable(0, 4.3, 0, L2 * 0.86, W * 0.86, 3.6, THATCH, PLANK);
      box2(0, 1.4, W * 0.43 + 0.12, 1.3, 2, 0.14, DARK);
      for (let i = 0; i < 4; i++) box2(0, 0, W * 0.43 + 0.5 + i * 0.42, 1.4, 1.1 - i * 0.27, 0.42, WOOD);
      for (let i = 0; i < 4; i++) box2(L2 * 0.3 + i % 2 * 0.7, i > 1 ? 0.45 : 0, W * 0.56, 0.7, 0.45, 0.5, "#e9dcc0", i);
      return base + 7.9;
    }
    case "ring": {
      const q = Math.min(L2, W) * 0.47, n = 12, p = (i, k = 1) => {
        const a2 = 1.571 + (i + 0.5) / n * 6.283;
        return [Math.cos(a2) * q * k, Math.sin(a2) * q * k];
      };
      for (let i = 0; i < n; i++) if (i !== n - 1) curtain(p(i), p(i + 1), 8);
      const [a, b] = [p(n - 1), p(0)];
      tower(a[0], a[1], 2.7, 12, st.dark);
      tower(b[0], b[1], 2.7, 12, st.dark);
      curtain(a, b, 9.5, 3);
      arch(0, (a[1] + b[1]) / 2 + 1.6, 3.2, 5);
      for (const i of [2, 5, 8]) tower(...p(i), 3.1, 12.5, i === 5 ? null : st.dark);
      cyl(0, -2, -q * 0.1, q * 0.5, 5.4, 18, "#8c9a5a", q * 0.36);
      tower(0, -q * 0.1, q * 0.27, 21, st.dark, 18);
      box2(-q * 0.55, -1, q * 0.2, q * 0.34, 6, q * 0.6, stone, 0.25);
      gable(-q * 0.55, 5, q * 0.2, q * 0.34, q * 0.6, 3, st.roof, stone, true);
      box2(q * 0.55, -1, q * 0.15, q * 0.3, 5, q * 0.5, st.wall);
      gable(q * 0.55, 4, q * 0.15, q * 0.3, q * 0.5, 2.6, st.roof, st.wall, true);
      return base + 30;
    }
    case "burg": {
      const l = L22 * 0.92, w = W2 * 0.9;
      curtain([-l, w], [-3.4, w], 7.5);
      curtain([3.4, w], [l, w], 7.5);
      curtain([-l, w], [-l, -w], 8.5);
      curtain([l, w], [l, -w], 7.5);
      curtain([-l, -w], [l, -w], 8.5);
      box2(0, -3, w, 7, 14, 5, stone);
      arch(0, w + 2.6, 3.4, 5);
      box2(0, 11, w, 7.8, 2.6, 5.8, st.wall);
      posts(0, 11, w, 7.8, 2.6, 5.8, 1.7);
      gable(0, 13.6, w, 7.8, 5.8, 5, st.dark, st.wall);
      box2(-l * 0.42, -3, -w * 0.55, l * 1, 15, w * 0.68, stone);
      box2(-l * 0.42, 12, -w * 0.55, l * 1.05, 3, w * 0.74, st.wall);
      posts(-l * 0.42, 12, -w * 0.55, l * 1.05, 3, w * 0.74, 2.2);
      gable(-l * 0.42, 15, -w * 0.55, l * 1.05, w * 0.74, 8, st.roof, st.wall);
      for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) window_(-l * 0.85 + i * l / 5.8, 2.6 + y * 4.2 - (y === 2 ? 0 : 0), -w * 0.2 + 0.1, 0.9, 1.7);
      box2(l * 0.62, -3, -w * 0.25, l * 0.42, 13, w * 1, stone);
      gable(l * 0.62, 10, -w * 0.25, l * 0.42, w * 1, 6, st.roof, stone, true);
      tower(l * 0.2, -w * 0.72, 3.6, 29, st.dark);
      tower(-l, -w, 3.1, 19, st.dark);
      tower(l, -w, 2.6, 16, st.dark);
      tower(-l, w, 2.4, 12, st.dark);
      tower(l, w, 3, 14, null);
      tower(-l * 0.02, -w * 0.16, 1.7, 21, st.dark);
      return base + 40;
    }
    case "rampart": {
      const q = Math.min(L2, W) * 0.5, pts = [];
      for (let i = 0; i < 5; i++) {
        const a = 1.571 + (i + 0.5) / 5 * 6.283;
        for (const [d, k] of [[-0.3, 0.7], [-0.17, 0.82], [0, 1.06], [0.17, 0.82], [0.3, 0.7]]) pts.push([Math.cos(a + d) * q * k, Math.sin(a + d) * q * k]);
      }
      const h = 6;
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length], k = 1.1, foot = (p) => at(p[0] * k, -3, p[1] * k), top = (p, y = h) => at(p[0], y, p[1]), back = (p, y = h) => at(p[0] * 0.9, y, p[1] * 0.9);
        face(foot(a), foot(b), top(b), top(a), stone);
        face(top(a, h + 1.2), top(b, h + 1.2), top(b), top(a), stone);
        face(top(a, h + 1.2), top(b, h + 1.2), at(b[0] * 0.96, h + 1.2, b[1] * 0.96), at(a[0] * 0.96, h + 1.2, a[1] * 0.96), "#b9ae98");
        face(back(a, h), back(b, h), top(b), top(a), "#7f8f52");
        face(back(a, h), back(b, h), at(b[0] * 0.72, 0, b[1] * 0.72), at(a[0] * 0.72, 0, a[1] * 0.72), "#74864a");
      });
      box2(0, -1, q * 0.72, 6, 9.4, 4, stone);
      arch(0, q * 0.72 + 2.6, 3, 4.4);
      gable(0, 8.4, q * 0.72, 6, 4, 3, st.dark, stone);
      box2(0, -1, -q * 0.28, q * 0.8, 8.5, q * 0.24, st.wall);
      gable(0, 7.5, -q * 0.28, q * 0.8, q * 0.24, 4, st.roof, st.wall);
      for (let y = 0; y < 2; y++) for (let i = 0; i < 7; i++) window_(-q * 0.34 + i * q * 0.68 / 6, 1.4 + y * 3.2, -q * 0.16 + 0.1, 0.9, 1.4);
      for (const d of [-1, 1]) {
        box2(d * q * 0.44, -1, q * 0.1, q * 0.16, 6, q * 0.42, st.wall);
        gable(d * q * 0.44, 5, q * 0.1, q * 0.16, q * 0.42, 2.6, st.roof, st.wall, true);
      }
      box2(0, 7, -q * 0.28, 3.6, 9, 3.6, stone);
      cone(0, 16, -q * 0.28, 3, 5.5, 4, st.dark);
      for (let i = 0; i < 5; i++) {
        const a = 1.571 + (i + 0.5) / 5 * 6.283;
        bar(at(Math.cos(a) * q * 0.8, h + 0.9, Math.sin(a) * q * 0.8), at(Math.cos(a) * q * 1.02, h + 1.5, Math.sin(a) * q * 1.02), 0.24, "#3c3a38");
        box2(Math.cos(a) * q * 0.82, h, Math.sin(a) * q * 0.82, 1.4, 0.8, 1, DARK, a);
      }
      return base + 22;
    }
    case "spire": {
      const q = Math.min(L2, W) * 0.5;
      const tier = (k, y, h, n) => {
        const p = (i) => {
          const a = 1.571 + (i + 0.5) / n * 6.283;
          return [Math.cos(a) * q * k, Math.sin(a) * q * k];
        };
        cyl(0, y - 3, 0, q * k * 0.98, h + 3, n * 2, stone);
        for (let i = 0; i < n; i++) {
          const [u, v2] = p(i);
          tower(u, v2, q * 0.085 * (1 + k * 0.5), y + h + 5 + i % 2 * 3, st.dark, 12);
        }
      };
      tier(0.94, 0, 7, 7);
      tier(0.62, 7, 8, 6);
      tier(0.34, 15, 9, 5);
      tower(0, 0, q * 0.17, 40, st.dark, 16);
      box2(0, -2, q * 0.93, 6.4, 13, 4.6, stone);
      arch(0, q * 0.93 + 2.4, 3.2, 5.4);
      gable(0, 11, q * 0.93, 6.4, 4.6, 5, st.dark, stone, true);
      for (const [k, y, n] of [[0.62, 9, 14], [0.34, 17, 9]]) for (let i = 0; i < n; i++) {
        const a = i / n * 6.283;
        lit(Math.cos(a) * q * k, y, Math.sin(a) * q * k, 0.7, 2.6, 0.7);
      }
      return base + 52;
    }
  }
}
init_define_import_meta_env();
import * as THREE from "three";
var random = (seed) => () => {
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
function meadow({ scene, disposable, mobile, wind, soil, origin, extent, grain, at, height }) {
  const ring = (step2, reach, blades, segments, wide, flowers, seed) => {
    const r = random(seed), root = [], blade = [], extra = [], index = [];
    const vertex = (x, z, side, t, a, h, bloom, tone) => {
      root.push(x, 0, z);
      blade.push(side, t, a, h);
      extra.push(bloom, tone);
      return root.length / 3 - 1;
    };
    for (let i = 0; i < blades; i++) {
      const c = i % 3, x = c ? Math.cos(c * 2.4) * 0.26 + (r() - 0.5) * 0.34 : r() - 0.5, z = c ? Math.sin(c * 2.4) * 0.26 + (r() - 0.5) * 0.34 : r() - 0.5, a = r() * 6.283, h = r(), tone = r();
      let left = vertex(x, z, -1, 0, a, h, 0, tone), right = vertex(x, z, 1, 0, a, h, 0, tone);
      for (let s = 1; s < segments; s++) {
        const t = s / segments, p = vertex(x, z, -1, t, a, h, 0, tone), q = vertex(x, z, 1, t, a, h, 0, tone);
        index.push(left, right, q, left, q, p);
        left = p;
        right = q;
      }
      index.push(left, right, vertex(x, z, 0, 1, a, h, 0, tone));
    }
    for (let i = 0; i < flowers; i++) {
      const x = r() - 0.5, z = r() - 0.5, a = r() * 6.283, h = 0.75 + r() * 0.3, v2 = [[-0.87, 0.75], [0, -0.25], [0.87, 0.75], [-0.87, 0.2], [0.87, 0.2], [0, 1.2]].map(([s, t]) => vertex(x, z, s, t, a, h, 1, i / flowers));
      index.push(...v2);
    }
    const N = Math.ceil(reach * 2 / step2), spot = new Float32Array(N * N * 4), tilt = new Float32Array(N * N * 2), geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(root, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(root.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    geo.setAttribute("aBlade", new THREE.Float32BufferAttribute(blade, 4));
    geo.setAttribute("aExtra", new THREE.Float32BufferAttribute(extra, 2));
    geo.setIndex(index);
    const spots = new THREE.InstancedBufferAttribute(spot, 4), tilts = new THREE.InstancedBufferAttribute(tilt, 2);
    spots.setUsage(THREE.DynamicDrawUsage);
    tilts.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aSpot", spots);
    geo.setAttribute("aTilt", tilts);
    geo.instanceCount = N * N;
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
    geo.setAttribute("color", new THREE.Float32BufferAttribute(root.map(() => 1), 3));
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uWind: wind, uSoil: { value: soil }, uSoilGrain: { value: grain }, uOrigin: { value: new THREE.Vector2(...origin) }, uExtent: { value: new THREE.Vector2(...extent) } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
          attribute vec4 aBlade, aSpot; attribute vec2 aExtra, aTilt;
          uniform float uWind; uniform sampler2D uSoil, uSoilGrain; uniform vec2 uOrigin, uExtent;`).replace("#include <color_vertex>", `
          float spin = aSpot.w * 6.283, cs = cos(spin), sn = sin(spin), patchSize = ${(step2 * 1.25).toFixed(3)};
          vec2 off = vec2(position.x * cs - position.z * sn, position.x * sn + position.z * cs) * patchSize;
          vec3 world = vec3(aSpot.x + off.x, aSpot.y + dot(aTilt, off), aSpot.z + off.y);
          vec2 sv = (world.xz - uOrigin) / uExtent;
          vec4 soil = textureLod(uSoil, vec2(sv.x, 1.0 - sv.y), 0.0);
          float away = distance(cameraPosition, world), reach = ${reach.toFixed(1)};
          float grow = step(0.0, aSpot.w) * smoothstep(0.012, 0.05, soil.g - soil.r) * smoothstep(0.96, 0.995, soil.a) * (1.0 - smoothstep(reach * 0.45, reach * 0.94, away));
          float lush = textureLod(uSoilGrain, world.xz * 0.0063, 3.0).r * 0.5 + textureLod(uSoilGrain, world.xz * 0.021 + 0.3, 2.0).r * 0.5;
          float tall = mix(0.13, 0.54, smoothstep(0.42, 0.58, lush)) * (0.45 + 0.85 * aBlade.w * aBlade.w + 0.25 * aSpot.w);
          float t = aBlade.y, bend = t * t, bloom = aExtra.x;
          vec3 look = normalize(cameraPosition - world), across = normalize(vec3(look.z, 0.0, -look.x) + 0.55 * vec3(cos(aBlade.z), 0.0, sin(aBlade.z)));
          float gust = sin(uWind * 1.3 + world.x * 0.11 + world.z * 0.07) + 0.4 * sin(uWind * 3.1 + world.x * 0.6 + aBlade.z);
          vec3 lean = vec3(cos(aBlade.z + spin), 0.0, sin(aBlade.z + spin)) * (0.25 + 0.5 * aExtra.y) * tall + vec3(0.16, 0.0, 0.1) * gust * tall;
          float width = ${wide.toFixed(3)} * (1.0 - t * 0.75) * (1.0 + away * 0.018);
          float m1 = texture2D(uSoilGrain, world.xz * 0.0021 + 0.13).r * 0.6 + texture2D(uSoilGrain, world.xz * 0.0063).r * 0.4, m2 = texture2D(uSoilGrain, world.xz * 0.017 + 0.4).r;
          float dry = smoothstep(0.44, 0.6, m1 * 0.75 + m2 * 0.25);
          vec3 base = soil.rgb * mix(vec3(0.88, 0.92, 0.96), vec3(1.36, 1.02, 0.9), dry) * (0.86 + 0.3 * m2) * 0.93;
          vec3 tip = base * mix(vec3(1.32, 1.3, 0.95), vec3(1.75, 1.5, 1.0), step(0.86, aExtra.y)) * (0.86 + 0.3 * aExtra.y);
          vColor.xyz = mix(base * 0.86, mix(tip, base, smoothstep(reach * 0.35, reach * 0.9, away)), smoothstep(0.0, 0.8, t));
          if (bloom > 0.5) {
            float bed = smoothstep(0.55, 0.6, textureLod(uSoilGrain, world.xz * 0.034 + 0.6, 1.0).r);
            grow *= bed; tall = max(tall, 0.22);
            world += vec3(0.0, tall * aBlade.w * grow, 0.0) + (vec3(look.z, 0.0, -look.x) * aBlade.x * 0.036 + vec3(0.0, 1.0, 0.0) * (t - 0.5) * 0.062) * grow + lean * 0.4 * grow;
            vColor.xyz = fract(aSpot.w * 7.0) < 0.4 ? vec3(0.9, 0.88, 0.8) : fract(aSpot.w * 7.0) < 0.75 ? vec3(0.86, 0.62, 0.1) : vec3(0.42, 0.3, 0.72);
          } else world += (across * aBlade.x * width + lean * bend) * step(0.02, grow) + vec3(0.0, (t * tall * (1.0 - 0.3 * bend)) * grow - 0.02, 0.0);
          if (grow < 0.02) world = vec3(aSpot.x, -50.0, aSpot.z);`).replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalize(mat3(viewMatrix) * normalize(vec3(-aTilt.x, 1.0, -aTilt.y)));").replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(world, 1.0); gl_Position = projectionMatrix * mvPosition;").replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(world, 1.0);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = "Травинки";
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    disposable.push(geo, mat);
    const hash = (i, j, k) => {
      const v2 = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
      return v2 - Math.floor(v2);
    };
    const mod = (a) => (a % N + N) % N, who = new Int32Array(N * N * 2).fill(1 << 30);
    let ci = 1e9, cj = 1e9;
    return (eye) => {
      mesh.visible = eye.y - height(eye.x, eye.z) < reach;
      const i0 = Math.round(eye.x / step2), j0 = Math.round(eye.z / step2);
      if (!mesh.visible || Math.abs(i0 - ci) < 2 && Math.abs(j0 - cj) < 2) return;
      ci = i0;
      cj = j0;
      let fresh = 0;
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
        const i = i0 - (N >> 1) + a, j = j0 - (N >> 1) + b, s = mod(i) * N + mod(j);
        if (who[s * 2] === i && who[s * 2 + 1] === j) continue;
        who[s * 2] = i;
        who[s * 2 + 1] = j;
        fresh++;
        const x = (i + hash(i, j, 1) * 0.6) * step2, z = (j + hash(i, j, 2) * 0.6) * step2, y = at(x, z);
        spot[s * 4] = x;
        spot[s * 4 + 1] = y;
        spot[s * 4 + 2] = z;
        spot[s * 4 + 3] = y < 0 ? -1 : hash(i, j, 3);
        if (y >= 0) {
          tilt[s * 2] = height(x + 0.5, z) - height(x - 0.5, z);
          tilt[s * 2 + 1] = height(x, z + 0.5) - height(x, z - 0.5);
        }
      }
      if (fresh) {
        spots.needsUpdate = true;
        tilts.needsUpdate = true;
      }
    };
  };
  const rings = mobile ? [ring(0.85, 13, 26, 2, 0.017, 0, 4), ring(1.7, 48, 9, 1, 0.034, 0, 9)] : [ring(0.8, 27, 40, 2, 0.013, 7, 4), ring(1.5, 118, 13, 1, 0.026, 0, 9)];
  return { tick: (eye) => {
    for (const q of rings) q(eye);
  } };
}
init_define_import_meta_env();
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
function oval(b, color, x, y, z, w, h, d, lean = 0, n = 12, m = 7) {
  function pt(i, j) {
    const a = i * Math.PI * 2 / n, l = j * Math.PI / m;
    return [x + w * Math.sin(a) * Math.sin(l), y - h * Math.cos(l), z + d * Math.cos(a) * Math.sin(l) - lean * Math.cos(l)];
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), color);
}
var soft = (g) => toCreasedNormals(g, 1.05);
function sheep(b) {
  oval(b, "#ffffff", 0, 0.56, 0, 0.27, 0.25, 0.43);
  for (let i = 0; i < 9; i++) {
    const s = i % 3 - 1;
    oval(b, "#f6f3ec", s * 0.155, 0.64 - Math.abs(s) * 0.07, (Math.floor(i / 3) - 1) * 0.245, 0.135, 0.14, 0.165);
  }
  oval(b, "#3a332c", 0, 0.7, 0.515, 0.082, 0.098, 0.152, 0.035);
  oval(b, "#ffffff", 0, 0.785, 0.45, 0.095, 0.068, 0.09);
  for (const s of [-1, 1]) {
    oval(b, "#3a332c", s * 0.125, 0.73, 0.47, 0.065, 0.025, 0.034);
    for (const z of [-0.26, 0.27]) b.cyl(s * 0.13, 0, z, 0.028, 0.42, 7, "#3a332c", 0.046);
  }
}
function cow(b) {
  const W = "#ffffff";
  oval(b, W, 0, 1, -0.06, 0.36, 0.37, 0.74, 0, 18, 11);
  oval(b, W, 0, 1, 0.44, 0.29, 0.36, 0.36, 0, 14, 9);
  oval(b, W, 0, 1.08, -0.56, 0.31, 0.3, 0.34, 0, 14, 9);
  oval(b, W, 0, 1.16, 0.74, 0.17, 0.27, 0.3, 0.1, 14, 9);
  oval(b, W, 0, 0.86, 0.68, 0.07, 0.2, 0.17, 0.03);
  oval(b, W, 0, 1.33, 1.04, 0.135, 0.15, 0.25, 0.08, 14, 9);
  oval(b, "#d2ab98", 0, 1.2, 1.24, 0.1, 0.088, 0.1);
  oval(b, "#e0b7a8", 0, 0.7, -0.34, 0.15, 0.12, 0.17);
  for (const s of [-1, 1]) {
    oval(b, W, s * 0.19, 0.84, 0.46, 0.125, 0.27, 0.17);
    oval(b, W, s * 0.19, 0.9, -0.55, 0.135, 0.32, 0.22);
    for (const [z, lean] of [[0.47, 0], [-0.6, 0.05]]) {
      b.cyl(s * 0.2, 0.36, z + lean, 0.066, 0.36, 10, W, 0.1);
      oval(b, W, s * 0.2, 0.37, z + lean, 0.072, 0.07, 0.076);
      b.cyl(s * 0.2, 0.1, z, 0.058, 0.28, 10, W, 0.062);
      b.cyl(s * 0.2, 0, z + 0.01, 0.08, 0.11, 10, "#2f2620", 0.062);
    }
    oval(b, W, s * 0.2, 1.38, 0.93, 0.11, 0.035, 0.055);
    b.cyl(s * 0.1, 1.44, 0.93, 0.036, 0.11, 8, "#e6dcc0", 0.026);
    b.cyl(s * 0.115, 1.54, 0.945, 0.026, 0.12, 8, "#8d8068", 0);
    oval(b, "#201811", s * 0.115, 1.36, 1.13, 0.02, 0.024, 0.026);
    oval(b, "#5f453c", s * 0.045, 1.21, 1.33, 0.014, 0.012, 0.012);
  }
  b.cyl(0, 0.55, -0.9, 0.02, 0.62, 7, W, 0.032);
  oval(b, "#4a3a30", 0, 0.48, -0.9, 0.05, 0.12, 0.05);
}
function pig(b) {
  oval(b, "#ffffff", 0, 0.42, 0, 0.2, 0.21, 0.46, 0, 16, 9);
  oval(b, "#ffffff", 0, 0.46, 0.38, 0.155, 0.165, 0.2, 0.02);
  oval(b, "#e9b7a6", 0, 0.41, 0.58, 0.062, 0.058, 0.06);
  for (const s of [-1, 1]) {
    oval(b, "#ffffff", s * 0.1, 0.6, 0.4, 0.055, 0.07, 0.03);
    oval(b, "#1c1412", s * 0.095, 0.5, 0.52, 0.014, 0.016, 0.016);
    for (const z of [-0.28, 0.28]) b.cyl(s * 0.11, 0, z, 0.035, 0.3, 7, "#d8a292", 0.062);
  }
  oval(b, "#e2a996", 0.03, 0.5, -0.47, 0.03, 0.04, 0.03);
}
function cat(b) {
  oval(b, "#bf7743", 0, 0.23, 0, 0.09, 0.102, 0.234);
  oval(b, "#c68452", 0, 0.324, 0.19, 0.099, 0.096, 0.091);
  oval(b, "#f3d9b0", 0, 0.296, 0.26, 0.062, 0.047, 0.045);
  for (const s of [-1, 1]) {
    b.cyl(s * 0.058, 0.389, 0.18, 0.048, 0.077, 4, "#7c4832", 0);
    b.box(s * 0.044, 0.326, 0.266, 0.022, 0.023, 0.02, "#20382e");
    for (const z of [-0.135, 0.145]) b.cyl(s * 0.055, 0, z, 0.021, 0.214, 5, "#f1dbc0", 0.037);
  }
  b.cyl(0, 0.213, -0.206, 0.026, 0.29, 5, "#b76638");
  b.cyl(0, 0.494, -0.206, 0.024, 0.075, 5, "#f5d6b3");
}
function pigeon(b) {
  oval(b, "#82909d", 0, 0.116, 0, 0.073, 0.071, 0.139, 0.032);
  b.cyl(0, 0.125, 0.082, 0.062, 0.105, 7, "#36545b", 0.046);
  b.cyl(0, 0.216, 0.088, 0.05, 0.058, 7, "#526273", 0.039);
  b.box(0, 0.231, 0.151, 0.018, 0.017, 0.056, "#ad7f54");
  for (const s of [-1, 1]) {
    b.box(s * 0.039, 0, 0.02, 0.012, 0.08, 0.019, "#99462f");
    oval(b, "#536073", s * 0.055, 0.134, -0.052, 0.033, 0.046, 0.138, 0.047);
  }
}
function hen(b) {
  oval(b, "#ffffff", 0, 0.195, 0, 0.116, 0.117, 0.177);
  oval(b, "#ffffff", 0, 0.308, 0.122, 0.06, 0.105, 0.062, 0.034);
  oval(b, "#bf3220", 0, 0.409, 0.15, 0.023, 0.034, 0.047);
  oval(b, "#f2a638", 0, 0.331, 0.218, 0.022, 0.019, 0.042);
  oval(b, "#996347", 0, 0.284, -0.155, 0.059, 0.091, 0.043, -0.067);
  for (const s of [-1, 1]) {
    b.cyl(s * 0.036, 0, 0, 0.012, 0.126, 5, "#d19740");
    b.box(s * 0.052, 0.345, 0.169, 0.017, 0.015, 0.016, "#201811");
  }
}
function quadruped(b, horse) {
  const hide = horse ? "#94603c" : "#ffffff", dark = horse ? "#36221a" : "#74604f";
  const y = horse ? 1.18 : 0.416, z = horse ? 2 : 0, k = horse ? 1 : 0.38;
  oval(b, hide, 0, y, z, 0.333 * k, 0.378 * k, 0.889 * k);
  oval(b, hide, 0, y + 0.422 * k, z + 0.753 * k, 0.209 * k, 0.574 * k, 0.247 * k, 0.273 * k);
  oval(b, hide, 0, y + 0.778 * k, z + 1.126 * k, 0.172 * k, 0.217 * k, 0.303 * k, -0.078 * k);
  oval(b, dark, 0, y + 0.632 * k, z + 1.341 * k, 0.138 * k, 0.142 * k, 0.174 * k);
  oval(b, dark, 0, y - 0.122 * k, z - 0.918 * k, 0.086 * k, 0.412 * k, 0.084 * k, horse ? 0.114 * k : -0.235 * k);
  if (horse) {
    oval(b, dark, 0, 1.72, 2.562, 0.094, 0.431, 0.128, 0.267);
    for (const s of [-1, 1]) b.box(0.376 * s, 0.885, 1.488, 0.052, 0.053, 2.346, "#604629");
  }
  for (const s of [-1, 1]) {
    b.cyl(0.111 * s * k, y + 0.875 * k, z + 1.038 * k, 0.065 * k, 0.23 * k, 6, hide, 0);
    oval(b, "#201811", 0.159 * s * k, y + 0.835 * k, z + 1.16 * k, 0.024 * k, 0.026 * k, 0.031 * k);
  }
}
function pennedMesh(list, make, Geo, Attr) {
  const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  const base = [cow, pig].map((f) => soft(make(f))), P = [], N = [], C2 = [];
  for (const q of list) {
    const g = base[q.pig ? 1 : 0], p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, a = Math.cos(q.turn), b = Math.sin(q.turn), body2 = hex(q.coat), patch = hex(q.spot), f = q.x * 3 + q.z;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), col = [c.getX(i), c.getY(i), c.getZ(i)];
      P.push(q.x + (z * b + x * a) * q.k, q.y + y * q.k, q.z + (z * a - x * b) * q.k);
      N.push(n.getZ(i) * b + n.getX(i) * a, n.getY(i), n.getZ(i) * a - n.getX(i) * b);
      if (Math.min(...col) > 0.75) {
        const v2 = Math.sin(z * 4.3 + f) + Math.sin(x * 6 + y * 5 + f * 2.1) * 0.8 + Math.sin(y * 3.1 + z * 2.2 + f), t = Math.max(0, Math.min(1, (v2 - 0.35) * 9));
        col.forEach((_, j) => {
          col[j] *= body2[j] + (patch[j] - body2[j]) * t;
        });
      }
      C2.push(...col);
    }
  }
  const out = new Geo();
  for (const [name, data] of [["position", P], ["normal", N], ["color", C2]]) out.setAttribute(name, new Attr(new Float32Array(data), 3));
  return out;
}
init_define_import_meta_env();
import * as THREE2 from "three";
var random2 = (seed) => () => {
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var TURF = 2.6;
function turfTexture() {
  const S = 512, r = random2(5), layer = (paint3, ground) => {
    const c2 = document.createElement("canvas");
    c2.width = c2.height = S;
    const g2 = c2.getContext("2d");
    g2.fillStyle = ground;
    g2.fillRect(0, 0, S, S);
    paint3(g2);
    return g2.getImageData(0, 0, S, S).data;
  };
  const wrap = (g2, x, y, m, f) => {
    for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -m && x + a < S + m && y + b > -m && y + b < S + m) {
      g2.save();
      g2.translate(x + a, y + b);
      f();
      g2.restore();
    }
  };
  const grass = layer((g2) => {
    for (let i = 0; i < 5200; i++) {
      const t2 = i / 5200, x = r() * S, y = r() * S, a = r() * 6.283, l = 9 + r() * 17, v2 = Math.round(46 + t2 * 150 + r() * 50);
      wrap(g2, x, y, 30, () => {
        g2.rotate(a);
        g2.fillStyle = `rgb(${v2},${v2},${v2})`;
        g2.beginPath();
        g2.moveTo(-l / 2, 0);
        g2.quadraticCurveTo(0, -3.2, l / 2, 1.5);
        g2.quadraticCurveTo(0, 0.8, -l / 2, 0);
        g2.fill();
      });
    }
  }, "#3a3a3a");
  const soil = layer((g2) => {
    for (let i = 0; i < 900; i++) {
      const x = r() * S, y = r() * S, q = 6 + r() * 26, v2 = Math.round(96 + r() * 60);
      wrap(g2, x, y, 34, () => {
        g2.globalAlpha = 0.28;
        g2.fillStyle = `rgb(${v2},${v2},${v2})`;
        g2.beginPath();
        g2.ellipse(0, 0, q, q * (0.4 + r() * 0.5), r() * 3, 0, 7);
        g2.fill();
      });
    }
    for (let i = 0; i < 520; i++) {
      const x = r() * S, y = r() * S, q = 1.6 + r() * r() * 9, a = r() * 3, k = 0.62 + r() * 0.35, v2 = Math.round(165 + r() * 80);
      wrap(g2, x, y, 14, () => {
        g2.rotate(a);
        g2.fillStyle = "rgba(30,30,30,.55)";
        g2.beginPath();
        g2.ellipse(0.8, 1.2, q * 1.16, q * k * 1.2, 0, 0, 7);
        g2.fill();
        g2.fillStyle = `rgb(${v2},${v2},${v2})`;
        g2.beginPath();
        g2.ellipse(0, 0, q, q * k, 0, 0, 7);
        g2.fill();
      });
    }
  }, "#7c7c7c");
  const lump = layer((g2) => {
    for (let i = 0; i < 260; i++) {
      const x = r() * S, y = r() * S, q = 14 + r() * 46, up = r() < 0.5;
      wrap(g2, x, y, 64, () => {
        const f = g2.createRadialGradient(0, 0, 0, 0, 0, q);
        f.addColorStop(0, up ? "rgba(255,255,255,.3)" : "rgba(0,0,0,.3)");
        f.addColorStop(1, up ? "rgba(255,255,255,0)" : "rgba(0,0,0,0)");
        g2.fillStyle = f;
        g2.fillRect(-q, -q, q * 2, q * 2);
      });
    }
  }, "#808080");
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d"), img = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    img.data[i * 4] = grass[i * 4];
    img.data[i * 4 + 1] = soil[i * 4];
    img.data[i * 4 + 2] = lump[i * 4];
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE2.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE2.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
var turfColor = `
#ifdef GROUND_PLAN
vec3 turf = vec3(texture2D(uTurf, vGr / ${TURF}).r, texture2D(uTurf, vGr / ${TURF * 1.5}).gb), turfFar = texture2D(uTurf, vGr.yx / ${(TURF * 4.3).toFixed(2)}).rgb;
float turfNear = 1.0 - smoothstep(30.0, 190.0, length(vViewPosition)), turfGreen = smoothstep(0.0, 0.06, diffuseColor.g - diffuseColor.r);
float turfFree = 1.0 - LAID;
diffuseColor.rgb *= mix(1.0, mix(0.66 + 0.66 * turf.g, 0.8 + 0.4 * turf.r, turfGreen), turfFree * (0.25 + 0.75 * turfNear));
diffuseColor.rgb *= 1.0 + (turfFar.b - 0.5) * 0.7 * turfFree;
#endif
`;
var turfNormal = `
#ifdef GROUND_PLAN
if (turfNear > 0.0) {
  vec2 gx = dFdx(vGr), gy = dFdy(vGr);
  #define RISE(p) (turfFree * mix(texture2D(uTurf, (p) / ${TURF * 1.5}).g * 0.09, texture2D(uTurf, (p) / ${TURF}).r * 0.1, turfGreen) + turfFree * texture2D(uTurf, (p).yx / ${(TURF * 4.3).toFixed(2)}).b * 0.9 + LAID * STONE(p) * 0.085)
  float r0 = RISE(vGr);
  normal = perturbNormalArb(-vViewPosition, normal, vec2(RISE(vGr + gx) - r0, RISE(vGr + gy) - r0) * turfNear, faceDirection);
}
#endif
`;
function crops(fields, { scene, disposable, heightAt, seed, mobile }, free) {
  if (!fields.length) return;
  const r = random2(seed + 3), c = document.createElement("canvas"), S = 512, H = 192;
  c.width = S;
  c.height = H * 4;
  const g = c.getContext("2d");
  const stalk = (x, y0, h, v2, w) => {
    const dx = (r() - 0.5) * 34;
    g.strokeStyle = v2;
    g.lineWidth = w;
    for (const o of [-S, 0, S]) {
      g.beginPath();
      g.moveTo(x + o, y0);
      g.quadraticCurveTo(x + o, y0 - h * 0.6, x + dx + o, y0 - h);
      g.stroke();
    }
    return x + dx;
  };
  const blob = (x, y, a, w, h, v2) => {
    g.fillStyle = v2;
    for (const o of [-S, 0, S]) {
      g.save();
      g.translate(x + o, y);
      g.rotate(a);
      g.beginPath();
      g.ellipse(0, 0, w, h, 0, 0, 7);
      g.fill();
      g.restore();
    }
  };
  for (let i = 0; i < 250; i++) {
    const v2 = 0.6 + 0.4 * (i / 250), h = 95 + r() * 62, x = stalk(r() * S, H, h, `rgb(${196 * v2},${158 * v2},${74 * v2})`, 2.4);
    blob(x, H - h - 8, (r() - 0.5) * 0.7, 4.2, 14, `rgb(${238 * v2},${200 * v2},${104 * v2})`);
  }
  for (let i = 0; i < 250; i++) {
    const v2 = 0.55 + 0.45 * (i / 250), h = 80 + r() * 60, x = stalk(r() * S, H * 2, h, `rgb(${118 * v2},${152 * v2},${66 * v2})`, 3);
    blob(x, H * 2 - h - 6, (r() - 0.5) * 0.8, 3.6, 12, `rgb(${164 * v2},${186 * v2},${92 * v2})`);
  }
  for (let i = 0; i < 260; i++) {
    const v2 = 0.55 + 0.45 * (i / 260), h = 60 + r() * 75, x = stalk(r() * S, H * 3, h, `rgb(${96 * v2},${138 * v2},${78 * v2})`, 2.6);
    if (i > 90) blob(x, H * 3 - h, 0, 4.6, 4.2, i % 5 ? `rgb(${122 * v2},${142 * v2},${214 * v2})` : `rgb(${226 * v2},${220 * v2},${236 * v2})`);
  }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 26; i++) {
    const t = i / 26, a = r() * 6.283, d = (1 - t) * 44, v2 = 0.55 + 0.5 * t;
    blob(64 + k * 128 + Math.cos(a) * d, H * 4 - 40 - Math.abs(Math.sin(a)) * d * 0.8, a, 26, 15, `rgb(${116 * v2},${164 * v2},${96 * v2})`);
  }
  const map = new THREE2.CanvasTexture(c);
  map.wrapS = THREE2.RepeatWrapping;
  map.colorSpace = THREE2.SRGBColorSpace;
  map.anisotropy = 4;
  const pos = [], nor = [], uv = [], col = [], limit = mobile ? 5e3 : 34e3;
  fields.forEach((f, i) => {
    const kind = [-1, 0, 1, 0, -1, 2, 0, 3][i % 8];
    if (kind < 0 || f.length < 3 || pos.length / 18 > limit) return;
    let best = 0, ang = 0;
    f.forEach((p, n) => {
      const q = f[(n + 1) % f.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l > best) {
        best = l;
        ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      }
    });
    const tall = [1.15, 0.9, 0.8, 0.5][kind], v0 = 1 - (kind + 1) / 4 + 4e-3, v1 = v0 + 0.242;
    const rows = (a, step2, k) => {
      const ux = Math.cos(a), uz = Math.sin(a), at = f.map((p) => p[0] * -uz + p[1] * ux), lo = Math.min(...at), hi = Math.max(...at);
      for (let d = lo + step2 * 0.7; d < hi - step2 * 0.4; d += step2) {
        const cut = [];
        f.forEach((p, n) => {
          const q = f[(n + 1) % f.length], a0 = at[n] - d, a1 = at[(n + 1) % f.length] - d;
          if (a0 > 0 !== a1 > 0) {
            const t = a0 / (a0 - a1);
            cut.push((p[0] + (q[0] - p[0]) * t) * ux + (p[1] + (q[1] - p[1]) * t) * uz);
          }
        });
        cut.sort((x, y) => x - y);
        for (let m = 0; m + 1 < cut.length; m += 2) {
          const s0 = cut[m] + 0.8, s1 = cut[m + 1] - 0.8, n = Math.max(1, Math.round((s1 - s0) / 4)), shift = r();
          if (s1 - s0 < 2) continue;
          for (let e = 0; e < n; e++) {
            const p = [e, e + 1].map((j) => {
              const s = s0 + (s1 - s0) * j / n;
              return [ux * s - uz * d, uz * s + ux * d, s];
            });
            if (!free((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2)) continue;
            const y = p.map((q) => heightAt(q[0], q[1]) - 0.05), h = tall * k * (0.86 + r() * 0.26), tone = 0.9 + r() * 0.22, lean = (r() - 0.5) * 0.3;
            for (const [j, up] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
              pos.push(p[j][0] - uz * lean * up, y[j] + h * up, p[j][1] + ux * lean * up);
              nor.push(0, 1, 0);
              uv.push(p[j][2] / 2.6 + shift, up ? v1 : v0);
              const t = tone * (up ? 1.12 : 0.62);
              col.push(t, t, t);
            }
          }
        }
      }
    };
    rows(ang, kind === 3 ? 1.5 : 1.05, 1);
    if (kind !== 3) rows(ang + Math.PI / 2, 3.2, 0.94);
  });
  const geo = new THREE2.BufferGeometry();
  for (const [name, data, n] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2], ["color", col, 3]]) geo.setAttribute(name, new THREE2.Float32BufferAttribute(data, n));
  const mat = new THREE2.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.4, side: THREE2.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
  };
  const mesh = new THREE2.Mesh(geo, mat);
  mesh.name = "Посевы";
  mesh.receiveShadow = true;
  scene.add(mesh);
  disposable.push(geo, mat, map);
}
function boulders(spots, { scene, disposable, seed }, rock) {
  if (!spots.length) return;
  const r = random2(seed + 8), mat = new THREE2.MeshLambertMaterial({ vertexColors: true, flatShading: true }), lists = [[], [], [], [], []];
  spots.forEach((q) => lists[Math.floor(r() * 5)].push(q));
  const M2 = new THREE2.Matrix4(), Q = new THREE2.Quaternion(), E = new THREE2.Euler(), tone = new THREE2.Color(), tmp = new THREE2.Color();
  disposable.push(mat);
  lists.forEach((list, k) => {
    if (!list.length) return;
    const geo = new THREE2.IcosahedronGeometry(1, 2), p = geo.attributes.position, c = new Float32Array(p.count * 3), flat = [0.62, 0.45, 0.8, 0.55, 1.05][k], long = [1, 1.5, 0.9, 1.25, 0.8][k];
    const cuts = Array.from({ length: 7 + k }, () => {
      const a = r() * 6.283, y = r() * 1.5 - 0.45;
      return { n: new THREE2.Vector3(Math.cos(a), y, Math.sin(a)).normalize(), d: 0.58 + r() * 0.3 };
    }), v2 = new THREE2.Vector3();
    for (let i = 0; i < p.count; i++) {
      v2.fromBufferAttribute(p, i);
      for (const q of cuts) {
        const over = v2.dot(q.n) - q.d;
        if (over > 0) v2.addScaledVector(q.n, -over);
      }
      v2.multiplyScalar(1 + 0.05 * Math.sin(v2.x * 9 + k) * Math.sin(v2.z * 8 + v2.y * 6));
      p.setXYZ(i, v2.x * long, v2.y * flat, v2.z);
    }
    geo.computeVertexNormals();
    for (let i = 0; i < p.count; i += 3) {
      const up = geo.attributes.normal.getY(i), y = p.getY(i) / flat, moss = up > 0.62 ? 0.55 : 0, t = 0.72 + 0.34 * Math.max(0, up) + (r() - 0.5) * 0.16 + y * 0.08;
      for (let j = 0; j < 3; j++) {
        c[(i + j) * 3] = t * (1 - moss * 0.32);
        c[(i + j) * 3 + 1] = t * (1 + moss * 0.04);
        c[(i + j) * 3 + 2] = t * (1 - moss * 0.5);
      }
    }
    geo.setAttribute("color", new THREE2.BufferAttribute(c, 3));
    const m = new THREE2.InstancedMesh(geo, mat, list.length);
    list.forEach((q, i) => {
      E.set((r() - 0.5) * 0.5, r() * 6.283, (r() - 0.5) * 0.5);
      M2.compose(new THREE2.Vector3(q.x, q.y - q.s * 0.16, q.z), Q.setFromEuler(E), new THREE2.Vector3(q.s * (0.8 + r() * 0.4), q.s * (0.75 + r() * 0.5), q.s * (0.8 + r() * 0.4)));
      m.setMatrixAt(i, M2);
      m.setColorAt(i, tone.set(rock).lerp(tmp.set(["#a08d74", "#7d8288", "#b5ab97"][Math.floor(r() * 3)]), r() * 0.7).multiplyScalar(q.wet ? 0.72 : 0.95 + r() * 0.2));
    });
    m.name = "Валуны";
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    disposable.push(geo);
  });
}
function plots(list, { heightAt, road, free, block, solid, mix: mix4, dirt, stone, seed, plain }) {
  const r = random2(seed + 21), tufts = [], WOOD4 = "#8a6644", DARK3 = "#5a4330";
  const stoops = list.filter((h) => h.door >= 0).map(({ r: q, door }) => {
    const a = q[door % q.length], b = q[(door + 1) % q.length], c = q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1;
    return [m[0] + (m[0] - c[0]) / l * 1.2, m[1] + (m[1] - c[1]) / l * 1.2];
  });
  for (const { r: ring, door } of list) {
    const n = ring.length, cx = ring.reduce((s, p) => s + p[0], 0) / n, cz = ring.reduce((s, p) => s + p[1], 0) / n;
    const edges = ring.map((a, i) => {
      const b2 = ring[(i + 1) % n], l = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1, u = [(b2[0] - a[0]) / l, (b2[1] - a[1]) / l];
      let q = [-u[1], u[0]];
      const m = [(a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2];
      if ((m[0] - cx) * q[0] + (m[1] - cz) * q[1] < 0) q = [-q[0], -q[1]];
      return { a, b: b2, l, u, q, m };
    });
    for (const e of edges) {
      if (e.l < 1.5) continue;
      const b2 = solid(e.m[0], e.m[1]), street = road(e.m[0] + e.q[0] * 1.1, e.m[1] + e.q[1] * 1.1) > 0.1, w = street ? 0.3 : 0.85, k = Math.max(1, Math.round(e.l / (street ? 1.1 : 2.4)));
      for (let i = 0; i < k; i++) {
        const P = (t, d2, up) => {
          const s = -0.12 + (e.l + 0.24) * t, x = e.a[0] + e.u[0] * s + e.q[0] * d2, z = e.a[1] + e.u[1] * s + e.q[1] * d2;
          return [x, heightAt(x, z) + up, z];
        };
        const d = w * (0.8 + r() * 0.4), tone = street ? mix4(mix4(stone, dirt, 0.35), "#5b5548", r() * 0.35) : mix4(dirt, "#5d5238", 0.3 + r() * 0.22), h = street ? 0.09 : 0.26;
        const A = P(i / k, 0.02, h), B = P((i + 1) / k, 0.02, h), C2 = P((i + 1) / k, d, street ? 0.035 : -0.02), D = P(i / k, d, street ? 0.035 : -0.02);
        if ((B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]) > 0) b2.quad(A, B, C2, D, tone);
        else b2.quad(D, C2, B, A, tone);
        if (street) {
          const E = P((i + 1) / k, d + 0.02, -0.1), F = P(i / k, d + 0.02, -0.1);
          b2.quad(D, C2, E, F, mix4(tone, "#3a342b", 0.35));
          b2.quad(F, E, C2, D, mix4(tone, "#3a342b", 0.35));
        }
      }
      if (!street) for (let s = 0.4; s < e.l; s += 0.75 + r()) {
        if (r() < 0.45) continue;
        const x = e.a[0] + e.u[0] * s + e.q[0] * (0.55 + r() * 0.6), z = e.a[1] + e.u[1] * s + e.q[1] * (0.55 + r() * 0.6);
        if (free(x, z)) tufts.push({ x, z, y: heightAt(x, z) });
      }
    }
    if (plain || door < 0) continue;
    const front = edges[door % n], back = edges.reduce((s, e) => e.q[0] * front.q[0] + e.q[1] * front.q[1] < s.q[0] * front.q[0] + s.q[1] * front.q[1] ? e : s, edges[0]), kind = Math.floor(r() * 7), long = Math.min(back.l * 0.8, 7), deep = kind < 3 ? 4.4 : 2;
    const at = (s, d) => [back.m[0] + back.u[0] * s + back.q[0] * d, back.m[1] + back.u[1] * s + back.q[1] * d];
    if (long < 3 || [[0, 1.6], [-long / 2, deep], [long / 2, deep], [0, deep], [-long / 2, 1.2], [long / 2, 1.2]].some(([s, d]) => !free(...at(s, d)))) continue;
    if (stoops.some((p) => {
      const x = p[0] - back.m[0], z = p[1] - back.m[1], s = x * back.u[0] + z * back.u[1], d = x * back.q[0] + z * back.q[1];
      return Math.abs(s) < long / 2 + 1.4 && d > -0.5 && d < deep + 1.4;
    })) continue;
    const rot = Math.atan2(back.u[1], back.u[0]), b = solid(back.m[0], back.m[1]), box2 = (s, d, up, l, h, w, col) => {
      const [x, z] = at(s, d);
      b.box(x, heightAt(x, z) + up, z, l, h, w, col, rot);
    };
    if (kind < 3) {
      for (let i = 0; i < 3; i++) {
        const d = 1.5 + i * 0.95;
        box2(0, d, -0.2, long * 0.86, 0.36, 0.58, mix4("#5b4430", "#7a5c3e", r()));
        for (let s = -long * 0.4; s < long * 0.4; s += 0.42) {
          const [x, z] = at(s + r() * 0.1, d), y = heightAt(x, z) + 0.14, h = [0.24, 0.5, 0.34][(i + kind) % 3];
          b.cyl(x, y, z, 0.17, h * 0.55, 6, ["#6f9a48", "#86a94e", "#5b8a4e"][(i + kind) % 3], 0.2, false);
          b.cyl(x, y + h * 0.55, z, 0.2, h * 0.5, 6, ["#8fb85c", "#a4bf5c", "#73a25e"][(i + kind) % 3], 0.03, false);
        }
      }
      const fence = (s0, d0, s1, d1) => {
        const l = Math.hypot(s1 - s0, d1 - d0), m = Math.max(1, Math.round(l / 0.9));
        for (let i = 0; i <= m; i++) box2(s0 + (s1 - s0) * i / m, d0 + (d1 - d0) * i / m, -0.2, 0.09, 1.05 + r() * 0.15, 0.09, DARK3);
        for (const y of [0.2, 0.42, 0.64]) {
          const [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2);
          b.box(x, heightAt(x, z) + y, z, l, 0.13, 0.05, mix4(WOOD4, "#b08a5e", r()), rot + Math.atan2(d1 - d0, s1 - s0));
        }
      };
      fence(-long / 2, 0.9, -long / 2, deep);
      fence(-long / 2, deep, long / 2, deep);
      fence(long / 2, deep, long / 2, 0.9);
    } else if (kind === 3) {
      for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) box2(-1.2 + i * 0.3, 0.55, row * 0.25, 0.25, 0.23, 0.62, mix4("#a57c52", "#d0aa7a", r()));
      box2(0, 0.6, 1.4, 3.2, 0.08, 1.1, DARK3);
      for (const s of [-1.5, 1.5]) box2(s, 1.05, -0.1, 0.1, 1.5, 0.1, DARK3);
      box2(1.9, 1.5, 0, 0.5, 0.45, 0.5, WOOD4);
    } else if (kind === 4) {
      const ends = [-long / 2, long / 2].map((s) => {
        const [x, z] = at(s, 1.7);
        return heightAt(x, z);
      }), top = Math.max(...ends) + 1.9;
      const hang = (s, up, l, h, w, col) => {
        const [x, z] = at(s, 1.7);
        b.box(x, top + up, z, l, h, w, col, rot);
      };
      ends.forEach((y, i) => hang(i ? long / 2 : -long / 2, y - 0.3 - top, 0.1, top - y + 0.4, 0.1, DARK3));
      hang(0, 0, long, 0.03, 0.03, "#c9bda0");
      for (let s = -long / 2 + 0.7; s < long / 2 - 0.5; s += 1.05) {
        const h = 0.7 + r() * 0.5;
        hang(s, -h, 0.6 + r() * 0.25, h, 0.03, ["#efe8d8", "#c9d3d8", "#b8735c", "#e6d3a4", "#8698a8"][Math.floor(r() * 5)]);
      }
    } else if (kind === 5) {
      for (const [s, d] of [[-0.8, 0.7], [0.05, 0.75], [-0.4, 1.4]]) {
        const [x, z] = at(s, d), y = heightAt(x, z);
        b.cyl(x, y - 0.05, z, 0.32, 0.45, 9, WOOD4, 0.4, false);
        b.cyl(x, y + 0.4, z, 0.4, 0.45, 9, WOOD4, 0.32);
        b.cyl(x, y + 0.38, z, 0.415, 0.06, 9, "#45413c", 0.415, false);
      }
      box2(1.4, 0.8, 0, 0.9, 0.7, 0.7, mix4(WOOD4, "#c79a68", 0.4));
      box2(1.5, 0.8, 0.7, 0.6, 0.45, 0.55, WOOD4);
    } else {
      box2(-0.4, 0.75, 0.42, 1.9, 0.08, 0.42, WOOD4);
      for (const s of [-1.1, 0.3]) box2(s, 0.75, -0.1, 0.1, 0.54, 0.36, DARK3);
      const [x, z] = at(long / 2 - 0.4, 0.6);
      b.cyl(x, heightAt(x, z) - 0.05, z, 0.38, 0.95, 10, WOOD4, 0.42);
      b.cyl(x, heightAt(x, z) + 0.86, z, 0.36, 0.05, 10, "#4d6a74", 0.36);
    }
    const [bx, bz] = at(0, deep / 2 + 0.4);
    block(bx, bz, Math.max(1.5, deep / 2 + 0.6));
  }
  return tufts;
}
init_define_import_meta_env();
import * as THREE4 from "three";
init_define_import_meta_env();
import * as THREE3 from "three";
var rnd = (seed) => () => {
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var TAU = Math.PI * 2;
var willowGirth = (y, a) => {
  const t = a + y * 7, root = Math.exp(-Math.max(0, y) / 0.026), rib = Math.pow(Math.abs(Math.sin(t * 2.5)), 0.7);
  return (0.044 + 0.03 * Math.exp(-Math.max(0, y) / 0.1)) * (0.78 + 0.3 * rib) + root * (0.012 + 0.085 * Math.pow(Math.abs(Math.sin(a * 3.5 + 0.4 * Math.sin(a * 2))), 2.6)) - Math.max(0, y - 0.3) * 0.2;
};
function willowLimbs() {
  const r = rnd(1204);
  return Array.from({ length: 12 }, (_, i) => {
    const upper = i >= 7, k = upper ? i - 7 : i, a = k / (upper ? 5 : 7) * TAU + (upper ? 0.45 : 0.1) + (r() - 0.5) * 0.3;
    const far = upper ? 0.15 + r() * 0.09 : 0.32 + r() * 0.09, top = upper ? 0.8 + r() * 0.15 : 0.56 + r() * 0.12, y0 = upper ? 0.36 : 0.28 + r() * 0.05, turn = (r() - 0.5) * 0.9, w1 = r() * 6, w2 = r() * 6;
    const at = (t) => {
      const d = 0.02 + far * Math.pow(t, upper ? 0.85 : 0.95), b = a + turn * t * t + Math.sin(t * 7 + w1) * 0.07 * t, y = y0 + (top - y0) * Math.sin(Math.min(1, t * 1.18) * 1.5708) - 0.075 * Math.pow(Math.max(0, t - 0.7) / 0.3, 1.6) + Math.sin(t * 9 + w2) * 8e-3 * t;
      return [Math.cos(b) * d, y, Math.sin(b) * d];
    };
    return { a, at, far, top, upper, r0: upper ? 0.021 : 0.028 };
  });
}
function strandMap() {
  const c = document.createElement("canvas"), W = 256, H = 1024, r = rnd(31);
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const rods = [72, 184].map((x) => ({ x, p: r() * 6 })), X = (q, y) => q.x + Math.sin(y / H * TAU + q.p) * 14;
  for (const q of rods) {
    g.strokeStyle = "#a39a78";
    g.lineWidth = 5;
    g.beginPath();
    for (let y = -10; y <= H + 10; y += 16) g.lineTo(X(q, y), y);
    g.stroke();
  }
  const all = [];
  for (const q of rods) for (let y = 0; y < H; y += 32) {
    const s = Math.round(y / 32) % 2 ? 1 : -1;
    all.push({ x: X(q, y), y: y + r() * 14, a: s * (0.42 + r() * 0.5), l: 74 + r() * 34, v: 118 + r() * 137 });
  }
  all.sort((a, b) => a.v - b.v);
  for (const q of all) for (const dy of [-H, 0, H]) {
    g.save();
    g.translate(q.x, q.y + dy);
    g.rotate(-q.a);
    const v2 = Math.round(q.v);
    g.fillStyle = `rgb(${Math.round(v2 * 0.97)},${v2},${Math.round(v2 * 0.94)})`;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(15, q.l * 0.36, 0, q.l);
    g.quadraticCurveTo(-15, q.l * 0.36, 0, 0);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(0, 3);
    g.lineTo(0, q.l * 0.85);
    g.stroke();
    g.restore();
  }
  const t = new THREE3.CanvasTexture(c);
  t.colorSpace = THREE3.SRGBColorSpace;
  t.wrapT = THREE3.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function barkMap() {
  const c = document.createElement("canvas"), S = 512, r = rnd(9);
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#cfcdc6";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const x = r() * S, y = r() * S, l = 30 + r() * 90, v2 = r() < 0.5 ? 95 + r() * 60 : 205 + r() * 50, dx = (r() - 0.5) * 26, w = 1 + r() * 4;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.strokeStyle = `rgba(${v2 | 0},${v2 | 0},${v2 * 0.97 | 0},.6)`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + dx, y + oy + l / 2, x + ox, y + oy + l);
      g.stroke();
    }
  }
  const t = new THREE3.CanvasTexture(c);
  t.colorSpace = THREE3.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE3.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
var Mesh32 = class {
  p = [];
  n = [];
  uv = [];
  c = [];
  s = [];
  quad(P, N, U, C2, S = null) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...P[i]);
      this.n.push(...N[i]);
      this.uv.push(...U[i]);
      this.c.push(C2[i * 3], C2[i * 3 + 1], C2[i * 3 + 2]);
      if (S) this.s.push(S[i]);
    }
  }
  done() {
    const g = new THREE3.BufferGeometry();
    g.setAttribute("position", new THREE3.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE3.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE3.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE3.Float32BufferAttribute(this.c, 3));
    if (this.s.length) g.setAttribute("aSway", new THREE3.Float32BufferAttribute(this.s, 1));
    return g;
  }
};
function willow(scene, spots, wind, mobile, disposable) {
  const r = rnd(77), wood = new Mesh32(), leaf = new Mesh32(), limbs = willowLimbs(), mix4 = (a, b, t) => a + (b - a) * t;
  const N = mobile ? 28 : 56, ys = [-0.02, 0, 8e-3, 0.018, 0.032, 0.05, 0.075, 0.105, 0.14, 0.18, 0.22, 0.26, 0.3, 0.34, 0.38];
  const R = willowGirth;
  const P = (y, a) => {
    const q = R(y, a);
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  };
  const nrm = (y, a) => {
    const A = P(y, a - 0.05), B = P(y, a + 0.05), u = [B[0] - A[0], B[2] - A[2]], l = Math.hypot(u[0], u[1]) || 1;
    return [u[1] / l, 0.12, -u[0] / l];
  };
  const shade2 = (y, a) => (0.62 + 0.42 * Math.pow(Math.abs(Math.sin((a + y * 7) * 2.5)), 0.7)) * (0.8 + 0.2 * Math.min(1, Math.max(0, y) / 0.06));
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i < N; i++) {
    const a = i / N * TAU, b = (i + 1) / N * TAU, k = [shade2(ys[j], a), shade2(ys[j], b), shade2(ys[j + 1], b), shade2(ys[j + 1], a)], V0 = ys[j] * 9, V1 = ys[j + 1] * 9;
    wood.quad([P(ys[j], a), P(ys[j], b), P(ys[j + 1], b), P(ys[j + 1], a)], [nrm(ys[j], a), nrm(ys[j], b), nrm(ys[j + 1], b), nrm(ys[j + 1], a)], [[i / N * 4, V0], [(i + 1) / N * 4, V0], [(i + 1) / N * 4, V1], [i / N * 4, V1]], k.flatMap((v2) => [v2, v2 * 0.985, v2 * 0.95]));
  }
  const tube = (at, seg, r0, r1, n) => {
    let prev = null, pn = [], run = 0;
    const U = new THREE3.Vector3(0.3, 0.2, 1), D = new THREE3.Vector3(), W = new THREE3.Vector3();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, o = at(t), q = at(Math.min(1, t + 0.02)), w = at(Math.max(0, t - 0.02));
      D.set(q[0] - w[0], q[1] - w[1], q[2] - w[2]).normalize();
      U.addScaledVector(D, -U.dot(D)).normalize();
      W.crossVectors(D, U);
      const rr = mix4(r0, r1, Math.pow(t, 0.75)), ring = [], rn = [];
      for (let k = 0; k <= n; k++) {
        const g = k / n * TAU + t * 2.2, c = Math.cos(g), s = Math.sin(g), f = rr * (1 + 0.13 * Math.sin(g * 3));
        rn.push([U.x * c + W.x * s, U.y * c + W.y * s, U.z * c + W.z * s]);
        ring.push([o[0] + rn[k][0] * f, o[1] + rn[k][1] * f, o[2] + rn[k][2] * f]);
      }
      if (prev) for (let k = 0; k < n; k++) {
        const v2 = 0.74 + 0.22 * (k % 2);
        wood.quad([prev[k], prev[k + 1], ring[k + 1], ring[k]], [pn[k], pn[k + 1], rn[k + 1], rn[k]], [[k / n * 2, run], [(k + 1) / n * 2, run], [(k + 1) / n * 2, run + 0.4], [k / n * 2, run + 0.4]], [v2, v2, v2 * 0.95, v2, v2, v2 * 0.95, v2, v2, v2 * 0.95, v2, v2, v2 * 0.95]);
      }
      run += 0.4;
      prev = ring;
      pn = rn;
    }
  };
  const hem = (x, z, y) => {
    const d = Math.hypot(x, z), a = Math.atan2(z, x), wave = 0.03 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 11 + d * 20);
    return (d < 0.24 ? 0.34 : 0.2) + wave + (y > 0.72 ? 0.16 : 0);
  };
  const strand = (o, dir, heart, len, wide2, tone) => {
    const seg = Math.max(3, Math.round(len / (mobile ? 0.07 : 0.042))), reach = 0.028 + r() * 0.03, up = 0.012 + r() * 0.016, face = r() * Math.PI, wx = Math.cos(face), wz = Math.sin(face), curl = (r() - 0.5) * 0.02, ph = r();
    const N0 = (() => {
      const v2 = new THREE3.Vector3(o[0] - heart[0] * 0.75, 0.05 + (o[1] - heart[1]) * 0.6, o[2] - heart[2] * 0.75).normalize();
      v2.y += 0.35;
      v2.normalize();
      return [v2.x, v2.y, v2.z];
    })();
    let last = null;
    for (let i = 0; i <= seg; i++) {
      const s = len * i / seg, k = i / seg, h = reach * (1 - Math.exp(-s / 0.035)), y = o[1] + up * (1 - Math.exp(-s / 0.02)) * Math.exp(-s / 0.06) - s * (1 - Math.exp(-s / 0.03));
      const p = [o[0] + dir[0] * h + curl * Math.sin(k * 3), y, o[2] + dir[2] * h + curl * Math.cos(k * 3)], w = wide2 * (i ? 1 - 0.8 * k * k : 0.5);
      const e = Math.pow(k, 0.9), c = [tone * mix4(0.42, 1.12, e), tone * mix4(0.6, 1.16, e), tone * mix4(0.4, 1.1, e)], q = { p, w, v: ph + (len - s) / (wide2 * 5.4), s: s * (0.6 + k * 0.6), c };
      if (last) leaf.quad([[last.p[0] - wx * last.w, last.p[1], last.p[2] - wz * last.w], [last.p[0] + wx * last.w, last.p[1], last.p[2] + wz * last.w], [p[0] + wx * w, y, p[2] + wz * w], [p[0] - wx * w, y, p[2] - wz * w]], [N0, N0, N0, N0], [[0, last.v], [1, last.v], [1, q.v], [0, q.v]], [...last.c, ...last.c, ...c, ...c], [last.s, last.s, q.s, q.s]);
      last = q;
    }
  };
  const many = mobile ? 2 : 6, wide = mobile ? 0.014 : 72e-4;
  const hang = (o, dir, heart, lock) => {
    for (let i = 0; i < many; i++) {
      const p = [o[0] + (r() - 0.5) * 0.034, o[1] + (r() - 0.5) * 0.014, o[2] + (r() - 0.5) * 0.034], room = p[1] - hem(p[0], p[2], p[1]), d = Math.hypot(p[0], p[2]);
      if (room > 0.04) strand(p, dir, heart, Math.min(room, lock * (0.45 + r() * 0.8)), wide * (0.75 + r() * 0.6), mix4(0.62, 1, Math.min(1, d / 0.24)) * (0.86 + r() * 0.26));
    }
  };
  for (const L2 of limbs) {
    tube(L2.at, mobile ? 10 : 20, L2.r0, 45e-4, mobile ? 6 : 10);
    const heart = L2.at(0.75), subs = L2.upper ? 8 : 11;
    for (let i = 0; i < subs; i++) {
      const t = 0.34 + 0.66 * (i + 0.5) / subs, o = L2.at(t), q = L2.at(Math.min(1, t + 0.03)), w = L2.at(t - 0.03), yaw = Math.atan2(q[2] - w[2], q[0] - w[0]) + (i % 2 ? 1 : -1) * (0.55 + r() * 0.65), len = (L2.upper ? 0.13 : 0.17) * (1.1 - t * 0.35) * (0.8 + r() * 0.45), dir = [Math.cos(yaw), 0, Math.sin(yaw)], rise = 0.035 + r() * 0.045, bend = (r() - 0.5) * 0.6;
      const at = (s) => [o[0] + (dir[0] - dir[2] * bend * s) * len * s, o[1] + rise * Math.sin(s * 2.1) - 0.05 * s * s, o[2] + (dir[2] + dir[0] * bend * s) * len * s];
      tube(at, mobile ? 4 : 7, L2.r0 * (1 - t * 0.7) * 0.5, 14e-4, mobile ? 4 : 6);
      const lock = (L2.upper ? 0.14 : 0.2) + r() * 0.2, steps2 = mobile ? 5 : 8;
      for (let j = 1; j <= steps2; j++) {
        const q2 = at(j / steps2);
        hang(q2, dir, heart, lock * (0.7 + 0.3 * (j / steps2)));
        for (let b = 0; b < (mobile ? 1 : 4); b++) {
          const a = r() * TAU;
          strand([q2[0] + (r() - 0.5) * 0.03, q2[1] + r() * 0.022, q2[2] + (r() - 0.5) * 0.03], [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], heart, 0.05 + r() * 0.06, wide * 1.25, 0.95 + r() * 0.25);
        }
      }
    }
    for (let j = 0; j < (mobile ? 4 : 9); j++) {
      const t = 0.5 + 0.5 * j / (mobile ? 3 : 8), o = L2.at(t), a = r() * TAU;
      hang(o, [Math.cos(a), 0, Math.sin(a)], heart, 0.2 + r() * 0.12);
    }
  }
  for (let i = 0; i < (mobile ? 14 : 34); i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 0.09, o = [Math.cos(a) * d, 0.9 - d * d * 6 + r() * 0.03, Math.sin(a) * d];
    hang(o, [Math.cos(a), 0, Math.sin(a)], [0, 0.84, 0], 0.12 + r() * 0.12);
  }
  tube((t) => [Math.sin(t * 5) * 0.012 * t, 0.34 + 0.57 * t, Math.cos(t * 4) * 0.012 * t], 8, 0.024, 4e-3, 8);
  const bark = barkMap(), rods = strandMap(), wg = wood.done(), lg = leaf.done();
  const wm = new THREE3.MeshLambertMaterial({ map: bark, vertexColors: true, color: "#c9c4b8" }), lm = new THREE3.MeshLambertMaterial({ map: rods, vertexColors: true, color: "#cfdccb", alphaTest: 0.4, side: THREE3.DoubleSide });
  lm.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aSway;\nuniform float uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
      float sw = aSway * aSway * .22 + aSway * .02;
      transformed.x += sin(uWind * .9 + position.x * 9. + position.z * 5.) * sw;
      transformed.z += cos(uWind * .7 + position.z * 8. - position.x * 4.) * sw * .8;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      vec2 tx = vMapUv * vec2(256., 1024.); float lod = max(0., .5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx)))));
      diffuseColor.a *= 1. + lod * .14;
      if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .88, .84) * vColor.g, .35);`).replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.075, .115, .125);");
  };
  disposable.push(bark, rods, wg, lg, wm, lm);
  for (const q of spots) for (const [g, m] of [[wg, wm], [lg, lm]]) {
    const o = new THREE3.Mesh(g, m);
    o.position.set(q.x, q.y, q.z);
    o.scale.setScalar(q.h);
    o.castShadow = true;
    o.receiveShadow = m === wm;
    scene.add(o);
  }
}
var random3 = (seed) => () => {
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
function atlas() {
  const c = document.createElement("canvas"), S = 512, r = random3(77);
  c.width = c.height = S * 2;
  const g = c.getContext("2d");
  const leaf = (x, y, a, l, w, v2) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = `rgb(${v2},${v2},${Math.round(v2 * 0.93)})`;
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -w, l, 0);
    g.quadraticCurveTo(0, w, -l, 0);
    g.fill();
    g.restore();
  };
  for (let i = 0; i < 420; i++) {
    const t2 = i / 420, a = r() * 6.283, d = Math.sqrt(r()) * 205 * (1 - 0.14 * Math.sin(a * 5 + 1)), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d;
    leaf(x, y, a + (r() - 0.5) * 2.2, 21 + r() * 15, 10 + r() * 8, Math.round(118 + t2 * 112 + (r() - 0.5) * 38 - (y - 256) * 0.09));
  }
  for (let b = 0; b < 9; b++) {
    const bx = S + 256 + (b - 4) * 8, top = 40 + r() * 20, len = 400 - Math.abs(b - 4) * 34, lean = (b - 4) * 0.13;
    for (let i = 0; i < 46; i++) {
      const t2 = i / 46, x = bx + Math.sin(lean) * t2 * len, y = top + t2 * len * Math.cos(lean);
      for (const s of [-1, 1]) leaf(x + s * 14, y + 8, 1.57 - s * (0.62 + r() * 0.3), 25 - t2 * 8, 5.5, Math.round(112 + t2 * 96 + r() * 34));
    }
  }
  for (let i = 0; i < 95; i++) {
    const x = 60 + r() * 392, h = 180 + r() * 250, dx = (r() - 0.5) * 120, v2 = Math.round(130 + r() * 110);
    g.fillStyle = `rgb(${v2},${v2},${Math.round(v2 * 0.8)})`;
    g.beginPath();
    g.moveTo(x - 7, S * 2);
    g.quadraticCurveTo(x, S * 2 - h * 0.6, x + dx, S * 2 - h);
    g.quadraticCurveTo(x + 7, S * 2 - h * 0.55, x + 7, S * 2);
    g.fill();
  }
  g.fillStyle = "#fff";
  g.fillRect(S + 16, S + 16, S - 32, S - 32);
  const X0 = S * 2 * 0.86, X1 = S * 2 * 0.985, Y0 = S * 2 * 0.72, Y1 = S * 2 * 0.98;
  g.save();
  g.beginPath();
  g.rect(X0, Y0, X1 - X0, Y1 - Y0);
  g.clip();
  g.fillStyle = "#b4b4b4";
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  for (let i = 0; i < 520; i++) {
    const x = X0 + r() * (X1 - X0), y = Y0 - 20 + r() * (Y1 - Y0 + 40), l = 14 + r() * 46, v2 = r() < 0.5 ? Math.round(60 + r() * 60) : Math.round(190 + r() * 65);
    g.strokeStyle = `rgba(${v2},${v2},${v2},.75)`;
    g.lineWidth = 1 + r() * 3.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (r() - 0.5) * 12, y + l / 2, x + (r() - 0.5) * 6, y + l);
    g.stroke();
  }
  g.restore();
  const t = new THREE4.CanvasTexture(c);
  t.colorSpace = THREE4.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
var Leaves = class {
  p = [];
  n = [];
  uv = [];
  c = [];
  quad(a, b, c, d, normal, cell, col) {
    const [u, v2] = cell, flat = cell === BARK ? [[0.87, 0.03], [0.975, 0.03], [0.975, 0.27], [0.87, 0.27]] : u > 0.6 ? [[u, v2], [u, v2], [u, v2], [u, v2]] : null, U = flat ?? [[u + 0.01, v2 + 0.01], [u + 0.49, v2 + 0.01], [u + 0.49, v2 + 0.49], [u + 0.01, v2 + 0.49]], P = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...P[i]);
      this.n.push(...normal[i]);
      this.uv.push(...U[i]);
      this.c.push(...col[i]);
    }
  }
  trunk(r0, r1, h, col, n = 5, x = 0, z = 0, dx = 0, dz = 0, from = 0) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, b = (i + 1) / n * 6.283, A = [Math.cos(a), 0.1, Math.sin(a)], B = [Math.cos(b), 0.1, Math.sin(b)];
      const P = (q, r, y, k) => [x + dx * k + q[0] * r, from + y, z + dz * k + q[2] * r];
      this.quad(P(A, r0, 0, 0), P(B, r0, 0, 0), P(B, r1, h, 1), P(A, r1, h, 1), [A, B, B, A], BARK, [col, col, col, col]);
    }
  }
  card(at, size, out, heart, roll, cell, low, high, y0, y1) {
    const N = new THREE4.Vector3(...out).normalize(), U = new THREE4.Vector3(0, 1, 0).cross(N);
    if (U.lengthSq() < 0.01) U.set(1, 0, 0);
    U.normalize();
    const W = N.clone().cross(U), cs = Math.cos(roll) * size / 2, sn = Math.sin(roll) * size / 2;
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE4.Vector3(...at).addScaledVector(U, a * cs - b * sn).addScaledVector(W, a * sn + b * cs));
    const nn = c.map((q) => {
      const v2 = q.clone().sub(new THREE4.Vector3(...heart)).normalize();
      v2.y += 0.25;
      v2.normalize();
      return [v2.x, v2.y, v2.z];
    });
    const col = c.map((q) => {
      const t = Math.max(0, Math.min(1, (q.y - y0) / (y1 - y0)));
      return low.map((v2, i) => v2 + (high[i] - v2) * t);
    });
    this.quad(...c.map((q) => [q.x, q.y, q.z]), nn, cell, col);
  }
  geometry() {
    const g = new THREE4.BufferGeometry();
    g.setAttribute("position", new THREE4.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE4.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE4.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE4.Float32BufferAttribute(this.c, 3));
    return g;
  }
};
var BARK = [0.9, 0.12];
var LEAF = [0, 0.5];
var FIR = [0.5, 0.5];
var GRASS = [0, 0];
var LOW = [0.42, 0.55, 0.5];
var HIGH = [1.42, 1.3, 0.8];
function crown(blobs, cards, size, trunk, r) {
  const L2 = new Leaves(), y0 = Math.min(...blobs.map((b) => b[1] - b[4])), y1 = Math.max(...blobs.map((b) => b[1] + b[4]));
  const bark = [0.98, 0.92, 0.82], w = trunk[0], bend = (r() - 0.5) * w * 1.2, sides2 = cards > 30 ? 8 : 5;
  L2.trunk(w * 1.5, w * 0.86, 0.07, bark.map((v2) => v2 * 0.8), sides2);
  L2.trunk(w * 0.86, w * 0.62, trunk[1] * 0.55 - 0.07, bark, sides2, 0, 0, bend, bend * 0.6, 0.07);
  L2.trunk(w * 0.62, w * 0.36, trunk[1] * 0.45, bark, sides2, bend, bend * 0.6, -bend, -bend * 0.6, trunk[1] * 0.55);
  L2.trunk(w * 0.4, w * 0.16, trunk[1] * 0.42, bark, 5, bend * 0.8, bend * 0.5, 0.13, 0.05, trunk[1] * 0.46);
  L2.trunk(w * 0.36, w * 0.14, trunk[1] * 0.4, bark, 5, bend * 0.8, bend * 0.5, -0.11, 0.08, trunk[1] * 0.52);
  const all = blobs.reduce((s, b) => s + b[3] * b[3], 0);
  for (const [x, y, z, w2, h] of blobs) {
    const n = Math.max(3, Math.round(cards * w2 * w2 / all));
    for (let i = 0; i < n; i++) {
      const k = 1 - 2 * (i + 0.5) / n, u = Math.max(-0.72, k), q = Math.sqrt(1 - u * u), a = i * 2.39996 + r() * 0.5, o = [Math.cos(a) * q, u, Math.sin(a) * q];
      const f = 0.74 + r() * 0.2;
      const tilt = [o[0] + (r() - 0.5) * 0.9, o[1] * 0.7 + 0.25 + (r() - 0.5) * 0.7, o[2] + (r() - 0.5) * 0.9];
      L2.card([x + o[0] * w2 * f, y + o[1] * h * f, z + o[2] * w2 * f], size * (0.82 + r() * 0.42), tilt, [0, (y0 + y1) / 2 - 0.08, 0], r() * 6.28, LEAF, LOW, HIGH, y0, y1);
    }
  }
  return L2.geometry();
}
function fir(tiers, per, wide, r) {
  const L2 = new Leaves(), dark = [0.36, 0.48, 0.5], low = [0.5, 0.66, 0.66], high = [1.12, 1.24, 1.02];
  L2.trunk(0.045, 0.02, 0.22, [0.9, 0.82, 0.74], 7);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, A = [Math.cos(a), 0.4, Math.sin(a)], B = [Math.cos(b), 0.4, Math.sin(b)], q = wide * 0.62;
    L2.quad([A[0] * q, 0.14, A[2] * q], [B[0] * q, 0.14, B[2] * q], [0, 0.93, 0], [0, 0.93, 0], [A, B, B, A], [0.62, 0.12], [dark, dark, dark, dark]);
  }
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), y = 0.24 + f * 0.7, R = wide * (1 - f) ** 0.86 + 0.045, n = Math.max(4, Math.round(per * (1 - f * 0.45)));
    for (let i = 0; i < n; i++) {
      const a = (i + t % 2 * 0.5 + (r() - 0.5) * 0.35) / n * 6.283, c = Math.cos(a), s = Math.sin(a), w = Math.max(0.05, R * 3.6 / n + 0.03), drop = 0.13 + R * 0.42, k = 0.9 + r() * 0.22;
      const P = (d, side, h) => [c * d - s * side, y + h, s * d + c * side], N = [c * 0.75, 0.75, s * 0.75], tone = (q, m2) => q.map((v2) => v2 * m2), m = 0.72 + f * 0.36 + (r() - 0.5) * 0.12;
      L2.quad(P(R * k, w, -drop), P(R * k, -w, -drop), P(0.01, -w * 0.5, 0.055), P(0.01, w * 0.5, 0.055), [N, N, N, N], FIR, [tone(high, m), tone(high, m), tone(low, m), tone(low, m)]);
    }
  }
  return L2.geometry();
}
function greenery({ scene, giants = [], trees, far = [], greens, mobile, seed, disposable, tufts, bushes, reeds = [], grass }) {
  const r = random3(seed), map = atlas(), wind = { value: 0 };
  const material = (sway, cut) => {
    const m = new THREE4.MeshLambertMaterial({ map, vertexColors: true, alphaTest: cut, side: THREE4.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = wind;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWind;").replace("#include <color_vertex>", "#include <color_vertex>\nif (uv.x > 0.85 && uv.y < 0.3) vColor.xyz = color.xyz * vec3(0.62, 0.5, 0.39);").replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * .11 + instanceMatrix[3].z * .07;
          float bend = position.y * position.y * ${sway.toFixed(3)};
          transformed.x += (sin(uWind * 1.1 + ph) + .45 * sin(uWind * 2.7 + ph * 3. + position.z * 9.)) * bend;
          transformed.z += cos(uWind * .9 + ph) * bend * .7;
          #endif`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;").replace("#include <opaque_fragment>", `outgoingLight += diffuseColor.rgb * diffuseColor.rgb * .16;
#include <opaque_fragment>`);
    };
    disposable.push(m);
    return m;
  };
  const wood = material(0.018, 0.42);
  const M2 = new THREE4.Matrix4(), Q = new THREE4.Quaternion(), UP = new THREE4.Vector3(0, 1, 0), pos = new THREE4.Vector3(), size = new THREE4.Vector3(), col = new THREE4.Color(), tmp = new THREE4.Color();
  const place = (geo, mat, list, put, shadow) => {
    disposable.push(geo);
    if (!list.length) return;
    const m = new THREE4.InstancedMesh(geo, mat, list.length);
    list.forEach((q, i) => {
      put(q);
      m.setMatrixAt(i, M2.compose(pos, Q, size));
      m.setColorAt(i, col);
    });
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
  };
  const n = mobile ? 0.42 : 1;
  const shapes = [
    crown([[0, 0.66, 0, 0.3, 0.27], [0.2, 0.52, 0.06, 0.22, 0.18], [-0.17, 0.5, 0.12, 0.21, 0.17], [-0.02, 0.5, -0.2, 0.2, 0.17]], Math.round(46 * n), 0.34 / Math.sqrt(n), [0.055, 0.5], r),
    crown([[0.02, 0.72, 0, 0.24, 0.22], [0.22, 0.6, 0, 0.2, 0.15], [-0.2, 0.62, -0.06, 0.2, 0.15], [0, 0.56, 0.22, 0.2, 0.15], [0.03, 0.55, -0.22, 0.19, 0.14]], Math.round(50 * n), 0.3 / Math.sqrt(n), [0.045, 0.55], r),
    crown([[0, 0.42, 0, 0.16, 0.2], [0.01, 0.66, 0, 0.15, 0.2], [0, 0.85, 0, 0.1, 0.14]], Math.round(34 * n), 0.25 / Math.sqrt(n), [0.035, 0.4], r)
  ];
  const firs = [fir(mobile ? 4 : 7, mobile ? 5 : 8, 0.27, r), fir(mobile ? 5 : 8, mobile ? 5 : 7, 0.21, r)];
  const autumn = ["#c98a2e", "#b9632c", "#d0a53a"];
  const parts = [[], [], [], [], []];
  for (const q of trees) parts[q.t ? r() < 0.6 ? 3 : 4 : r() < 0.5 ? 0 : r() < 0.72 ? 1 : 2].push(q);
  parts.forEach((list, k) => place(k < 3 ? shapes[k] : firs[k - 3], wood, list, (q) => {
    const w = q.h * (0.85 + r() * 0.35) * (k < 3 ? 1.12 : 1);
    pos.set(q.x, q.y - 0.12, q.z);
    Q.setFromAxisAngle(UP, r() * 6.283);
    size.set(w, q.h * (k === 2 ? 1.25 : k > 2 ? 1.18 : 1), w);
    col.set(greens[Math.floor(r() * greens.length)]);
    if (k > 2) col.lerp(tmp.set("#3d6e6a"), 0.45 + r() * 0.2);
    else col.lerp(tmp.set(r() < 0.5 ? "#b3b05a" : "#6b9456"), 0.2 + r() * 0.45);
    if (k < 3 && r() < 0.05) col.lerp(tmp.set(autumn[Math.floor(r() * 3)]), 0.8);
    col.multiplyScalar(1.12 + r() * 0.3);
  }, true));
  if (far.length) {
    const leafy = new Leaves(), pine2 = new Leaves();
    leafy.trunk(0.05, 0.03, 0.5, [0.9, 0.84, 0.74], 3);
    for (let i = 0; i < 9; i++) {
      const u = 0.95 - i * 0.19, q = Math.sqrt(Math.max(0, 1 - u * u)), a = i * 2.4, o = [Math.cos(a) * q, u, Math.sin(a) * q];
      leafy.card([o[0] * 0.24, 0.6 + o[1] * 0.22, o[2] * 0.24], 0.56, [o[0], o[1] * 0.7 + 0.3, o[2]], [0, 0.5, 0], i * 1.3, LEAF, LOW, HIGH, 0.3, 0.95);
    }
    for (let t = 0; t < 4; t++) for (let i = 0; i < 4; i++) {
      const f = t / 3, y = 0.3 + f * 0.62, R = 0.27 * (1 - f) ** 0.85 + 0.05, a = (i + t % 2 * 0.5) / 4 * 6.283, c = Math.cos(a), s = Math.sin(a), w = R * 0.95, P = (d, side, h) => [c * d - s * side, y + h, s * d + c * side], N = [c * 0.75, 0.75, s * 0.75], m = 0.72 + f * 0.36;
      const hi = [1.12, 1.24, 1.02].map((v2) => v2 * m), lo = [0.5, 0.66, 0.66].map((v2) => v2 * m);
      pine2.quad(P(R, w, -0.13 - R * 0.42), P(R, -w, -0.13 - R * 0.42), P(0.01, -w * 0.5, 0.06), P(0.01, w * 0.5, 0.06), [N, N, N, N], FIR, [hi, hi, lo, lo]);
    }
    const still = material(0, 0.42);
    const grove = (firs2) => {
      const L2 = new Leaves(), hi = [1.12, 1.24, 1.02], lo = [0.5, 0.66, 0.66];
      for (let i = 0; i < 7; i++) {
        const a = i * 1.047 + r() * 0.4, d = i === 6 ? 0 : 0.34 + r() * 0.1, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.78 + r() * 0.3, w = 0.25 * k;
        if (firs2) for (let q = 0; q < 3; q++) for (let j = 0; j < 4; j++) {
          const b = (j + q * 0.5) / 4 * 6.283, c = Math.cos(b), s = Math.sin(b), R = w * (0.85 - q * 0.26), y = k * (0.42 + q * 0.27), N = [c * 0.75, 0.75, s * 0.75], P = (d2, side, h) => [x + c * d2 - s * side, y + h, z + s * d2 + c * side];
          L2.quad(P(R, R, -0.3 * k), P(R, -R, -0.3 * k), P(0, -R * 0.45, 0.05), P(0, R * 0.45, 0.05), [N, N, N, N], FIR, [hi, hi, lo, lo]);
        }
        else for (let j = 0; j < 6; j++) {
          const b = j * 1.257, o = j === 5 ? [0, 1, 0] : [Math.cos(b) * 0.8, 0.45, Math.sin(b) * 0.8];
          L2.card([x + o[0] * w * 0.6, k * (0.5 + o[1] * 0.32), z + o[2] * w * 0.6], w * 2.1, o, [x, k * 0.4, z], b, LEAF, LOW, HIGH, 0.15, 1);
        }
      }
      return L2.geometry();
    };
    const groves = far.filter((q) => q.wide);
    if (groves.length) for (const t of [0, 1]) place(grove(t > 0), material(0, 0.36), groves.filter((q) => q.t === t), (q) => {
      pos.set(q.x, q.y - 0.9, q.z);
      Q.setFromAxisAngle(UP, r() * 6.283);
      size.set(q.wide, q.h * (t ? 1.35 : 1.1), q.wide);
      col.set(greens[Math.floor(r() * greens.length)]);
      if (t) col.lerp(tmp.set("#3d6e6a"), 0.45 + r() * 0.2);
      else col.lerp(tmp.set(r() < 0.4 ? "#a5a855" : "#5f8a50"), 0.2 + r() * 0.45);
      col.multiplyScalar(0.98 + r() * 0.26);
    }, false);
    for (const t of [0, 1]) place((t ? pine2 : leafy).geometry(), still, far.filter((q) => q.t === t && !q.wide), (q) => {
      const w = q.h * (t ? 1.05 : 1.2) * (0.85 + r() * 0.35);
      pos.set(q.x, q.y - 0.15, q.z);
      Q.setFromAxisAngle(UP, r() * 6.283);
      size.set(w, q.h * (t ? 1.18 : 1), w);
      col.set(greens[Math.floor(r() * greens.length)]);
      if (t) col.lerp(tmp.set("#3d6e6a"), 0.45 + r() * 0.2);
      else col.lerp(tmp.set(r() < 0.5 ? "#b3b05a" : "#6b9456"), 0.2 + r() * 0.45);
      col.multiplyScalar(1.05 + r() * 0.3);
    }, false);
  }
  place(crown([[0, 0.45, 0, 0.5, 0.42], [0.35, 0.3, 0.1, 0.35, 0.3], [-0.3, 0.32, -0.12, 0.36, 0.3]], Math.round(20 * n), 0.58 / Math.sqrt(n), [0.02, 0.1], r), wood, bushes, (q) => {
    pos.set(q.x, q.y - 0.1, q.z);
    Q.setFromAxisAngle(UP, r() * 6.283);
    size.set(q.s * 1.25, q.s, q.s * 1.25);
    col.set(greens[Math.floor(r() * greens.length)]).lerp(tmp.set("#8fae4c"), r() * 0.5).multiplyScalar(1.2);
  }, !mobile);
  if (giants.length) willow(scene, giants, wind, mobile, disposable);
  if (tufts.length) {
    const G2 = new Leaves();
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * 3.1416, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, N = [0, 1, 0], lo = [0.86, 0.9, 0.86], hi = [1.18, 1.14, 0.95];
      G2.quad([-c, 0, -s], [c, 0, s], [c, 0.85, s], [-c, 0.85, -s], [N, N, N, N], GRASS, [lo, lo, hi, hi]);
    }
    place(G2.geometry(), material(0.16, 0.36), tufts, (q) => {
      const w = 0.7 + r() * 0.9;
      pos.set(q.x, q.y - 0.06, q.z);
      Q.setFromAxisAngle(UP, r() * 3.1416);
      size.set(w, 0.45 + r() * 0.65, w);
      col.set(grass).lerp(tmp.set(r() < 0.35 ? "#c2b064" : "#94a855"), 0.25 + r() * 0.5).multiplyScalar(1.45);
    }, false);
  }
  const blades = (sheets, wide, lo, hi) => {
    const G2 = new Leaves();
    for (let i = 0; i < sheets; i++) {
      const a = i / sheets * 3.1416, c = Math.cos(a) * wide, s = Math.sin(a) * wide, N = [0, 1, 0];
      G2.quad([-c, 0, -s], [c, 0, s], [c, 0.9, s], [-c, 0.9, -s], [N, N, N, N], GRASS, [lo, lo, hi, hi]);
    }
    return G2;
  };
  if (reeds.length) {
    const G2 = blades(3, 0.3, [0.6, 0.72, 0.6], [1.2, 1.12, 0.85]);
    for (const [x, z, h] of [[0.1, 0.06, 0.84], [-0.13, 0.03, 0.95], [0.02, -0.14, 0.76]]) {
      G2.trunk(7e-3, 7e-3, h - 0.14, [1.4, 1.7, 1], 3, x, z);
      const from = G2.p.length;
      G2.trunk(0.024, 0.02, 0.16, [0.95, 0.6, 0.42], 5, x, z);
      for (let i = from + 1; i < G2.p.length; i += 3) G2.p[i] += h - 0.16;
    }
    place(G2.geometry(), material(0.05, 0.36), reeds, (q) => {
      const w = 1.5 + r() * 0.9;
      pos.set(q.x, q.y - 0.1, q.z);
      Q.setFromAxisAngle(UP, r() * 3.1416);
      size.set(w, 1.3 + r() * 1.1, w);
      col.set("#86984a").lerp(tmp.set(r() < 0.3 ? "#b8a45c" : "#6d8c48"), r() * 0.7).multiplyScalar(1.15);
    }, false);
  }
  disposable.push(map);
  return { tick: (t) => {
    wind.value = t;
  }, wind };
}
init_define_import_meta_env();
import * as THREE6 from "three";
init_define_import_meta_env();
function monumentKind(name, buildings) {
  const n = name.toLowerCase();
  if (/тёмная башня/.test(n)) return "darktower";
  if (/маяк(?! *совет)|маячн/.test(n)) return "lighthouse";
  if (/амфитеатр/.test(n)) return "arena";
  if (/белая цитадель/.test(n)) return "whitecitadel";
  if (/дворец|палаццо|летний двор/.test(n)) return "palace";
  if (/собор|великий храм/.test(n)) return buildings > 100 ? "cathedral" : null;
  if (/мануфактур|цеха|литейн|оружейн|солеварн|пивоварн/.test(n)) return "factory";
  if (/кастра|казармы|ставка|комендатур|управа|орден/.test(n)) return "fort";
  if (/замок|цитадел|гнездо/.test(n)) return buildings > 150 ? "castle" : null;
  if (/биржа|банк|вексельн|монетн|меняльн|таможн/.test(n)) return "bank";
  if (/академ|библиотек|университет|школа|редакц|типограф/.test(n)) return buildings > 40 ? "academy" : null;
  if (/верф/.test(n)) return "shipyard";
  if (/склад|пакгауз|амбар/.test(n)) return "warehouse";
  if (/колокольн|звонниц|вышка/.test(n)) return "belltower";
  if (/совет|палата|^зал |министерств|адмиралтейств|дом капитанов|сообщества|ратуш|губернатор|подест|старейшин/.test(n)) return buildings > 40 ? "hall" : null;
  return null;
}
var MON_SIZE = {
  longhouse: [26, 13],
  adit: [13, 10],
  pillar: [12, 12],
  brinewell: [9, 9],
  tarworks: [16, 11],
  palace: [66, 42],
  whitecitadel: [150, 150],
  cathedral: [52, 28],
  arena: [70, 56],
  hall: [40, 24],
  bank: [26, 18],
  academy: [38, 30],
  fort: [50, 40],
  castle: [58, 48],
  warehouse: [30, 13],
  shipyard: [34, 16],
  factory: [32, 15],
  lighthouse: [11, 11],
  belltower: [9, 9],
  darktower: [18, 18]
};
function buildMonument(kind, P, x, z, rot, L2, W, base, st, out) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const X = (u, v2) => x + u * c - v2 * s;
  const Z = (u, v2) => z + u * s + v2 * c;
  const box2 = (u, v2, y, su, sy, sv, col) => P.solid.box(X(u, v2), base + y, Z(u, v2), su, sy, sv, col, rot);
  const glow = (u, v2, y, su, sy, sv) => P.glow.box(X(u, v2), base + y, Z(u, v2), su, sy, sv, "#ffffff", rot);
  const cyl = (u, v2, y, r, h, n, col, r2 = r, cap = true) => P.solid.cyl(X(u, v2), base + y, Z(u, v2), r, h, n, col, r2, cap);
  const gable = (u, v2, y, su, sv, rise, col, alongV = false) => {
    const hu = su / 2, hv = sv / 2;
    const V = (a, b, h) => [X(u + a, v2 + b), base + y + h, Z(u + a, v2 + b)];
    const t = (A, B, D, E, len, wid) => {
      P.roof.tri(A, B, D, col, 1, [0, 0, len, 0, len, wid]);
      P.roof.tri(A, D, E, col, 1, [0, 0, len, wid, 0, wid]);
    };
    const lu = su / 2.4, lv = Math.hypot(hv, rise) / 2.4, lv2 = Math.hypot(hu, rise) / 2.4, lu2 = sv / 2.4;
    if (!alongV) {
      t(V(-hu, -hv, 0), V(hu, -hv, 0), V(hu, 0, rise), V(-hu, 0, rise), lu, lv);
      t(V(-hu, hv, 0), V(hu, hv, 0), V(hu, 0, rise), V(-hu, 0, rise), lu, lv);
      P.solid.tri(V(-hu, -hv, 0), V(-hu, hv, 0), V(-hu, 0, rise), st.wall);
      P.solid.tri(V(hu, -hv, 0), V(hu, hv, 0), V(hu, 0, rise), st.wall);
    } else {
      t(V(-hu, -hv, 0), V(-hu, hv, 0), V(0, hv, rise), V(0, -hv, rise), lu2, lv2);
      t(V(hu, -hv, 0), V(hu, hv, 0), V(0, hv, rise), V(0, -hv, rise), lu2, lv2);
      P.solid.tri(V(-hu, -hv, 0), V(hu, -hv, 0), V(0, -hv, rise), st.wall);
      P.solid.tri(V(-hu, hv, 0), V(hu, hv, 0), V(0, hv, rise), st.wall);
    }
  };
  const merlons = (u, v2, y, su, sv, col) => {
    const nu = Math.max(2, Math.round(su / 2.2)), nv = Math.max(2, Math.round(sv / 2.2));
    for (let i = 0; i <= nu; i += 1) for (const sd of [-1, 1]) if (i % 2 === 0) box2(u - su / 2 + su * i / nu, v2 + sd * sv / 2, y, su / nu, 1.1, 0.5, col);
    for (let i = 0; i <= nv; i += 1) for (const sd of [-1, 1]) if (i % 2 === 0) box2(u + sd * su / 2, v2 - sv / 2 + sv * i / nv, y, 0.5, 1.1, sv / nv, col);
  };
  const roundTower = (u, v2, y, r, h, col, spire) => {
    cyl(u, v2, y - 2, r, h + 2, 12, col);
    if (spire) cyl(u, v2, y + h, r * 1.18, r * 2.6, 12, spire, 0, false);
    else for (let m = 0; m < 10; m++) {
      const a = m / 10 * 6.283;
      P.solid.box(X(u, v2) + Math.cos(a) * r, base + y + h, Z(u, v2) + Math.sin(a) * r, 0.9, 1, 0.45, col, a + 1.57);
    }
  };
  const dome = (u, v2, y, r, col) => {
    const steps2 = 5;
    for (let i = 0; i < steps2; i++) {
      const a0 = i / steps2 * 1.57, a1 = (i + 1) / steps2 * 1.57;
      cyl(u, v2, y + Math.sin(a0) * r, Math.cos(a0) * r, (Math.sin(a1) - Math.sin(a0)) * r, 14, col, Math.max(0.01, Math.cos(a1) * r), false);
    }
    box2(u, v2, y + r, 0.5, 2.2, 0.5, "#d8c070");
  };
  const portico = (u, frontV, width, h, depth) => {
    const n = Math.max(4, Math.round(width / 3));
    box2(u, frontV + depth / 2, -0.4, width + 1.6, 1.1, depth + 2.2, st.stone);
    for (let i = 0; i < n; i++) {
      const cu = u - width / 2 + width * (i + 0.5) / n;
      cyl(cu, frontV + depth, 0.7, 0.55, h - 1.4, 8, st.pillar);
    }
    box2(u, frontV + depth / 2, h - 0.7, width + 0.6, 1.1, depth + 0.6, st.pillar);
    gable(u, frontV + depth / 2, h + 0.4, width + 0.6, depth + 0.6, Math.min(3, width * 0.13), st.roof);
    glow(u, frontV + 0.08, 0.7, 2.2, 3.4, 0.14);
  };
  const windows = (u, v2, y, su, h, count, normalV = true) => {
    for (let i = 0; i < count; i++) {
      const t = -su / 2 + su * (i + 0.5) / count;
      if (normalV) glow(u + t, v2, y, 0.95, h, 0.12);
      else glow(u, v2 + t, y, 0.12, h, 0.95);
    }
  };
  const flag = (u, v2, y, h = 5) => {
    box2(u, v2, y, 0.14, h, 0.14, "#2a2420");
    box2(u + 1, v2, y + h - 1.3, 2, 1.25, 0.05, st.banner);
  };
  const crate = (u, v2) => box2(u, v2, 0, 1.1, 0.9, 1.1, "#8a6a42");
  const L22 = L2 / 2, W2 = W / 2;
  switch (kind) {
    case "whitecitadel":
    case "palace": {
      const h = 13;
      box2(0, 0, -2, L2 * 0.46, h + 2, W * 0.62, st.wall);
      gable(0, 0, h, L2 * 0.46, W * 0.62, 5, st.roof);
      for (const sd of [-1, 1]) {
        box2(sd * L2 * 0.34, W * 0.06, -2, L2 * 0.24, h - 1, W * 0.86, st.wall);
        gable(sd * L2 * 0.34, W * 0.06, h - 3, L2 * 0.24, W * 0.86, 4.2, st.roof, true);
        roundTower(sd * L22 * 0.92, W2 * 0.86, 0, 3, h + 3, st.wall, st.dark);
        roundTower(sd * L22 * 0.92, -W2 * 0.72, 0, 3, h + 3, st.wall, st.dark);
        windows(sd * L2 * 0.34, W * 0.49, 2, L2 * 0.2, 2.2, 4);
        windows(sd * L2 * 0.34, W * 0.49, 6.6, L2 * 0.2, 2.2, 4);
      }
      portico(0, W * 0.31, L2 * 0.3, h - 2, 3.4);
      windows(0, W * 0.31, 8, L2 * 0.4, 2.4, 8);
      dome(0, -W * 0.05, h + 5, Math.min(L2, W) * 0.13, st.dark);
      flag(-L2 * 0.12, -W * 0.05, h + 5);
      flag(L2 * 0.12, -W * 0.05, h + 5);
      return base + h + 5 + Math.min(L2, W) * 0.13 + 2;
    }
    case "cathedral": {
      const h = Math.min(20, W * 0.72), nave = W * 0.48;
      box2(0, 0, -2, L2 * 0.86, h + 2, nave, st.wall);
      gable(0, 0, h, L2 * 0.86, nave, nave * 0.62, st.roof);
      box2(L2 * 0.12, 0, -2, nave * 0.9, h + 2, W, st.wall);
      gable(L2 * 0.12, 0, h, nave * 0.9, W, nave * 0.55, st.roof, true);
      cyl(L2 * 0.42, 0, -2, nave * 0.5, h + 1, 10, st.wall);
      cyl(L2 * 0.42, 0, h - 1, nave * 0.56, nave * 0.55, 10, st.roof, 0, false);
      const n = Math.max(3, Math.floor(L2 * 0.6 / 5));
      for (let i = 0; i < n; i++) {
        const u = -L2 * 0.3 + L2 * 0.52 * (i + 0.5) / n;
        for (const sd of [-1, 1]) {
          box2(u + 2.2, sd * nave / 2 + sd * 0.8, 0, 0.9, h * 0.8, 1.7, st.stone);
          glow(u, sd * nave / 2, 3, 1.3, h - 7, 0.14);
        }
      }
      const tw = nave * 0.46, th = h * 1.75, u0 = -L2 * 0.43;
      for (const sd of [-1, 1]) {
        box2(u0, sd * nave / 2.4, -2, tw, th + 2, tw, st.wall);
        cyl(u0, sd * nave / 2.4, th, tw * 0.72, tw * 2.5, 4, st.roof, 0, false);
        box2(u0, sd * nave / 2.4, th + tw * 2.5, 0.2, 2.2, 0.2, "#d8c070");
        glow(u0 - tw / 2, sd * nave / 2.4, th * 0.68, 0.14, 4, 1.3);
      }
      glow(-L2 * 0.43 - 0.1, 0, h * 0.58, 0.14, 4.2, 4.2);
      box2(-L2 * 0.43 - 0.2, 0, 0, 0.2, 5.2, 3.4, st.dark);
      return base + th + tw * 2.5 + 2;
    }
    case "arena": {
      const A = L22, B = W2, n = 28, oh = 15;
      const ring = (ra, rb, y0, y1, col, ra2 = ra, rb2 = rb) => {
        for (let i = 0; i < n; i++) {
          const a0 = i / n * 6.283, a1 = (i + 1) / n * 6.283;
          const p = (a, ea, eb, y) => [X(Math.cos(a) * ea, Math.sin(a) * eb), base + y, Z(Math.cos(a) * ea, Math.sin(a) * eb)];
          P.solid.quad(p(a0, ra, rb, y0), p(a1, ra, rb, y0), p(a1, ra2, rb2, y1), p(a0, ra2, rb2, y1), col);
        }
      };
      ring(A, B, -2, oh, st.wall);
      for (let t = 0; t < 2; t++)
        for (let i = 0; i < n; i++) {
          const a = (i + 0.5) / n * 6.283;
          const u = Math.cos(a) * (A + 0.05), v2 = Math.sin(a) * (B + 0.05);
          P.solid.box(X(u, v2), base + 1.2 + t * 6.8, Z(u, v2), 2.4, 4.8, 0.18, st.dark, rot + Math.atan2(B * Math.cos(a), -A * Math.sin(a)));
        }
      ring(A, B, oh, oh, st.stone, A * 0.86, B * 0.86);
      ring(A * 0.86, B * 0.86, oh, 2, st.pillar, A * 0.42, B * 0.42);
      ring(A * 0.42, B * 0.42, 2, 0.5, st.dark);
      ring(A * 0.42, B * 0.42, 0.5, 0.5, "#d9c48e", 0.01, 0.01);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.283;
        flag(Math.cos(a) * A * 0.96, Math.sin(a) * B * 0.96, oh, 3.5);
      }
      return base + oh + 3;
    }
    case "hall": {
      const h = 11;
      box2(0, 0, -2, L2, h + 2, W * 0.72, st.wall);
      gable(0, 0, h, L2, W * 0.72, 4, st.roof);
      portico(0, W * 0.36, L2 * 0.46, h - 1, 3);
      for (const f of [2.2, 6.6]) {
        windows(-L2 * 0.36, W * 0.36 + 0.05, f, L2 * 0.24, 2.2, 3);
        windows(L2 * 0.36, W * 0.36 + 0.05, f, L2 * 0.24, 2.2, 3);
        windows(0, -W * 0.36 - 0.05, f, L2 * 0.9, 2.2, 8);
      }
      if (L2 > 26) dome(0, -W * 0.08, h + 3.6, Math.min(W * 0.24, 6), st.dark);
      else {
        box2(0, -W * 0.08, h, 4, 8, 4, st.wall);
        P.glow.cyl(X(0, -W * 0.08 + 2.04), base + h + 5.6, Z(0, -W * 0.08 + 2.04), 1, 0.05, 10, "#ffffff");
        cyl(0, -W * 0.08, h + 8, 3, 3.4, 4, st.dark, 0, false);
      }
      flag(L2 * 0.42, 0, h + 2);
      return base + h + 12;
    }
    case "bank": {
      const h = 9.5;
      box2(0, 0, -2, L2, h + 2, W * 0.76, st.stone);
      box2(0, 0, h, L2 + 0.5, 0.8, W * 0.76 + 0.5, st.pillar);
      gable(0, 0, h + 0.8, L2, W * 0.76, 2.4, st.dark);
      portico(0, W * 0.38, L2 * 0.7, h, 2.6);
      windows(0, -W * 0.38 - 0.05, 3, L2 * 0.8, 3.2, 5);
      for (const sd of [-1, 1]) windows(sd * L2 / 2 + sd * 0.05, 0, 3, W * 0.6, 3.2, 3, false);
      return base + h + 4;
    }
    case "academy": {
      const h = 9;
      box2(0, -W * 0.34, -2, L2, h + 2, W * 0.32, st.wall);
      gable(0, -W * 0.34, h, L2, W * 0.32, 3.4, st.roof);
      for (const sd of [-1, 1]) {
        box2(sd * (L22 - W * 0.13), W * 0.14, -2, W * 0.26, h + 2, W * 0.64, st.wall);
        gable(sd * (L22 - W * 0.13), W * 0.14, h, W * 0.26, W * 0.64, 3.2, st.roof, true);
        windows(sd * (L22 - W * 0.26) - sd * 0.05, W * 0.14, 2.4, W * 0.5, 2.4, 4, false);
        windows(sd * (L22 - W * 0.26) - sd * 0.05, W * 0.14, 6.2, W * 0.5, 2, 4, false);
      }
      windows(0, -W * 0.18 + 0.05, 2.4, L2 * 0.46, 2.4, 6);
      windows(0, -W * 0.18 + 0.05, 6.2, L2 * 0.46, 2, 6);
      box2(0, -W * 0.34, h, 5, 9, 5, st.wall);
      cyl(0, -W * 0.34, h + 9, 3.6, 5.5, 4, st.roof, 0, false);
      cyl(0, W * 0.15, 0, 0.3, 2.2, 6, st.timber);
      cyl(0, W * 0.15, 2.2, 2.2, 3.4, 8, "#4f8038", 0.6);
      return base + h + 15;
    }
    case "fort": {
      const h = 6.5, col = st.stone;
      for (const sd of [-1, 1]) {
        box2(0, sd * W2, -2, L2, h + 2, 1.5, col);
        box2(sd * L22, 0, -2, 1.5, h + 2, W, col);
        merlons(0, sd * W2, h, L2, 0.1, col);
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) roundTower(a * L22, b * W2, 0, 2.6, h + 3, col);
      box2(0, W2 + 0.1, 0, 4.4, 4.4, 1.7, st.dark);
      const rows = Math.max(2, Math.floor(W / 10));
      for (let i = 0; i < rows; i++) {
        const v2 = -W2 + W * (i + 0.6) / (rows + 0.4);
        if (Math.abs(v2 - W2) < 8) continue;
        box2(-L2 * 0.14, v2, -1, L2 * 0.5, 4.2, 4.6, st.wall);
        gable(-L2 * 0.14, v2, 3.2, L2 * 0.5, 4.6, 1.8, st.roof);
      }
      box2(L2 * 0.32, -W * 0.18, -1, L2 * 0.2, 9, L2 * 0.2, col);
      merlons(L2 * 0.32, -W * 0.18, 8, L2 * 0.2, L2 * 0.2, col);
      flag(L2 * 0.32, -W * 0.18, 9, 6);
      return base + 16;
    }
    case "castle": {
      const h = 9.5, col = st.wall;
      for (const sd of [-1, 1]) {
        box2(0, sd * W2, -2, L2, h + 2, 2.4, col);
        box2(sd * L22, 0, -2, 2.4, h + 2, W, col);
        merlons(0, sd * W2, h, L2, 0.6, col);
        merlons(sd * L22, 0, h, 0.6, W, col);
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) roundTower(a * L22, b * W2, 0, 4, h + 5, col, b < 0 ? st.dark : void 0);
      box2(0, W2 + 0.2, 0, 5, 5.5, 2.8, st.dark);
      roundTower(-4.2, W2, 0, 3, h + 3, col);
      roundTower(4.2, W2, 0, 3, h + 3, col);
      const kh = h * 2.6, ks = Math.min(L2, W) * 0.36;
      box2(-L2 * 0.08, -W * 0.08, -2, ks, kh + 2, ks, col);
      merlons(-L2 * 0.08, -W * 0.08, kh, ks, ks, col);
      for (const a of [-1, 1]) for (const b of [-1, 1]) roundTower(-L2 * 0.08 + a * ks / 2, -W * 0.08 + b * ks / 2, 0, 2.2, kh + 3, col, st.dark);
      for (let f = 0; f < 4; f++) for (const sd of [-1, 1]) glow(-L2 * 0.08 + sd * ks / 4, -W * 0.08 + ks / 2 + 0.05, 4 + f * 6, 0.9, 2, 0.12);
      box2(L2 * 0.27, W * 0.1, -1, L2 * 0.3, h, W * 0.42, col);
      gable(L2 * 0.27, W * 0.1, h - 1, L2 * 0.3, W * 0.42, 4, st.dark, true);
      flag(-L2 * 0.08, -W * 0.08, kh + 1, 7);
      return base + kh + 8;
    }
    case "longhouse": {
      const h = 3.6, rise = Math.min(5.8, W * 0.41);
      box2(0, 0, -1.6, L2 * 0.89, h + 1.6, W * 0.72, st.timber);
      gable(0, 0, h, L2 * 0.98, W * 0.9, rise, st.roof);
      for (const side of [-1, 1]) {
        for (let i = -4; i <= 4; i++) {
          const u = L2 * i * 0.105;
          box2(u, side * W * 0.36, -0.4, 0.32, h + 0.55, 0.4, st.dark);
          if (i < 4) glow(u + L2 * 0.052, side * W * 0.36, 2.45, L2 * 0.044, 0.47, 0.12);
        }
        box2(side * L2 * 0.447, 0, 0, 0.22, 2.9, 2.4, st.dark);
        box2(side * L2 * 0.45, 0, h + rise - 0.4, 0.42, 1.75, 0.48, st.timber);
        box2(side * L2 * 0.465, 0, h + rise + 0.86, 1, 0.34, 0.48, st.banner);
      }
      box2(0, 0, h + rise - 0.1, L2 * 0.93, 0.26, 0.36, st.dark);
      out.smoke.push([x, base + h + rise + 0.2, z]);
      return base + h + rise + 1.35;
    }
    case "brinewell": {
      cyl(0, 0, -1.6, 3.7, 1.8, 12, st.stone);
      cyl(0, 0, 0.2, 1.9, 1.05, 12, "#cebca2");
      cyl(0, 0, 1.25, 1.56, 0.025, 12, "#1e373b");
      for (const side of [-1, 1]) box2(side * 2.25, 0, 0, 0.35, 4.4, 0.35, st.timber);
      box2(0, 0, 3, 5.4, 0.24, 0.24, st.dark);
      box2(0.15, 0, 1.25, 0.08, 1.76, 0.08, st.timber);
      gable(0, 0, 4.3, 6, 4.8, 1.4, st.roof);
      return base + 5.7;
    }
    case "adit": {
      const h = 6.4;
      box2(0, -W * 0.1, -2, L2 * 0.96, h + 2, W * 0.68, st.stone);
      box2(0, W * 0.25, 0, 4.6, 4.5, 0.25, st.dark);
      for (let i = -3; i <= 3; i++) box2(i * 0.6, W * 0.28, 0, 0.11, 4.6, 0.25, st.timber);
      for (const side of [-1, 1]) box2(side * 2.7, W * 0.3, -0.8, 0.9, 5.6, 1.3, st.pillar);
      box2(0, W * 0.3, 4.6, 6.5, 0.8, 1.4, st.pillar);
      glow(0, W * 0.38, 4.85, 0.55, 0.7, 0.28);
      return base + h;
    }
    case "pillar": {
      for (let i = 0; i < 6; i++) cyl(0, 0, i * 0.3, 4.5 - i * 0.48, 0.32, 12, st.stone);
      cyl(0, 0, 1.8, 1.45, 5.4, 10, st.pillar, 1.15);
      cyl(0, 0, 7.2, 1.9, 0.4, 10, st.stone);
      for (const side of [-1, 1]) box2(0.5 * side, 1.52, 0.9, 0.12, 6.9, 0.14, st.timber);
      for (let i = 0; i < 18; i++) box2(0, 1.54, 1.5 + i * 0.34, 1.1, 0.09, 0.12, st.timber);
      return base + 7.8;
    }
    case "tarworks": {
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        box2(a * L2 * 0.38, b * W * 0.36, -1, 0.32, 5, 0.32, st.timber);
        cyl(a * L2 * 0.29, b * W * 0.27, 0, 0.68, 1.4, 10, "#503826");
      }
      cyl(0, 0, -1, 2.5, 1.6, 12, st.stone);
      cyl(0, 0, 0.61, 2.25, 0.06, 12, "#231a18");
      gable(0, 0, 4, L2 * 0.92, W * 0.86, 2.2, st.roof);
      out.smoke.push([x, base + 6.3, z]);
      return base + 6.3;
    }
    case "warehouse": {
      const h = 6;
      box2(0, 0, -2, L2, h + 2, W, st.wall);
      gable(0, 0, h, L2, W, 3, st.roof);
      const n = Math.max(2, Math.floor(L2 / 8));
      for (let i = 0; i < n; i++) {
        const u = -L22 + L2 * (i + 0.5) / n;
        box2(u, W2 + 0.05, 0, 3.2, 3.7, 0.15, st.timber);
        box2(u, W2 + 0.1, 3.7, 3.6, 0.3, 0.2, st.dark);
        crate(u + 2.6, W2 + 1.3);
        if (i % 2) crate(u - 2.5, W2 + 1.2);
      }
      return base + h + 3.2;
    }
    case "shipyard": {
      const h = 8;
      for (let i = 0; i <= 6; i++) for (const sd of [-1, 1]) box2(-L22 + L2 * i / 6, sd * W2 * 0.86, 0, 0.4, h, 0.4, st.timber);
      gable(0, 0, h, L2, W, 3.4, st.roof);
      const hull = st.timber;
      box2(0, 0, 1.1, L2 * 0.66, 1.9, W * 0.34, hull);
      box2(0, 0, 3, L2 * 0.54, 0.9, W * 0.26, "#6a4a2c");
      cyl(L2 * 0.36, 0, 1.2, W * 0.17, 2.5, 3, hull, 0.05);
      box2(-L2 * 0.33, 0, 2.6, 2, 2.2, W * 0.3, hull);
      box2(0, 0, 3.8, 0.35, 9, 0.35, st.timber);
      for (let i = 0; i < 6; i++) box2(-L22 + 2 + i * 1.6, W2 - 0.2, 0, 1.3, 0.45, 2.4, "#8a6a42");
      return base + h + 4;
    }
    case "factory": {
      const h = 7.5;
      box2(0, 0, -2, L2, h + 2, W, st.wall);
      const n = Math.max(2, Math.floor(L2 / 7));
      for (let i = 0; i < n; i++) gable(-L22 + L2 * (i + 0.5) / n, 0, h, L2 / n, W, 2.6, st.roof, true);
      windows(0, W2 + 0.05, 2.4, L2 * 0.9, 3, n * 2);
      for (const [u, v2] of [[-L2 * 0.36, -W * 0.28], [L2 * 0.32, -W * 0.3]]) {
        cyl(u, v2, 0, 1.2, h + 11, 9, st.dark, 0.8);
        out.smoke.push([X(u, v2), base + h + 11.5, Z(u, v2)]);
      }
      crate(-L22 + 1.6, W2 + 1.3);
      crate(L22 - 1.6, W2 + 1.3);
      return base + h + 12;
    }
    case "lighthouse": {
      const r = Math.min(L2, W) * 0.4, h = 26;
      cyl(0, 0, -2, r * 1.5, 3.4, 12, st.stone);
      cyl(0, 0, 1.4, r, h, 12, st.wall, r * 0.62);
      for (let t = 0; t < 3; t++) cyl(0, 0, 5 + t * 7, r * (0.94 - t * 0.11) + 0.05, 1.6, 12, st.banner, r * (0.9 - t * 0.11) + 0.05, false);
      cyl(0, 0, h + 1.4, r * 0.82, 0.5, 12, st.dark);
      P.glow.cyl(X(0, 0), base + h + 1.9, Z(0, 0), r * 0.5, 2.4, 10, "#ffffff");
      cyl(0, 0, h + 4.3, r * 0.74, 2.4, 10, st.dark, 0, false);
      out.beacon.push([X(0, 0), base + h + 3, Z(0, 0)]);
      return base + h + 7;
    }
    case "belltower": {
      const w = Math.min(L2, W) * 0.78, h = 22;
      box2(0, 0, -2, w, h + 2, w, st.stone);
      for (let i = -1; i <= 1; i += 2) {
        box2(i * w / 2 - i * 0.3, i * w / 2 - i * 0.3, h, 0.6, 4, 0.6, st.stone);
        box2(i * w / 2 - i * 0.3, -i * w / 2 + i * 0.3, h, 0.6, 4, 0.6, st.stone);
      }
      cyl(0, 0, h + 0.4, 0.9, 1.8, 8, "#a8863c", 0.45);
      box2(0, 0, h + 4, w + 0.6, 0.4, w + 0.6, st.stone);
      cyl(0, 0, h + 4.4, w * 0.72, w * 1.2, 4, st.dark, 0, false);
      glow(0, w / 2 + 0.05, h * 0.6, 0.8, 1.8, 0.12);
      return base + h + 4.4 + w * 1.2;
    }
    case "darktower": {
      const w = Math.min(L2, W) * 0.82, h1 = 9, h2 = 16, h3 = 22;
      const w2 = w * 0.84, w3 = w * 0.66;
      const cornice = st.stone;
      box2(0, 0, -2, w + 1.4, 3.2, w + 1.4, st.stone);
      box2(0, 0, -2, w, h1 + 2, w, st.wall);
      box2(0, 0, h1, w + 0.6, 0.6, w + 0.6, cornice);
      box2(0, 0, h1, w2, h2 - h1, w2, st.wall);
      box2(0, 0, h2, w2 + 0.6, 0.6, w2 + 0.6, cornice);
      box2(0, 0, h2, w3, h3 - h2, w3, st.wall);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box2(a * w / 2, b * w / 2, -1, 1.6, h1, 1.6, st.stone);
      const win = (u, v2, y, hh, alongU, lit) => {
        if (lit) glow(u, v2, y, alongU ? 0.7 : 0.12, hh, alongU ? 0.12 : 0.7);
        else box2(u, v2, y, alongU ? 0.7 : 0.12, hh, alongU ? 0.12 : 0.7, "#2b333b");
        box2(u, v2, y - 0.25, alongU ? 1.1 : 0.3, 0.25, alongU ? 0.3 : 1.1, cornice);
      };
      let k = 0;
      const ring = (half, y, hh, n) => {
        for (let i = 0; i < n; i++) {
          const t = -half + (i + 0.5) * 2 * half / n;
          for (const sd of [-1, 1]) {
            win(t, sd * (half + 0.06), y, hh, true, k++ % 5 === 1);
            win(sd * (half + 0.06), t, y, hh, false, k++ % 7 === 3);
          }
        }
      };
      ring(w / 2, 4.6, 2.2, Math.max(3, Math.round(w / 3.4)));
      ring(w2 / 2, h1 + 2.2, 2.4, Math.max(3, Math.round(w2 / 3.4)));
      ring(w3 / 2, h2 + 2, 2.2, Math.max(2, Math.round(w3 / 3.2)));
      box2(0, 0, h3, w3 + 1, 0.7, w3 + 1, cornice);
      merlons(0, 0, h3 + 0.7, w3 + 0.8, w3 + 0.8, st.wall);
      cyl(0, 0, h3 + 0.7, w3 * 0.6, w3 * 0.95, 4, st.roof, 0, false);
      box2(0, 0, h3 + 0.7 + w3 * 0.95, 0.16, 2.2, 0.16, "#2a2420");
      merlons(0, 0, h1 + 0.6, w - 0.2, w - 0.2, st.wall);
      box2(0, w / 2 + 0.2, -0.4, 3.6, 4.6, 0.5, cornice);
      box2(0, w / 2 + 0.48, 0, 2.4, 3.4, 0.1, "#3a2a1e");
      return base + h3 + 0.7 + w3 * 0.95 + 2;
    }
  }
}
init_define_import_meta_env();
import * as THREE5 from "three";
var WALL = { flat: 0, plaster: 1, ashlar: 2, rubble: 3, brick: 4, planks: 5, logs: 6, adobe: 7 };
var ROOF = { tile: 8, slate: 9, shingle: 10, thatch: 11, turf: 12, metal: 13, pantile: 14, slab: 15 };
var OVER = {
  none: 0,
  window: 16,
  shutters: 17,
  arched: 18,
  small: 19,
  tibet: 20,
  lattice: 21,
  frameWindow: 22,
  frame: 23,
  frameShutters: 24,
  door: 25,
  archDoor: 26,
  shop: 27
};
var LAYERS = 28;
var WIN_RECT = {
  window: [0.32, 0.68, 0.3, 0.76],
  shutters: [0.34, 0.66, 0.3, 0.76],
  arched: [0.33, 0.67, 0.24, 0.82],
  small: [0.39, 0.61, 0.38, 0.7],
  tibet: [0.35, 0.65, 0.28, 0.72],
  lattice: [0.27, 0.73, 0.28, 0.76]
};
function draw(size) {
  const data = new Uint8Array(size * size * 4 * LAYERS);
  let seed = 7;
  const rnd2 = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  for (let i = 0; i < data.length; i += 4) data[i] = 128;
  let L2 = 0;
  const at = (x, y) => (L2 * size * size + (y % size + size) % size * size + (x % size + size) % size) * 4;
  const put = (i, p) => {
    if (p.r !== void 0) data[i] = Math.max(0, Math.min(255, p.r));
    if (p.g !== void 0 || p.b !== void 0 || p.a !== void 0) {
      data[i + 1] = p.g ?? 0;
      data[i + 2] = p.b ?? 0;
      data[i + 3] = p.a ?? 0;
    }
  };
  const rect = (x0, y0, x1, y1, p, jit = 0) => {
    for (let y = Math.round(y0 * size); y < Math.round(y1 * size); y++)
      for (let x = Math.round(x0 * size); x < Math.round(x1 * size); x++) put(at(x, y), jit && p.r !== void 0 ? { ...p, r: p.r + (rnd2() - 0.5) * jit } : p);
  };
  const shape = (f, p, jit = 0) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) if (f((x + 0.5) / size, (y + 0.5) / size)) put(at(x, y), jit && p.r !== void 0 ? { ...p, r: p.r + (rnd2() - 0.5) * jit } : p);
  };
  const blotch = (cells, amp) => {
    const v2 = Array.from({ length: cells * cells }, () => (rnd2() - 0.5) * amp);
    const get = (i, j) => v2[j % cells * cells + i % cells];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const fx = x / size * cells, fy = y / size * cells, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j;
        const q = at(x, y);
        data[q] = Math.max(0, Math.min(255, data[q] + (get(i, j) * (1 - u) + get(i + 1, j) * u) * (1 - w) + (get(i, j + 1) * (1 - u) + get(i + 1, j + 1) * u) * w));
      }
  };
  const grain = (amp) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const q = at(x, y);
      data[q] = Math.max(0, Math.min(255, data[q] + (rnd2() - 0.5) * amp));
    }
  };
  const px = 1.2 / size;
  const courses = (rows, cols, tone, joint, vary) => {
    rect(0, 0, 1, 1, { r: joint });
    for (let j = 0; j < rows; j++) {
      const shift = (j % 2 ? 0.5 : 0) / cols + rnd2() * 0.2 / cols;
      for (let i = 0; i < cols; i++) {
        const x0 = i / cols + shift, x1 = (i + 1) / cols + shift - px * 1.6;
        const t = tone + (rnd2() - 0.5) * vary;
        rect(x0, j / rows + px * 1.6, x1, (j + 1) / rows, { r: t }, 14);
        rect(x0, (j + 1) / rows - px, x1, (j + 1) / rows, { r: t + 18 });
      }
    }
  };
  L2 = WALL.plaster;
  blotch(5, 22);
  blotch(17, 14);
  grain(10);
  L2 = WALL.ashlar;
  courses(6, 3, 132, 88, 34);
  blotch(7, 18);
  L2 = WALL.rubble;
  {
    rect(0, 0, 1, 1, { r: 82 });
    const rows = 9;
    for (let j = 0; j < rows; j++) {
      let x = rnd2() * 0.1;
      const start = x;
      while (x < start + 1) {
        const w = Math.min(0.1 + rnd2() * 0.16, start + 1 - x), t = 132 + (rnd2() - 0.5) * 56;
        const y0 = j / rows + rnd2() * 0.012, y1 = (j + 1) / rows - rnd2() * 0.012;
        shape((u, v2) => {
          const du = ((u - x) % 1 + 1) % 1;
          if (du > w - px || v2 < y0 + px || v2 > y1) return false;
          const a = Math.abs(du / w - 0.5) * 2, b = Math.abs((v2 - y0) / (y1 - y0) - 0.5) * 2;
          return a * a * a + b * b * b < 1.25;
        }, { r: t }, 18);
        x += w;
      }
    }
    blotch(7, 20);
  }
  L2 = WALL.brick;
  courses(18, 7, 130, 168, 44);
  blotch(5, 20);
  L2 = WALL.planks;
  for (let i = 0; i < 11; i++) {
    const t = 128 + (rnd2() - 0.5) * 34;
    rect(i / 11, 0, (i + 1) / 11, 1, { r: t }, 12);
    rect(i / 11, 0, i / 11 + px * 1.4, 1, { r: t - 52 });
  }
  blotch(11, 14);
  L2 = WALL.logs;
  for (let j = 0; j < 8; j++) {
    const t = 128 + (rnd2() - 0.5) * 22;
    for (let y = Math.floor(j / 8 * size); y < Math.floor((j + 1) / 8 * size); y++) {
      const f = y / size * 8 - j, round = Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, f)));
      rect(0, y / size, 1, (y + 1) / size, { r: t * (0.48 + 0.66 * round) }, 14);
    }
  }
  L2 = WALL.adobe;
  blotch(4, 30);
  blotch(13, 22);
  grain(18);
  const tiles = (rows, cols, round, tone, vary) => {
    for (let j = 0; j < rows; j++) {
      const shift = (j % 2 ? 0.5 : 0) / cols;
      for (let i = 0; i < cols; i++) {
        const t = tone + (rnd2() - 0.5) * vary;
        for (let y = Math.floor(j / rows * size); y < Math.floor((j + 1) / rows * size); y++) {
          const f = y / size * rows - j;
          for (let x = 0; x < Math.ceil(size / cols); x++) {
            const g = (x + 0.5) / (size / cols), side = Math.abs(g - 0.5) * 2;
            const edge = f > 1 - round * side * side - 0.17 ? -62 : 0;
            put(at(Math.round((i / cols + shift) * size) + x, y), { r: t + edge + (0.5 - f) * 44 - (x < size / 128 ? 38 : 0) + (rnd2() - 0.5) * 10 });
          }
        }
      }
    }
  };
  L2 = ROOF.tile;
  tiles(5, 6, 0.45, 136, 40);
  L2 = ROOF.slate;
  tiles(7, 5, 0.08, 130, 48);
  blotch(5, 22);
  L2 = ROOF.shingle;
  tiles(5, 8, 0.12, 132, 60);
  blotch(6, 24);
  L2 = ROOF.thatch;
  for (let x = 0; x < size; x++) {
    const t = 128 + (rnd2() - 0.5) * 60;
    for (let y = 0; y < size; y++) put(at(x, y), { r: t + (rnd2() - 0.5) * 34 - (y / size * 4 % 1 > 0.86 ? 34 : 0) });
  }
  L2 = ROOF.turf;
  blotch(6, 54);
  blotch(19, 40);
  grain(46);
  L2 = ROOF.metal;
  blotch(4, 18);
  grain(8);
  for (let i = 0; i < 4; i++) {
    rect(i / 4, 0, i / 4 + px * 2, 1, { r: 172 });
    rect(i / 4 + px * 2, 0, i / 4 + px * 4, 1, { r: 92 });
  }
  L2 = ROOF.pantile;
  for (let x = 0; x < size; x++) {
    const f = x / size * 7 % 1, r = 84 + 78 * Math.sin(Math.PI * f);
    for (let y = 0; y < size; y++) put(at(x, y), { r: r - (y / size * 6 % 1 > 0.9 ? 30 : 0) + (rnd2() - 0.5) * 10 });
  }
  L2 = ROOF.slab;
  courses(4, 3, 126, 96, 26);
  grain(20);
  const glass = (x0, y0, x1, y1) => {
    rect(x0, y0, x1, y1, { r: 134, b: 255 }, 18);
    rect(x0, y1 - (y1 - y0) * 0.18, x1, y1, { r: 70, b: 255 });
    rect(x0, y0, x0 + (x1 - x0) * 0.14, y1, { r: 88, b: 255 });
  };
  const frame = (x0, y0, x1, y1, cross = true) => {
    const t = 0.032;
    rect(x0 - t, y0 - t, x1 + t, y1 + t, { r: 128, g: 255 }, 12);
    glass(x0, y0, x1, y1);
    if (cross) {
      rect((x0 + x1) / 2 - 0.012, y0, (x0 + x1) / 2 + 0.012, y1, { r: 138, g: 255 });
      for (const q of [0.33, 0.66]) rect(x0, y0 + (y1 - y0) * q, x1, y0 + (y1 - y0) * q + 0.018, { r: 138, g: 255 });
    }
    rect(x0 - 0.07, y0 - t - 0.035, x1 + 0.07, y0 - t, { r: 176, g: 0 });
    rect(x0 - 0.06, y0 - t - 0.07, x1 + 0.06, y0 - t - 0.035, { r: 92 });
  };
  const shutterPair = (x0, y0, x1, y1) => {
    const w = (x1 - x0) * 0.5;
    for (const sx of [x0 - w - 0.04, x1 + 0.04]) {
      rect(sx, y0 - 0.01, sx + w, y1 + 0.01, { r: 130, a: 255 });
      for (let y = y0 + 0.03; y < y1 - 0.02; y += 0.055) rect(sx + 0.012, y, sx + w - 0.012, y + 0.018, { r: 88, a: 255 });
    }
  };
  const win = (k) => {
    const [x0, x1, y0, y1] = WIN_RECT[k];
    return [x0, y0, x1, y1];
  };
  L2 = OVER.window;
  frame(...win("window"));
  L2 = OVER.shutters;
  frame(...win("shutters"));
  shutterPair(...win("shutters"));
  L2 = OVER.arched;
  {
    const [x0, y0, x1, y1] = win("arched"), cx = (x0 + x1) / 2, rr = (x1 - x0) / 2, spring = y1 - rr * 0.9;
    const inArch = (u, v2, g) => u > x0 - g && u < x1 + g && v2 > y0 - g && (v2 < spring || ((u - cx) / (rr + g)) ** 2 + ((v2 - spring) / (rr * 0.9 + g)) ** 2 < 1);
    shape((u, v2) => inArch(u, v2, 0.075), { r: 164 }, 22);
    shape((u, v2) => inArch(u, v2, 0.028), { r: 112, g: 255 });
    shape((u, v2) => inArch(u, v2, 0), { r: 130, b: 255 }, 18);
    shape((u, v2) => inArch(u, v2, 0) && v2 > spring, { r: 78, b: 255 });
    for (const q of [-0.34, 0.34]) rect(cx + rr * q - 0.01, y0, cx + rr * q + 0.01, y1 - rr * 0.12, { r: 134, g: 255 });
    rect(x0, y0 + (spring - y0) * 0.5 - 0.01, x1, y0 + (spring - y0) * 0.5 + 0.01, { r: 134, g: 255 });
    rect(x0, spring - 0.012, x1, spring + 0.012, { r: 134, g: 255 });
    rect(x0 - 0.09, y0 - 0.07, x1 + 0.09, y0 - 0.025, { r: 172, g: 0 });
    rect(x0 - 0.08, y0 - 0.11, x1 + 0.08, y0 - 0.07, { r: 94 });
  }
  L2 = OVER.small;
  frame(...win("small"));
  L2 = OVER.tibet;
  {
    const [x0, y0, x1, y1] = win("tibet");
    shape((u, v2) => {
      if (v2 < y0 - 0.06 || v2 > y1 + 0.03) return false;
      const g = 0.11 - (v2 - y0) / (y1 - y0) * 0.065;
      return u > x0 - g && u < x1 + g;
    }, { r: 62, g: 255 }, 8);
    glass(x0, y0, x1, y1);
    rect((x0 + x1) / 2 - 0.012, y0, (x0 + x1) / 2 + 0.012, y1, { r: 150, g: 255 });
    rect(x0, y0 + (y1 - y0) * 0.55, x1, y0 + (y1 - y0) * 0.55 + 0.022, { r: 150, g: 255 });
    rect(x0 - 0.07, y1 + 0.03, x1 + 0.07, y1 + 0.1, { r: 140, a: 255 });
    for (let u = x0 - 0.06; u < x1 + 0.05; u += 0.06) rect(u, y1 + 0.035, u + 0.025, y1 + 0.075, { r: 190, g: 0 });
    rect(x0 - 0.07, y1 + 0.1, x1 + 0.07, y1 + 0.13, { r: 80, g: 255 });
  }
  L2 = OVER.lattice;
  {
    const [x0, y0, x1, y1] = win("lattice");
    frame(x0, y0, x1, y1, false);
    for (let u = x0 + 0.075; u < x1 - 0.03; u += 0.092) rect(u, y0, u + 0.016, y1, { r: 140, g: 255 });
    for (let v2 = y0 + 0.09; v2 < y1 - 0.03; v2 += 0.11) rect(x0, v2, x1, v2 + 0.016, { r: 140, g: 255 });
  }
  const timberFrame = () => {
    const beam = { r: 126, g: 255 };
    rect(0, 0, 0.045, 1, beam, 22);
    rect(0.955, 0, 1, 1, beam, 22);
    rect(0, 0, 1, 0.05, beam, 22);
    rect(0, 0.95, 1, 1, beam, 22);
    rect(0, 0.915, 1, 0.95, { r: 96 });
  };
  const brace = (x0, y0, x1, y1) => {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
    shape((u, v2) => {
      const t = ((u - x0) * dx + (v2 - y0) * dy) / l2;
      return t >= 0 && t <= 1 && Math.hypot(u - x0 - dx * t, v2 - y0 - dy * t) < 0.028;
    }, { r: 120, g: 255 }, 20);
  };
  L2 = OVER.frameWindow;
  timberFrame();
  rect(0, 0.22, 1, 0.26, { r: 122, g: 255 }, 20);
  brace(0.06, 0.05, 0.3, 0.22);
  brace(0.94, 0.05, 0.7, 0.22);
  brace(0.06, 0.62, 0.22, 0.95);
  brace(0.94, 0.62, 0.78, 0.95);
  frame(...win("window"));
  L2 = OVER.frame;
  timberFrame();
  rect(0.48, 0, 0.52, 1, { r: 126, g: 255 }, 20);
  brace(0.06, 0.05, 0.48, 0.95);
  brace(0.94, 0.05, 0.52, 0.95);
  L2 = OVER.frameShutters;
  timberFrame();
  rect(0, 0.22, 1, 0.26, { r: 122, g: 255 }, 20);
  brace(0.06, 0.05, 0.28, 0.22);
  brace(0.94, 0.05, 0.72, 0.22);
  frame(...win("shutters"));
  shutterPair(...win("shutters"));
  const doorLeaf = (arch) => {
    const x0 = 0.3, x1 = 0.7, top = arch ? 0.78 : 0.72, cx = 0.5, rr = 0.2, spring = top - 0.17;
    const inside = (u, v2, g) => u > x0 - g && u < x1 + g && (arch ? v2 < spring || ((u - cx) / (rr + g)) ** 2 + ((v2 - spring) / (0.17 + g)) ** 2 < 1 : v2 < top + g);
    shape((u, v2) => inside(u, v2, 0.075), { r: arch ? 168 : 104, g: arch ? 0 : 255 }, 24);
    shape((u, v2) => inside(u, v2, 0), { r: 92, g: 255 }, 16);
    for (let u = x0 + 0.08; u < x1 - 0.02; u += 0.08) shape((a, v2) => inside(a, v2, 0) && a > u && a < u + 0.012, { r: 52, g: 255 });
    rect(x0, top - (arch ? 0.14 : 0.09), x1, top - (arch ? 0.11 : 0.06), { r: 54, g: 255 });
    for (const v2 of [0.18, 0.46]) rect(x0 + 0.02, v2, x1 - 0.1, v2 + 0.025, { r: 46, g: 255 });
    rect(x1 - 0.09, 0.32, x1 - 0.055, 0.37, { r: 210, g: 0 });
    rect(x0 - 0.08, 0, x1 + 0.08, 0.035, { r: 160, g: 0 });
  };
  L2 = OVER.door;
  doorLeaf(false);
  L2 = OVER.archDoor;
  doorLeaf(true);
  L2 = OVER.shop;
  rect(0.07, 0.2, 0.93, 0.8, { r: 122, g: 255 }, 18);
  rect(0.11, 0.27, 0.89, 0.74, { r: 62, b: 255 }, 22);
  rect(0.11, 0.66, 0.89, 0.74, { r: 38, b: 255 });
  for (const u of [0.36, 0.62]) rect(u, 0.27, u + 0.03, 0.74, { r: 118, g: 255 });
  rect(0.05, 0.2, 0.95, 0.28, { r: 158, g: 255 }, 18);
  rect(0.09, 0.16, 0.91, 0.2, { r: 90 });
  return data;
}
var drawn = /* @__PURE__ */ new Map();
function facadeTexture(size) {
  let data = drawn.get(size);
  if (!data) drawn.set(size, data = draw(size));
  const t = new THREE5.DataArrayTexture(data, size, size, LAYERS);
  t.wrapS = t.wrapT = THREE5.RepeatWrapping;
  t.magFilter = THREE5.LinearFilter;
  t.minFilter = THREE5.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
function useFacadeAtlas(mat, uni) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 aFac; attribute vec3 aTint;
varying vec2 vFacUv; flat varying vec2 vFacLayer; flat varying vec3 vTrim; flat varying vec3 vShut; flat varying float vSeed;
vec3 facUnpack(float f) { return pow(vec3(floor(f / 65536.0), mod(floor(f / 256.0), 256.0), mod(f, 256.0)) / 255.0, vec3(2.2)); }`).replace("#include <begin_vertex>", `#include <begin_vertex>
vFacUv = aFac.xy; vFacLayer = vec2(aFac.z, max(aFac.w - 1.0, 0.0));
vTrim = facUnpack(aTint.x); vShut = facUnpack(aTint.y); vSeed = aTint.z;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform highp sampler2DArray uFac; uniform float uNight; uniform float uLit;
varying vec2 vFacUv; flat varying vec2 vFacLayer; flat varying vec3 vTrim; flat varying vec3 vShut; flat varying float vSeed;`).replace("#include <color_fragment>", `#include <color_fragment>
float facGlass = 0.0;
if (vFacLayer.x + vFacLayer.y > 0.5) {
  vec4 wt = texture(uFac, vec3(vFacUv, floor(vFacLayer.x + 0.5)));
  vec3 col = diffuseColor.rgb * (wt.r * 1.99);
  if (vFacLayer.y > 0.5) {
    vec4 ov = texture(uFac, vec3(vFacUv, floor(vFacLayer.y + 0.5)));
    float shade = ov.r * 1.99;
    col *= shade;
    col = mix(col, vTrim * shade, ov.g);
    col = mix(col, vShut * shade, ov.a);
    col = mix(col, vec3(0.035, 0.06, 0.09) * shade, ov.b);
    facGlass = ov.b;
  }
  diffuseColor.rgb = col;
}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
if (facGlass > 0.01) {
  vec2 cell = floor(vFacUv);
  float h = fract(sin(dot(vec3(cell, vSeed), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  totalEmissiveRadiance += vec3(1.0, 0.55, 0.19) * facGlass * step(h, uLit) * uNight * (0.7 + h * 1.6);
}`);
  };
  mat.customProgramCacheKey = () => "facade";
}
init_define_import_meta_env();
var looks = {};
var __default = looks;
init_define_import_meta_env();
init_define_import_meta_env();
var __default2 = {};
var ERA_BY_STYLE = {
  norse: "nordic",
  fjord: "nordic",
  grey: "nordic",
  dwarf: "dwarven",
  deep: "dwarven",
  cave: "elven",
  "cave-surface": "elven",
  windtower: "maritime",
  gnome: "gnomish",
  elf: "elven",
  grove: "elven",
  night: "elven",
  alpine: "alpine",
  peak: "alpine",
  shore: "maritime",
  tent: "maritime",
  harbor: "maritime",
  coral: "maritime",
  south: "renaissance",
  marble: "renaissance",
  rose: "renaissance",
  olive: "renaissance",
  ochre: "renaissance",
  tuscan: "renaissance",
  hacienda: "renaissance",
  gloom: "gothic",
  abyss: "gothic",
  slate: "gothic",
  frost: "gothic",
  forge: "gothic",
  ash: "gothic",
  silver: "gothic",
  chalk: "gothic",
  amber: "eastern",
  thatch: "eastern",
  yew: "eastern",
  azure: "eastern",
  dusk: "eastern",
  adobe: "eastern",
  desert: "eastern",
  islands: "eastern",
  copper: "renaissance",
  redclay: "eastern",
  paper: "eastern",
  cloud: "alpine",
  dragon: "eastern"
};
function resolveArchProfile(styleKey, buildingCount, overrides) {
  const id = overrides?.styleId && STYLES[overrides.styleId] ? overrides.styleId : STYLES[styleKey] ? styleKey : "empire";
  const baseStyle = STYLES[id] ?? STYLES.empire;
  const era = ERA_BY_STYLE[id] ?? "medieval";
  const wealth = buildingCount >= 700 ? "rich" : buildingCount >= 260 ? "prosperous" : buildingCount >= 80 ? "modest" : "poor";
  return { id, era, wealth, baseStyle };
}
var ERA_LOOK = {
  medieval: { wall: "plaster", ground: "rubble", windows: "window", arched: false, roofs: [["gable", 0.5], ["steep", 0.32], ["hip", 0.18]], roofMat: "tile", over: 0.45, shutters: 0.5, chimneys: 0.65 },
  renaissance: { wall: "plaster", ground: "ashlar", windows: "window", arched: true, roofs: [["hip", 0.6], ["gable", 0.4]], roofMat: "tile", over: 0.5, shutters: 0.7, chimneys: 0.45 },
  nordic: { wall: "logs", ground: "logs", windows: "small", arched: false, roofs: [["steep", 1]], roofMat: "shingle", over: 0.55, shutters: 0.25, chimneys: 0.5 },
  alpine: { wall: "plaster", ground: "rubble", windows: "window", arched: false, roofs: [["gable", 0.75], ["hip", 0.25]], roofMat: "shingle", over: 0.8, shutters: 0.6, chimneys: 0.7 },
  maritime: { wall: "plaster", ground: "ashlar", windows: "window", arched: false, roofs: [["gable", 0.55], ["hip", 0.45]], roofMat: "tile", over: 0.35, shutters: 0.75, chimneys: 0.45 },
  elven: { wall: "plaster", ground: "ashlar", windows: "arched", arched: true, roofs: [["curved", 0.45], ["steep", 0.55]], roofMat: "slate", over: 0.7, shutters: 0.2, chimneys: 0 },
  dwarven: { wall: "ashlar", ground: "ashlar", windows: "small", arched: true, roofs: [["flat", 1]], roofMat: "slab", over: 0.15, shutters: 0, chimneys: 1 },
  gnomish: { wall: "plaster", ground: "brick", windows: "window", arched: true, roofs: [["steep", 0.7], ["pyramid", 0.3]], roofMat: "tile", over: 0.5, shutters: 0.5, chimneys: 0.7 },
  gothic: { wall: "ashlar", ground: "ashlar", windows: "arched", arched: true, roofs: [["steep", 0.8], ["hip", 0.2]], roofMat: "slate", over: 0.3, shutters: 0.3, chimneys: 0.7 },
  eastern: { wall: "plaster", ground: "rubble", windows: "lattice", arched: false, roofs: [["hip", 0.6], ["gable", 0.4]], roofMat: "tile", over: 0.6, shutters: 0.25, chimneys: 0.25 }
};
var STYLE_LOOK = {
  cloud: { windows: "tibet", roofMat: "slate", ground: "rubble", shutters: 0, over: 0.75 },
  dragon: { roofs: [["curved", 0.75], ["hip", 0.25]], roofMat: "pantile", wall: "plaster", ground: "brick", over: 0.85 },
  paper: { roofs: [["curved", 0.55], ["hip", 0.3], ["gable", 0.15]], roofMat: "pantile", over: 0.85 },
  islands: { roofs: [["curved", 0.7], ["hip", 0.3]], roofMat: "pantile", ground: "ashlar", over: 0.8 },
  mist: { roofs: [["curved", 0.4], ["hip", 0.6]], roofMat: "pantile" },
  azure: { roofs: [["hip", 0.5], ["curved", 0.3], ["pyramid", 0.2]], roofMat: "metal", ground: "ashlar" },
  desert: { roofs: [["flat", 0.65], ["hip", 0.35]], wall: "adobe", over: 0.35 },
  redclay: { roofs: [["flat", 1]], wall: "adobe", ground: "adobe", windows: "small", chimneys: 0 },
  dusk: { roofs: [["flat", 0.7], ["hip", 0.3]], wall: "adobe", ground: "rubble", windows: "small" },
  adobe: { roofs: [["flat", 0.9], ["hip", 0.1]], wall: "adobe", ground: "adobe", windows: "small" },
  turf: { roofs: [["gable", 0.7], ["flat", 0.3]], roofMat: "turf", wall: "adobe", windows: "small" },
  norse: { roofMat: "turf", wall: "planks" },
  grey: { wall: "ashlar", ground: "ashlar", roofMat: "slate" },
  timber: { wall: "logs", ground: "logs", roofMat: "shingle" },
  terem: { wall: "logs", ground: "logs", roofMat: "shingle", roofs: [["steep", 0.65], ["pyramid", 0.35]] },
  thatch: { roofMat: "thatch", roofs: [["hip", 0.55], ["gable", 0.45]], windows: "window", over: 0.65 },
  yew: { wall: "planks", roofMat: "shingle" },
  brick: { roofMat: "tile", wall: "plaster", windows: "window" },
  slate: { roofMat: "slate" },
  gloom: { roofMat: "slate" },
  highland: { roofMat: "slate" },
  copper: { roofMat: "metal" },
  silver: { roofMat: "metal", roofs: [["hip", 0.8], ["gable", 0.2]] },
  south: { roofs: [["hip", 0.5], ["gable", 0.3], ["flat", 0.2]], over: 0.35 },
  hacienda: { roofs: [["hip", 0.45], ["gable", 0.4], ["flat", 0.15]] },
  amber: { roofs: [["hip", 0.5], ["flat", 0.5]], windows: "small", wall: "adobe" },
  steppe: { roofMat: "shingle" }
};
var countryFiles = { countries: __default };
var obj = (v2) => v2 && typeof v2 === "object" && !Array.isArray(v2) ? v2 : {};
var text = (v2) => (Array.isArray(v2) ? v2.map(text).join(" ") : typeof v2 === "string" ? v2 : v2 && typeof v2 === "object" ? Object.values(v2).map(text).join(" ") : "").toLowerCase();
var hexes = (v2) => {
  const out = text(v2).match(/#[0-9a-f]{6}\b/g);
  return out?.length ? out : void 0;
};
var pick = (s, table) => table.find(([re]) => re.test(s))?.[1];
var num = (v2) => {
  const all = (typeof v2 === "number" ? [v2] : (text(v2).match(/\d+/g) ?? []).map(Number)).filter((n) => n >= 1 && n <= 6);
  return all.length ? Math.max(...all) : void 0;
};
function countryEntry(styleKey, state) {
  const root = Object.values(countryFiles)[0];
  if (!root) return {};
  const inner = obj(root)["страны"] ?? root;
  const list = Array.isArray(inner) ? inner.map((q) => [String(obj(q)["страна"] ?? obj(q)["название"] ?? ""), obj(q)]) : Object.entries(obj(inner)).map(([k, q]) => [k, obj(q)]);
  const name = state.trim().toLowerCase();
  const byState = name ? list.find(([k, q]) => k.toLowerCase() === name || String(q["страна"] ?? "").toLowerCase() === name) : void 0;
  const fallback = __default2[state.trim()];
  const analogue = fallback && list.find(([, q]) => q["страна"] === fallback);
  return (byState ?? (analogue || void 0) ?? list.find(([k, q]) => k === styleKey || q["стиль"] === styleKey || q["style"] === styleKey))?.[1] ?? {};
}
function resolveHouseStyle(styleKey, st, state, buildingCount) {
  const era = ERA_BY_STYLE[styleKey] ?? "medieval";
  const look = { ...ERA_LOOK[era], ...STYLE_LOOK[styleKey] ?? {} };
  if (!STYLE_LOOK[styleKey]?.roofs && look.roofs[0][0] !== "flat") {
    if (st.pitch >= 1.2) look.roofs = [["steep", 0.8], ["hip", 0.2]];
    else if (st.pitch <= 0.55) look.roofs = [["hip", 0.65], ["gable", 0.35]];
  }
  const village = buildingCount < 60;
  const out = {
    ...look,
    front: "plain",
    accent: st.timber,
    lanterns: false,
    framed: st.framed,
    jetty: st.framed && (era === "medieval" || era === "gothic") ? 0.28 : 0,
    floorsEdge: 1,
    floorsCenter: village ? 2 : Math.min(4, 2 + st.floors + (buildingCount >= 250 ? 1 : 0))
  };
  const c = countryEntry(styleKey, state);
  const walls = obj(c["стены"]), roof = obj(c["крыша"]), floors = obj(c["этажи"]);
  const wallText = text(walls["материал"]);
  const wallMat = pick(wallText, [[/штукатур|белён|белен|мазан/, "plaster"], [/саман|глин|землебит|адоб/, "adobe"], [/кирпич/, "brick"], [/бревн|сруб/, "logs"], [/доск|дерев|тёс/, "planks"], [/тёсан|тесан|мрамор|блок|известняк/, "ashlar"], [/камен|камн|булыж|гранит|базальт/, "rubble"]]);
  if (wallMat) out.wall = wallMat;
  if (wallText) out.framed = /фахверк|каркас/.test(wallText);
  if (/кирпичн\S* (низ|цокол|перв)/.test(wallText)) out.ground = "brick";
  else if (/камен\S* (низ|цокол|перв)/.test(wallText)) out.ground = "rubble";
  else if (wallMat === "logs" || wallMat === "adobe" || wallMat === "ashlar") out.ground = wallMat;
  if (!out.framed) out.jetty = 0;
  out.wallColors = hexes(walls["цвета"]);
  const forms = (Array.isArray(roof["форма"]) ? roof["форма"] : [roof["форма"]]).flatMap((f) => text(f).split(/[,;/]| или | и /)).map((f) => pick(f, [[/изогн|загнут|восточн|пагод/, "curved"], [/шатр|пирамид|конич/, "pyramid"], [/вальм|четыр[её]хскат/, "hip"], [/плоск|террас/, "flat"], [/щипц|крут/, "steep"], [/двускат/, "gable"]])).filter(Boolean);
  if (forms.length) out.roofs = forms.map((f, i) => [f, i === 0 ? 1 : 0.5]);
  const roofMat = pick(text(roof["материал"]), [[/черепиц/, "tile"], [/сланец|сланц|шифер/, "slate"], [/гонт|дранк|тёс|дерев/, "shingle"], [/солом|тростник|камыш/, "thatch"], [/дёрн|дерн|мох/, "turf"], [/медь|медн|металл|свин|жест|бронз/, "metal"], [/камен|плит|глин/, "slab"]]);
  if (roofMat) out.roofMat = roofMat === "tile" && forms.includes("curved") ? "pantile" : roofMat;
  out.roofColors = hexes(roof["цвета"]);
  out.floorsEdge = num(floors["окраина"]) ?? out.floorsEdge;
  out.floorsCenter = Math.max(out.floorsEdge, num(floors["центр"]) ?? out.floorsCenter);
  const windowText = text(c["окна"]);
  const win = pick(windowText, [[/трапец|тибет/, "tibet"], [/решёт|решет|бумаж/, "lattice"], [/арк|стрельч|кругл/, "arched"], [/узк|мал|бойниц/, "small"], [/ставн/, "shutters"]]);
  if (win) out.windows = win;
  if (windowText) out.arched = /арк|стрельч/.test(windowText);
  const details = text(c["детали"]) + " " + windowText;
  if (/ставн/.test(details)) out.shutters = 0.8;
  if (/нависа|выступающ\S* этаж/.test(details)) out.jetty = 0.28;
  const fronts = {
    nordic: "gable",
    maritime: "quay",
    elven: "leaf",
    dwarven: "forge",
    renaissance: "loggia",
    eastern: forms.includes("flat") ? "courtyard" : "gallery"
  };
  out.front = styleKey === "windtower" || /бадгир/.test(details) ? "windcatcher" : styleKey.startsWith("orc-camp-") ? "lodge" : /балкон|пергол/.test(details) ? "loggia" : fronts[era] ?? "plain";
  out.lanterns = /фонар|лампад|светильник/.test(details);
  const accents = {
    gallery: "#a43b25",
    courtyard: "#713d2d",
    leaf: "#458576",
    forge: "#b57839",
    loggia: "#62846a",
    quay: "#2b556a",
    windcatcher: "#277a93",
    lodge: "#72362b"
  };
  out.accent = accents[out.front] ?? st.timber;
  if (out.front !== "plain") {
    out.framed = false;
    out.jetty = 0;
  }
  if (out.front === "gable") {
    out.wall = "logs";
    out.ground = village ? "logs" : out.ground;
    out.floorsCenter = Math.min(3, out.floorsCenter);
  }
  if (out.front === "gallery") {
    out.over = 0.85;
    out.windows = "lattice";
  }
  if (out.front === "windcatcher" || out.front === "courtyard") {
    out.windows = "lattice";
    out.chimneys = 0;
  }
  if (village) {
    out.floorsEdge = 1;
    out.floorsCenter = Math.min(2, out.floorsCenter);
  }
  return out;
}
function cityProfile(style, state = "") {
  return __default[style] ?? {};
}
var localModels = {};
function planLandmarks(scene, k, marks, count) {
  const result = [];
  for (const site of scene.sites ?? []) {
    if (site.b < 0 || site.b >= count || !(site.L > 0 && site.W > 0)) continue;
    const name = site.name || marks.get(site.b) || "";
    const kind = site.kind === "townhall" ? "hall" : site.kind === "landmark" ? namedLandmark(name, true) : site.kind;
    if (!kind && !name) continue;
    marks.set(site.b, name);
    const role = (site.name && Object.hasOwn(localModels, site.name) ? localModels[site.name] : void 0) ?? kind ?? monumentKind(name, count) ?? "hall";
    result.push({ i: site.b, kind: role, x: site.x / k, z: site.y / k, L: site.L / k, W: site.W / k, rot: Math.atan2(-site.fx, site.fy) });
  }
  return result;
}
function namedLandmark(name, urban) {
  if (/собор|великий храм|главный храм|^храм /i.test(name) && urban) return "cathedral";
  if (/ратуш|магистрат/i.test(name)) return "hall";
  if (/замок|цитадел/i.test(name)) return "castle";
  if (/крытый рынок|рынок под крышей|торговый зал|рынок .* и шёлка/i.test(name)) return "market";
  if (/колокольн|звонниц|дозорная башня|башня .*/i.test(name)) return "belltower";
  return null;
}
var LANDMARK_SIZE = {
  cathedral: [52, 28],
  hall: [34, 20],
  castle: [48, 36],
  market: [24, 13],
  belltower: [9, 9]
};
function plazaFeature(profile, squares, style, enabled, existing, gridAt, roadAt, heightAt, inside, fillPoly) {
  if (!enabled || !squares.length) return null;
  const list = profile.доминанты?.join(" ") ?? "";
  const market = /рынок под крышей|крытый рынок|базар|торговые ряды/i.test(list);
  const kind = market ? "market" : /башн|звонниц|пагод/i.test(list) || style === "dragon" ? "belltower" : null;
  if (!kind || existing.some((m) => m.kind === kind)) return null;
  const free = (x, z) => gridAt(x, z) === 0 && roadAt(x, z) < 0.1 && heightAt(x, z) >= 0;
  const place = squareLandmark(squares, kind, free, heightAt, inside);
  if (place) fillPoly(landmarkFootprint(place), -1);
  return place;
}
function squareLandmark(squares, kind, free, heightAt, inside) {
  const sizes = kind === "belltower" ? [[8, 8], [6, 6]] : [[16, 9], [12, 7]];
  for (const [L2, W] of sizes) for (const ring of squares) {
    for (const sideDistance of [0, -2, -5, -9, -14, -20]) for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (length < 0.1) continue;
      const ux = dx / length, uz = dz / length;
      const offset = sideDistance === 0 ? W / 2 + 0.5 : sideDistance - W / 2;
      for (const along of [0.5, 0.28, 0.72]) {
        const mx = a[0] + dx * along, mz = a[1] + dz * along;
        const direction = inside([mx - uz * 0.2, mz + ux * 0.2], ring) ? 1 : -1;
        const x = mx - uz * offset * direction, z = mz + ux * offset * direction;
        const base = heightAt(x, z);
        let available = true;
        for (const u of [-L2 / 2 - 0.4, -L2 / 4, 0, L2 / 4, L2 / 2 + 0.4]) {
          for (const v2 of [-W / 2 - 0.4, 0, W / 2 + 0.4]) {
            const px = x + ux * u - uz * v2, pz = z + uz * u + ux * v2;
            if (!free(px, pz) || Math.abs(heightAt(px, pz) - base) > 1.3) available = false;
          }
        }
        if (available) return { kind, x, z, rot: Math.atan2(uz, ux) + (direction * offset < 0 ? 0 : Math.PI), L: L2, W };
      }
    }
  }
  return null;
}
function masonry(bucket, layer) {
  const { p, f, t } = bucket;
  const a = new THREE6.Vector3(), b = new THREE6.Vector3(), n = new THREE6.Vector3();
  for (let i = 0; i < p.length; i += 9) {
    a.fromArray(p, i);
    b.fromArray(p, i + 3).sub(a);
    n.fromArray(p, i + 6).sub(a).cross(b).normalize();
    const side = Math.abs(n.x) > Math.abs(n.z);
    const flat = Math.abs(n.y) > 0.78;
    for (let j = i; j < i + 9; j += 3) {
      f.push(p[j + (side && !flat ? 2 : 0)] / 3, p[j + (flat ? 2 : 1)] / 3, layer, 1);
      t.push(0, 0, 0);
    }
  }
}
function buildLandmark(m, env) {
  if (!Object.hasOwn(LANDMARK_SIZE, m.kind)) return null;
  const transverse = m.kind === "cathedral" && m.L > m.W * 1.18;
  const L2 = transverse ? m.W : m.L, W = transverse ? m.L : m.W;
  const { palette: st } = env;
  const era = resolveArchProfile(env.style, 0).era;
  const gothic = era === "gothic" || env.style === "empire";
  const romanesque = era === "medieval" && !gothic;
  const wood = era === "nordic" && env.style !== "grey";
  const alpine = era === "alpine";
  const pagoda = env.style === "dragon" || env.style === "paper";
  const domes = era === "renaissance" || era === "eastern" && !pagoda;
  const dark = wood ? "#29221d" : "#312a2b";
  const wall = alpine ? "#e5d6be" : st.wall;
  const lodge = new THREE6.LOD();
  lodge.name = "city-landmark-" + m.kind;
  const base = env.heightAt(m.x, m.z);
  lodge.position.set(m.x, base, m.z);
  lodge.rotation.y = -m.rot + (transverse ? Math.PI / 2 : 0);
  let top = 0;
  for (const close of [true, false]) {
    const solid = env.newBucket(), roof = env.newBucket();
    const box2 = (u, y, v2, l, h, w, color = wall) => {
      solid.box(u, y, v2, l, h, w, color);
    };
    const roofColor = gothic && m.kind === "cathedral" ? "#434859" : st.roof;
    const hip = (u, y, v2, l, w, rise, ridge = 0.64, swept = false) => {
      const A = [u - l / 2, y, v2 - w / 2], B = [u + l / 2, y, v2 - w / 2];
      const C2 = [u + l / 2, y, v2 + w / 2], D = [u - l / 2, y, v2 + w / 2];
      const E = [u - l * ridge / 2, y + rise, v2], F = [u + l * ridge / 2, y + rise, v2];
      if (swept) {
        const G2 = [u - l * 0.4, y + rise * 0.19, v2 - w * 0.38];
        const H = [u + l * 0.4, y + rise * 0.19, v2 - w * 0.38];
        const I = [u + l * 0.4, y + rise * 0.19, v2 + w * 0.38];
        const J = [u - l * 0.4, y + rise * 0.19, v2 + w * 0.38];
        roof.quad(A, B, H, G2, roofColor, 0.83);
        roof.quad(D, C2, I, J, roofColor, 0.83);
        roof.quad(B, C2, I, H, roofColor, 0.83);
        roof.quad(A, D, J, G2, roofColor, 0.83);
        roof.quad(G2, H, F, E, roofColor);
        roof.quad(J, I, F, E, roofColor);
        roof.tri(H, I, F, roofColor);
        roof.tri(G2, J, E, roofColor);
      } else {
        roof.quad(A, B, F, E, roofColor);
        roof.quad(D, C2, F, E, roofColor);
        roof.tri(B, C2, F, roofColor);
        roof.tri(A, D, E, roofColor);
      }
    };
    const dome = (u, y, v2, r) => {
      const bands = close ? 6 : 3;
      for (let i = 0; i < bands; i++) {
        const a = i * Math.PI / (2 * bands), b = (i + 1) * Math.PI / (2 * bands);
        roof.cyl(
          u,
          y + r * Math.sin(a),
          v2,
          r * Math.cos(a),
          r * (Math.sin(b) - Math.sin(a)),
          close ? 16 : 8,
          era === "eastern" ? "#599188" : st.roof,
          r * Math.cos(b),
          false
        );
      }
      return y + r;
    };
    const glass = "#223b50", brass = "#daae5c";
    const roundel = (x, y, z, radius, clock) => {
      const pt = (j, r, depth = 0) => [x + Math.sin(j * Math.PI / 12) * radius * r, y + Math.cos(j * Math.PI / 12) * radius * r, z + depth];
      for (let j = 0; j < 24; j++) {
        solid.tri([x, y, z], pt(j, 0.87), pt(j + 1, 0.87), clock ? "#eed8a0" : j % 4 < 2 ? glass : "#4b6578");
        solid.quad(pt(j, 0.87), pt(j + 1, 0.87), pt(j + 1, 1.08), pt(j, 1.08), clock ? brass : st.stone);
        if (j % 2 === 0) solid.quad(pt(j - 0.1, 0.86, 0.024), pt(j + 0.1, 0.86, 0.024), pt(j + 0.15, clock ? 0.7 : 0.15, 0.024), pt(j - 0.15, clock ? 0.7 : 0.15, 0.024), clock ? dark : st.pillar);
      }
      if (clock) for (const j of [3, 20]) solid.tri(pt(j, 0.76, 0.045), pt(j + 6, 0.07, 0.045), pt(j - 6, 0.07, 0.045), dark);
    };
    const opening = (u, y, v2, w, h, pointed, color = dark) => {
      solid.quad([u - w / 2, y, v2], [u + w / 2, y, v2], [u + w / 2, y + h * 0.64, v2], [u - w / 2, y + h * 0.64, v2], color);
      if (pointed) solid.tri([u - w / 2, y + h * 0.64, v2], [u + w / 2, y + h * 0.64, v2], [u, y + h, v2], color);
      else for (let j = 0; j < 5; j++) {
        const a = Math.PI * j / 5, b = Math.PI * (j + 1) / 5;
        solid.tri(
          [u, y + h * 0.64, v2],
          [u + Math.cos(a) * w / 2, y + h * (0.64 + 0.36 * Math.sin(a)), v2],
          [u + Math.cos(b) * w / 2, y + h * (0.64 + 0.36 * Math.sin(b)), v2],
          color
        );
      }
    };
    const tower = (u, v2, w, h, spire) => {
      if (romanesque) solid.cyl(u, -2.8, v2, w * 0.62, h + 2.8, close ? 12 : 7, wall);
      else box2(u, -2.8, v2, w, h + 2.8, w);
      box2(u, h - 0.8, v2, w * 1.12, 0.65, w * 1.12, wood ? st.stone : st.pillar);
      if (close) {
        const end = w * (romanesque ? 0.623 : 0.5);
        for (const side of [-1, 1]) {
          for (const dx of [-0.135, 0.135]) opening(u + w * dx, h - 4.1, v2 + side * (end + 0.03), w * 0.17, 2.85, gothic);
          if (!romanesque) {
            for (const s of [-1, 1]) box2(u + side * w * 0.454, -1, v2 + s * w * 0.454, w * 0.136, h + 0.7, w * 0.136, st.stone);
            if (m.kind !== "hall" && !pagoda) for (const level2 of [0.19, 0.58]) {
              const y = h * level2;
              const height = Math.min(3.6, h * 0.16);
              const face = v2 + side * (end + 0.042);
              opening(u, y, face, w * 0.32, height, gothic, st.stone);
              opening(u, y + 0.1, face + side * 0.04, w * 0.21, height - 0.32, gothic, glass);
              box2(u, y - 0.12, face, w * 0.4, 0.22, 0.32, st.pillar);
              box2(u, y, face + side * 0.06, 0.084, height * 0.72, 0.08, st.pillar);
              box2(u + side * end, y, v2, 0.12, height * 0.74, w * 0.14, glass);
            }
            box2(u + side * w * 0.503, h - 4, v2, 0.09, 2.38, w * 0.22, glass);
          }
        }
        for (const y of [h - 4.65, h * 0.51]) box2(u, y, v2, w * 1.13, 0.29, w * 1.13, wood ? st.timber : st.stone);
        if (m.kind === "hall") roundel(u, h - 6.55, v2 + end + 0.07, Math.min(w * 0.345, 1.48), true);
        if (!romanesque && !pagoda && !domes) {
          solid.cyl(u, h + spire - 0.12, v2, 0.13, 1.18, 6, brass, 0.03);
          if (gothic) for (const a of [-1, 1]) for (const b of [-1, 1]) {
            solid.cyl(u + a * w * 0.48, h - 0.4, v2 + b * w * 0.48, w * 0.115, spire * 0.31, 5, st.stone, 0);
          }
        }
      }
      if (pagoda) {
        hip(u, h * 0.44, v2, w * 1.58, w * 1.58, 1.6, 0.65, true);
        box2(u, h, v2, w * 0.69, h * 0.2, w * 0.69, wall);
        hip(u, h, v2, w * 1.42, w * 1.42, 2.1, 0.54, true);
        hip(u, h * 1.2, v2, w * 1.1, w * 1.1, spire * 0.42, 0.45, true);
        return h * 1.2 + spire * 0.42;
      }
      if (domes) return dome(u, h, v2, w * 0.58);
      const cap = gothic ? "#404556" : alpine ? m.kind === "castle" ? "#514248" : "#8a3026" : st.roof;
      const sides2 = romanesque ? close ? 12 : 8 : 4;
      roof.cyl(u, h, v2, w * 0.82, spire * 0.14, sides2, cap, w * 0.58, false, Math.PI / 4);
      roof.cyl(u, h + spire * 0.14, v2, w * 0.58, spire * 0.86, sides2, cap, 0, false, Math.PI / 4);
      return h + spire;
    };
    if (m.kind === "cathedral") {
      const h = THREE6.MathUtils.clamp(0.65 * L2 + 0.25 * W, 12, 24);
      const nave = L2 * 0.49, front = W * 0.438, aisle = h * 0.55;
      const pitch = h * (gothic || wood ? 0.42 : alpine ? 0.34 : 0.23);
      const width = Math.min(L2 * 0.258, W * 0.28);
      const transept = -W * 0.27;
      const skin = alpine ? "#963f32" : gothic ? "#434859" : st.roof;
      const crown2 = wood ? st.timber : st.pillar;
      box2(0, -3, 0, L2 * 0.89, 3.55, W * 0.91, st.stone);
      box2(0, 0.53, W * 0.05, nave, h - 0.53, front * 2 - W * 0.1);
      box2(0, 0.5, W * 0.05, L2 * 0.82, aisle, W * 0.71);
      box2(0, 0.48, transept, L2 * 0.93, h * 0.85, W * 0.22);
      hip(0, h * 0.85 + 0.45, transept, L2 * 0.985, W * 0.245, pitch * 0.85, 0.82, pagoda);
      const apse = Math.min(nave / 2, W * 0.165);
      solid.cyl(0, 0.52, -W * 0.296, apse, h * 0.8, close ? 14 : 8, wall);
      roof.cyl(0, h * 0.8 + 0.52, -W * 0.296, apse * 1.09, pitch, close ? 14 : 8, skin, 0, false);
      for (const sign2 of [-1, 1]) {
        const edge = sign2 * nave * 0.56;
        roof.quad([edge, h, -W * 0.36], [edge, h, front + 0.25], [0, h + pitch, front + 0.25], [0, h + pitch, -W * 0.36], skin);
        roof.quad(
          [sign2 * L2 * 0.435, aisle + 0.5, -W * 0.32],
          [sign2 * L2 * 0.435, aisle + 0.5, W * 0.41],
          [sign2 * nave / 2, h * 0.76, W * 0.41],
          [sign2 * nave / 2, h * 0.76, -W * 0.32],
          skin
        );
        const x = sign2 * L2 * 0.325;
        const height = h * (gothic ? 1.62 : alpine ? 1.53 : 1.38);
        top = tower(x, front - width * 0.47, width, height, h * (gothic ? 0.94 : wood || alpine ? 0.78 : 0.56));
        if (!close) continue;
        for (const t of [-0.29, -0.035, 0.095, 0.225]) {
          const z = W * t;
          box2(sign2 * L2 * 0.409, 0.45, z, 0.79, aisle + 0.44, 0.63, st.stone);
          box2(sign2 * L2 * 0.409, aisle + 0.8, z, 0.9, 0.25, 0.83, crown2);
          if (t < -0.1) continue;
          const bay = z + W * 0.055;
          for (const upper of [false, true]) {
            const x2 = sign2 * (upper ? nave / 2 : L2 * 0.41);
            const a = upper ? h * 0.775 : 1.95, b = upper ? h * 0.953 : aisle - 0.36;
            const d = W * 0.029;
            const p = (v2, y) => [x2 + sign2 * 0.035, y, bay + v2];
            solid.quad(p(-d, a), p(d, a), p(d, b - 0.65), p(-d, b - 0.65), glass);
            solid.tri(p(-d, b - 0.65), p(d, b - 0.65), p(0, b), glass);
            box2(x2, a, bay, 0.19, b - a, 0.095, crown2);
          }
          if (gothic) {
            const x1 = sign2 * L2 * 0.41, x2 = sign2 * nave / 2;
            solid.quad([x1, aisle, z], [x1, aisle + 1, z], [x2, h * 0.92, z], [x2, h * 0.85, z], crown2);
            solid.cyl(x1, aisle + 1, z, 0.52, 1.9, 4, st.stone, 0);
          }
        }
      }
      for (const z of [front, -W * 0.338]) solid.tri([-nave / 2, h, z], [nave / 2, h, z], [0, h + pitch, z], wall);
      if (domes) {
        const r = Math.min(L2 * 0.315, W * 0.23);
        solid.cyl(0, h, transept, r, pitch + 1.1, 12, wall);
        solid.cyl(0, h + pitch + 0.7, transept, r * 1.08, 0.45, 12, crown2);
        top = Math.max(top, dome(0, h + pitch + 1.1, transept, r * 1.06));
      } else if (wood || pagoda) {
        top = Math.max(top, tower(0, transept, width * 1.1, h * 1.45, pitch * 1.4));
      }
      if (close) {
        for (let i = 0; i < 3; i++) box2(0, -0.4, front + W * 0.01 * i, nave * 0.73, 0.96 - i * 0.17, W * 0.078, st.stone);
        const door = Math.min(3.35, nave * 0.39);
        opening(0, 0.54, front + 0.04, door * 1.34, 6, gothic, st.stone);
        opening(0, 0.54, front + 0.09, door * 1.15, 5.55, gothic, crown2);
        opening(0, 0.54, front + 0.14, door, 5, gothic);
        for (const q of [-0.5, 0, 0.5]) box2(q * door * 0.5, 0.52, front + 0.18, 0.1, 4.3, 0.11, st.timber);
        for (const side of [-1, 1]) {
          box2(side * door * 0.65, 0.53, front + 0.16, 0.32, 4.2, 0.38, crown2);
          box2(side * door * 0.65, 4.59, front + 0.16, 0.59, 0.28, 0.6, st.stone);
        }
        box2(0, h - 0.38, front, nave, 0.34, 0.4, crown2);
        for (const i of [-1, 0, 1]) opening(i * nave * 0.125, h + 0.21, front + 0.04, nave * 0.07, pitch * (i ? 0.29 : 0.47), gothic, glass);
        for (const i of [-1, 1]) {
          box2(i * door * 0.22, 1.9, front + 0.19, 0.48, 0.08, 0.1, brass);
          box2(i * door * 0.22, 3.2, front + 0.19, 0.48, 0.08, 0.1, brass);
        }
        roundel(0, h * 0.686, front + 0.075, Math.min(h * 0.163, nave * 0.254), false);
      }
    } else if (m.kind === "castle") {
      const h = Math.max(10, Math.min(18, W * 0.56));
      box2(0, -3, 0, L2 * 0.53, h + 3, W * 0.62);
      for (const side of [-1, 1]) {
        box2(side * L2 * 0.36, -3, 0, W * 0.09, h * 0.54 + 3, W * 0.65, st.stone);
        if (close) for (let j = -3; j <= 3; j++) {
          box2(side * L2 * 0.266, h * 0.65, j * W * 0.075, 0.12, h * 0.19, W * 0.04, glass);
          box2(side * L2 * 0.36, h * 0.54, j * W * 0.075, 0.79, 1.05, W * 0.043, st.stone);
          opening(j * L2 * 0.07, h * 0.65, side * (W * 0.31 + 0.04), L2 * 0.033, h * 0.19, gothic);
        }
      }
      if (close) {
        box2(0, -2, W * 0.38, 6.1, h * 0.65 + 2, W * 0.13, wall);
        opening(0, -0.05, W * 0.445 + 0.05, 4.6, 6, gothic, st.pillar);
        opening(0, -0.05, W * 0.445 + 0.1, 3.8, 5.6, gothic);
        for (let j = -2; j <= 2; j++) box2(j * 1.25, h * 0.65, W * 0.43, 0.7, 1.1, 0.8, st.stone);
      }
      hip(0, h, 0, L2 * 0.56, W * 0.67, h * 0.45);
      for (const side of [-1, 1]) {
        box2(0, -3, side * W * 0.34, L2 * 0.76, h * 0.54 + 3, W * 0.1, st.stone);
        top = tower(side * L2 * 0.36, W * 0.32, W * 0.24, h * 0.92, h * 0.47);
        tower(side * L2 * 0.36, -W * 0.32, W * 0.23, h * 0.92, h * 0.47);
        if (close) for (let j = -4; j <= 4; j++) box2(j * L2 * 0.078, h * 0.54, side * W * 0.37, L2 * 0.045, 1.05, 0.68, st.stone);
      }
      top = Math.max(top, h * 1.45, tower(-L2 * 0.12, -W * 0.105, W * 0.245, h * 1.45, h * 0.61));
    } else if (m.kind === "hall") {
      const h = Math.max(9, Math.min(14, W * 0.74));
      box2(0, -2.8, 0, L2 * 0.92, h + 2.8, W * 0.79);
      box2(0, h * 0.53, 0, L2 * 0.94, 0.36, W * 0.82, st.pillar);
      hip(0, h, 0, L2 * 0.97, W * 0.84, W * (gothic ? 0.43 : 0.23), 0.92);
      top = tower(L2 * 0.28, W * 0.24, W * 0.32, h * 1.92, h * 0.81);
      for (let i = -3; i <= 3; i++) {
        if (!close) {
          opening(i * L2 * 0.12, 0.3, W * 0.4, L2 * 0.076, h * 0.43, true);
          opening(i * L2 * 0.12, h * 0.6, W * 0.4, L2 * 0.046, h * 0.25, true);
          continue;
        }
        if (Math.abs(i * L2 * 0.12 - L2 * 0.28) < W * 0.16) continue;
        box2((i - 0.5) * L2 * 0.12, -0.5, W * 0.392, 0.34, h + 0.52, 0.41, st.stone);
        box2(i * L2 * 0.12, h * 0.59, W * 0.4, L2 * 0.07, 0.16, 0.36, st.pillar);
        opening(i * L2 * 0.12, 0.3, W * 0.396, L2 * 0.077, h * 0.45, gothic);
        opening(i * L2 * 0.12, h * 0.6, W * 0.396, L2 * 0.045, h * 0.25, gothic);
      }
    } else if (m.kind === "market") {
      const bazaar2 = era === "eastern" && !pagoda;
      const h = Math.max(bazaar2 ? 4.65 : 3.5, Math.min(6, W * 0.41));
      box2(0, -1.6, 0, L2 * 0.94, 1.87, W * 0.86, st.stone);
      for (const side of [-1, 1]) {
        const z = side * W * 0.34;
        for (let i = -2; i <= 2; i++) {
          const u = L2 * i * 0.215, post = W * 0.075;
          box2(u, 0.27, z, post, h, post, bazaar2 ? st.pillar : st.timber);
          if (close) {
            box2(u, h - 0.44, z, post * 1.58, 0.42, post * 1.58, st.stone);
            box2(u, 0.25, z, post * 1.33, 0.52, post * 1.33, st.stone);
          }
          if (i === 2 || !close) continue;
          const x = u + L2 * 0.1075;
          box2(x, 0.27, side * W * 0.235, L2 * 0.16, 0.92, W * 0.18, st.timber);
          for (let j = -1; j <= 1; j++) {
            const colors2 = ["#b14734", "#d2a545", "#497e77", "#dfcda0"];
            box2(x + j * L2 * 0.05, 1.2, side * W * 0.235, L2 * 0.047, 0.28, W * 0.175, colors2[(j + i + 4) % 4]);
          }
          if (bazaar2) {
            const arc = (j, r) => [x + r * Math.cos(j * Math.PI / 8), h - 1.42 + Math.sin(j * Math.PI / 8) * 1.32 * r / (L2 * 0.108), z + side * 0.085];
            for (let j = 0; j < 8; j++) {
              const a = arc(j, L2 * 0.108), b = arc(j + 1, L2 * 0.108);
              solid.quad(a, b, [b[0], h + 0.25, b[2]], [a[0], h + 0.25, a[2]], wall);
              solid.quad(a, b, arc(j + 1, L2 * 0.089), arc(j, L2 * 0.089), j % 2 ? st.stone : st.pillar);
            }
          }
        }
        box2(0, h - 0.13, z, L2 * 0.94, 0.4, W * 0.105, bazaar2 ? st.stone : st.timber);
      }
      if (bazaar2) {
        box2(0, h + 0.25, 0, L2, 0.52, W, wall);
        const r = Math.min(L2 * 0.155, W * 0.38);
        for (const i of [-1, 0, 1]) {
          solid.cyl(i * L2 * 0.32, h + 0.74, 0, r, 0.68, 8, st.pillar);
          top = dome(i * L2 * 0.32, h + 1.4, 0, r);
        }
      } else {
        hip(0, h + 0.27, 0, L2, W, W * 0.36, 0.87, pagoda);
        top = h + 0.27 + W * 0.36;
      }
    } else {
      const w = Math.min(L2, W) * 0.74, h = Math.max(9, Math.min(19, w * 2.14));
      box2(0, -2.6, 0, w * 1.23, 3.9, w * 1.23, st.stone);
      if (pagoda && m.kind === "belltower") {
        const red2 = "#87382b", tile = "#334747";
        let floor = 1.28;
        for (let tier = 0; tier < 4; tier++) {
          const r = w * (0.445 - tier * 0.058), e = r + w * 0.19;
          const height = tier === 0 ? 4.7 : 3.42;
          const y = floor + height, rise = tier === 3 ? 3.25 : 1.94;
          box2(0, floor, 0, 2 * r, height, 2 * r, tier ? "#e5c597" : wall);
          box2(0, y - 0.42, 0, 2 * r + 0.74, 0.49, 2 * r + 0.74, red2);
          for (let j = 0; j < 4; j++) {
            const a = j * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
            const p = (u, v2, h2) => [u * c - v2 * s, h2, v2 * c + u * s];
            const at = (u, v2, h2, dx, dy, dz, col) => solid.box(u * c - v2 * s, h2, v2 * c + u * s, dx, dy, dz, col, a);
            const n = close ? 6 : 2;
            for (let i = 0; i < n; i++) {
              const u = 2 * i / n - 1, v2 = 2 * (i + 1) / n - 1;
              const tip = (t) => y + 0.68 * t ** 4;
              const corner = (t) => p(t * e, e, tip(t));
              const bend = (t) => p(t * e * 0.68, e * 0.68, y + rise * 0.23 + t * t * 0.22);
              roof.quad(corner(u), corner(v2), bend(v2), bend(u), tile);
              roof.tri(bend(u), bend(v2), [0, y + rise, 0], tile);
              if (close) solid.quad(corner(u), corner(v2), p(v2 * e, e, tip(v2) - 0.115), p(u * e, e, tip(u) - 0.115), brass);
            }
            if (!close) continue;
            at(r, r, floor, 0.27, height, 0.27, red2);
            at(0, r + 0.04, floor + 0.62, 1.26 * r, height - 1.42, 0.09, glass);
            for (const d of [-0.62, -0.31, 0, 0.31, 0.62]) at(d * r, r + 0.115, floor + 0.57, 0.087, height - 1.32, 0.12, red2);
            at(0, r + 0.13, y - 1.36, r * 1.35, 0.09, 0.1, red2);
            if (tier) {
              at(0, r + 0.43, floor, 2 * r + 1, 0.19, 0.85, red2);
              at(0, r + 0.78, floor + 0.76, 2 * r + 1.6, 0.11, 0.12, brass);
              for (const i of [-1, 0, 1]) at(i * (r + 0.76), r + 0.78, floor, 0.095, 0.83, 0.095, red2);
            }
          }
          floor = y + (tier === 3 ? rise : 0.57);
        }
        solid.cyl(0, floor - 0.22, 0, 0.19, 2.1, 6, brass, 0.015);
        top = floor + 1.88;
      } else if (alpine && !close) {
        box2(0, 1.24, 0, w, h * 0.53, w);
        box2(0, h * 0.53 + 1.24, 0, w * 0.88, 3.85, w * 0.88, st.timber);
        hip(0, h * 0.53 + 5.09, 0, w * 1.32, w * 1.32, 3.9, 0.11);
        top = h * 0.53 + 8.99;
      } else if (alpine) {
        const beam = "#623b2b";
        box2(0, 1.24, 0, w, h * 0.53, w);
        const floor = 1.24 + h * 0.53;
        box2(0, floor - 0.2, 0, w * 1.22, 0.4, w * 1.22, beam);
        for (const a of [-1, 1]) for (const b of [-1, 1]) box2(a * w * 0.41, floor, b * w * 0.41, 0.43, 3.8, 0.43, beam);
        solid.cyl(0, floor + 1.05, 0, 1.07, 1.55, 10, "#947044", 0.61);
        solid.cyl(0, floor + 0.99, 0, 1.2, 0.16, 10, brass);
        box2(0, floor + 2.6, 0, 0.27, 1.2, 0.27, beam);
        box2(0, floor + 3.46, 0, w * 1.18, 0.42, w * 1.18, beam);
        hip(0, floor + 3.85, 0, w * 1.32, w * 1.32, 3.9, 0.11);
        top = floor + 7.75;
      } else top = tower(0, 0, w, h, w * (wood ? 1.18 : 1.35));
      if (close) opening(0, 1.31, w * (pagoda ? 0.47 : 0.51), w * 0.25, 2.25, gothic);
    }
    if (close) {
      masonry(solid, wood ? WALL.logs : alpine ? WALL.plaster : WALL.ashlar);
      masonry(roof, wood ? ROOF.shingle : gothic ? ROOF.slate : pagoda ? ROOF.pantile : ROOF.tile);
    }
    const level = new THREE6.Group();
    for (const [bucket, material] of [[solid, env.solidMat], [roof, env.roofMat]]) {
      const geometry = bucket.geometry();
      if (!geometry) continue;
      env.disposable.push(geometry);
      const mesh = new THREE6.Mesh(geometry, material);
      mesh.castShadow = close || !env.mobile;
      mesh.receiveShadow = true;
      level.add(mesh);
    }
    lodge.addLevel(level, close ? 0 : env.mobile ? 65 : 155, close ? 0 : 0.12);
  }
  env.scene.add(lodge);
  return base + top;
}
function landmarkFootprint({ x, z, rot, L: L2, W }) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [[-L2 / 2, -W / 2], [L2 / 2, -W / 2], [L2 / 2, W / 2], [-L2 / 2, W / 2]].map(([u, v2]) => [x + u * c - v2 * s, z + u * s + v2 * c]);
}
init_define_import_meta_env();
import * as T from "three";
var localStock = {
  fish: "fish",
  salt: "salt",
  furs: "bolts",
  grain: "bread",
  wood: "timber",
  reagents: "herbs",
  iron: "metal",
  silver: "metal",
  luxury: "bolts",
  copper: "metal",
  wine: "wine"
};
var exportsByName = [
  [/хлеб|зерн|пшениц|мук/, "bread"],
  [/рыб|улов|морепродукт/, "fish"],
  [/ткан|ш[её]лк|шерст|кож|мех|сукн/, "bolts"],
  [/вин[оа]|виноград|пив/, "wine"],
  [/желез|рудник|мед[ьи]|серебр|стал[ьи]|литейн/, "metal"],
  [/фрукт|финик|плод|яблок|сад[ыо]/, "fruit"],
  [/пряно|трав|зель|реагент|ча[йя]/, "herbs"],
  [/древес|лес|бр[её]вн/, "timber"],
  [/сол[ьи]/, "salt"]
];
function marketStock(good = "", economy = "") {
  const stock = /* @__PURE__ */ new Set();
  if (Object.hasOwn(localStock, good)) stock.add(localStock[good]);
  for (const [pattern2, type] of exportsByName) if (pattern2.test(economy.toLowerCase())) stock.add(type);
  if (stock.size < 2) {
    stock.add("bread");
    stock.add("fruit");
  }
  return [...stock];
}
function* stallRows(r, area) {
  const edges = r.map(([x, z], i) => {
    const [u, v2] = r[(i + 1) % r.length];
    const len = Math.hypot(u - x, v2 - z);
    return { x, z, len, tx: (u - x) / (len || 1), tz: (v2 - z) / (len || 1) };
  }).filter((e) => e.len >= 5).sort((a, b) => b.len - a.len);
  for (const offset of [2.4, 4.7, 7.8]) for (const { x, z, len, tx, tz } of edges) {
    const dx = tz * Math.sign(area), dz = -tx * Math.sign(area);
    const n = Math.min(7, Math.floor((len - 1) / 3.85));
    for (let j = 0; j < n; j++) {
      const along = len / 2 + (j - (n - 1) / 2) * 3.85;
      yield [x + tx * along - dx * offset, z + tz * along - dz * offset, dx, dz];
    }
  }
}
var oak = "#744128";
var rim = "#c28a4f";
var iron = "#393338";
var linen = "#ffe5ae";
function stall(b) {
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) b.box(s * 1.24, -0.25, t * 0.46, 0.09, 2.64, 0.09, oak);
    b.box(s * 1.24, 2.29, -0.17, 0.1, 0.09, 2.25, rim);
  }
  b.box(0, -0.26, 0, 2.46, 1.07, 0.88, oak);
  b.box(0, 0.8, 0, 2.72, 0.09, 1.08, rim);
  for (const h of [0.09, 0.65]) b.box(0, h, 0.45, 2.45, 0.08, 0.04, rim);
  for (const z of [-1.22, 0.9]) b.box(0, 2.29, z, 2.93, 0.078, 0.08, oak);
}
function awning(b, stripe) {
  for (let i = stripe; i < 9; i += 2) {
    const x = (i - 4.5) * 0.34, u = x + 0.34;
    for (const [z, y, v2, h] of [[-1.29, 2.38, -0.16, 2.77], [-0.16, 2.77, 0.99, 2.38], [0.99, 2.38, 1, 2.22]]) {
      b.quad([x, y, z], [x, h, v2], [u, h, v2], [u, y, z], "#ffffff");
    }
    b.tri([x, 2.22, 1], [x + 0.17, 2.105, 1.01], [u, 2.22, 1], "#ffffff");
  }
}
function stockModel(b, stock) {
  for (let i = -1; i <= 1; i++) {
    const x = 0.75 * i;
    for (const s of [-1, 1]) {
      b.box(x, 0.89, s * 0.39, 0.71, 0.12, 0.04, rim);
      b.box(x + s * 0.335, 0.89, 0, 0.04, 0.155, 0.75, oak);
    }
    if (stock === "bolts" || stock === "timber" || stock === "metal") {
      for (let j = 0; j < 4; j++) {
        const color = stock === "bolts" ? ["#387988", "#af4234", "#dfae50", "#5d4667"][j] : stock === "timber" ? rim : ["#7d7a76", "#a96841", "#dbcfb6"][i + 1];
        b.box(x, 0.89 + j * 0.101, 0, 0.55, 0.102, 0.63, color, j * 0.075);
        if (stock === "timber" && j === 0) for (const side of [-1, 1]) b.box(x + side * 0.176, 0.89, 0.316, 0.044, 0.41, 0.031, oak);
        if (stock === "bolts") b.box(x, 0.902 + j * 0.101, 0.29, 0.49, 0.06, 0.105, linen, j * 0.075);
      }
    } else if (stock === "wine" || stock === "herbs") {
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const c = ["#904437", "#c07444", "#446764"][i + 1], u = x + s * 0.15, v2 = t * 0.17;
        b.cyl(u, 0.89, v2, 0.109, 0.21, 7, c, 0.146);
        b.cyl(u, 1.1, v2, 0.146, 0.11, 7, c, 0.075);
        b.cyl(u, 1.21, v2, 0.072, 0.113, 7, linen, 0.081);
        if (stock === "herbs") for (const k of [-1, 0, 1]) b.cyl(u + k * 0.059, 1.32, v2, 0.06, 0.21 - Math.abs(k) * 0.06, 4, "#598241", 9e-3);
      }
    } else if (stock === "fish") {
      for (let j = -1; j <= 1; j++) {
        const v2 = j * 0.218;
        b.cyl(x, 0.9, v2, 0.078, 0.088, 7, "#96bbc5", 0.045);
        b.box(x, 0.913, v2, 0.4, 0.064, 0.139, "#b7d3d8");
        b.tri([x + 0.13, 0.942, v2], [x + 0.316, 0.975, v2 - 0.093], [x + 0.316, 0.975, v2 + 0.093], "#4c7887");
        b.cyl(x - 0.134, 0.977, v2, 0.021, 0.013, 5, iron);
      }
    } else {
      const bread = stock === "bread", c = bread ? "#eaac4b" : stock === "salt" ? "#e5ddd0" : ["#b52f20", "#a6b63c", "#ff9d24"][i + 1];
      for (let j = 0; j < 10; j++) {
        const u = x + (j < 9 ? j % 3 - 1 : 0) * 0.196, v2 = j < 9 ? (Math.floor(j / 3) - 1) * 0.201 : 0;
        b.cyl(u, j < 9 ? 0.932 : 1.095, v2, 0.108, 0.142, 6, c, 0.055);
      }
    }
  }
}
function sign(b, tailor2) {
  b.box(0, 0.84, 0.68, 0.074, 0.075, 1.5, iron);
  b.box(0, 0.38, 0.04, 0.15, 0.65, 0.1, iron);
  for (const z of [0.48, 1.14]) b.box(0, 0.44, z, 0.036, 0.43, 0.036, iron);
  b.box(0, -0.17, 0.81, 0.119, 0.75, 0.98, oak);
  b.box(0, -0.118, 0.81, 0.127, 0.65, 0.88, "#234144");
  if (tailor2) {
    b.box(0, 0.044, 0.81, 0.141, 0.32, 0.31, "#d58448");
    for (const y of [0.013, 0.36]) b.box(0, y, 0.81, 0.148, 0.046, 0.48, linen);
    for (let i = 0; i < 4; i++) b.box(0, 0.09 + i * 0.07, 0.81, 0.15, 0.026, 0.325, linen);
    return;
  }
  b.box(0, 0.015, 0.755, 0.14, 0.356, 0.32, "#ecad41");
  b.box(0, 0.35, 0.755, 0.145, 0.058, 0.381, linen);
  for (const h of [0.073, 0.26]) b.box(0, h, 0.99, 0.14, 0.035, 0.16, "#ecad41");
  b.box(0, 0.073, 1.067, 0.14, 0.22, 0.038, "#ecad41");
}
function clothesline(b) {
  for (const s of [-1, 1]) b.box(s * 2, -0.06, 0.31, 0.061, 0.14, 0.83, oak);
  for (let j = 0; j < 6; j++) {
    const x = (j - 3) * 2 / 3, u = x + 2 / 3, h = 0.046 * x * x - 0.2, k = 0.046 * u * u - 0.2;
    b.quad([x, h, 0.7], [u, k, 0.7], [u, k + 0.027, 0.7], [x, h + 0.027, 0.7], oak);
    const v2 = h - 0.64 - j % 3 * 0.153, c = [linen, "#a8b7b2", "#bb624b", "#f4e3ba"][j % 4];
    b.quad([x + 0.06, h, 0.7], [x + 0.09, v2, 0.85], [u - 0.045, v2 + 0.053, 0.84], [u - 0.06, k, 0.7], c);
  }
}
function barrel(b) {
  b.cyl(0, -0.09, 0, 0.31, 0.52, 10, oak, 0.366);
  b.cyl(0, 0.43, 0, 0.366, 0.46, 10, rim, 0.31);
  for (const h of [0.09, 0.42, 0.71]) b.cyl(0, h, 0, h === 0.42 ? 0.377 : 0.355, 0.053, 10, iron);
  b.cyl(0, 0.891, 0, 0.26, 0.01, 10, oak);
}
function bazaar(scene, mobile, stalls, signs, lines, barrels) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const groups = [];
  function batch(name, sites, range, draw2, tint = false, goods = false) {
    if (!sites.length) return;
    const bucket = new Bucket();
    draw2(bucket);
    const mesh = new T.InstancedMesh(bucket.geometry(), mat, sites.length);
    mesh.name = name;
    mesh.castShadow = !goods;
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    groups.push({ mesh, sites, limit: (range * (mobile ? 0.66 : 1)) ** 2, goods, tint });
  }
  batch("Прилавки", stalls, 380, stall);
  batch("Навесы", stalls, 380, (b) => awning(b, 0), true);
  batch("Полосы навесов", stalls.map((s) => ({ ...s, color: linen })), 380, (b) => awning(b, 1), true);
  for (const stock of new Set(stalls.map((s) => s.stock))) {
    batch("Товар " + stock, stalls.filter((s) => s.stock === stock), 69, (b) => stockModel(b, stock), false, true);
  }
  batch("Кружки", signs.filter((_, i) => i % 2), 95, (b) => sign(b, false));
  batch("Катушки", signs.filter((_, i) => !(i % 2)), 95, (b) => sign(b, true));
  batch("Бельё", lines, 95, clothesline);
  batch("Бочки", barrels, 57, barrel);
  const last = new T.Vector3(Infinity, 0, 0), m = new T.Matrix4(), color = new T.Color();
  let closed = false;
  return {
    update(camera, night) {
      if (camera.distanceToSquared(last) < 4 && closed === night > 0.55) return false;
      last.copy(camera);
      closed = night > 0.55;
      let dirty = false;
      for (const { mesh, sites, limit, goods, tint } of groups) {
        let n = 0;
        if (!goods || !closed) for (const s of sites) {
          if ((s.x - camera.x) ** 2 + (s.y - camera.y) ** 2 + (s.z - camera.z) ** 2 > limit) continue;
          mesh.setMatrixAt(n, m.makeRotationY(s.a).setPosition(s.x, s.y, s.z));
          if (tint) mesh.setColorAt(n, color.set(s.color));
          n++;
        }
        if (mesh.count !== n && mesh.castShadow) dirty = true;
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      return dirty;
    },
    dispose() {
      for (const { mesh } of groups) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.dispose();
      }
      mat.dispose();
    }
  };
}
init_define_import_meta_env();
import * as T2 from "three";
function skyline(scene, mobile, sites, heraldry, center, radius, underground) {
  const count = sites.length;
  const pole = new T2.InstancedMesh(new T2.CylinderGeometry(0.047, 0.075, 3.35, 5), new T2.MeshLambertMaterial({ color: "#76502e" }), count);
  const cloth = new T2.PlaneGeometry(3, 2, mobile ? 6 : 12, 2).translate(1.5, 2.1, 0);
  const dye = new T2.MeshLambertMaterial({ color: heraldry?.colors[0] ?? "#943c30", side: T2.DoubleSide });
  const flags = new T2.InstancedMesh(cloth, dye, count);
  flags.name = "Стяги";
  let disposed = false;
  if (count && heraldry && typeof document !== "undefined") {
    void Promise.resolve().then(() => (init_flag(), flag_exports)).then(async ({ flagImage: flagImage2 }) => {
      if (disposed) return;
      const image2 = await flagImage2(heraldry);
      if (!image2 || disposed) return;
      dye.map = new T2.Texture(image2);
      dye.map.colorSpace = T2.SRGBColorSpace;
      dye.map.needsUpdate = true;
      dye.color.set("#ffffff");
      dye.needsUpdate = true;
    });
  }
  const n = underground ? 0 : mobile ? 9 : 22;
  const wing = new T2.BufferGeometry();
  wing.setAttribute("position", new T2.Float32BufferAttribute([0, 0, 0.24, 0.26, 0.06, 0, 0, 0, -0.22, 0.26, 0.06, 0, 0.59, 0, -0.22, 0, 0, -0.22], 3));
  const flock = new T2.InstancedMesh(wing, new T2.MeshBasicMaterial({ color: "#352e2c", side: T2.DoubleSide }), n * 2);
  flock.name = "Птицы над городом";
  const meshes = [pole, flags, flock];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  const m = new T2.Matrix4(), pose = new T2.Object3D();
  const pos = cloth.attributes.position;
  return {
    tick(t, night, eye) {
      let shown = 0;
      for (const [x, y, z] of sites) {
        if ((x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 > (mobile ? 360 : 670) ** 2) continue;
        pole.setMatrixAt(shown, m.makeTranslation(x, y + 1.5, z));
        flags.setMatrixAt(shown++, m.makeRotationY(-0.44 + 0.09 * Math.sin(t * 1.6 + x)).setPosition(x, y, z));
      }
      flags.count = pole.count = shown;
      if (shown) {
        flags.instanceMatrix.needsUpdate = pole.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, x * 0.105 * Math.sin(3 * x - 4 * t + 0.21 * pos.getY(i)));
        }
        pos.needsUpdate = true;
        cloth.computeVertexNormals();
      }
      flock.count = night > 0.52 || eye.y > 320 ? 0 : n * 2;
      if (!flock.count) return;
      for (let i = 0; i < n; i++) {
        const d = Math.min(radius * 0.39, 64) + i % 7 * 2, a = t * 0.17 + i * 0.087 + Math.floor(i / 6) * 3;
        pose.position.set(center[0] + Math.cos(a) * d, 43 + Math.sin(t * 0.72 + i) * 1.6 + i * 0.43, center[1] + Math.sin(a) * d);
        for (let j = 0; j < 2; j++) {
          const side = j ? 1 : -1;
          pose.rotation.set(0, -a, side * (0.14 + 0.52 * Math.sin(11 * t + i)), "YXZ");
          pose.scale.x = side;
          pose.updateMatrix();
          flock.setMatrixAt(i * 2 + j, pose.matrix);
        }
      }
      flock.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      dye.map?.dispose();
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  };
}
init_define_import_meta_env();
import * as THREE7 from "three";
var gateSpan = (ux, uz, nx, nz, rd, depth) => {
  const px = -rd.dz, pz = rd.dx;
  const sp = Math.max(0.5, Math.abs(ux * px + uz * pz)), cp = Math.abs(nx * px + nz * pz);
  return Math.min(9, Math.max(2.2, (rd.e + depth * cp) / sp));
};
var WALL_HEIGHT = [7, 8.6, 10.6, 13.5, 20];
var gateTower = (rank) => 4.8 + rank * 0.75;
var OUTWORK = { len: 11, th: 1.8 };
function planWalls({ rank, material, wallLines, roads, heightAt, fillLine, fillPoly, hasWater, bridgeList, S, k, orcCamp, type }) {
  const wallProfile = (w, index) => {
    const citadel = index === S.citadel;
    const wood = orcCamp ? S.style !== "orc-camp-teeth" || !citadel : material === "частокол" || !material && (S.style === "fjord" || S.style === "norse");
    const earth = !citadel && !wood && (material === "земляной вал" || !material && ["redclay", "thatch", "yew"].includes(S.style));
    return {
      wood,
      earth,
      shrineFence: orcCamp && type === "temple",
      thickness: earth ? 8 : wood ? 1.4 : Math.max(1.8, Math.min(3.2, w.w / 2)) + rank * 0.45,
      towerR: Math.max(2.4, Math.min(4.4, S.tower / k * 0.9)) * (1 + rank * 0.16)
    };
  };
  const segCross = (a, b, c, d) => {
    const r = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
    if (Math.abs(r) < 1e-6) return null;
    const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / r;
    const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / r;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
  };
  const planned = (S.gates ?? []).map((g) => ({ ...g, x: g.x / k, z: g.y / k, w: g.w / k }));
  const gateAt = (x, z) => planned.find((g) => Math.hypot(g.x - x, g.z - z) < 0.4);
  const gateRoad = (cx, cz, nx, nz) => {
    const gate = gateAt(cx, cz);
    const length = gate && Math.hypot(gate.dx, gate.dy);
    if (gate && length) return { dx: gate.dx / length, dz: gate.dy / length, e: Math.max(2.2, gate.w / 2 + 0.16), off: 0 };
    let best = 1e9, dx = nx, dz = nz, e = 2.2;
    for (const q of roads) for (let s = 1; s < q.r.length; s++) {
      const a = q.r[s - 1], b = q.r[s], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L2 < 0.01) continue;
      const ex = (b[0] - a[0]) / L2, ez = (b[1] - a[1]) / L2;
      const t = Math.max(0, Math.min(L2, (cx - a[0]) * ex + (cz - a[1]) * ez));
      const d = Math.hypot(cx - a[0] - ex * t, cz - a[1] - ez * t);
      if (d < best - 0.01) {
        best = d;
        dx = ex;
        dz = ez;
        e = THREE7.MathUtils.clamp(q.w / 2 - 0.15, 1.4, 5);
      }
    }
    let off = 0, bridge = null;
    for (const B of bridgeList) {
      const px = cx - B.a[0], pz = cz - B.a[1], d = px * B.ux + pz * B.uz;
      if (d < -3 || d > B.L + 3 || Math.abs(-px * B.uz + pz * B.ux) > B.w / 2 + 1) continue;
      bridge = B;
      dx = B.ux;
      dz = B.uz;
    }
    if (dx * nx + dz * nz < 0) {
      dx = -dx;
      dz = -dz;
    }
    if (bridge) {
      e = Math.max(2.2, bridge.w / 2 - 0.65);
      off = (cx - bridge.a[0]) * -dz + (cz - bridge.a[1]) * dx;
    }
    return { dx, dz, e, off };
  };
  const openingWidth = (a, b, len, distance, thickness, wood) => {
    if (wood) return 4.2;
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
    return gateSpan(ux, uz, -uz, ux, gateRoad(a[0] + ux * distance, a[1] + uz * distance, -uz, ux), (thickness + 3.4) / 2);
  };
  const GATE = 4.2;
  const roadSegments = roads.flatMap(({ r }) => r.slice(1).map((b, i) => ({ a: r[i], b })));
  const crossingCache = /* @__PURE__ */ new Map();
  const gatesOn = (a, b, len) => {
    const cached = crossingCache.get(a);
    if (cached) return cached;
    const hits = [];
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
    for (const g of planned) {
      const along = (g.x - a[0]) * ux + (g.z - a[1]) * uz;
      const across = (g.z - a[1]) * ux - (g.x - a[0]) * uz;
      if (along >= 0 && along <= len && Math.abs(across) < 0.4) hits.push(along);
    }
    for (const road of roadSegments) {
      const t = segCross(a, b, road.a, road.b);
      if (t !== null && !hits.some((d) => Math.abs(d - t * len) < 3)) hits.push(t * len);
    }
    hits.sort((m, n) => m - n);
    crossingCache.set(a, hits);
    return hits;
  };
  const waterOn = (a, b, len) => {
    if (!hasWater || len < 2) return [];
    const out = [], st = 1.5, n = Math.ceil(len / st);
    let w0 = -1;
    for (let j = 0; j <= n; j++) {
      const f = len * j / n, wet = heightAt(a[0] + (b[0] - a[0]) * f / len, a[1] + (b[1] - a[1]) * f / len) < -0.2;
      if (wet && w0 < 0) w0 = f;
      if ((!wet || j === n) && w0 >= 0) {
        const w1 = wet ? f : f - len / n;
        if (w1 - w0 > 2 && w1 - w0 < 40) out.push([w0, w1]);
        w0 = -1;
      }
    }
    return out.filter(([w02, w1]) => !gatesOn(a, b, len).some((g) => g > w02 - GATE && g < w1 + GATE));
  };
  const spansOf = (a, b, gates, len, wet, th, wood) => {
    const cuts = gates.map((g) => {
      const width = openingWidth(a, b, len, g, th, wood);
      return [g - width, g + width];
    });
    for (const [w0, w1] of wet) cuts.push([w0 - 1.2, w1 + 1.2]);
    cuts.sort((m, n) => m[0] - n[0]);
    const spans = [];
    let cur = 0;
    for (const [c0, c1] of cuts) {
      if (c0 > cur) spans.push([cur, c0]);
      cur = Math.max(cur, c1);
    }
    if (cur < len) spans.push([cur, len]);
    return spans;
  };
  const gatePts = [];
  const outworks = [];
  const towerSpots = [];
  const cornerTowers = /* @__PURE__ */ new Set();
  wallLines.forEach((w, index) => {
    const { thickness: th, towerR, wood, shrineFence } = wallProfile(w, index);
    w.r.forEach((a, i) => {
      const b = w.r[(i + 1) % w.r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.5) return;
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
      const gates = gatesOn(a, b, len);
      for (const [s0, s1] of spansOf(a, b, gates, len, waterOn(a, b, len), th, wood)) {
        const half = th / 2 + 0.3;
        const point = (d, off) => [a[0] + ux * d - uz * off, a[1] + uz * d + ux * off];
        fillPoly([point(s0, -half), point(s1, -half), point(s1, half), point(s0, half)], -1);
      }
      for (const g0 of gates) {
        const cx = a[0] + ux * g0, cz = a[1] + uz * g0;
        if (gatePts.some(([x, z]) => Math.hypot(x - cx, z - cz) < 3)) continue;
        gatePts.push([cx, cz]);
        if (shrineFence) continue;
        const opening = openingWidth(a, b, len, g0, th, wood);
        const rad = wood ? 1.3 : gateTower(rank) / 2;
        for (const side of [-1, 1]) {
          const d = side * (wood ? 4 : opening + rad);
          const x = cx + ux * d, z = cz + uz * d;
          const depth = wood ? 1.3 : (th + 3.4) / 2;
          const point = (u, v2) => [x + ux * u - uz * v2, z + uz * u + ux * v2];
          fillPoly([point(-rad, -depth), point(rad, -depth), point(rad, depth), point(-rad, depth)], -1);
          towerSpots.push({ x, z, r: rad + 0.65 });
        }
        if (!wood && rank >= 2 && index !== S.citadel) {
          const g = gateAt(cx, cz);
          const c = w.r.reduce((q, p) => [q[0] + p[0] / w.r.length, q[1] + p[1] / w.r.length], [0, 0]);
          const vs = (c[0] - cx) * -uz + (c[1] - cz) * ux >= 0 ? -1 : 1;
          const nx = -uz * vs, nz = ux * vs, rd = gateRoad(cx, cz, nx, nz);
          const at = (u, v2) => [cx + ux * u + nx * v2, cz + uz * u + nz * v2];
          const far = (th + 3.4) / 2 + OUTWORK.len;
          const flat = [0, 0.5, 1].every((t) => Math.abs(heightAt(...at(0, far * t)) - heightAt(cx, cz)) < 1.6 && heightAt(...at(0, far * t)) > 0.3);
          if ((g?.main || rank >= 4) && flat && rd.dx * nx + rd.dz * nz > 0.94 && !bridgeList.some((B) => Math.hypot(B.a[0] - cx, B.a[1] - cz) < B.L + 20)) {
            outworks.push([cx, cz]);
            for (const side of [-1, 1]) {
              const u = side * (opening + 1);
              fillPoly([at(u - 1, 0), at(u + 1, 0), at(u + 1, far), at(u - 1, far)], -1);
              for (const t of [0.4, 0.7, 1]) towerSpots.push({ x: at(u, far * t)[0], z: at(u, far * t)[1], r: 3 });
            }
          }
        }
      }
    });
    w.r.forEach((a, i) => {
      const previous = w.r[(i + w.r.length - 1) % w.r.length];
      if (Math.hypot(a[0] - previous[0], a[1] - previous[1]) < 0.5 && i !== 0) return;
      if (shrineFence || wood && i % 3 !== 0 && index !== S.citadel) return;
      if (gatePts.some(([x, z]) => Math.hypot(x - a[0], z - a[1]) < GATE + towerR + 0.8)) return;
      cornerTowers.add(a);
      fillLine([a, [a[0] + 0.1, a[1]]], towerR * 2, -1);
      towerSpots.push({ x: a[0], z: a[1], r: towerR + 0.8 });
    });
  });
  return { gatesOn, waterOn, spansOf, gatePts, towerSpots, wallProfile, cornerTowers, gateRoad, gateAt, outworks };
}
function buildWalls({
  wallLines,
  heightAt,
  S,
  orcCamp,
  type,
  gatesOn,
  waterOn,
  spansOf,
  wallProfile,
  cornerTowers,
  gateRoad,
  gateAt,
  outworks,
  rank,
  bridgeAt,
  st,
  abandoned,
  detail,
  chunkAt,
  centerOf: centerOf2,
  mixHex: mixHex2,
  crenel,
  addStair,
  climbs,
  scene,
  solidMat,
  disposable,
  newBucket
}) {
  const flagSites = [];
  const beats = [];
  const dwStyle = S.style === "dwarf" || S.style === "deep";
  const gnStyle = S.style === "gnome";
  const elStyle = S.style === "elf" || S.style === "grove";
  const noronado = S.style === "hacienda";
  const waterGate = (a, ux, uz, w0, w1, th, wh, col, wood) => {
    const rot = Math.atan2(uz, ux), span = w1 - w0 + 2.4, m = (w0 + w1) / 2;
    const cx = a[0] + ux * m, cz = a[1] + uz * m, ch = chunkAt(cx, cz);
    const arch = 3.6;
    for (const sd of [-1, 1]) {
      const px = cx + ux * sd * (span / 2), pz = cz + uz * sd * (span / 2), py = Math.min(heightAt(px, pz), -0.6);
      ch.solid.box(px, py - 2, pz, 2.4, wh + 2 - py, th + 1.2, mixHex2(col, "#000", 0.06), rot);
    }
    ch.solid.box(cx, arch, cz, span, wh - arch, th, col, rot);
    ch.solid.box(cx, arch - 0.5, cz, span, 0.5, th + 0.4, mixHex2(col, "#000", 0.18), rot);
    if (!wood && detail >= 1) for (const sd of [1, -1]) crenel(ch, [cx - ux * (span / 2) + -uz * (th / 2) * sd, cz - uz * (span / 2) + ux * (th / 2) * sd], [cx + ux * (span / 2) + -uz * (th / 2) * sd, cz + uz * (span / 2) + ux * (th / 2) * sd], wh, col, 0.4);
    const IRON4 = wood ? "#3a2c20" : "#2b2a28", bars = Math.max(3, Math.round((span - 2.4) / 0.7));
    for (let j = 0; j <= bars; j++) {
      const f = -((span - 2.4) / 2) + (span - 2.4) * j / bars;
      ch.solid.box(cx + ux * f, -0.4, cz + uz * f, 0.16, arch - 0.1, 0.16, IRON4, rot);
    }
    for (const hy of [0.7, 2.2]) ch.solid.box(cx, hy, cz, span - 2.4, 0.16, 0.2, IRON4, rot);
  };
  const palisade = (r, isCit) => {
    const shrineFence = orcCamp && type === "temple";
    const logH = shrineFence ? 2.5 : isCit ? 5.2 : 4.4;
    const LOGS = ["#4a3828", "#3f2f21", "#55402c", "#46352a"];
    const roofW = mixHex2(st.roof[0], "#000", 0.1);
    const tower = (x, z, y, s, h, rot, ch) => {
      flagSites.push([x, y + h + 2.65, z]);
      ch.solid.box(x, y - 1.5, z, s, h + 1.5, s, mixHex2(st.wall, "#000", 0.1), rot);
      ch.solid.box(x, y + h, z, s + 0.6, 0.25, s + 0.6, st.timber, rot);
      ch.solid.cyl(x, y + h + 0.25, z, (s + 0.9) * 0.72, 2.4, 4, roofW, 0, false, rot + Math.PI / 4);
    };
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.5) continue;
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, nx = -uz, nz = ux;
      const gates = gatesOn(a, b, len), wet = waterOn(a, b, len);
      for (const [w0, w1] of wet) waterGate(a, ux, uz, w0, w1, 1.4, logH, st.timber, true);
      for (const [s0, s1] of spansOf(a, b, gates, len, wet, 1.4, true)) {
        const n = Math.max(1, Math.round((s1 - s0) / 0.85));
        for (let j = 0; j <= n; j++) {
          const f = s0 + (s1 - s0) * j / n;
          const x = a[0] + ux * f, z = a[1] + uz * f, y = heightAt(x, z), ch = chunkAt(x, z);
          const h = logH + j * 7919 % 5 * 0.12;
          if (detail >= 1) {
            const col = LOGS[(j + i) % LOGS.length];
            ch.solid.cyl(x, y - 1.5, z, 0.44, h + 1.5, 6, col, 0.44, false);
            ch.solid.cyl(x, y + h, z, 0.44, 0.85, 6, mixHex2(col, "#c8a878", 0.2), 0);
          } else if (j < n) {
            const f1 = s0 + (s1 - s0) * (j + 1) / n, x1 = a[0] + ux * f1, z1 = a[1] + uz * f1, y1 = heightAt(x1, z1);
            ch.solid.quad([x + nx * 0.4, y - 1.5, z + nz * 0.4], [x1 + nx * 0.4, y1 - 1.5, z1 + nz * 0.4], [x1 + nx * 0.4, y1 + h, z1 + nz * 0.4], [x + nx * 0.4, y + h, z + nz * 0.4], st.wall);
            ch.solid.quad([x1 - nx * 0.4, y1 - 1.5, z1 - nz * 0.4], [x - nx * 0.4, y - 1.5, z - nz * 0.4], [x - nx * 0.4, y + h, z - nz * 0.4], [x1 - nx * 0.4, y1 + h, z1 - nz * 0.4], mixHex2(st.wall, "#000", 0.1));
          }
        }
        if (detail >= 1 && s1 - s0 > 1) {
          const m = (s0 + s1) / 2, x = a[0] + ux * m - nx * 0.55, z = a[1] + uz * m - nz * 0.55;
          chunkAt(x, z).solid.box(x, heightAt(x, z) + logH * 0.62, z, s1 - s0, 0.28, 0.28, st.timber, Math.atan2(uz, ux));
        }
        if (!shrineFence && s1 - s0 >= 16 && stairCount++ % 3 === 0) {
          const rot = Math.atan2(uz, ux), rl = 2.7 / 0.42;
          const t1 = mixHex2(st.timber, "#000", 0.08), t2 = mixHex2(st.timber, "#000", 0.16);
          const m0 = (s0 + s1) / 2, wc = centerOf2(r), m0x = a[0] + ux * m0, m0z = a[1] + uz * m0;
          const isg = (wc[0] - m0x) * nx + (wc[1] - m0z) * nz >= 0 ? 1 : -1;
          for (const dir of [1, -1]) {
            const pm = dir > 0 ? s0 + 4.5 : s1 - 4.5, mx = a[0] + ux * pm, mz = a[1] + uz * pm;
            const hy = heightAt(mx, mz) + 2.7;
            const cx = mx + nx * isg * 1.9, cz = mz + nz * isg * 1.9;
            const ex = cx + ux * dir * 3, ez = cz + uz * dir * 3;
            if (!addStair(ex + ux * dir * rl, ez + uz * dir * rl, ex, ez, 2.2, hy - 0.15, t1, t2, 1.2, [0], true)) continue;
            const ax = cx - ux * 3.5, az = cz - uz * 3.5, bx = cx + ux * 3.5, bz = cz + uz * 3.5;
            const ch = chunkAt(cx, cz);
            ch.solid.box(cx, hy - 0.45, cz, 7, 0.4, 2.4, t1, rot);
            for (const sd of [-3.2, 3.2]) ch.solid.box(cx + ux * sd, heightAt(cx + ux * sd, cz + uz * sd) - 1.5, cz + uz * sd, 0.4, hy - 0.45 - heightAt(cx + ux * sd, cz + uz * sd) + 1.5, 2.2, t2, rot);
            climbs.push({ ax, az, bx, bz, w: 2.4, ya: hy, yb: hy });
            beats.push([[ax + ux, hy, az + uz], [bx - ux, hy, bz - uz]]);
            break;
          }
        }
      }
      for (const g0 of gates) {
        const cx = a[0] + ux * g0, cz = a[1] + uz * g0, y = heightAt(cx, cz), ch = chunkAt(cx, cz), rot = Math.atan2(uz, ux);
        if (shrineFence) {
          for (const sd of [-1, 1]) ch.solid.box(cx + ux * sd * 3, y - 0.4, cz + uz * sd * 3, 0.48, logH + 0.85, 0.48, st.timber, rot);
          ch.solid.box(cx, y + logH + 0.24, cz, 6.5, 0.25, 0.48, st.timber, rot);
        } else {
          for (const sd of [-1, 1]) tower(cx + ux * sd * 4, cz + uz * sd * 4, y, 2.6, logH + 2.6, rot, ch);
          ch.solid.box(cx, y + logH + 0.6, cz, 8.6, 0.7, 1.2, st.timber, rot);
          if (detail >= 1) for (const sd of [-1.4, 0, 1.4]) ch.solid.box(cx + ux * sd + nx * 0.7, y + logH - 0.1, cz + uz * sd + nz * 0.7, 0.42, 0.5, 0.6, "#d8d0bc", rot);
        }
        const pc = centerOf2(r), vs = (pc[0] - cx) * nx + (pc[1] - cz) * nz >= 0 ? -1 : 1;
        const gy = bridgeAt(cx, cz) ?? y;
        const rd = gateRoad(cx, cz, nx * vs, nz * vs);
        rd.e = Math.min(rd.e, 2.6);
        addGate(cx, cz, gy, ux, uz, nx * vs, nz * vs, 2.7, 0.7, logH - 0.2, mixHex2(st.timber, "#000", 0.2), "#2a2c30", rd);
      }
      if (cornerTowers.has(a)) {
        const y = heightAt(a[0], a[1]);
        tower(a[0], a[1], y, 3, logH + 3.4, Math.atan2(uz, ux), chunkAt(a[0], a[1]));
      }
    }
  };
  const wallColor = st.wall;
  const curtain = (s, a, b, c, d, start, end, col) => {
    const uv = (p, u) => [u / 3, p[1] / 3, WALL.ashlar, 1];
    s.triF(a, b, c, col, [0.65, 0.65, 1], [...uv(a, start), ...uv(b, end), ...uv(c, end)], [0, 0, 0]);
    s.triF(a, c, d, col, [0.65, 1, 1], [...uv(a, start), ...uv(c, end), ...uv(d, start)], [0, 0, 0]);
  };
  const drum = (s, x, y, z, rad, h, n, col, r2 = rad, rot = 0) => {
    const step2 = 2 * Math.PI / n;
    for (let i = 0; i < n; i++) {
      const p = (a, q, yy) => [x + Math.cos(a) * q, yy, z + Math.sin(a) * q];
      const a0 = rot + i * step2, a1 = a0 + step2;
      curtain(s, p(a0, rad, y), p(a1, rad, y), p(a1, r2, y + h), p(a0, r2, y + h), i * step2 * rad, (i + 1) * step2 * rad, col);
      s.tri([x, y + h, z], p(a1, r2, y + h), p(a0, r2, y + h), mixHex2(col, "#000", 0.14));
    }
  };
  const block = (s, x, y, z, sx, sy, sz, col, rot) => {
    const co = Math.cos(rot), si = Math.sin(rot);
    const p = (u, v2, yy) => [x + u * sx / 2 * co - v2 * sz / 2 * si, yy, z + u * sx / 2 * si + v2 * sz / 2 * co];
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([u, v2], i) => {
      const [u1, v1] = c[(i + 1) % 4], l = i % 2 ? sz : sx;
      curtain(s, p(u, v2, y), p(u1, v1, y), p(u1, v1, y + sy), p(u, v2, y + sy), 0, l, i % 2 ? mixHex2(col, "#000", 0.05) : col);
    });
    s.quad(p(-1, -1, y + sy), p(1, -1, y + sy), p(1, 1, y + sy), p(-1, 1, y + sy), mixHex2(col, "#000", 0.14));
  };
  const crown2 = (s, x, y, z, rad, col) => {
    const n = Math.max(8, Math.round(rad * 2.4));
    for (let m = 0; m < n; m++) {
      const q = m / n * 6.283;
      s.box(x + Math.cos(q) * rad, y, z + Math.sin(q) * rad, rad * 3.6 / n, 1.15, 0.5, col, q + 1.57);
    }
  };
  const gallery = (s, x, y, z, rad, h, n, col, rot = 0) => {
    drum(s, x, y - 0.9, z, rad * 1.02, 0.9, n, mixHex2(col, "#000", 0.2), rad * 1.17, rot);
    drum(s, x, y, z, rad * 1.17, h, n, col, rad * 1.17, rot);
    if (detail >= 1) for (let i = 0; i < n; i += 2) {
      const q = rot + (i + 0.5) / n * 6.283, d = rad * 1.17 * Math.cos(Math.PI / n) + 0.02;
      s.box(x + Math.cos(q) * d, y + h * 0.3, z + Math.sin(q) * d, 0.34, h * 0.48, 0.08, "#1c1713", q + 1.57);
    }
  };
  const gateList = [];
  const gateShut = (x, z) => {
    for (const g of gateList) {
      if (g.open >= 0.5) continue;
      const dx = x - g.x, dz = z - g.z;
      if (Math.abs(dx * g.ux + dz * g.uz) < g.pw && Math.abs(dx * g.nx + dz * g.nz) < g.hv + 0.3) return true;
    }
    return false;
  };
  const addGate = (cx, cz, y, ux, uz, nx, nz, pw, hv, doorH, col, band, rd, arch) => {
    if (gateList.some((g) => Math.hypot(g.x - cx, g.z - cz) < 3)) return;
    const px = -rd.dz, pz = rd.dx;
    let sp = ux * px + uz * pz;
    if (Math.abs(sp) < 0.5) sp = sp < 0 ? -0.5 : 0.5;
    const cp = nx * px + nz * pz;
    const t0 = (-rd.off - hv * cp) / sp;
    const leaves = [];
    const aOpen = Math.atan2(-rd.dz, rd.dx);
    for (const sd of [-1, 1]) {
      const t = (sd * rd.e - rd.off - hv * cp) / sp, L2 = Math.abs(t0 - t);
      if (L2 < 0.4) continue;
      const s = Math.sign(t0 - t), dirx = ux * s, dirz = uz * s;
      const b = newBucket();
      if (arch) {
        const top = (d2) => arch(Math.min(0.98, Math.abs(t + (t0 - t) * (d2 / L2)) / pw)) - 0.1;
        const m = 7, w = L2 - 0.04;
        for (let q = 0; q < m; q++) {
          const a = 0.02 + w * q / m, c = 0.02 + w * (q + 1) / m, ha = top(a), hc = top(c), k1 = mixHex2(col, q % 2 ? "#000" : "#fff", 0.07);
          for (const z of [-0.12, 0.12]) b.quad([a, 0, z], [c, 0, z], [c, hc, z], [a, ha, z], k1);
          b.quad([a, ha, -0.12], [c, hc, -0.12], [c, hc, 0.12], [a, ha, 0.12], band);
        }
        b.quad([L2 - 0.02, 0, -0.12], [L2 - 0.02, 0, 0.12], [L2 - 0.02, top(w), 0.12], [L2 - 0.02, top(w), -0.12], band);
        if (detail >= 1) {
          for (const hh of [0.45, doorH * 0.42, doorH * 0.8]) {
            b.box(L2 / 2, hh, 0, L2 * 0.96, 0.24, 0.32, band);
            for (let q = 1; q < 6; q++) b.box(L2 * q / 6, hh + 0.05, 0, 0.13, 0.14, 0.42, mixHex2(band, "#d8c9a0", 0.35));
          }
          b.cyl(L2 - 0.35, doorH * 0.36, 0, 0.2, 0.1, 8, "#b08a45");
        }
      } else b.box(L2 / 2, 0, 0, L2 - 0.04, doorH, 0.24, col);
      if (!arch && detail >= 1) {
        for (const hh of [0.5, doorH - 0.7]) b.box(L2 / 2, hh, 0, L2 * 0.96, 0.22, 0.32, band);
        const nb = Math.max(2, Math.round(L2 / 0.45));
        for (let q = 1; q < nb; q++) b.box(L2 * q / nb, 0.05, 0.125, 0.04, doorH - 0.1, 0.02, mixHex2(col, "#000", 0.25));
      }
      b.box(0.1, -0.05, 0, 0.3, doorH + 0.15, 0.36, mixHex2(band, col, 0.3));
      const geo = b.geometry();
      if (!geo) continue;
      geo.computeBoundingSphere();
      disposable.push(geo);
      const mesh = new THREE7.Mesh(geo, solidMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(cx + ux * t + nx * hv, y, cz + uz * t + nz * hv);
      const aClosed = Math.atan2(-dirz, dirx);
      let d = aOpen - aClosed;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      mesh.rotation.y = aClosed + d;
      scene.add(mesh);
      leaves.push({ mesh, a0: aClosed, a1: aClosed + d });
      const gap = pw - Math.abs(t);
      if (gap > 0.3 && Math.abs(t) < pw) {
        const m = (Math.abs(t) + pw) / 2 * Math.sign(t);
        chunkAt(cx, cz).solid.box(cx + ux * m + nx * hv, y - 0.5, cz + uz * m + nz * hv, gap, doorH + 0.5, 0.4, mixHex2(col, "#000", 0.15), Math.atan2(uz, ux));
      }
    }
    gateList.push({ x: cx, z: cz, y, ux, uz, nx, nz, pw, hv, h: doorH, open: 1, target: 1, manual: null, leaves });
  };
  const SOUTH = ["south", "ochre", "coral", "tuscan", "harbor", "azure", "dusk", "adobe", "desert", "redclay", "islands", "copper", "hacienda", "windtower"];
  const DARK3 = ["gloom", "night", "forge", "ash", "abyss"];
  const forms = {
    human: ["round", "square", "keep", "octagon"],
    dark: ["square", "keep", "octagon"],
    south: ["portal", "octagon", "square"],
    dwarf: ["square", "keep"],
    elf: ["elf"]
  };
  const gatehouse = (cx, cz, ux, uz, nx, nz, th, wh) => {
    if (gateList.some((g) => Math.hypot(g.x - cx, g.z - cz) < 3)) return;
    const y = bridgeAt(cx, cz) ?? heightAt(cx, cz), s = chunkAt(cx, cz).solid, rot = Math.atan2(uz, ux);
    const kind = dwStyle || gnStyle ? "dwarf" : elStyle ? "elf" : SOUTH.includes(S.style) ? "south" : DARK3.includes(S.style) ? "dark" : "human";
    const D = th + 3.4;
    const rd = gateRoad(cx, cz, nx, nz);
    const pw = gateSpan(ux, uz, nx, nz, rd, D / 2);
    const wc = wallColor, dk = "#1c1713";
    const at = (u, v2) => [cx + ux * u + nx * v2, cz + uz * u + nz * v2];
    const bx = (u, v2, h, sx, sh2, sz, col, r = 0) => s.box(...[at(u, v2)[0], y + h, at(u, v2)[1]], sx, sh2, sz, col, rot + r);
    const bl = (u, v2, h, sx, sh2, sz, col) => block(s, at(u, v2)[0], y + h, at(u, v2)[1], sx, sh2, sz, col, rot);
    const roofC = kind === "dark" ? "#34323a" : kind === "elf" ? "#4f8f72" : st.roof[0];
    const stoneC = mixHex2(st.stone, wc, 0.3);
    const main = gateAt(cx, cz)?.main;
    const list = forms[kind];
    const form = main ? list[0] : list[(gateList.length + Math.floor(Math.abs(cx * 7 + cz * 3))) % list.length];
    const top = Math.max(7, wh + (main ? 2.6 : 1.2) + rank * 0.4);
    const T10 = kind === "dwarf" ? gateTower(rank) + 0.4 : gateTower(rank);
    const cone = (u, v2, h, rad, rh, n, col = roofC, ro = 0) => {
      const [x, z] = at(u, v2);
      s.cyl(x, y + h, z, rad, rh * 0.16, n, col, rad * 0.8, false, ro);
      s.cyl(x, y + h + rh * 0.16, z, rad * 0.8, rh * 0.84, n, mixHex2(col, "#fff", 0.05), 0, false, ro);
      flagSites.push([x, y + h + rh, z]);
    };
    for (const sd of [-1, 1]) {
      if (kind === "elf") {
        const u2 = sd * (pw + 2), hh2 = wh + 6.5;
        s.cyl(cx + ux * u2, y - 3, cz + uz * u2, 2, hh2 + 3, 14, mixHex2(wc, "#ffffff", 0.18), 1.65);
        s.cyl(cx + ux * u2, y + hh2 - 0.2, cz + uz * u2, 2.35, 0.6, 14, stoneC);
        s.cyl(cx + ux * u2, y + hh2 + 0.4, cz + uz * u2, 2.5, 4.6, 14, roofC, 0, false);
        s.cyl(cx + ux * u2, y + hh2 + 5, cz + uz * u2, 0.12, 1.3, 5, "#d8c27a", 0.04);
        flagSites.push([cx + ux * u2, y + hh2 + 5, cz + uz * u2]);
        for (const v2 of [-1, 1]) bx(u2, v2 * 1.9, wh * 0.5, 0.3, 1.6, 0.12, dk);
        bx(sd * (pw + 0.7), 0, -3, 1.6, wh + 4.2, th + 1.6, wc);
        continue;
      }
      const u = sd * (pw + T10 / 2), ht = Math.max(9, wh + (kind === "dwarf" ? 2.6 : form === "keep" ? 0.6 : main ? 6.4 : 4.4) + rank * 0.8);
      if (form === "round" || form === "octagon") {
        const n = form === "round" ? 16 : 8, rad = T10 * 0.56, v0 = D * 0.2, [x, z] = at(u, v0), ro = rot + Math.PI / n;
        bl(u, -D * 0.1, -3, T10, top + 3, D * 0.8, wc);
        drum(s, x, y - 3, z, rad * 1.22, 5.2, n, mixHex2(wc, "#000", 0.1), rad, ro);
        drum(s, x, y, z, rad, ht, n, wc, rad, ro);
        gallery(s, x, y + ht, z, rad, 2.6, n, wc, ro);
        if (detail >= 1) for (const h of [0.36, 0.64]) for (const da of [-0.7, 0, 0.7]) {
          const q = Math.atan2(nz, nx) + da, d = rad * (form === "round" ? 1 : 0.98) + 0.02;
          s.box(x + Math.cos(q) * d, y + ht * h, z + Math.sin(q) * d, 0.3, 1.5, 0.12, dk, q + 1.57);
        }
        if (kind === "south") {
          crown2(s, x, y + ht + 2.6, z, rad * 1.12, wc);
          for (let i = 0; i < 4; i++) {
            const a0 = i / 4 * 1.57, a1 = (i + 1) / 4 * 1.57;
            s.cyl(x, y + ht + 2.6 + Math.sin(a0) * rad * 0.9, z, Math.cos(a0) * rad * 0.8, (Math.sin(a1) - Math.sin(a0)) * rad * 0.9, 12, roofC, Math.max(0.02, Math.cos(a1) * rad * 0.8), false);
          }
          flagSites.push([x, y + ht + 2.6 + rad * 0.9, z]);
        } else if (main || (gateList.length + sd) % 3 !== 0) cone(u, v0, ht + 2.6, rad * 1.34, rad * (kind === "dark" ? 3.6 : 2.7), n, roofC, ro);
        else {
          crown2(s, x, y + ht + 2.6, z, rad * 1.12, wc);
          flagSites.push([x, y + ht + 2.6, z]);
        }
        continue;
      }
      const hh = form === "portal" ? top : ht;
      bl(u, 0, -3, T10, hh + 3, D, wc);
      bl(u, 0, -3, T10 + 0.7, 4.6, D + 0.7, mixHex2(wc, "#000", 0.12));
      bx(u, 0, hh - 0.6, T10 + 0.9, 0.7, D + 0.9, stoneC);
      if (detail >= 1 && form !== "portal") for (const c0 of [-1.4, 0, 1.4]) bx(u + c0, D / 2 + 0.18, hh - 1.2, 0.35, 0.75, 0.35, stoneC);
      if (form === "portal") {
        const [x, z] = at(sd * (pw + T10 * 0.72), D * 0.3);
        drum(s, x, y - 2, z, T10 * 0.3, top + 7.5, 8, mixHex2(wc, "#fff", 0.1), T10 * 0.25);
        s.cyl(x, y + top + 5.4, z, T10 * 0.36, 0.45, 8, stoneC);
        for (let i = 0; i < 4; i++) {
          const a0 = i / 4 * 1.57, a1 = (i + 1) / 4 * 1.57, q = T10 * 0.34;
          s.cyl(x, y + top + 5.8 + Math.sin(a0) * q * 1.3, z, Math.cos(a0) * q, (Math.sin(a1) - Math.sin(a0)) * q * 1.3, 10, roofC, Math.max(0.02, Math.cos(a1) * q), false);
        }
        flagSites.push([x, y + top + 5.8 + T10 * 0.44, z]);
      } else if (form === "square") {
        if (kind === "human" || kind === "dark") cone(u, 0, hh, (T10 + 1.2) * 0.72, T10 * (kind === "dark" ? 1.9 : 1.35), 4, roofC, rot + Math.PI / 4);
        else {
          flagSites.push([at(u, 0)[0], y + hh, at(u, 0)[1]]);
          for (const f of [-1, 1]) crenel(chunkAt(cx, cz), at(u - T10 / 2 - 0.2, (D / 2 + 0.2) * f), at(u + T10 / 2 + 0.2, (D / 2 + 0.2) * f), y + hh + 0.1, wc, 0.5);
        }
      }
      if (detail >= 1) for (const v2 of [-1, 1]) for (const du of [-0.9, 0.9]) for (const h of rank >= 2 ? [0.36, 0.62] : [0.5]) bx(u + du, v2 * (D / 2 + 0.03), wh * h, 0.32, 1.5, 0.1, dk);
    }
    const big = 1 + rank * 0.17;
    const Hs = (kind === "dwarf" ? 4.1 : kind === "dark" ? 2.6 : kind === "elf" ? 3 : 2.9) * big;
    const rise = (kind === "dwarf" ? 0 : kind === "dark" ? 2.9 : kind === "elf" ? 3.6 : kind === "south" ? 2.2 : 2.4) * (kind === "elf" ? 1 : big);
    const round = kind === "south" || kind === "human" && form !== "keep" && S.style !== "empire";
    const sh = (t) => round ? Math.sqrt(Math.max(0, 1 - t * t)) : Math.pow(Math.max(0, 1 - t), kind === "elf" ? 0.55 : 0.7);
    const count = detail ? 16 : 8, depth = (th + 1.6) / 2;
    const pt = (u, v2, h) => [cx + ux * u + nx * v2, y + h, cz + uz * u + nz * v2];
    const vault = (v0, dep, cap) => {
      for (let i = 0; i < count; i++) {
        const a = -pw * Math.cos(Math.PI * i / count), b = -pw * Math.cos(Math.PI * (i + 1) / count);
        const ha = Hs + rise * sh(Math.abs(a) / pw), hb = Hs + rise * sh(Math.abs(b) / pw);
        const bevel = i === count / 2 || i === count / 2 - 1 ? 0.74 : 0.53;
        const color = kind === "elf" ? "#e6dcc0" : mixHex2(stoneC, wc, i % 2 ? 0.49 : 0.13);
        for (const sign2 of [-1, 1]) {
          const d = v0 + sign2 * dep, lip = d + sign2 * 0.14;
          curtain(s, pt(a, d, ha), pt(b, d, hb), pt(b, d, cap), pt(a, d, cap), a, b, wc);
          s.quad(pt(a, lip, ha), pt(b, lip, hb), pt(b, lip, hb + bevel), pt(a, lip, ha + bevel), color);
          s.quad(pt(a, d, ha + bevel), pt(b, d, hb + bevel), pt(b, lip, hb + bevel), pt(a, lip, ha + bevel), color);
        }
        s.quad(pt(a, v0 - dep - 0.14, ha), pt(b, v0 - dep - 0.14, hb), pt(b, v0 + dep + 0.14, hb), pt(a, v0 + dep + 0.14, ha), "#443b32");
      }
    };
    vault(0, depth, top);
    bx(0, 0, top - 0.17, pw * 2, 0.18, depth * 2, wc);
    if (form === "keep") {
      const w = 2 * pw + 2 * T10 - 1.2, h = Math.max(6.5, 5.5 + rank * 1.4), dd = D + 1.2;
      bl(0, 0, top, w, h, dd, wc);
      bx(0, 0, top + h, w + 1, 0.6, dd + 1, stoneC);
      if (detail >= 1) {
        for (let q = -Math.floor(w / 3); q <= Math.floor(w / 3); q++) for (const v2 of [-1, 1]) bx(q * 1.35, v2 * (dd / 2 + 0.25), top + h - 0.6, 0.4, 0.7, 0.5, stoneC);
        for (let q = -2; q <= 2; q++) for (const v2 of [-1, 1]) bx(q * w * 0.17, v2 * (dd / 2 + 0.03), top + h * 0.35, 0.8, 1.7, 0.1, dk);
      }
      if (kind === "dwarf") for (const f of [-1, 1]) crenel(chunkAt(cx, cz), at(-w / 2, f * dd / 2), at(w / 2, f * dd / 2), y + top + h + 0.6, wc, 0.6);
      else {
        const p = (u, v2, yy) => [at(u, v2)[0], y + yy, at(u, v2)[1]], e = 0.7, rh = dd * (kind === "dark" ? 1.15 : 0.8), y0 = top + h + 0.6;
        const A = p(-w / 2 - e, -dd / 2 - e, y0), B = p(w / 2 + e, -dd / 2 - e, y0), C0 = p(w / 2 + e, dd / 2 + e, y0), E = p(-w / 2 - e, dd / 2 + e, y0), F = p(-w * 0.28, 0, y0 + rh), G2 = p(w * 0.28, 0, y0 + rh);
        s.quad(A, B, G2, F, roofC);
        s.quad(E, C0, G2, F, roofC);
        s.tri(B, C0, G2, roofC);
        s.tri(A, E, F, roofC);
        for (const q of [-1, 1]) flagSites.push([at(q * w * 0.28, 0)[0], y + y0 + rh, at(q * w * 0.28, 0)[1]]);
      }
    } else if (form === "portal") {
      const w = 2 * pw + T10 * 1.3, h = 5 + rank * 1.2, v2 = D * 0.16;
      bl(0, v2, top, w, h, D * 0.7, mixHex2(wc, "#fff", 0.08));
      for (const [q, hh] of [[0.5, 0.5], [h - 1.3, 0.9]]) bx(0, v2, top + q, w + 0.3, hh, D * 0.7 + 0.3, roofC);
      if (detail >= 1) for (let q = -3; q <= 3; q++) {
        bx(q * w * 0.125, v2 + D * 0.35 + 0.04, top + 1.4, w * 0.085, h - 3.2, 0.1, q % 2 ? mixHex2(roofC, "#fff", 0.35) : mixHex2(roofC, "#000", 0.25));
      }
      for (const f of [-1, 1]) crenel(chunkAt(cx, cz), at(-w / 2, v2 + f * D * 0.35), at(w / 2, v2 + f * D * 0.35), y + top + h, wc, 0.5, 1.5);
    } else {
      if (kind === "dwarf") {
        bx(0, 0, Hs - 0.4, 2 * pw + 0.8, 0.9, th + 2.2, stoneC);
        if (detail >= 1) for (let q = -3; q <= 3; q++) bx(q * 0.62, th / 2 + 1.12, Hs + 0.9, 0.22, 0.5, 0.06, "#c9a24a");
      }
      if (kind !== "elf") for (const f of [1, -1]) crenel(chunkAt(cx, cz), at(-pw, (th / 2 + 0.7) * f), at(pw, (th / 2 + 0.7) * f), y + top, wc, 0.4, 1.5);
      else for (let q = -2; q <= 2; q++) s.cyl(cx + ux * q * 0.9, y + top, cz + uz * q * 0.9, 0.22, 1.5, 5, "#f0e8d0", 0.03);
      beats.push([[at(-pw + 0.6, 0)[0], y + top, at(-pw + 0.6, 0)[1]], [at(pw - 0.6, 0)[0], y + top, at(pw - 0.6, 0)[1]]]);
    }
    const cloth = kind === "dark" ? "#2a1a2a" : kind === "elf" ? "#3e7d5c" : st.shutter[0];
    if (main) {
      bx(0, 0, top - 0.28, 2 * pw + 0.7, 0.32, th + 2.2, stoneC);
      const front = form === "round" || form === "octagon" ? D * 0.2 + T10 * 0.56 : D / 2;
      for (const side of [-1, 1]) {
        bx(side * (pw + T10 / 2), front + 0.12, wh * 0.4, 1.5, wh * 0.46, 0.12, cloth);
        bx(side * (pw + T10 / 2), front + 0.2, wh * 0.86, 2, 0.16, 0.14, "#c7a25b");
        bx(side * (pw + T10 / 2), front + 0.2, wh * 0.4 + 0.3, 1.5, 0.2, 0.1, "#c7a25b");
      }
    }
    const gh = Hs + rise + 0.85;
    if (top - gh > 1.2) bx(0, th / 2 + 0.88, gh, 1.3, Math.min(1.7, top - gh - 0.3), 0.1, cloth);
    if (detail >= 1) for (const sd of [-1, 1]) {
      bx(sd * (pw + 0.4), D / 2 + 0.35, 2.4, 0.28, 0.5, 0.28, "#2b2824");
      chunkAt(cx, cz).glow.box(at(sd * (pw + 0.4), D / 2 + 0.35)[0], y + 2.95, at(sd * (pw + 0.4), D / 2 + 0.35)[1], 0.32, 0.38, 0.32, "#ffffff", rot);
    }
    if (detail >= 1 && kind !== "elf") {
      const nq = Math.floor((pw - 0.3) / 0.55);
      for (let q = -nq; q <= nq; q++) {
        const u = q * 0.55, hA = Hs + rise * sh(Math.abs(u) / pw);
        bx(u, 0, hA - 0.7, 0.12, 0.8, 0.12, "#2a2a2e");
        s.cyl(at(u, 0)[0], y + hA - 0.95, at(u, 0)[1], 0.01, 0.26, 4, "#2a2a2e", 0.1, false);
      }
    }
    const dc = kind === "dwarf" ? "#4a4f57" : kind === "elf" ? "#c9b98a" : mixHex2(st.timber, "#6b4526", 0.35);
    addGate(cx, cz, y, ux, uz, nx, nz, pw, th / 2 + 0.7, Hs - 0.2, dc, kind === "elf" ? "#9a8a5a" : "#2a2c30", rd, kind === "dwarf" ? void 0 : (t) => Hs + rise * sh(t));
    if (outworks.some((p) => Math.hypot(p[0] - cx, p[1] - cz) < 1)) {
      const v0 = D / 2, v1 = v0 + OUTWORK.len, low = wh * 0.62, wide = OUTWORK.th;
      for (const sd of [-1, 1]) {
        const u = sd * (pw + wide / 2 + 0.1);
        bl(u, (v0 + v1) / 2, -3, wide, low + 3, OUTWORK.len, wc);
        crenel(chunkAt(cx, cz), at(u + sd * (wide / 2 - 0.2), v0), at(u + sd * (wide / 2 - 0.2), v1), y + low, wc, 0.4);
        const [x, z] = at(sd * (pw + 1.6), v1);
        drum(s, x, y - 3, z, 2.1, low + 4.6, 10, wc);
        gallery(s, x, y + low + 1.6, z, 2.1, 1.6, 10, wc);
        if (kind === "south") {
          crown2(s, x, y + low + 3.2, z, 2.3, wc);
          flagSites.push([x, y + low + 3.2, z]);
        } else cone(sd * (pw + 1.6), v1, low + 3.2, 2.9, 4.8, 10);
        beats.push([[at(u, v0 + 1)[0], y + low, at(u, v0 + 1)[1]], [at(u, v1 - 2.4)[0], y + low, at(u, v1 - 2.4)[1]]]);
      }
      vault(v1 - 0.6, 0.8, Math.max(low, Hs + rise + 0.9));
      crenel(chunkAt(cx, cz), at(-pw, v1), at(pw, v1), y + Math.max(low, Hs + rise + 0.9), wc, 0.5, 1.5);
    }
  };
  let stairCount = 0;
  wallLines.forEach((w, wi) => {
    const r = w.r;
    if (r.length < 2) return;
    const profile = wallProfile(w, wi);
    if (profile.wood) return palisade(r, wi === S.citadel);
    if (abandoned && S.style === "sand") {
      for (let i = 0; i < r.length - 1; i++) {
        if (i % 5 === 2) continue;
        const [x, z] = r[i], [nx, nz] = r[i + 1];
        const y = Math.min(heightAt(x, z), heightAt(nx, nz)) - 0.15;
        chunkAt(x, z).solid.box((x + nx) / 2, y, (z + nz) / 2, Math.hypot(nx - x, nz - z), 1.3 + i % 4 * 0.58, 2.2, st.stone, Math.atan2(nz - z, nx - x));
      }
      return;
    }
    const isCit = wi === S.citadel;
    const wh = profile.earth ? 4.2 + rank * 0.6 : (WALL_HEIGHT[rank] + (isCit ? 2.4 : 0)) * (S.style === "gloom" ? 1.15 : 1);
    const mid = centerOf2(r);
    const { thickness: th, towerR } = profile;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.5) continue;
      const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, nx = -uz, nz = ux;
      const gates = gatesOn(a, b, len), wet = waterOn(a, b, len);
      const spans = spansOf(a, b, gates, len, wet, th, false);
      for (const [w0, w1] of wet) waterGate(a, ux, uz, w0, w1, th, wh, wallColor, false);
      for (const [s0, s1] of spans) {
        const L2 = s1 - s0, n = Math.max(1, Math.ceil(L2 / 7));
        const out = (mid[0] - (a[0] + ux * (s0 + L2 / 2))) * nx + (mid[1] - (a[1] + uz * (s0 + L2 / 2))) * nz >= 0 ? -1 : 1;
        const inset = towerR * 1.15 + 0.4, beat = [];
        const walkAt = (d) => {
          const x = a[0] + ux * d, z = a[1] + uz * d;
          beat.push([x, heightAt(x, z) + wh, z]);
        };
        if (L2 > inset * 2 + 4) {
          walkAt(s0 + inset);
          for (let j = 1; j < n; j++) {
            const d = s0 + L2 * j / n;
            if (d > s0 + inset + 1 && d < s1 - inset - 1) walkAt(d);
          }
          walkAt(s1 - inset);
          beats.push(beat);
        }
        for (let j = 0; j < n; j++) {
          const f0 = s0 + L2 * j / n, f1 = s0 + L2 * (j + 1) / n;
          const A = [a[0] + ux * f0, a[1] + uz * f0], B = [a[0] + ux * f1, a[1] + uz * f1];
          const ya = heightAt(A[0], A[1]), yb = heightAt(B[0], B[1]);
          const ch2 = chunkAt(A[0], A[1]);
          const o = th / 2;
          if (profile.earth) {
            const crest = o * 0.43;
            const bank = mixHex2(st.dirt, st.wall, 0.32);
            const p = (v2, off, y) => [v2[0] + nx * off, y, v2[1] + nz * off];
            for (const side2 of [-1, 1]) {
              ch2.solid.quad(
                p(A, side2 * o, heightAt(A[0] + nx * o * side2, A[1] + nz * o * side2) - 0.8),
                p(B, side2 * o, heightAt(B[0] + nx * o * side2, B[1] + nz * o * side2) - 0.8),
                p(B, side2 * crest, yb + wh),
                p(A, side2 * crest, ya + wh),
                bank
              );
            }
            ch2.solid.quad(p(A, -crest, ya + wh), p(B, -crest, yb + wh), p(B, crest, yb + wh), p(A, crest, ya + wh), mixHex2(bank, st.grass, 0.48));
            continue;
          }
          const A1 = [A[0] + nx * o, ya, A[1] + nz * o], B1 = [B[0] + nx * o, yb, B[1] + nz * o], A2 = [A[0] - nx * o, ya, A[1] - nz * o], B2 = [B[0] - nx * o, yb, B[1] - nz * o];
          const up = (v2, h) => [v2[0], v2[1] + h, v2[2]];
          const dn = (v2) => [v2[0], Math.min(v2[1] - 2, heightAt(v2[0], v2[2]) - 0.8), v2[2]];
          curtain(ch2.solid, dn(A1), dn(B1), up(B1, wh), up(A1, wh), f0, f1, wallColor);
          curtain(ch2.solid, dn(A2), dn(B2), up(B2, wh), up(A2, wh), f0, f1, mixHex2(wallColor, "#000", 0.08));
          ch2.solid.quad(up(A1, wh), up(B1, wh), up(B2, wh), up(A2, wh), mixHex2(wallColor, "#000", 0.2));
          const side = (v2, off, y) => [v2[0] + nx * off * out, y, v2[1] + nz * off * out];
          if (rank >= 1 || isCit) {
            const foot = 1 + rank * 0.25, hf = wh * 0.28;
            curtain(
              ch2.solid,
              [side(A, o + foot, 0)[0], Math.min(ya, heightAt(...[side(A, o + foot, 0)[0], side(A, o + foot, 0)[2]])) - 1, side(A, o + foot, 0)[2]],
              [side(B, o + foot, 0)[0], Math.min(yb, heightAt(...[side(B, o + foot, 0)[0], side(B, o + foot, 0)[2]])) - 1, side(B, o + foot, 0)[2]],
              side(B, o, yb + hf),
              side(A, o, ya + hf),
              f0,
              f1,
              mixHex2(wallColor, "#000", 0.12)
            );
            const band = mixHex2(st.stone, "#fff", 0.12);
            ch2.solid.quad(side(A, o + 0.32, ya + wh - 0.1), side(B, o + 0.32, yb + wh - 0.1), side(B, o + 0.32, yb + wh + 0.18), side(A, o + 0.32, ya + wh + 0.18), band);
            ch2.solid.quad(side(A, o, ya + wh - 0.55), side(B, o, yb + wh - 0.55), side(B, o + 0.32, yb + wh - 0.1), side(A, o + 0.32, ya + wh - 0.1), mixHex2(band, "#000", 0.2));
            ch2.solid.quad(side(A, o + 0.32, ya + wh + 0.18), side(B, o + 0.32, yb + wh + 0.18), side(B, o - 0.3, yb + wh + 0.18), side(A, o - 0.3, ya + wh + 0.18), band);
          }
          if (detail >= 1) {
            const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, my = (ya + yb) / 2, rot2 = Math.atan2(uz, ux);
            const on = (d, off) => [mx + ux * d + nx * off * out, mz + uz * d + nz * off * out];
            ch2.solid.box(...[on(0, o + 0.02)[0], my + wh * 0.6, on(0, o + 0.02)[1]], 0.3, 1.5, 0.1, "#1c1713", rot2);
            if (rank >= 2) for (let q = -2; q <= 2; q++) ch2.solid.box(...[on(q * 1.4, o + 0.2)[0], my + wh - 1.15, on(q * 1.4, o + 0.2)[1]], 0.36, 0.7, 0.5, mixHex2(st.stone, "#000", 0.12), rot2);
            if (rank >= 2 && (i + j) % 5 === 2) {
              ch2.solid.box(...[on(2, o + 0.12)[0], my + wh * 0.34, on(2, o + 0.12)[1]], 1.5, wh * 0.5, 0.08, st.shutter[0], rot2);
              ch2.solid.box(...[on(2, o + 0.16)[0], my + wh * 0.84, on(2, o + 0.16)[1]], 1.9, 0.14, 0.16, "#c7a25b", rot2);
            }
          }
          if (detail >= 1 || rank >= 3) {
            for (const sd of [1, -1]) crenel(ch2, [A[0] + nx * o * sd, A[1] + nz * o * sd], [B[0] + nx * o * sd, B[1] + nz * o * sd], (ya + yb) / 2 + wh, wallColor, 0.4);
          }
          const sh = towerR * 0.9 + 0.2;
          const fa = j === 0 ? sh : 0, fb = j === n - 1 ? sh : 0;
          if (f1 - f0 - fa - fb > 1) {
            const pa = f0 + fa, pb = f1 - fb;
            const ax2 = a[0] + ux * pa, az2 = a[1] + uz * pa, bx2 = a[0] + ux * pb, bz2 = a[1] + uz * pb;
            climbs.push({ ax: ax2, az: az2, bx: bx2, bz: bz2, w: th, ya: heightAt(ax2, az2) + wh, yb: heightAt(bx2, bz2) + wh });
          }
        }
        const sw = 2.6;
        if (!profile.earth && L2 >= wh / 0.72 + 6 && stairCount++ % 3 === 0) {
          const sc1 = mixHex2(st.timber, "#000", 0.08), sc2 = mixHex2(st.timber, "#000", 0.16);
          const wc = centerOf2(r), mm = a[0] + ux * (s0 + L2 / 2), mz0 = a[1] + uz * (s0 + L2 / 2);
          const isg = (wc[0] - mm) * nx + (wc[1] - mz0) * nz >= 0 ? 1 : -1;
          const off = isg * (th / 2 - 0.5 + sw / 2);
          let done = false;
          for (const slope of [0.5, 0.42, 0.6, 0.72]) {
            if (done) break;
            const rl = wh / slope, lo = s0 + 3, hi = s1 - 3, room = hi - lo - rl;
            if (room < 0) continue;
            for (const dir of [1, -1]) {
              if (done) break;
              for (const t of [0.5, 0, 1]) {
                const ps = dir > 0 ? lo + room * t : hi - room * t, pe = ps + dir * rl;
                if (gatesOn(a, b, len).some((g) => Math.abs(g - ps) < 6 || Math.abs(g - pe) < 6)) continue;
                const hEnd = heightAt(a[0] + ux * pe, a[1] + uz * pe) + wh;
                if (addStair(a[0] + ux * ps + nx * off, a[1] + uz * ps + nz * off, a[0] + ux * pe + nx * off, a[1] + uz * pe + nz * off, sw, hEnd, sc1, sc2, 2.5, [0], true)) {
                  done = true;
                  break;
                }
              }
            }
          }
        }
      }
      if (gates.length) {
        const wc = centerOf2(r);
        for (const g0 of gates) {
          const cx = a[0] + ux * g0, cz = a[1] + uz * g0;
          const vs = (wc[0] - cx) * nx + (wc[1] - cz) * nz >= 0 ? -1 : 1;
          gatehouse(cx, cz, ux, uz, nx * vs, nz * vs, th, wh);
        }
      }
      if (!cornerTowers.has(a)) continue;
      const ty = heightAt(a[0], a[1]), ch = chunkAt(a[0], a[1]), th2 = wh + 2.5 + rank * 1.1;
      const pitched = profile.earth || i % 3 === 0 && S.style !== "south" && !noronado;
      const shape = noronado || profile.earth ? "round" : ["round", "round", "square", "octagon"][(i * 5 + wi * 3) % 4];
      const sides2 = shape === "square" ? 4 : shape === "octagon" ? 8 : detail ? 14 : 8;
      const rot = shape === "square" ? Math.atan2(uz, ux) + Math.PI / 4 : 0;
      const rad = shape === "square" ? towerR * 1.24 : towerR;
      drum(ch.solid, a[0], ty - 3, a[1], rad * (rank ? 1.2 : 1.05), 3 + wh * 0.28, sides2, mixHex2(wallColor, "#000", 0.12), rad, rot);
      drum(ch.solid, a[0], ty, a[1], rad, th2, sides2, wallColor, rad, rot);
      let head = th2, wide = rad;
      if (rank >= 1 && !profile.earth) {
        gallery(ch.solid, a[0], ty + th2, a[1], rad, 2.3, sides2, wallColor, rot);
        head += 2.3;
        wide = rad * 1.17;
      }
      if (detail >= 1) for (let q = 0; q < 4; q++) {
        const c = q * 1.571 + (shape === "square" ? rot - Math.PI / 4 : 0.4), d = (shape === "square" ? rad * 0.707 : rad * 0.98) + 0.03;
        ch.solid.box(a[0] + Math.cos(c) * d, ty + wh * 0.55 + q % 2 * 1.6, a[1] + Math.sin(c) * d, 0.32, 1.4, 0.12, "#1c1713", c + 1.57);
      }
      if (i % 3 === 0) flagSites.push([a[0], ty + head + (pitched ? wide * 2.1 : 0), a[1]]);
      if (pitched) {
        ch.solid.cyl(a[0], ty + head, a[1], wide * 1.18, wide * 0.3, sides2, st.tower, wide * 0.96, false, rot);
        ch.solid.cyl(a[0], ty + head + wide * 0.3, a[1], wide * 0.96, wide * 1.8, sides2, st.tower, 0, false, rot);
      } else {
        if (detail >= 1) {
          if (shape === "square") for (let q = 0; q < 4; q++) {
            const p = (n) => [a[0] + Math.cos(rot + n * 1.571) * wide * 0.95, a[1] + Math.sin(rot + n * 1.571) * wide * 0.95];
            crenel(ch, p(q), p(q + 1), ty + head, wallColor, 0.5, 1.5);
          }
          else crown2(ch.solid, a[0], ty + head, a[1], wide * 0.94, wallColor);
        }
        beats.push([[a[0], ty + head, a[1]]]);
      }
    }
  });
  const updateGates = (x, z, camH, nightNow, dt, siege) => {
    for (const g of gateList) {
      const dh = Math.hypot(x - g.x, z - g.z);
      if (g.manual !== null && dh > 60) g.manual = null;
      const auto = nightNow < 0.5 || dh < 20 && camH < 30;
      g.target = siege ?? g.manual ?? auto ? 1 : 0;
      if (g.open === g.target) continue;
      g.open = g.target > g.open ? Math.min(g.target, g.open + dt / 1.5) : Math.max(g.target, g.open - dt / 1.5);
      const e = g.open * g.open * (3 - 2 * g.open);
      for (const lf of g.leaves) lf.mesh.rotation.y = lf.a0 + (lf.a1 - lf.a0) * e;
    }
  };
  const toggleGate = (o, d) => {
    for (let q = 0.5; q < 400; q += 0.5) {
      const x = o.x + d.x * q, y = o.y + d.y * q, z = o.z + d.z * q;
      if (y < heightAt(x, z) - 0.3) break;
      for (const g of gateList) {
        const dx = x - g.x, dz = z - g.z;
        if (Math.abs(dx * g.ux + dz * g.uz) < g.pw + 1 && Math.abs(dx * g.nx + dz * g.nz) < g.hv + 2 && y > g.y - 1 && y < g.y + g.h + 2) {
          g.manual = !(g.target > 0.5);
          return true;
        }
      }
    }
    return false;
  };
  return { gateShut, updateGates, toggleGate, flagSites, beats };
}
import * as THREE12 from "three";
init_define_import_meta_env();
var Heap = class {
  k = new Float32Array(4096);
  v = new Int32Array(4096);
  n = 0;
  push(key, val) {
    if (this.n === this.k.length) {
      const k = new Float32Array(this.n * 2), v2 = new Int32Array(this.n * 2);
      k.set(this.k);
      v2.set(this.v);
      this.k = k;
      this.v = v2;
    }
    let i = this.n++;
    while (i > 0) {
      const p = i - 1 >> 1;
      if (this.k[p] <= key) break;
      this.k[i] = this.k[p];
      this.v[i] = this.v[p];
      i = p;
    }
    this.k[i] = key;
    this.v[i] = val;
  }
  popKey = 0;
  popVal = 0;
  pop() {
    this.popKey = this.k[0];
    this.popVal = this.v[0];
    const key = this.k[--this.n], val = this.v[this.n];
    let i = 0;
    for (; ; ) {
      let c = i * 2 + 1;
      if (c >= this.n) break;
      if (c + 1 < this.n && this.k[c + 1] < this.k[c]) c++;
      if (this.k[c] >= key) break;
      this.k[i] = this.k[c];
      this.v[i] = this.v[c];
      i = c;
    }
    this.k[i] = key;
    this.v[i] = val;
  }
};
function buildStreets(o) {
  const { cell } = o;
  const gw = Math.ceil(o.W / cell), gh = Math.ceil(o.H / cell), n = gw * gh;
  const open = new Uint8Array(n);
  const off = cell > 2.2 ? [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3], [0, -0.42], [0, 0.42], [-0.42, 0], [0.42, 0]] : [[0, 0]];
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const x = (i + 0.5) * cell, z = (j + 0.5) * cell;
      let ok = 0;
      for (let t = 0; t < off.length && !ok; t++) if (o.free(x + off[t][0] * cell, z + off[t][1] * cell)) ok = 1;
      open[j * gw + i] = ok;
    }
  const clear = new Float32Array(n);
  const D = 1, DD = 1.414;
  for (let q = 0; q < n; q++) clear[q] = open[q] ? 1e6 : 0;
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const q = j * gw + i;
      if (i > 0) clear[q] = Math.min(clear[q], clear[q - 1] + D);
      if (j > 0) {
        clear[q] = Math.min(clear[q], clear[q - gw] + D);
        if (i > 0) clear[q] = Math.min(clear[q], clear[q - gw - 1] + DD);
        if (i < gw - 1) clear[q] = Math.min(clear[q], clear[q - gw + 1] + DD);
      }
    }
  for (let j = gh - 1; j >= 0; j--)
    for (let i = gw - 1; i >= 0; i--) {
      const q = j * gw + i;
      if (i < gw - 1) clear[q] = Math.min(clear[q], clear[q + 1] + D);
      if (j < gh - 1) {
        clear[q] = Math.min(clear[q], clear[q + gw] + D);
        if (i < gw - 1) clear[q] = Math.min(clear[q], clear[q + gw + 1] + DD);
        if (i > 0) clear[q] = Math.min(clear[q], clear[q + gw - 1] + DD);
      }
    }
  const cost = new Float32Array(n);
  const onRoad = new Uint8Array(n);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const q = j * gw + i;
      if (!open[q]) continue;
      const c = clear[q] * cell;
      onRoad[q] = o.roadAt((i + 0.5) * cell, (j + 0.5) * cell) > 0.4 ? 1 : 0;
      cost[q] = (1 + 7 / (c + 0.6)) * (onRoad[q] ? 0.3 : 1);
    }
  const cellOf = (p) => {
    const ci = Math.floor(p[0] / cell), cj = Math.floor(p[1] / cell);
    for (let r = 0; r < 14; r++)
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const i = ci + di, j = cj + dj;
          if (i >= 0 && j >= 0 && i < gw && j < gh && open[j * gw + i] && comp[j * gw + i] === bestComp) return j * gw + i;
        }
    return -1;
  };
  const comp = new Int32Array(n).fill(-1);
  let bestComp = -1, bestSize = 0;
  const stack = new Int32Array(n);
  for (let q0 = 0, id = 0; q0 < n; q0++) {
    if (!open[q0] || comp[q0] >= 0) continue;
    let sp2 = 0, size = 0;
    stack[sp2++] = q0;
    comp[q0] = id;
    while (sp2) {
      const q = stack[--sp2], i = q % gw, j = q / gw | 0;
      size++;
      if (i > 0 && open[q - 1] && comp[q - 1] < 0) {
        comp[q - 1] = id;
        stack[sp2++] = q - 1;
      }
      if (i < gw - 1 && open[q + 1] && comp[q + 1] < 0) {
        comp[q + 1] = id;
        stack[sp2++] = q + 1;
      }
      if (j > 0 && open[q - gw] && comp[q - gw] < 0) {
        comp[q - gw] = id;
        stack[sp2++] = q - gw;
      }
      if (j < gh - 1 && open[q + gw] && comp[q + gw] < 0) {
        comp[q + gw] = id;
        stack[sp2++] = q + gw;
      }
    }
    if (size > bestSize) {
      bestSize = size;
      bestComp = id;
    }
    id++;
  }
  let hub = 0, hubD = 1e30;
  for (let q = 0; q < n; q++) {
    if (comp[q] !== bestComp) continue;
    const d = (q % gw * cell - o.hub[0]) ** 2 + ((q / gw | 0) * cell - o.hub[1]) ** 2;
    if (d < hubD) {
      hubD = d;
      hub = q;
    }
  }
  const dist = new Float32Array(n);
  const parent = new Int32Array(n);
  const NBX = [1, -1, 0, 0, 1, 1, -1, -1], NBY = [0, 0, 1, -1, 1, -1, 1, -1], NBL = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
  const solve = () => {
    dist.fill(1e30);
    parent.fill(-1);
    const h = new Heap();
    dist[hub] = 0;
    h.push(0, hub);
    while (h.n) {
      h.pop();
      const q = h.popVal;
      if (h.popKey > dist[q]) continue;
      const i = q % gw, j = q / gw | 0;
      const dq = dist[q];
      for (let t = 0; t < 8; t++) {
        const dx = NBX[t], dy = NBY[t], l = NBL[t];
        const x = i + dx, y = j + dy;
        if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
        const w = y * gw + x;
        if (!open[w]) continue;
        if (dx && dy && (!open[j * gw + x] || !open[y * gw + i])) continue;
        const d = dq + cost[w] * l;
        if (d < dist[w]) {
          dist[w] = d;
          parent[w] = q;
          h.push(d, w);
        }
      }
    }
  };
  solve();
  const main = new Uint8Array(n);
  for (const p of o.mains) {
    let q = cellOf(p);
    while (q >= 0 && !main[q]) {
      main[q] = 1;
      q = parent[q];
    }
  }
  for (let q = 0; q < n; q++) if (main[q] && !onRoad[q]) cost[q] *= 0.55;
  solve();
  const traffic = new Uint16Array(n);
  const walk = (p, weight) => {
    let q = cellOf(p);
    if (q < 0 || parent[q] < 0) return;
    while (q >= 0) {
      traffic[q] = Math.min(65e3, traffic[q] + weight);
      q = parent[q];
    }
  };
  for (const p of o.mains) walk(p, 6);
  for (const p of o.doors) walk(p, 1);
  const sp = new Float32Array(n * 2);
  for (let q = 0; q < n; q++) {
    if (!traffic[q]) continue;
    let x = 0, y = 0, m = 0, w = q;
    for (let s = 0; s < 4 && w >= 0; s++, w = parent[w]) {
      x += w % gw + 0.5;
      y += (w / gw | 0) + 0.5;
      m++;
    }
    const cx = (q % gw + 0.5) * cell, cz = ((q / gw | 0) + 0.5) * cell;
    const sx = x / m * cell, sz = y / m * cell;
    const smooth3 = !onRoad[q] && o.free(sx, sz);
    sp[q * 2] = smooth3 ? sx : cx;
    sp[q * 2 + 1] = smooth3 ? sz : cz;
  }
  for (let q = 0; q < n; q++) clear[q] = Math.max(0, (clear[q] - 0.5) * cell);
  const chain = (q) => {
    const out = [];
    while (q >= 0 && out.length < 4e3) {
      out.push(q);
      q = parent[q];
    }
    return out;
  };
  const shortcutQueue = new Heap();
  const roadShortcut = (from, to, limit) => {
    const estimate = (q) => Math.hypot(q % gw - to % gw, (q / gw | 0) - (to / gw | 0));
    if (estimate(from) >= limit) return null;
    const queue = shortcutQueue;
    queue.n = 0;
    const found = /* @__PURE__ */ new Map([[from, { distance: 0, prev: -1 }]]);
    queue.push(estimate(from), from);
    for (let count = 0; queue.n && count < 256; count++) {
      queue.pop();
      const q = queue.popVal, distance = found.get(q).distance;
      if (q === to) {
        const path = [];
        for (let p = to; p >= 0; p = found.get(p).prev) path.push(p);
        return path.reverse();
      }
      const x = q % gw, z = q / gw | 0;
      for (let i = 0; i < 8; i++) {
        const dx = NBX[i], dz = NBY[i], xx = x + dx, zz = z + dz;
        if (xx < 0 || zz < 0 || xx >= gw || zz >= gh) continue;
        const next = zz * gw + xx;
        if (!onRoad[next] || dx && dz && (!open[z * gw + xx] || !open[zz * gw + x])) continue;
        const cost2 = distance + (i < 4 ? 1 : Math.SQRT2);
        if (cost2 >= (found.get(next)?.distance ?? Infinity)) continue;
        const total = cost2 + estimate(next);
        if (total >= limit) continue;
        found.set(next, { distance: cost2, prev: q });
        queue.push(total, next);
      }
    }
    return null;
  };
  const trip = (a, b) => {
    const ca = cellOf(a), cb = cellOf(b);
    if (ca < 0 || cb < 0 || ca !== hub && parent[ca] < 0 || cb !== hub && parent[cb] < 0) return null;
    const A = chain(ca), B = chain(cb);
    let i = A.length - 1, j = B.length - 1;
    while (i > 0 && j > 0 && A[i - 1] === B[j - 1]) {
      i--;
      j--;
    }
    let cells = [...A.slice(0, i + 1), ...B.slice(0, j).reverse()];
    const first = cells.findIndex((q) => onRoad[q]);
    let last = cells.length - 1;
    while (last > first && !onRoad[cells[last]]) last--;
    if (first >= 0 && last - first > 4) {
      let length = 0;
      for (let k = first + 1; k <= last; k++) {
        const d = Math.abs(cells[k] - cells[k - 1]);
        length += d === 1 || d === gw ? 1 : Math.SQRT2;
      }
      const shortcut = roadShortcut(cells[first], cells[last], length * 0.9);
      if (shortcut) cells = [...cells.slice(0, first), ...shortcut, ...cells.slice(last + 1)];
    }
    const step2 = Math.max(1, Math.round(2.4 / cell));
    const pts = [];
    const put = (q) => {
      const has = traffic[q] > 0;
      pts.push(has ? sp[q * 2] : (q % gw + 0.5) * cell, has ? sp[q * 2 + 1] : ((q / gw | 0) + 0.5) * cell);
    };
    for (let s = 0; s < cells.length; s += step2) put(cells[s]);
    put(cells[cells.length - 1]);
    return pts.length >= 4 ? new Float32Array(pts) : null;
  };
  return { gw, gh, cell, clearance: clear, traffic, sp, parent, main, trip };
}
init_define_import_meta_env();
import * as THREE8 from "three";
var pack = (hex) => parseInt(hex.slice(1), 16);
var shade = (hex, to, t) => "#" + new THREE8.Color(hex).lerp(new THREE8.Color(to), t).getHexString();
var BAY = 2.7;
var baysOf = (len) => Math.max(1, Math.min(9, Math.round(len / BAY)));
function offsetRing(r, d) {
  const o = r.reduce((s, [x, y], i) => {
    const [u, v2] = r[(i + 1) % r.length];
    return s + x * v2 - u * y;
  }, 0) > 0 ? 1 : -1;
  return r.map((p, i) => {
    const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const n1 = [(p[1] - a[1]) / l1 * o, -(p[0] - a[0]) / l1 * o], n2 = [(b[1] - p[1]) / l2 * o, -(b[0] - p[0]) / l2 * o];
    const m = [n1[0] + n2[0], n1[1] + n2[1]];
    const ml = Math.hypot(m[0], m[1]) || 1;
    const k = Math.min(1.6, 1 / Math.max(0.35, (m[0] * n1[0] + m[1] * n1[1]) / ml));
    return [p[0] + m[0] / ml * d * k, p[1] + m[1] / ml * d * k];
  });
}
function streetFront(h, top, rise) {
  const { ch, axis, frontage: style, base, detail, trim, stone, floors } = h;
  if (!style) return;
  const { front, accent } = style;
  const rot = Math.atan2(...axisDirection(axis));
  const middle = (axis.u0 + axis.u1) / 2;
  if (front === "windcatcher" && !rise && (floors > 1 || h.seed % 3 === 0)) {
    const [x, z] = axis.fromUV(middle, axis.hw * 0.45);
    ch.solid.box(x, top, z, 1.28, 2.45, 1.28, h.wallCol, rot);
    ch.solid.box(x, top + 2.45, z, 1.12, 0.72, 1.12, "#433c34", rot);
    ch.roof.box(x, top + 3.17, z, 1.52, 0.18, 1.52, accent, rot);
    if (detail) for (const u of [-0.54, 0.54]) for (const v2 of [-0.54, 0.54]) {
      const [a2, b2] = axis.fromUV(middle + u, axis.hw * 0.45 + v2);
      ch.solid.box(a2, top + 2.45, b2, 0.18, 0.72, 0.18, h.wallCol, rot);
    }
  }
  if (!detail) return;
  if (front === "leaf" && rise) {
    const [x, z] = axis.fromUV(middle, 0);
    ch.roof.cyl(x, top + rise - 0.2, z, 0.28, 1.7, 5, accent, 0.02);
  }
  const edge = h.edges[h.door];
  if (!edge || edge.hidden || edge.len < 2.4) return;
  const { a, b, n, len } = edge;
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const w = Math.min(4.6, len - 0.55), y = base + h.h0;
  const box2 = (u, v2, low, width, height, depth, color) => ch.solid.box(
    (a[0] + b[0]) / 2 + u * Math.cos(angle) + n[0] * v2,
    low,
    (a[1] + b[1]) / 2 + u * Math.sin(angle) + n[1] * v2,
    width,
    height,
    depth,
    color,
    angle
  );
  if (front === "gallery") {
    for (const sign2 of [-1, 1]) {
      box2(sign2 * w / 2, 0.12, base, 0.24, h.h0, 0.26, accent);
      box2(sign2 * w / 2, 0.26, y - 0.55, 0.44, 0.28, 0.54, trim);
    }
    box2(0, 0.3, y - 0.27, w + 0.58, 0.18, 0.72, accent);
    box2(0, 0.38, y - 0.09, w + 0.82, 0.16, 0.9, h.roofCol);
  } else if (front === "courtyard" || front === "windcatcher") {
    for (const side of [-1, 1]) {
      box2(side * 0.98, 0.11, base, 0.32, 2.52, 0.32, stone);
      for (let j = 0; j < 4; j++) box2(side * 0.98, 0.13, base + 0.42 + j * 0.56, 0.34, 0.2, 0.34, accent);
    }
    box2(0, 0.16, base + 2.52, 2.42, 0.25, 0.45, accent);
  } else if (front === "forge") {
    for (const side of [-1, 1]) {
      box2(side * w / 2, 0.15, base - 0.12, 0.62, top - base, 0.56, stone);
      box2(side * w / 2, 0.26, base, 0.88, 1.08, 0.8, trim);
    }
    box2(0, 0.19, top - 0.24, w + 0.85, 0.38, 0.72, accent);
  } else if (front === "quay") {
    box2(0, 0.72, top - 0.4, 0.22, 0.24, 1.64, trim);
    box2(0, 1.38, top - 1.26, 0.065, 0.89, 0.065, "#49362c");
    box2(0, 0.09, top - 1.77, 1.32, 1.36, 0.16, accent);
  } else if (front === "loggia" || front === "leaf") {
    const floor = Math.min(y, top) - 0.45;
    box2(0, 0.38, floor, w, 0.19, 0.85, stone);
    if (floors > 1) box2(0, 0.78, floor + 0.92, w, 0.13, 0.14, accent);
    for (const side of [-1, 1]) {
      box2(side * (w / 2 - 0.14), 0.68, base, 0.21, floor - base, 0.21, trim);
      if (floors > 1) box2(side * (w / 2 - 0.14), 0.77, floor, 0.14, 0.95, 0.14, accent);
    }
    if (front === "leaf") for (const side of [-1, 1]) {
      const p = (u, v2) => [(a[0] + b[0]) / 2 + u * Math.cos(angle) + n[0] * 0.7, v2, (a[1] + b[1]) / 2 + u * Math.sin(angle) + n[1] * 0.7];
      ch.solid.tri(p(side * (w / 2 - 0.14), floor - 1.35), p(side * (w / 2 - 0.14), floor), p(0, floor), accent);
    }
  } else if (front === "gable" || front === "lodge") {
    for (const side of [-1, 1]) {
      box2(side * w / 2, 0.16, base, 0.29, h.h0, 0.36, trim);
      box2(side * w / 2, 0.18, y - 0.66, 0.38, 0.3, 0.44, accent);
    }
    box2(0, 0.19, y - 0.33, w + 0.6, 0.3, 0.43, trim);
    if (front === "lodge") box2(w / 2, 0.37, base + 0.6, 0.62, 1.55, 0.09, accent);
  }
  if (style.lanterns && h.seed % 3 !== 0) {
    box2(w * 0.38, 0.32, base + 2.35, 0.13, 0.1, 0.7, trim);
    const x = (a[0] + b[0]) / 2 + w * 0.38 * Math.cos(angle) + n[0] * 0.55;
    const z = (a[1] + b[1]) / 2 + w * 0.38 * Math.sin(angle) + n[1] * 0.55;
    ch.glow.cyl(x, base + 1.93, z, 0.16, 0.42, 5, "#fff0c8");
  }
}
function axisDirection(axis) {
  const a = axis.fromUV(axis.u0, 0), b = axis.fromUV(axis.u1, 0);
  return [b[1] - a[1], b[0] - a[0]];
}
function buildHouseShell(h) {
  const { ch, r, edges, base, detail, floors, h0, fh, seed, heightAt, axis } = h;
  const { toUV, fromUV, u0, u1 } = axis;
  const eave = h0 + (floors - 1) * fh;
  const top = base + eave;
  const trim = pack(h.trim), shut = pack(h.shutter);
  const tint = [trim, shut, seed % 977];
  const jetty = detail >= 1 && floors > 1 ? h.jetty : 0;
  const upper = jetty > 0 ? offsetRing(r, jetty) : r;
  const hwTop = axis.hw + jetty;
  let form = h.form;
  const area = Math.abs(r.reduce((s, [x, y], i) => {
    const [u, v2] = r[(i + 1) % r.length];
    return s + x * v2 - u * y;
  }, 0) / 2);
  if ((form === "hip" || form === "pyramid" || form === "curved") && area < (u1 - u0) * axis.hw * 2 * 0.86) form = "gable";
  const gabled = form === "gable" || form === "steep";
  const rise = form === "flat" ? 0 : h.rise;
  streetFront(h, top, rise);
  const pitch = rise / hwTop;
  const topAt = (p) => top + (gabled ? Math.max(0, rise - Math.abs(toUV(p)[1]) * pitch) : 0);
  const panel = (a, b, off, t0, t1, y0, y1, col, uvx0, uvx1, v0, v1, wall, over2, k0 = 1, k1 = 1, y1b = y1, v1b = v1) => {
    const px = a[0] + (b[0] - a[0]) * t0 + off[0], pz = a[1] + (b[1] - a[1]) * t0 + off[1];
    const qx = a[0] + (b[0] - a[0]) * t1 + off[0], qz = a[1] + (b[1] - a[1]) * t1 + off[1];
    const A = [px, y0, pz], B = [qx, y0, qz], Cq = [qx, y1b, qz], D = [px, y1, pz];
    const o = over2 + 1;
    ch.solid.triF(A, B, Cq, col, [k0, k0, k1], [uvx0, v0, wall, o, uvx1, v0, wall, o, uvx1, v1b, wall, o], tint);
    ch.solid.triF(A, Cq, D, col, [k0, k1, k1], [uvx0, v0, wall, o, uvx1, v1b, wall, o, uvx0, v1, wall, o], tint);
  };
  const flatQuad = (a, b, c, d, col, wall, w, ht, k = 1) => {
    ch.solid.triF(a, b, c, col, [k, k, k], [0, 0, wall, 1, w, 0, wall, 1, w, ht, wall, 1], tint);
    ch.solid.triF(a, c, d, col, [k, k, k], [0, 0, wall, 1, w, ht, wall, 1, 0, ht, wall, 1], tint);
  };
  const Z = [0, 0];
  const winOver = h.windows ? h.framed ? h.shutters ? OVER.frameShutters : OVER.frameWindow : h.shutters && h.windows !== "tibet" && h.windows !== "lattice" ? OVER.shutters : OVER[h.windows] : h.framed ? OVER.frame : OVER.none;
  const groundOver = h.windows ? h.arched ? OVER.arched : h.shutters && h.windows === "window" ? OVER.shutters : OVER[h.windows] : OVER.none;
  edges.forEach((e, i) => {
    const a = r[i], b = r[(i + 1) % r.length];
    const au = upper[i], bu = upper[(i + 1) % r.length];
    const bays = baysOf(e.len), n = i !== h.door || bays % 2 ? bays : e.len / BAY > bays || bays > 7 ? bays > 7 ? bays - 1 : bays + 1 : bays - 1;
    const win = !e.hidden && e.len > 1.9;
    const shift = (seed + i * 37) % 50;
    const ga = heightAt(a[0], a[1]), gb = heightAt(b[0], b[1]);
    let low = Math.min(ga, gb) - 0.4;
    for (let d = 1.5; d < e.len; d += 1.5)
      low = Math.min(low, heightAt(a[0] + (b[0] - a[0]) * d / e.len, a[1] + (b[1] - a[1]) * d / e.len) - 0.4);
    if (detail === 0) {
      const foot = low < base - 0.85 ? base : low;
      panel(a, b, Z, 0, 1, foot, top, h.wallCol, shift, shift + n, (foot - base) / h0, floors, h.wall, win ? winOver : OVER.none, 0.96, 0.82);
      if (foot === base) panel(a, b, Z, 0, 1, Math.min(low, base - 0.5), base, h.stone, 0, e.len / 2.7, 0, 1, WALL.rubble, OVER.none);
    } else {
      const doorBay = i === h.door ? Math.floor(n / 2) : -1;
      const g1 = floors === 1 ? top - 0.45 : base + h0;
      const v1 = (g1 - base) / h0;
      const over2 = win ? h.framed && h.ground === h.wall ? winOver : groundOver : OVER.none;
      if (doorBay >= 0) {
        const doorOver = h.shop && n === 1 ? OVER.shop : h.arched ? OVER.archDoor : OVER.door;
        const t0 = doorBay / n, t1 = (doorBay + 1) / n;
        const side = h.shop ? OVER.shop : over2;
        if (doorBay > 0) panel(a, b, Z, 0, t0, base, g1, h.groundCol, shift, shift + doorBay, 0, v1, h.ground, side, 0.9, 1);
        panel(a, b, Z, t0, t1, base, g1, h.groundCol, 0, 1, 0, v1, h.ground, doorOver, 0.9, 1);
        if (doorBay + 1 < n) panel(a, b, Z, t1, 1, base, g1, h.groundCol, shift + doorBay + 1, shift + n, 0, v1, h.ground, side, 0.9, 1);
      } else panel(a, b, Z, 0, 1, base, g1, h.groundCol, shift, shift + n, 0, v1, h.ground, over2, 0.9, 1);
      if (floors === 1) {
        panel(a, b, Z, 0, 1, g1, top, h.groundCol, shift, shift + n, v1, 1, h.ground, over2, 1, 0.58);
      } else {
        const y0 = base + h0, yb = top - 0.45, vb = 1 + (yb - y0) / fh;
        panel(au, bu, Z, 0, 1, y0, yb, h.wallCol, shift, shift + n, 1, vb, h.wall, win ? winOver : h.framed ? OVER.frame : OVER.none);
        panel(au, bu, Z, 0, 1, yb, top, h.wallCol, shift, shift + n, vb, floors, h.wall, win ? winOver : h.framed ? OVER.frame : OVER.none, 1, 0.58);
        if (jetty > 0) {
          flatQuad([a[0], y0, a[1]], [b[0], y0, b[1]], [bu[0], y0, bu[1]], [au[0], y0, au[1]], h.trim, WALL.planks, e.len / 2.7, 0.2, 0.55);
          panel(au, bu, [e.n[0] * 0.03, e.n[1] * 0.03], 0, 1, y0 - 0.06, y0 + 0.14, h.trim, 0, e.len / 2.7, 0, 0.3, WALL.planks, OVER.none);
          if (detail >= 2 && !e.hidden) for (let k = 0; k <= n; k++) {
            const t = Math.max(0.04, Math.min(0.96, k / n));
            ch.solid.box(a[0] + (b[0] - a[0]) * t + e.n[0] * jetty * 0.5, y0 - 0.22, a[1] + (b[1] - a[1]) * t + e.n[1] * jetty * 0.5, 0.14, 0.2, jetty + 0.1, h.trim, Math.atan2(b[1] - a[1], b[0] - a[0]));
          }
        } else if (h.ground !== h.wall && !h.framed) panel(a, b, [e.n[0] * 0.05, e.n[1] * 0.05], 0, 1, y0 - 0.08, y0 + 0.1, shade(h.groundCol, "#ffffff", 0.2), 0, e.len / 2.7, 0, 0.2, WALL.ashlar, OVER.none);
      }
      const out = (d) => [e.n[0] * d, e.n[1] * d];
      const ph = base + 0.45;
      panel(a, b, out(0.09), -0.092 / e.len, 1 + 0.092 / e.len, low, ph, h.stone, 0, e.len / 2.2, 0, (ph - low) / 2.2, WALL.rubble, OVER.none, 0.75, 1, ph, (ph - low) / 2.2);
      if (!e.hidden) {
        const o = out(0.09);
        const ex = (b[0] - a[0]) / e.len * 0.092, ez = (b[1] - a[1]) / e.len * 0.092;
        flatQuad([a[0] + o[0] - ex, ph, a[1] + o[1] - ez], [b[0] + o[0] + ex, ph, b[1] + o[1] + ez], [b[0], ph + 0.05, b[1]], [a[0], ph + 0.05, a[1]], shade(h.stone, "#ffffff", 0.18), WALL.ashlar, e.len / 2.2, 0.1);
      }
    }
    if (gabled && rise > 0.05) {
      const va = toUV(au)[1], vb = toUV(bu)[1];
      const crosses = va > 0 !== vb > 0 && va !== vb;
      const parts = [au];
      if (crosses) {
        const t = va / (va - vb);
        parts.push([au[0] + (bu[0] - au[0]) * t, au[1] + (bu[1] - au[1]) * t]);
      }
      parts.push(bu);
      for (let s = 0; s + 1 < parts.length; s++) {
        const p = parts[s], q = parts[s + 1];
        const tp = topAt(p), tq = topAt(q);
        if (tp - top < 0.01 && tq - top < 0.01) continue;
        const w = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.7;
        panel(p, q, Z, 0, 1, top, tp, h.wallCol, 0, w, floors, floors + (tp - top) / fh, h.wall, OVER.none, 0.78, 0.9, tq, floors + (tq - top) / fh);
      }
      if (crosses && detail >= 1 && !e.hidden && rise > 2.3 && h.windows) {
        const t = va / (va - vb);
        const w = Math.min(0.42, 1.2 / e.len), y = top + 0.1;
        panel(au, bu, [e.n[0] * 0.04, e.n[1] * 0.04], t - w, t + w, y, y + Math.min(2.2, rise * 0.7), h.wallCol, shift, shift + 1, 0, 1, h.wall, OVER[h.windows], 0.88, 0.88);
      }
    }
    if (detail >= 2 && win && h.windows) {
      const rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const sill = h.framed ? h.trim : shade(h.stone, "#ffffff", 0.25);
      for (let fl = 0; fl < floors; fl++) {
        const A = fl && jetty > 0 ? au : a, B = fl && jetty > 0 ? bu : b;
        const ov = fl ? winOver : h.framed && h.ground === h.wall ? winOver : groundOver;
        const kind = ov === OVER.arched ? "arched" : ov === OVER.shutters || ov === OVER.frameShutters ? "shutters" : ov === OVER.frameWindow ? "window" : h.windows;
        const [x0, x1, y0, y1] = WIN_RECT[kind];
        const hh = fl ? fh : h0, by = fl ? base + h0 + (fl - 1) * fh : base;
        if (by + y1 * hh > top - 0.15) continue;
        for (let k = 0; k < n; k++) {
          if (fl === 0 && i === h.door && k === Math.floor(n / 2)) continue;
          if (fl === 0 && h.shop && i === h.door) continue;
          const t = (k + (x0 + x1) / 2) / n, ww = (x1 - x0) * e.len / n;
          const cx = A[0] + (B[0] - A[0]) * t, cz = A[1] + (B[1] - A[1]) * t;
          ch.solid.box(cx + e.n[0] * 0.09, by + y0 * hh - 0.14, cz + e.n[1] * 0.09, ww + 0.22, 0.09, 0.2, sill, rot);
          if (h.arched && ov === OVER.arched) ch.solid.box(cx + e.n[0] * 0.06, by + y1 * hh + 0.06, cz + e.n[1] * 0.06, ww * 0.5, 0.14, 0.14, sill, rot);
          if (kind === "tibet") ch.solid.box(cx + e.n[0] * 0.14, by + y1 * hh + 0.08, cz + e.n[1] * 0.14, ww + 0.45, 0.1, 0.34, h.trim, rot);
          if (kind === "shutters") {
            for (const s of [-1, 1]) {
              const edge = t + s * (x1 - x0) / 2 / n, wide = ww * 0.48 / e.len;
              const at = (tt, d, y) => [A[0] + (B[0] - A[0]) * tt + e.n[0] * d, y, A[1] + (B[1] - A[1]) * tt + e.n[1] * d];
              ch.solid.quad(at(edge, 0.05, by + y0 * hh), at(edge + s * wide, 0.2, by + y0 * hh), at(edge + s * wide, 0.2, by + y1 * hh), at(edge, 0.05, by + y1 * hh), h.shutter, 0.92);
            }
          }
          if (h.flowers && fl === Math.min(1, floors - 1)) {
            ch.solid.box(cx + e.n[0] * 0.2, by + y0 * hh - 0.3, cz + e.n[1] * 0.2, ww + 0.1, 0.17, 0.24, "#6b4a2c", rot);
            ch.solid.box(cx + e.n[0] * 0.2, by + y0 * hh - 0.13, cz + e.n[1] * 0.2, ww, 0.14, 0.2, h.flowers(), rot);
          }
        }
      }
    }
  });
  const roofY = (u, v2) => {
    if (form === "flat") return 0;
    const across = rise - Math.abs(v2) * pitch;
    return gabled ? across : Math.min(across, Math.min(u - u0, u1 - u) * pitch);
  };
  const result = { roofY, pitch, hwTop, form };
  const roofTint = [0, 0, seed % 977];
  const roofTri = (a, b, c, uv, k = h.roofK) => {
    const M2 = h.roofMat;
    ch.roof.triF(a, b, c, h.roofCol, [k, k, k], [uv[0], uv[1], M2, 1, uv[2], uv[3], M2, 1, uv[4], uv[5], M2, 1], roofTint);
  };
  const edgeCol = shade(h.roofCol, "#000000", 0.4);
  const fascia = (a, b) => {
    const d = h.roofMat === ROOF.thatch || h.roofMat === ROOF.turf ? 0.34 : 0.16;
    ch.solid.quad([a[0], a[1] - d, a[2]], [b[0], b[1] - d, b[2]], b, a, edgeCol);
  };
  const T10 = 1.6;
  if (form === "flat") {
    const tr = THREE8.ShapeUtils.triangulateShape(upper.map(([x, z]) => new THREE8.Vector2(x, z)), []);
    const col = shade(h.roofCol, h.wallCol, 0.35);
    for (const [i, j, m] of tr) {
      const P = (q) => [q[0], top, q[1]];
      ch.roof.triF(P(upper[i]), P(upper[j]), P(upper[m]), col, [0.95, 0.95, 0.95], [upper[i][0] / 2.4, upper[i][1] / 2.4, ROOF.slab, 1, upper[j][0] / 2.4, upper[j][1] / 2.4, ROOF.slab, 1, upper[m][0] / 2.4, upper[m][1] / 2.4, ROOF.slab, 1], roofTint);
    }
    if (detail >= 1) upper.forEach((a, i) => {
      const b = upper[(i + 1) % upper.length], e = edges[i];
      ch.solid.box((a[0] + b[0]) / 2 - e.n[0] * 0.16, top - 0.05, (a[1] + b[1]) / 2 - e.n[1] * 0.16, e.len + 0.32, 0.55, 0.32, shade(h.wallCol, "#000000", 0.08), Math.atan2(b[1] - a[1], b[0] - a[0]));
      ch.solid.box((a[0] + b[0]) / 2 - e.n[0] * 0.14, top + 0.5, (a[1] + b[1]) / 2 - e.n[1] * 0.14, e.len + 0.4, 0.09, 0.42, h.trim, Math.atan2(b[1] - a[1], b[0] - a[0]));
    });
    return result;
  }
  const ridgeBox = (ra, rb, y) => {
    if (detail < 1 || rb - ra < 0.6) return;
    const a = fromUV(ra + 0.05, 0), c = fromUV(rb - 0.05, 0);
    ch.solid.box((a[0] + c[0]) / 2, y - 0.09, (a[1] + c[1]) / 2, Math.hypot(c[0] - a[0], c[1] - a[1]), 0.2, 0.28, edgeCol, Math.atan2(c[1] - a[1], c[0] - a[0]));
  };
  const over = h.over;
  const slope = Math.sqrt(1 + pitch * pitch);
  if (gabled) {
    const ring = offsetRing(upper, over);
    const uv = ring.map(toUV);
    const P = (q) => {
      const w = fromUV(q[0], q[1]);
      return [w[0], top + rise - Math.abs(q[1]) * pitch + 0.03, w[1]];
    };
    let rU0 = 1e9, rU1 = -1e9;
    for (const sgn of [1, -1]) {
      const half = clipSide(uv, sgn);
      for (const q of half) if (Math.abs(q[1]) < 1e-4) {
        rU0 = Math.min(rU0, q[0]);
        rU1 = Math.max(rU1, q[0]);
      }
      if (half.length < 3) continue;
      const tris = THREE8.ShapeUtils.triangulateShape(half.map(([u, v2]) => new THREE8.Vector2(u, v2)), []);
      for (const [i, j, m] of tris) {
        const A = half[i], B = half[j], D = half[m];
        roofTri(P(A), P(B), P(D), [A[0] / T10, Math.abs(A[1]) * slope / T10, B[0] / T10, Math.abs(B[1]) * slope / T10, D[0] / T10, Math.abs(D[1]) * slope / T10]);
      }
    }
    if (detail >= 1) uv.forEach((a, i) => {
      const b = uv[(i + 1) % uv.length];
      if (a[1] > 0 !== b[1] > 0 && a[1] !== b[1]) {
        const t = a[1] / (a[1] - b[1]), m = [a[0] + (b[0] - a[0]) * t, 0];
        fascia(P(a), P(m));
        fascia(P(m), P(b));
      } else fascia(P(a), P(b));
    });
    ridgeBox(rU0, rU1, top + rise + 0.03);
    return result;
  }
  const curved = form === "curved";
  const jr = over + jetty;
  const a0 = u0 - jr, a1 = u1 + jr, hv = hwTop + over;
  const eaveY = top - over * pitch * (curved ? 0.25 : 0.7) + 0.03;
  const topY = top + rise + 0.03;
  const run = form === "pyramid" ? (a1 - a0) / 2 : Math.min(hv, (a1 - a0) / 2);
  const hvv = form === "pyramid" && a1 - a0 > hv * 2.4 ? hv * 1.2 : run;
  const r0 = a0 + hvv, r1 = a1 - hvv;
  const V = (u, v2, y) => {
    const w = fromUV(u, v2);
    return [w[0], y, w[1]];
  };
  const corners = [[a0, -hv], [a1, -hv], [a1, hv], [a0, hv]];
  const ridge = [[r0, 0], [r1, 0], [r1, 0], [r0, 0]];
  const lift = curved ? Math.min(0.65, rise * 0.3) : 0;
  const f = 0.52;
  const mid = corners.map((c, i) => [c[0] + (ridge[i][0] - c[0]) * f, c[1] + (ridge[i][1] - c[1]) * f]);
  const midY = eaveY + (topY - eaveY) * 0.34;
  const len = Math.hypot(hv, topY - eaveY);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const c0 = corners[i], c1 = corners[j];
    const along = (p) => (i % 2 === 0 ? p[0] : p[1]) / T10;
    if (!curved) {
      const A = V(c0[0], c0[1], eaveY), B = V(c1[0], c1[1], eaveY), Cq = V(ridge[j][0], ridge[j][1], topY), D = V(ridge[i][0], ridge[i][1], topY);
      roofTri(A, B, Cq, [along(c0), len / T10, along(c1), len / T10, along(ridge[j]), 0]);
      if (Math.abs(ridge[i][0] - ridge[j][0]) > 0.01) roofTri(A, Cq, D, [along(c0), len / T10, along(ridge[j]), 0, along(ridge[i]), 0]);
      if (detail >= 1) {
        fascia(A, B);
        if (detail >= 2) {
          const l = h.roofCol;
          ch.solid.quad(A, D, [D[0], D[1] + 0.12, D[2]], [A[0], A[1] + 0.14, A[2]], shade(l, "#000000", 0.3));
        }
      }
    } else {
      const cm = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2];
      const A = V(c0[0], c0[1], eaveY + lift), M2 = V(cm[0], cm[1], eaveY), B = V(c1[0], c1[1], eaveY + lift);
      const m0 = V(mid[i][0], mid[i][1], midY), m1 = V(mid[j][0], mid[j][1], midY);
      const low = len * (1 - f) / T10 + len / T10 * f, up = len * (1 - f) / T10;
      roofTri(A, M2, m0, [along(c0), low, along(cm), low, along(mid[i]), up]);
      roofTri(M2, m1, m0, [along(cm), low, along(mid[j]), up, along(mid[i]), up]);
      roofTri(M2, B, m1, [along(cm), low, along(c1), low, along(mid[j]), up]);
      const D = V(ridge[i][0], ridge[i][1], topY), Cq = V(ridge[j][0], ridge[j][1], topY);
      roofTri(m0, m1, Cq, [along(mid[i]), up, along(mid[j]), up, along(ridge[j]), 0]);
      if (Math.abs(ridge[i][0] - ridge[j][0]) > 0.01) roofTri(m0, Cq, D, [along(mid[i]), up, along(ridge[j]), 0, along(ridge[i]), 0]);
      if (detail >= 1) {
        fascia(A, M2);
        fascia(M2, B);
      }
    }
  }
  ridgeBox(r0, r1, topY);
  if (detail >= 1 && curved) for (const u of [r0, r1]) {
    const [x, z] = fromUV(u, 0);
    ch.solid.cyl(x, topY - 0.05, z, 0.16, 0.65, 4, edgeCol, 0.03);
  }
  if (detail >= 1 && form === "pyramid") {
    const [x, z] = fromUV((r0 + r1) / 2, 0);
    ch.solid.cyl(x, topY, z, 0.09, 0.9, 5, "#c9a64a", 0.01);
  }
  return result;
}
function clipSide(r, sign2) {
  const out = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    const da = a[1] * sign2, db = b[1] * sign2;
    if (da >= 0) out.push(a);
    if (da > 0 !== db > 0 && da !== db) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, 0]);
    }
  }
  return out;
}
init_define_import_meta_env();
import * as THREE9 from "three";
var weatherNames = { clear: "Ясно", cloud: "Пасмурно", fog: "Туман", rain: "Дождь", snow: "Снег" };
function climate(style, country = "") {
  if (style === "deep" || style === "cave") return [];
  if (["desert", "windtower", "adobe", "dusk", "redclay"].includes(style)) return ["clear", "cloud", "rain"];
  const result = ["clear", "cloud", "fog", "rain"];
  if (["cloud", "peak", "norse", "fjord", "alpine", "steppe", "dwarf", "gnome", "gloom", "empire", "highland", "plain"].includes(style)) result.push("snow");
  return result;
}
var cover = { clear: 0, cloud: 0.76, fog: 0.9, rain: 1, snow: 0.84 };
function cloudMap(random4) {
  const size = 128;
  const pixels = new Uint8Array(size * size);
  for (let n = 4, weight = 113; n <= 64; n *= 2, weight *= 0.56) {
    const cells = Float32Array.from({ length: n * n }, random4);
    const at = (i, j) => cells[i % n + j % n * n];
    const fade2 = (v2) => v2 * v2 * (3 - 2 * v2);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x * n / size, v2 = y * n / size, i = Math.floor(u), j = Math.floor(v2);
      const a = fade2(u - i), b = fade2(v2 - j);
      pixels[y * size + x] += (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) * weight + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b * weight;
    }
  }
  const map = new THREE9.DataTexture(pixels, size, size, THREE9.RedFormat);
  map.wrapS = map.wrapT = THREE9.RepeatWrapping;
  map.magFilter = THREE9.LinearFilter;
  map.minFilter = THREE9.LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
var cloudShader = `
  uniform sampler2D uClouds;
  uniform float uCover, uTime;
  uniform vec3 uCloudTint;
  vec3 cloudLayer(vec3 ray, vec3 base) {
    vec2 uv = ray.xz * (0.18 / max(0.10, ray.y + 0.06)) + vec2(uTime * 0.0016, 0.);
    float billow = texture2D(uClouds, uv).r;
    float density = smoothstep(0.49, 0.66, billow + uCover * 0.34);
    return mix(base, uCloudTint * (0.69 + billow * 0.48), density * smoothstep(0., 0.18, ray.y));
  }`;
function precipitation(scene, mobile, random4, disposable) {
  const count = mobile ? 560 : 1450;
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < positions.length; i += 6) {
    positions[i] = positions[i + 3] = random4() * 32;
    positions[i + 1] = positions[i + 4] = random4() * 20;
    positions[i + 2] = positions[i + 5] = random4() * 32;
  }
  const geo = new THREE9.BufferGeometry();
  geo.setAttribute("position", new THREE9.BufferAttribute(positions, 3));
  const uniforms = { time: { value: 0 }, snow: { value: 0 }, light: { value: 1 } };
  const mat = new THREE9.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time, snow;
      varying float alpha;
      void main(){
        float sway = sin(time * 1.4 + position.z);
        vec3 p = position + vec3(time * 1.7 + snow * sway, -time * mix(16., 1.8, snow), 0.);
        vec3 extent = vec3(32.,20.,32.);
        p = mod(p - cameraPosition, extent) - extent * 0.5;
        float tip = mod(float(gl_VertexID), 2.);
        p += tip * mix(vec3(0.046,-0.43,0.), vec3(0.021,-0.105,0.), snow);
        alpha = (1. - smoothstep(10.,16.,length(p))) * smoothstep(0.7,2.,length(p)) * mix(0.49,0.98,snow);
        gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float light;
      varying float alpha;
      void main() {
        gl_FragColor = vec4(vec3(.78,.87,1.) * light, alpha);
        #include <colorspace_fragment>
      }`
  });
  const drops = new THREE9.LineSegments(geo, mat);
  drops.frustumCulled = drops.visible = false;
  drops.renderOrder = 4;
  scene.add(drops);
  disposable.push(geo, mat);
  return (weather, t, night) => {
    drops.visible = weather === "rain" || weather === "snow";
    uniforms.time.value = t;
    uniforms.snow.value = weather === "snow" ? 1 : 0;
    uniforms.light.value = 1 - 0.72 * night;
  };
}
init_define_import_meta_env();
function frameCity(cam, target, center, radius, piers, bridges, keep, ground) {
  const [x, z] = center;
  const piersWithEnds = piers.filter((q) => q.r.length > 1);
  const pier = piersWithEnds[Math.floor(piersWithEnds.length / 2)]?.r;
  const crossing = bridges[0]?.r;
  let angle = 0.62;
  if (pier) {
    const end = pier[pier.length - 1];
    angle = Math.atan2(end[1] - z, end[0] - x) + 0.36;
  } else if (crossing?.length) {
    angle = Math.atan2(crossing[0][1] - z, crossing[0][0] - x) + 0.46;
  } else if (keep) angle = Math.atan2(z - keep[1], x - keep[0]) + 0.54;
  const tx = x + ((keep?.[0] ?? x) - x) * 0.14, tz = z + ((keep?.[1] ?? z) - z) * 0.14;
  const distance = radius * 1.37 * Math.min(1.75, Math.max(1, 1.1 / cam.aspect));
  const px = tx + Math.cos(angle) * distance, pz = tz + Math.sin(angle) * distance;
  target.set(tx, Math.max(0, ground(tx, tz)) + Math.min(radius * 0.05, 12), tz);
  cam.position.set(px, Math.max(ground(px, pz) + 32, target.y + Math.max(33, distance * 0.61)), pz);
}
function frameStreet(cam, grid, ground, square) {
  const { x, y, z } = cam.position;
  let best = -Infinity;
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, dx = Math.sin(a), dz = Math.cos(a);
    let d = 1, frontage = 0;
    for (; d <= 65; d++) {
      const px = x + dx * d, pz = z + dz * d, cell = grid(px, pz);
      if (cell !== 0 && cell !== -3) break;
      if (d < 26 && d % 3 === 0) for (const w of [-8, 8]) {
        if (grid(px + dz * w, pz - dx * w) > 0) frontage++;
      }
    }
    const score = Math.min(d, 40) + frontage * 0.95 + Math.min(d, 12) * 0.5 - Math.min(8, Math.hypot(x + dx * 14 - square[0], z + dz * 14 - square[1]) * 0.18);
    if (score <= best) continue;
    best = score;
    const reach = Math.min(22, d);
    const rise = ground(x + dx * reach, z + dz * reach) - y + 1.68;
    cam.rotation.set(Math.max(-0.12, Math.min(0.2, 0.055 + Math.atan2(rise, reach))), a + Math.PI, 0, "YXZ");
  }
}
init_define_import_meta_env();
var near = (x, z, r) => {
  let m = 1e9;
  for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], dx = r[i][0] - a[0], dz = r[i][1] - a[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0;
    m = Math.min(m, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz));
  }
  return m;
};
function quayRuns(rivers, inside) {
  const out = [];
  rivers.forEach(({ r, w }, me) => {
    if (w < 5) return;
    let c = [];
    for (let i = 1; i < r.length; i++) {
      const l = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]), n = Math.max(1, Math.round(l / 2.5));
      for (let k = 0; k < n; k++) c.push([r[i - 1][0] + (r[i][0] - r[i - 1][0]) * k / n, r[i - 1][1] + (r[i][1] - r[i - 1][1]) * k / n]);
    }
    c = c.filter((p, i) => !i || Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) > 0.5);
    for (const side of [-1, 1]) {
      let run = { edge: [], land: [] };
      const lay = () => {
        if (run.edge.length > 7) {
          for (let q = 0; q < 3; q++) run.edge = run.edge.map((p, i, a) => i && i < a.length - 1 ? [(a[i - 1][0] + 2 * p[0] + a[i + 1][0]) / 4, (a[i - 1][1] + 2 * p[1] + a[i + 1][1]) / 4] : p);
          run.land = run.edge.map((_, i, a) => {
            const p = a[Math.max(0, i - 1)], q = a[Math.min(a.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
            return [-(q[1] - p[1]) / l * side, (q[0] - p[0]) / l * side];
          });
          out.push(run);
        }
        run = { edge: [], land: [] };
      };
      for (let i = 0; i < c.length; i++) {
        const a = c[Math.max(0, i - 2)], b = c[Math.min(c.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * side, (b[0] - a[0]) / l * side];
        const x = c[i][0] + n[0] * (w / 2), z = c[i][1] + n[1] * (w / 2);
        if (!inside(x + n[0] * 4, z + n[1] * 4) || rivers.some((q, k) => k !== me && near(x, z, q.r) < q.w / 2 + 1)) {
          lay();
          continue;
        }
        if (near(x, z, r) < w / 2 - 0.4) continue;
        run.edge.push([x, z]);
      }
      lay();
    }
  });
  return out;
}
function buildQuays(runs, { ground, grid, solid, bridges, slab, stone, pave, mix: mix4 }) {
  const trees = [], lamps = [], boats = [];
  const dark = mix4(stone, "#3a3f38", 0.45), cap = mix4(pave, "#e9dfc8", 0.35), wet = mix4(stone, "#2f3d2c", 0.6);
  let seed = 11;
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const crossing = (x, z) => bridges.some((q) => near(x, z, q.r) < q.w / 2 + 1.1);
  for (const { edge, land } of runs) {
    const n = edge.length;
    let top = edge.map(([x, z], i) => Math.max(1.35, ...[0.45, 0.65, 0.85, 1].map((k) => ground(x + land[i][0] * (slab * k + 0.4), z + land[i][1] * (slab * k + 0.4)))) + 0.06);
    const free = edge.map(([x, z]) => !bridges.some((q) => near(x, z, q.r) < q.w / 2 + 3.5)), own = top;
    if (free.some(Boolean)) top = own.map((y, i) => {
      if (free[i]) return y;
      let d = 1;
      while (!free[i - d] && !free[i + d]) d++;
      return own[free[i - d] ? i - d : i + d];
    });
    for (let q = 0; q < 6; q++) top = top.map((y, i) => i && i < n - 1 ? (top[i - 1] + 2 * y + top[i + 1]) / 4 : y);
    const at = (i, d, y) => [edge[i][0] + land[i][0] * d, y, edge[i][1] + land[i][1] * d];
    const quad = (b, p, q, s, t, col, k = 1) => {
      const up = (q[2] - p[2]) * (t[0] - p[0]) - (q[0] - p[0]) * (t[2] - p[2]), flat = Math.abs(p[1] - t[1]) < 0.12;
      if (!flat || up > 0) b.quad(p, q, s, t, col, k);
      if (!flat || up <= 0) b.quad(t, s, q, p, col, k);
    };
    const stair = /* @__PURE__ */ new Set(), gap = /* @__PURE__ */ new Set();
    for (let i = 7; i < n - 6; i += 14) {
      if ([0, 1, 2, 3].some((k) => crossing(...edge[i + k]) || grid(edge[i + k][0] + land[i + k][0] * 2, edge[i + k][1] + land[i + k][1] * 2) > 0)) continue;
      stair.add(i);
      gap.add(i);
    }
    for (let i = 1; i < n; i++) {
      const [x, z] = edge[i], b = solid(x, z), y0 = top[i - 1], y1 = top[i], over = crossing((x + edge[i - 1][0]) / 2, (z + edge[i - 1][1]) / 2);
      const rows = [[-2.6, 0.28, wet], [0.28, 0.5, dark], [0.5, 1, stone]];
      const Y = (y, q) => y === 1 ? q - 0.1 : y === 0.5 ? 0.28 + (q - 0.38) * 0.5 : y;
      for (const [lo, hi, col] of rows) quad(b, at(i - 1, lo < 0.4 ? -0.1 : -0.04, Y(lo, y0)), at(i, lo < 0.4 ? -0.1 : -0.04, Y(lo, y1)), at(i, hi < 0.4 ? -0.1 : -0.04, Y(hi, y1)), at(i - 1, hi < 0.4 ? -0.1 : -0.04, Y(hi, y0)), col, 0.9 + i * 7 % 5 * 0.035);
      if (over) continue;
      const house = grid(x + land[i][0] * 1.6, z + land[i][1] * 1.6) > 0;
      quad(b, at(i - 1, -0.24, y0 - 0.12), at(i, -0.24, y1 - 0.12), at(i, -0.24, y1 + 0.06), at(i - 1, -0.24, y0 + 0.06), cap);
      quad(b, at(i - 1, -0.24, y0 + 0.06), at(i, -0.24, y1 + 0.06), at(i, 0.42, y1 + 0.06), at(i - 1, 0.42, y0 + 0.06), cap);
      if (house) continue;
      const m = Math.max(2, Math.round((slab - 0.42) / 1.25));
      for (let k = 0; k < m; k++) {
        const d0 = 0.42 + (slab - 0.42) * k / m, d1 = 0.42 + (slab - 0.42) * (k + 1) / m, j = 0.035, last = k === m - 1 ? -0.05 : 0;
        quad(b, at(i - 1, d0 + j, y0 + 0.02), at(i, d0 + j, y1 + 0.02), at(i, d1 - j, y1 + 0.02 + last), at(i - 1, d1 - j, y0 + 0.02 + last), mix4(pave, r() < 0.5 ? "#7d7566" : "#e6dcc6", r() * 0.28));
      }
      quad(b, at(i - 1, 0.4, y0 - 0.03), at(i, 0.4, y1 - 0.03), at(i, slab, y1 - 0.03), at(i - 1, slab, y0 - 0.03), mix4(pave, "#4b453c", 0.6));
      const s = gap.has(i) || gap.has(i - 1);
      const dx = x - edge[i - 1][0], dz = z - edge[i - 1][1], len = Math.hypot(dx, dz), rot = Math.atan2(dz, dx), mx = (x + edge[i - 1][0]) / 2 + land[i][0] * 0.12, mz = (z + edge[i - 1][1]) / 2 + land[i][1] * 0.12, my = (y0 + y1) / 2;
      if (!s) {
        b.box(mx, my, mz, len + 0.05, 0.62, 0.3, stone, rot);
        b.box(mx, my + 0.62, mz, len + 0.08, 0.12, 0.44, cap, rot);
      }
      if (i % 3 === 0 || gap.has(i) || gap.has(i - 2)) {
        const [px, , pz] = at(i, 0.12, 0);
        b.box(px, y1, pz, 0.5, 0.92, 0.5, stone, rot);
        b.box(px, y1 + 0.92, pz, 0.64, 0.13, 0.64, cap, rot);
        b.cyl(px, y1 + 1.05, pz, 0.2, 0.2, 8, cap, 0.1);
      }
      const face = Math.atan2(land[i][0], land[i][1]);
      if (i % 14 === 3) {
        const [px, , pz] = at(i, 1.05, 0);
        if (grid(px, pz) === 0) {
          b.box(px, y1 + 0.42, pz, 1.7, 0.1, 0.5, "#8a6440", rot);
          for (const e of [-0.65, 0.65]) b.box(px + Math.cos(rot) * e, y1, pz + Math.sin(rot) * e, 0.16, 0.44, 0.44, stone, rot);
        }
      }
      if (i % 8 === 0) {
        const [px, , pz] = at(i, 0.95, 0);
        if (grid(px, pz) === 0 && !s) lamps.push({ x: px, z: pz, y: y1, a: face });
      }
      if (i % 5 === 2 && slab > 2.4) {
        const [px, , pz] = at(i, slab - 0.5, 0);
        if (grid(px, pz) === 0 && !crossing(px, pz)) {
          trees.push({ x: px, z: pz, y: y1, a: 0 });
          for (const [e, f, l, w] of [[0, 0.62, 1.5, 0.14], [0, -0.62, 1.5, 0.14], [0.68, 0, 0.14, 1.2], [-0.68, 0, 0.14, 1.2]]) b.box(px + Math.cos(rot) * e - Math.sin(rot) * f, y1 - 0.04, pz + Math.sin(rot) * e + Math.cos(rot) * f, l, 0.16, w, cap, rot);
        }
      }
    }
    for (const i of stair) {
      const y = top[i], j = Math.min(n - 1, i + 1), ux = edge[j][0] - edge[i - 1][0], uz = edge[j][1] - edge[i - 1][1], l = Math.hypot(ux, uz) || 1, cx = ux / l, cz = uz / l, rot = Math.atan2(cz, cx), L2 = land[i], W = 1.7, b = solid(...edge[i]);
      const P = (d, o) => [edge[i][0] - cx * 1.25 + cx * d - L2[0] * o, edge[i][1] - cz * 1.25 + cz * d - L2[1] * o];
      const box2 = (d, o, y0, len, h, w, col) => {
        const [a, c] = P(d, o);
        b.box(a, y0, c, len, h, w, col, rot);
      };
      box2(0, 0.15 + W / 2, -2.6, 2, y + 2.64, W + 0.1, stone);
      box2(0, 0.15 + W / 2, y + 0.02, 2.05, 0.1, W + 0.16, cap);
      const steps2 = Math.max(3, Math.round((y - 0.32) / 0.19)), run = 0.33;
      for (let k = 0; k < steps2; k++) {
        const h = y - (k + 1) * (y - 0.32) / (steps2 + 1);
        box2(1 + run * (k + 0.5), 0.15 + W / 2, -2.6, run + 0.01, h + 2.6, W, k % 2 ? mix4(stone, pave, 0.5) : mix4(stone, pave, 0.65));
        box2(1 + run * k + 0.06, 0.15 + W / 2, h - 0.04, 0.12, 0.06, W, cap);
      }
      const end = 1 + run * steps2;
      box2(end + 1.5, 0.15 + W / 2 + 0.15, -2.6, 3, 2.92, W + 0.3, stone);
      box2(end + 1.5, 0.15 + W / 2 + 0.15, 0.3, 3.06, 0.08, W + 0.36, cap);
      for (const d of [0.3, 2.7]) {
        const [a, c] = P(end + d, W + 0.25);
        b.cyl(a, 0.36, c, 0.13, 0.62, 8, "#3d3a36", 0.1);
        b.cyl(a, 0.96, c, 0.17, 0.1, 8, "#3d3a36");
      }
      const rail = (d, h) => {
        const [a, c] = P(d, W + 0.12);
        return [a, h, c];
      };
      for (const [d, h] of [[-0.9, y], [0.95, y], [end, 0.36]]) {
        const [a, , c] = rail(d, 0);
        b.box(a, h, c, 0.1, 1, 0.1, "#2f2d2b", rot);
      }
      for (const [d0, h0, d1, h1] of [[-0.9, y, 0.95, y], [0.95, y, end, 0.36]]) for (const e of [0.95, 0.5]) {
        const p = rail(d0, h0 + e), q = rail(d1, h1 + e);
        quad(b, p, q, [q[0], q[1] + 0.07, q[2]], [p[0], p[1] + 0.07, p[2]], "#2f2d2b");
      }
      if (r() < 0.75) {
        const [a, c] = P(end + 1.5, W + 1.75);
        boats.push({ x: a, z: c, y: 0, a: rot });
      }
    }
  }
  return { trees, lamps, boats };
}
init_define_import_meta_env();
init_define_import_meta_env();
var VARIANTS = [
  "throneportico",
  "basaltkeep",
  "bellloggia",
  "beaconabbey",
  "compasslight",
  "sevenarches",
  "brazierchurch",
  "shieldhall",
  "timbercrown",
  "astraldome",
  "claylantern",
  "vaultclock"
];
var gold = "#d7a648";
var bone = "#ebd6ae";
var ash = "#89796b";
var slate = "#334154";
var bronze = "#906032";
var oak2 = "#613922";
var pine = "#a86b3d";
var jade = "#28685d";
var red = "#a43825";
var ink = "#202332";
var sides = [-1, 1];
var pi = Math.PI;
function buildVariant(kind, { at, box: box2, poly, beam, P, m }) {
  const line = (a, b, t, col) => beam(at(...a), at(...b), t, col);
  const ring = (n, r, draw2) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2 * pi / n;
      draw2(r * Math.sin(a), r * Math.cos(a), a, i);
    }
  };
  function soffit(y, x, z, w, d, color) {
    P.solid.quad(at(x - w, z - d, y), at(x + w, z - d, y), at(x + w, z + d, y), at(x - w, z + d, y), color);
  }
  function lip(n, y, inner, outer, col, x = 0) {
    const point = (r, a) => at(x + r * Math.sin(a), r * Math.cos(a), y);
    ring(n, outer, (_, __, a) => {
      const t = pi / n;
      P.solid.quad(point(inner, a - t), point(inner, a + t), point(outer, a + t), point(outer, a - t), col);
    });
  }
  function windowAt(x, z, a, y, w, h, rim2 = bone, glass = ink) {
    const point = (u, v2, d) => at(x + u * Math.cos(a) + d * Math.sin(a), z - u * Math.sin(a) + d * Math.cos(a), y + v2);
    const outline = [[-0.5, 0], [0.5, 0], [0.5, 0.79], [0, 1], [-0.5, 0.79]];
    const layer = (scale, depth) => outline.map(([u, v2]) => point(u * w * scale, (v2 - 0.5) * h * scale + h / 2, depth));
    const inner = layer(0.78, 0.045), outer = layer(1, 0.32), back = layer(1, 0);
    P.solid.quad(inner[0], inner[1], inner[2], inner[4], glass);
    P.solid.tri(inner[2], inner[3], inner[4], glass);
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      P.solid.quad(inner[i], inner[j], outer[j], outer[i], rim2, i === 0 ? 1 : 0.72);
      P.solid.quad(outer[i], outer[j], back[j], back[i], rim2);
    }
  }
  function drum(n, r, y, h, color, rim2 = bone, glass = ink) {
    poly(0, 0, y, r, h, n, color);
    ring(n, r * Math.cos(pi / n), (x, z, a, i) => {
      if (!i && y === 1.6) return;
      windowAt(x, z, a, y + h * 0.16, Math.min(3.6, r * Math.sin(pi / n)), h * 0.68, rim2, glass);
    });
    poly(0, 0, y + h, r, 1, n, rim2, r + 0.8);
  }
  function base(w, d, col = ash) {
    box2(0, 0, -6, w + 0.5, 7.2, d + 0.5, col);
    box2(0, 0, 1.2, w + 0.5, 0.4, d + 0.5, bone);
    for (let i = 0; i < 8; i++) box2(0, d / 2 + 0.45 + i * 0.4, -5, 7, 6.59 - i * 0.2, 0.4, i % 2 ? col : bone);
  }
  function door(z, trim = gold, x = 0, y = 1.6, gate = 8) {
    if (gate) {
      windowAt(x, z, 0, y, gate * 0.62, gate, trim, oak2);
      box2(x, z + 0.07, y, 0.14, gate * 0.86, 0.06, bronze);
      for (const f of [0.52, 0.7]) box2(x, z + 0.07, y + gate * f, gate * 0.44, 0.22, 0.06, bronze);
    }
    const h = 2.45 / m, w = 1.05 / m;
    box2(x, z + 0.12, y, w * 2.5, h + 0.3, 0.24, trim);
    for (const e of sides) {
      box2(x + e * w * 0.51, z + 0.32, y, w, h, 0.16, oak2);
      for (const f of [0.2, 0.8]) box2(x + e * w * 0.51, z + 0.43, y + h * f, w * 0.98, 0.12, 0.06, bronze);
      box2(x + e * 0.16, z + 0.46, y + h * 0.43, 0.12, 0.28, 0.12, gold);
    }
    box2(x, z + 0.32, y + h + 0.3, w * 3, 0.22, 0.64, trim);
  }
  function gable(w, d, y, h, color, face, z = 0) {
    for (const e of sides) {
      const v2 = z + e * d;
      P.solid.tri(at(-w, v2, y), at(w, v2, y), at(0, v2, y + h), face);
      P.roof.quad(at(e * w, z - d, y), at(e * w, z + d, y), at(0, z + d, y + h), at(0, z - d, y + h), color);
      for (const f of sides) line([f * w, v2, y], [0, v2, y + h], 0.46, gold);
    }
    box2(0, z, y + h - 0.1, 0.6, 0.5, d * 2 + 1, gold);
  }
  function disc(x, z, y, r, color) {
    const edge = (a) => at(x + r * Math.sin(a), z, y + r * Math.cos(a));
    ring(20, r, (_, __, a) => {
      const b = a + pi / 10;
      const rear = (t) => at(x + r * Math.sin(t), z - 0.18, y + r * Math.cos(t));
      P.solid.tri(at(x, z + 0.14, y), edge(a), edge(b), color);
      P.solid.quad(edge(a), edge(b), rear(b), rear(a), color, 0.72);
    });
  }
  function light(x, z, y, r, h) {
    poly(x, z, y, r, h, 12, "#ffffff", r, true, P.glow);
    ring(8, r, (u, v2) => poly(x + u, z + v2, y, 0.22, h, 6, bronze));
    poly(x, z, y + h, r + 0.6, 0.6, 12, gold);
  }
  switch (kind) {
    case "throneportico": {
      base(56, 38);
      box2(0, -3, 1.6, 44, 18.4, 28, "#b7bdc2");
      for (const e of sides) {
        for (let i = -2; i <= 2; i++) windowAt(e * 22, i * 5 - 3, e * pi / 2, 5, 3, 11, slate);
        for (const x of [4, 10, 16, 22]) {
          poly(e * x, 16, 1.6, 2, 1.4, 8, slate);
          poly(e * x, 16, 3, 1.5, 15, 10, bone, 1.15);
          poly(e * x, 16, 18, 1.3, 2, 8, gold, 2);
          if (x > 4) windowAt(e * (x - 1), 11, 0, 5, 2.4, 10, bone);
        }
        box2(e * 26, 11, 1.6, 3, 26, 5, slate);
        box2(e * 26, 13.6, 7, 2.5, 19, 0.2, red);
        poly(e * 26, 11, 27.6, 2, 9, 4, gold, 0);
      }
      soffit(20, 0, 0, 24, 18.5, slate);
      box2(0, 0, 20, 48, 2, 37, slate);
      for (const e of sides) {
        soffit(22, e * 24.5, 0, 0.5, 19, bone);
        soffit(22, 0, e * 18.75, 24, 0.25, bone);
      }
      gable(25, 19, 22, 10, "#456381", bone);
      disc(0, 19.3, 26, 3.7, gold);
      disc(0, 19.5, 26, 3.2, slate);
      box2(0, 19.75, 25.2, 1.9, 2.9, 0.3, gold);
      box2(0, 19.9, 24.7, 3.2, 0.6, 0.5, gold);
      for (const e of sides) {
        box2(e * 1.4, 19.9, 23.5, 0.4, 1.2, 0.5, gold);
        box2(e * 1.4, 19.9, 25.3, 0.4, 0.9, 0.5, gold);
      }
      door(11, gold, 0, 1.6, 11);
      return 36.6;
    }
    case "basaltkeep": {
      const rock = "#494450";
      base(46, 44, rock);
      box2(0, 0, 1.6, 34, 18.4, 32, rock);
      box2(0, 0, 20, 35, 1, 33, ink);
      door(16, ash, 0, 1.6, 5.2);
      for (let i = -2; i <= 2; i++) windowAt(i * 4, 16, 0, 7, 1.7, 8, ash);
      for (const [x, z, r, y, h] of [[-15, 15, 6, 1.6, 30], [15, 15, 6, 1.6, 24], [16, -14, 6, 1.6, 39], [-15, -14, 6, 1.6, 26], [-4, -3, 10, 21, 33]]) {
        poly(x, z, y, r, h, 8, ink);
        for (const f of [0.12, 0.55]) ring(8, r * Math.cos(pi / 8), (u, v2, a) => windowAt(x + u, z + v2, a, y + h * f, 1.4, h * 0.28, rock, "#b05a38"));
        poly(x, z, y + h, r, 2, 8, rock, r + 1);
        ring(8, r, (u, v2) => poly(x + u, z + v2, y + h + 2, 1, 2, 5, rock));
        poly(x, z, y + h + 2, r * 0.78, r * 2.6, 8, "#251e2e", 0);
      }
      return 82;
    }
    case "bellloggia": {
      base(31, 31);
      box2(0, 0, 1.6, 17, 48.4, 17, "#bc6041");
      door(8.5, gold, 0, 1.6, 4.2);
      for (let i = 0; i < 4; i++) {
        const a = i * pi / 2;
        for (const e of sides) {
          const x = 8.5 * Math.sin(a) + e * 7.6 * Math.cos(a), z = 8.5 * Math.cos(a) - e * 7.6 * Math.sin(a);
          box2(x, z, 1.6, 1.2, 48.4, 1.2, bone);
          for (const y of [6, 21, 36]) windowAt(8.5 * Math.sin(a) + e * 2.6 * Math.cos(a), 8.5 * Math.cos(a) - e * 2.6 * Math.sin(a), a, y, 3, 10, bone);
        }
      }
      for (const y of [18, 33, 50]) {
        soffit(y, 0, 0, 9.5, 9.5, ash);
        box2(0, 0, y, 19, 1, 19, bone);
      }
      for (const e of sides) for (const f of sides) box2(e * 7, f * 7, 51, 3, 16, 3, bone);
      soffit(67, 0, 0, 9.5, 9.5, oak2);
      box2(0, 0, 67, 19, 2, 19, oak2);
      poly(0, 0, 53, 1, 10, 10, bronze);
      lip(16, 55, 1, 5.4, bronze);
      poly(0, 0, 55, 5.4, 2, 16, gold, 3.8);
      poly(0, 0, 57, 3.8, 7, 16, bronze, 2.6);
      poly(0, 0, 64, 2.6, 3, 16, gold, 0.9);
      poly(0, 0, 69, 13.4, 17, 4, jade, 0);
      return 86;
    }
    case "beaconabbey": {
      base(34, 32);
      box2(0, 5, 1.6, 18, 19.4, 18, bone);
      soffit(21, 0, 5, 10, 9.5, ash);
      gable(10, 9.5, 21, 12, jade, ash, 5);
      door(14, jade, 0, 1.6, 5);
      for (const e of sides) {
        windowAt(e * 5, 14, 0, 4, 3.4, 14, bronze, "#417489");
        box2(e * 12, 4, 1.6, 6, 10.4, 20, ash);
        box2(e * 12, 4, 12, 6.4, 1, 21, jade);
        for (let i = 0; i < 4; i++) windowAt(e * 15, i * 5 - 3, e * pi / 2, 3, 2.4, 7);
        poly(e * 12, 11, 13, 3.2, 13, 8, bone);
        poly(e * 12, 11, 26, 3.6, 14, 8, jade, 0);
      }
      windowAt(0, 14, 0, 6, 4, 13, bronze, "#417489");
      poly(0, -10, 1.6, 6, 43.4, 12, bone);
      for (const y of [34, 39]) poly(0, -10, y, 6.25, 2, 12, jade);
      poly(0, -10, 45, 6, 4, 12, ash, 9);
      light(0, -10, 49, 5, 9);
      poly(0, -10, 58.6, 6, 6, 12, jade, 0);
      return 64.6;
    }
    case "compasslight": {
      base(33, 32);
      drum(12, 15, 1.6, 14, ash);
      door(15 * Math.cos(pi / 12));
      windowAt(0, 15 * Math.cos(pi / 12), 0, 5, 3.2, 8);
      poly(0, 0, 16.6, 12, 63, 16, "#c8b090", 6);
      for (let i = 1; i < 7; i++) {
        const r = 12 - i * 0.8;
        lip(16, 16.6 + i * 8.4, r, r + 0.3, slate);
        poly(0, 0, 16.6 + i * 8.4, r + 0.3, 1, 16, i % 2 ? slate : gold, r + 0.2);
      }
      for (let j = 0; j < 7; j++) {
        const y = 18 + j * 8.4;
        ring(8, 1, (x, z) => {
          const point = (u, v2, d) => {
            const r = (12 - (y + v2 - 16.6) * 6 / 63) * Math.cos(pi / 16) + d;
            return at(x * r + z * u, z * r - x * u, y + v2);
          };
          P.solid.quad(point(-0.65, 0, 0.05), point(0.65, 0, 0.05), point(0.65, 4, 0.05), point(-0.65, 4, 0.05), slate);
          for (const e of sides) beam(point(e * 0.72, 0, 0.1), point(e * 0.72, 4, 0.1), 0.24, bone);
          for (const v2 of [0, 4]) beam(point(-0.92, v2, 0.12), point(0.92, v2, 0.12), 0.32, bone);
        });
      }
      poly(0, 0, 79.6, 6, 6, 16, slate, 15);
      poly(0, 0, 85.6, 15, 1, 16, gold);
      ring(32, 14.5, (x, z, a) => {
        poly(x, z, 86.6, 0.15, 1.6, 5, slate);
        line([x, z, 88.2], [14.5 * Math.sin(a + pi / 16), 14.5 * Math.cos(a + pi / 16), 88.2], 0.22, bronze);
      });
      light(0, 0, 86.6, 4, 10);
      poly(0, 0, 97.2, 5, 5, 12, slate, 0);
      ring(3, 10, (x, z, a, i) => {
        poly(x, z, 86.6, 3.5, 2, 12, bronze);
        poly(x, z, 88.6, 0.3, 1, 6, ink);
        const u = Math.sin(a + i), v2 = Math.cos(a + i);
        line([x - u * 2, z - v2 * 2, 89.6], [x + u * 2, z + v2 * 2, 89.6], 0.5, red);
        for (const e of sides) line([x + u + v2 * e, z + v2 - u * e, 89.6], [x + u * 2, z + v2 * 2, 89.6], 0.4, red);
        ring(6, 3, (du, dv) => {
          line([x + du, z + dv, 88.6], [x + du, z + dv, 91], 0.18, "#97ced8");
          line([x + du, z + dv, 91], [x, z, 93], 0.18, "#97ced8");
        });
      });
      return 102.2;
    }
    case "sevenarches": {
      for (let i = -3; i <= 3; i++) {
        const x = i * 8, h = 22 - Math.abs(i) * 4;
        for (let j = 0; j < 10; j++) {
          const arc = (k, z, r) => at(x + r * Math.cos(pi * k / 10), z, h + r * Math.sin(pi * k / 10));
          P.solid.quad(arc(j, -6, 3), arc(j, 6, 3), arc(j + 1, 6, 3), arc(j + 1, -6, 3), ash);
          for (const e of sides) {
            const z = e * 6, top = (k) => at(x + 3 * Math.cos(pi * k / 10), z, h + 5);
            P.solid.quad(arc(j, z, 3), arc(j + 1, z, 3), top(j + 1), top(j), red);
            for (const r of [3, 3.8]) P.solid.quad(arc(j, z, r), arc(j + 1, z, r), arc(j + 1, z + e * 0.05, r), arc(j, z + e * 0.05, r), bronze);
            P.solid.quad(arc(j, z + e * 0.05, 3), arc(j + 1, z + e * 0.05, 3), arc(j + 1, z + e * 0.05, 3.8), arc(j, z + e * 0.05, 3.8), j % 2 ? bone : gold);
          }
        }
        box2(x, 0, h + 5, 7.9, 7, 12.6, red);
        for (const e of sides) windowAt(x, e * 6.3, e > 0 ? 0 : pi, h + 6, 2.5, 5);
        box2(x, 0, h + 12, 7.98, 1, 14, gold);
        poly(x, 0, h + 13, 5.5, i ? 5 : 12, 4, slate, 0);
      }
      for (let i = -4; i < 4; i++) {
        const x = 4 + i * 8, h = 27 - Math.min(Math.abs(i), Math.abs(i + 1)) * 4;
        box2(x, 0, -6, 2, h + 6, 12.2, ash);
        box2(x, 6.2, 2, 1.4, h - 4, 0.2, red);
      }
      for (const e of sides) {
        const x = e * 30.4;
        box2(x, 0, -5, 2.8, 20, 14, red);
        door(7, gold, x, 0.8, 0);
        for (let j = 0; j < 4; j++) box2(x, 7.2 + j * 0.4, -4, 2.8, 4.8 - j * 0.2, 0.4, ash);
        box2(x, 0, 15, 3, 1, 15, gold);
      }
      return 47;
    }
    case "brazierchurch": {
      base(48, 36);
      drum(12, 17, 1.6, 22, bone, bronze, "#bc4920");
      door(17 * Math.cos(pi / 12), red);
      windowAt(0, 17 * Math.cos(pi / 12), 0, 6, 4, 15, bronze, "#bc4920");
      poly(0, 0, 24.6, 18, 11, 12, red, 10);
      drum(12, 10, 35.6, 10, ash, gold, "#f59d31");
      poly(0, 0, 46.6, 10, 7, 16, bronze, 15);
      poly(0, 0, 53.6, 15, 1.5, 16, gold);
      ring(9, 9, (x, z, _, i) => poly(x, z, 55.1, 3, 10 + i % 3 * 4, 7, i % 2 ? red : "#ed7021", 0));
      poly(0, 0, 55.1, 6, 24, 9, "#ffc740", 0);
      for (const e of sides) for (const f of sides) {
        ring(8, 4.5 * Math.cos(pi / 8), (u, v2, a) => {
          if (e * u > 0 || f * v2 > 0) windowAt(e * 19 + u, f * 12 + v2, a, 7, 1.6, 14, gold);
        });
        poly(e * 19, f * 12, 1.6, 4.5, 27, 8, red);
        poly(e * 19, f * 12, 28.6, 4.5, 3, 8, bronze, 5.5);
        poly(e * 19, f * 12, 31.6, 3.8, 11, 8, gold, 0);
      }
      return 79.1;
    }
    case "shieldhall": {
      base(54, 28);
      box2(0, 0, 1.6, 50, 9.4, 24, oak2);
      for (const e of sides) {
        P.roof.quad(at(-27, e * 14, 11), at(27, e * 14, 11), at(27, 0, 28), at(-27, 0, 28), "#514232");
        P.solid.tri(at(e * 27, -14, 11), at(e * 27, 14, 11), at(e * 27, 0, 28), pine);
        for (const f of sides) line([e * 27, f * 14, 11], [e * 27, 0, 28], 0.8, pine);
        line([e * 25, 0, 28], [e * 28, 0, 33], 1.2, pine);
        line([e * 28, 0, 33], [e * 26, 0, 34], 1.1, gold);
        for (let i = -4; i <= 4; i++) {
          box2(i * 5.6 + 2.6, e * 12.3, 1.6, 0.7, 9.4, 0.6, pine);
          if (i || e < 0) windowAt(i * 5.6, e * 12, e > 0 ? 0 : pi, 3, 2.4, 3.5, pine);
          if (e > 0) {
            disc(i * 5.6, 12, 8.5, 1.9, gold);
            disc(i * 5.6, 12.16, 8.5, 1.65, i % 2 ? red : slate);
            disc(i * 5.6, 12.32, 8.5, 0.5, bronze);
          }
        }
      }
      soffit(11, 0, 0, 27, 14, oak2);
      for (let i = -4; i <= 4; i++) for (const e of sides) {
        line([i * 5.6, e * 14, 11], [i * 5.6, 0, 28], 0.48, pine);
      }
      box2(0, 0, 27.8, 54, 0.7, 1, pine);
      door(12, gold, 0, 1.6, 4.8);
      return 34.6;
    }
    case "timbercrown": {
      base(55, 30, oak2);
      box2(0, 0, 1.6, 43, 13.4, 20, pine);
      door(10, gold, 0, 1.6, 6);
      for (const e of sides) for (let i = -4; i <= 4; i++) {
        if (i) windowAt(i * 4.6, e * 10, e > 0 ? 0 : pi, 3, 2.4, 9, oak2, "#64a39b");
      }
      soffit(15, 0, 0, 27, 15, oak2);
      box2(0, 0, 15, 54, 1, 30, oak2);
      for (const x of [-18, 0, 18]) {
        const h = x ? 8 : 19;
        for (const e of sides) for (const f of [-6, -2, 2, 6]) {
          const u = x + f;
          poly(u, e * 13, 1.6, 1.25, 13.4, 8, oak2, 0.8);
          for (const side of sides) line([u, e * 13, 10], [u + side * 2, e * 13, 15], 0.6, pine);
        }
        poly(x, 0, 16, 7, h, 8, pine);
        ring(8, 7 * Math.cos(pi / 8), (u, v2, a) => windowAt(x + u, v2, a, 17, 2.8, h - 2, oak2, "#64a39b"));
        for (let i = 0; i < 3; i++) {
          const r = 9 - i * 2;
          lip(8, 16 + h + i * 5, r - 2, r, oak2, x);
          poly(x, 0, 16 + h + i * 5, r, 5, 8, i % 2 ? "#438268" : jade, r - 4);
        }
        poly(x, 0, 31 + h, 1, 7, 8, gold, 0);
      }
      return 57;
    }
    case "astraldome": {
      base(30, 28);
      drum(10, 13, 1.6, 18, bone, slate, "#426995");
      door(13 * Math.cos(pi / 10));
      poly(0, 0, 20.6, 14, 8, 10, slate, 9);
      drum(10, 9, 28.6, 14, bone, gold, "#426995");
      poly(0, 0, 43.6, 10, 6, 10, "#284577", 8);
      poly(0, 0, 49.6, 8, 7, 10, "#284577", 2);
      poly(0, 0, 56.6, 2, 6, 8, gold, 0.8);
      const tip = (i) => {
        const r = i % 2 ? 3.4 : 9;
        return at(Math.cos(i * pi / 8) * r, 0, 70 + Math.sin(i * pi / 8) * r);
      };
      for (let i = 0; i < 16; i++) for (const e of sides) P.solid.tri(tip(i), tip(i + 1), at(0, e * 2.4, 70), i % 2 ? gold : "#ffe094");
      windowAt(0, 13 * Math.cos(pi / 10), 0, 11, 4, 7.5, gold, "#426995");
      ring(10, 13.6, (_, __, a) => {
        const x = 13.6 * Math.sin(a + pi / 10), z = 13.6 * Math.cos(a + pi / 10);
        poly(x, z, 1.6, 1.8, 22, 6, ash);
        poly(x, z, 23.6, 1.8, 9, 6, gold, 0);
      });
      return 79;
    }
    case "claylantern": {
      base(34, 32, red);
      for (let i = 0; i < 4; i++) {
        const y = 1.6 + i * 13, r = 13 - i * 2;
        drum(8, r, y, 8, "#b24e32", gold, "#512a23");
        lip(8, y + 9, r + 0.8, r + 4, oak2);
        poly(0, 0, y + 9, r + 4, 1, 8, jade, r + 1);
        poly(0, 0, y + 10, r + 1, 3, 8, jade, r - 2);
        ring(8, r + 4, (_, __, a) => {
          const t = a + pi / 8;
          line([(r + 4) * Math.sin(t), (r + 4) * Math.cos(t), y + 9], [(r + 5) * Math.sin(t), (r + 5) * Math.cos(t), y + 11], 0.45, gold);
        });
      }
      door(13 * Math.cos(pi / 8));
      windowAt(0, 13 * Math.cos(pi / 8), 0, 5, 3, 3.8, gold);
      poly(0, 0, 53.6, 5, 5, 12, red, 10);
      light(0, 0, 58.6, 7, 12);
      lip(12, 71.2, 7.6, 9, bronze);
      poly(0, 0, 71.2, 9, 5, 12, red, 2);
      poly(0, 0, 76.2, 2, 5, 8, gold, 0);
      return 81.2;
    }
    case "vaultclock": {
      base(29, 24);
      box2(0, -1, 1.6, 26, 17.4, 18, "#b29778");
      door(8, bronze, 0, 1.6, 6);
      for (const e of sides) {
        for (let i = -2; i <= 2; i++) windowAt(e * 13, i * 3.4 - 1, e * pi / 2, 4, 2, 11);
        for (const x of [3, 7, 11]) {
          windowAt(x * e, 8, 0, 5, 2, 10, bronze);
          poly(e * x, 10.5, 1.6, 1.3, 1.4, 8, ash);
          poly(e * x, 10.5, 3, 0.86, 15, 8, bone);
          poly(e * x, 10.5, 18, 1, 1, 8, gold, 1.5);
        }
      }
      soffit(19, 0, 0, 14, 12, bronze);
      box2(0, 0, 19, 28, 2, 24, bronze);
      box2(0, 0, 21, 19, 17, 15, jade);
      soffit(38, 0, 0, 10.5, 8.5, bronze);
      box2(0, 0, 38, 21, 1, 17, gold);
      for (const e of sides) {
        windowAt(e * 9.5, 0, e * pi / 2, 23, 5, 12);
        poly(e * 8, 0, 39, 2.4, 4, 10, bronze, 1);
      }
      disc(0, 7.5, 29.5, 8, gold);
      disc(0, 7.65, 29.5, 7.3, ink);
      ring(12, 6.4, (x, v2) => line([x, 7.9, v2 + 29.5], [x * 0.86, 7.9, v2 * 0.86 + 29.5], 0.37, bone));
      line([0, 8, 29.5], [-3, 8, 32], 0.62, gold);
      line([0, 8, 29.5], [4.6, 8, 32.4], 0.4, gold);
      disc(0, 8.32, 29.5, 0.7, bronze);
      return 43;
    }
  }
}
var WONDERS = ["worldtree", "skytower", "greatdome", "ziggurat", "pagoda", "kinghall", "starspire", "meadhall", "clockwork", ...VARIANTS];
var isWonder = (k) => WONDERS.includes(k);
var GOLD = "#c9a24a";
var GLASS = "#27343d";
var IRON = "#2b2a2a";
var COPPER = "#5f9a86";
var BRASS = "#b08a45";
var WATER = "#5f9cb8";
var PLANK2 = ["#a97e4f", "#9b7145", "#b58a59", "#8f683f"];
var BASE = {
  worldtree: 46,
  skytower: 40,
  greatdome: 56,
  ziggurat: 64,
  pagoda: 40,
  kinghall: 60,
  starspire: 36,
  meadhall: 58,
  clockwork: 32,
  throneportico: 60,
  basaltkeep: 54,
  bellloggia: 40,
  beaconabbey: 40,
  compasslight: 40,
  sevenarches: 64,
  brazierchurch: 56,
  shieldhall: 58,
  timbercrown: 58,
  astraldome: 36,
  claylantern: 40,
  vaultclock: 32
};
function buildWonder(kind, P, x, z, rot, L2, _W, base, st, out, more) {
  const m = L2 / BASE[kind], c = Math.cos(rot), s = Math.sin(rot), F = Math.PI / 2, TAU2 = Math.PI * 2;
  const at = (u, v2, y) => [x + (u * c - v2 * s) * m, base + y * m, z + (u * s + v2 * c) * m];
  const box2 = (u, v2, y, su, sy, sv, col, turn = 0, B = P.solid) => {
    const p = at(u, v2, y);
    B.box(p[0], p[1], p[2], su * m, sy * m, sv * m, col, rot + turn);
  };
  const glow = (u, v2, y, su, sy, sv, turn = 0) => box2(u, v2, y, su, sy, sv, "#ffffff", turn, P.glow);
  const poly = (u, v2, y, r, h, n, col, r2 = r, cap = true, B = P.solid, turn = 0) => {
    const p = at(u, v2, y);
    B.cyl(p[0], p[1], p[2], r * m, h * m, n, col, r2 * m, cap, rot + F - Math.PI / n + turn);
  };
  const on = (a, d, o, y, u0 = 0, v0 = 0) => at(u0 + Math.cos(a) * d - Math.sin(a) * o, v0 + Math.sin(a) * d + Math.cos(a) * o, y);
  const wbox = (a, d, o, y, w, h, t, col, u0 = 0, v0 = 0, B = P.solid) => {
    const p = on(a, d, o, y, u0, v0);
    B.box(p[0], p[1], p[2], w * m, h * m, t * m, col, rot + a - F);
  };
  const beam = (A, B, t, col) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1;
    let a = [-d[2] / l, 0, d[0] / l];
    const q = Math.hypot(a[0], a[2]);
    a = q < 0.05 ? [1, 0, 0] : [a[0] / q, 0, a[2] / q];
    const b = [d[1] * a[2] / l, (d[2] * a[0] - d[0] * a[2]) / l, -d[1] * a[0] / l], w = t * m / 2, C2 = (o, i, j) => [o[0] + (a[0] * i + b[0] * j) * w, o[1] + (a[1] * i + b[1] * j) * w, o[2] + (a[2] * i + b[2] * j) * w];
    const K2 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    K2.forEach(([i, j], n) => {
      const [e, f] = K2[(n + 1) % 4];
      P.solid.quad(C2(A, i, j), C2(A, e, f), C2(B, e, f), C2(B, i, j), col);
    });
    for (const o of [A, B]) P.solid.quad(C2(o, -1, -1), C2(o, 1, -1), C2(o, 1, 1), C2(o, -1, 1), col);
  };
  const lancet = (a, d, o, y, w, h, pointed = true, lit = false, rim2 = st.pillar, u0 = 0, v0 = 0) => {
    const top = pointed ? [[-w / 2, h * 0.68], [-w * 0.33, h * 0.86], [0, h], [w * 0.33, h * 0.86], [w / 2, h * 0.68]] : Array.from({ length: 7 }, (_, i) => {
      const t = Math.PI - Math.PI * i / 6;
      return [Math.cos(t) * w / 2, h - w / 2 + Math.sin(t) * w / 2];
    });
    const B = lit ? P.glow : P.solid, col = lit ? "#ffffff" : GLASS, q = (e, k = 0.05) => on(a, d + k, o + e[0], y + e[1], u0, v0);
    for (let i = 0; i + 1 < top.length; i++) {
      B.quad(q([top[i][0], 0]), q([top[i + 1][0], 0]), q(top[i + 1]), q(top[i]), col);
      beam(q(top[i], 0.12), q(top[i + 1], 0.12), w * 0.13, rim2);
    }
    for (const e of [-1, 1]) beam(q([e * w / 2, 0], 0.12), q([e * w / 2, top[0][1]], 0.12), w * 0.13, rim2);
    beam(q([0, 0], 0.08), q([0, h * 0.95], 0.08), w * 0.06, rim2);
    wbox(a, d + 0.15, o, y - w * 0.12, w * 1.25, w * 0.12, 0.5, rim2, u0, v0);
  };
  const spire = (u, v2, y, r, h, n, col = st.dark, flag = false) => {
    poly(u, v2, y - r * 0.05, r * 1.16, h * 0.16, n, col, r * 0.72, false, P.roof);
    poly(u, v2, y - r * 0.05 + h * 0.16, r * 0.72, h * 0.84, n, col, 0, false, P.roof);
    poly(u, v2, y + h * 0.93, r * 0.1, r * 0.2, 6, GOLD);
    poly(u, v2, y + h * 0.93, r * 0.035, h * 0.16, 5, GOLD);
    if (flag) box2(u + r * 0.5, v2, y + h * 1.02, r, r * 0.5, 0.08, st.banner);
  };
  const dome = (u, v2, y, r, n, col, tall = 1, ribs = 0) => {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 1.5, b = (i + 1) / 8 * 1.5;
      poly(u, v2, y + Math.sin(a) * r * tall, Math.cos(a) * r, (Math.sin(b) - Math.sin(a)) * r * tall, n, col, Math.cos(b) * r, i === 7, P.roof);
    }
    for (let k = 0; k < ribs; k++) {
      const g = k / ribs * TAU2;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 1.48, b = (i + 1) / 6 * 1.48;
        beam(on(g, Math.cos(a) * r * 1.01, 0, y + Math.sin(a) * r * tall * 1.01, u, v2), on(g, Math.cos(b) * r * 1.01, 0, y + Math.sin(b) * r * tall * 1.01, u, v2), r * 0.05, GOLD);
      }
    }
  };
  const rail = (n, ap, y, h = 1.3, u0 = 0, v0 = 0, col = st.pillar) => {
    const w = 2 * ap * Math.tan(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = F + i / n * TAU2, k = Math.max(3, Math.round(w / 1.5));
      wbox(a, ap, 0, y + h * 0.82, w, h * 0.18, 0.45, col, u0, v0);
      wbox(a, ap, 0, y, w, h * 0.14, 0.45, col, u0, v0);
      for (let j = 0; j <= k; j++) wbox(a, ap, -w / 2 + w * j / k, y, j % k ? 0.26 : 0.6, h * (j % k ? 0.9 : 1.2), j % k ? 0.26 : 0.6, col, u0, v0);
    }
  };
  const stairs = (v0, y, w, run, a = F) => {
    const n = Math.max(3, Math.round(y / 0.32));
    for (let i = 0; i < n; i++) wbox(a, v0 + run * (i + 0.5) / n, 0, -1.5, w, y - y * i / n + 1.5 - 0.02, run / n + 0.02, i % 2 ? st.stone : st.pillar);
    for (const e of [-1, 1]) {
      beam(on(a, v0, e * (w / 2 + 0.4), y + 0.4), on(a, v0 + run, e * (w / 2 + 0.4), 0.5), 0.9, st.stone);
      wbox(a, v0 + run + 0.4, e * (w / 2 + 0.4), -1, 1.5, 3, 1.5, st.stone);
      poly(...(() => {
        const q = v0 + run + 0.4;
        return [Math.cos(a) * q - Math.sin(a) * e * (w / 2 + 0.4), Math.sin(a) * q + Math.cos(a) * e * (w / 2 + 0.4)];
      })(), 2, 0.5, 0.7, 8, GOLD, 0.8);
    }
  };
  const lantern = (u, v2, y, k = 1) => {
    box2(u, v2, y, 0.5 * k, 0.12 * k, 0.5 * k, IRON);
    glow(u, v2, y + 0.12 * k, 0.36 * k, 0.5 * k, 0.36 * k);
    poly(u, v2, y + 0.62 * k, 0.42 * k, 0.32 * k, 4, IRON, 0.04);
  };
  const banner = (a, d, o, y, w, h) => {
    wbox(a, d + 0.25, o, y - h, w, h, 0.08, st.banner);
    wbox(a, d + 0.3, o, y - h, w * 0.16, h, 0.08, GOLD);
    wbox(a, d + 0.28, o, y, w * 1.25, 0.25, 0.25, GOLD);
  };
  switch (kind) {
    case "worldtree": {
      poly(0, 0, -2, 22, 2.7, 16, st.stone);
      poly(0, 0, 0.7, 21.2, 0.25, 16, st.pillar);
      poly(0, 0, 0.95, 16.5, 0.75, 16, st.stone);
      poly(0, 0, 1.7, 15.8, 0.12, 16, "#6f8a46");
      const H = 92;
      more.giants.push({ x, z, y: base + 1.6 * m, h: H * m });
      for (let i = 0; i < 16; i++) {
        const a = F + (i + 0.5) / 16 * TAU2;
        if (i === 15 || i === 0) continue;
        wbox(a, 20.8, 0, 0.9, 0.9, 1.5, 0.9, st.pillar);
        if (i % 2) {
          const u = Math.cos(a) * 20.8, v2 = Math.sin(a) * 20.8;
          lantern(u, v2, 2.4, 1.3);
        } else beam(on(a, 20.8, 0, 2.1), on(F + (i + 1.5) / 16 * TAU2, 20.8, 0, 2.1), 0.22, st.timber);
      }
      stairs(21, 0.95, 7, 3);
      const N = 34, y0 = 1.8, y1 = 19, step2 = 1.1, girth = (y, a) => {
        let g = 0;
        for (let e = -2; e < 3; e++) g = Math.max(g, willowGirth((y - 1.6) / H, a + rot + e * 0.09));
        return g * H + 1.75;
      };
      for (let i = 0; i < N; i++) {
        const k = i / N, a = F - 0.35 + k * TAU2 * step2, y = y0 + (y1 - y0) * k, r = girth(y, a);
        wbox(a, r, 0, y, 1.9, 0.22, 2.6, PLANK2[i % 4]);
        beam(on(a, r - 3, 0, y - 2.1), on(a, r + 0.9, 0, y), 0.24, st.timber);
        if (i + 1 < N) {
          const k3 = (i + 1) / N, y3 = y0 + (y1 - y0) * k3, c2 = F - 0.35 + k3 * TAU2 * step2, r3 = girth(y3, c2);
          for (const o of [-0.7, 0.7]) beam(on(a, r + o, 0, y - 0.12), on(c2, r3 + o, 0, y3 - 0.12), 0.26, st.timber);
        }
        if (i % 3 === 1 && y < 9) for (const o of [-0.7, 0.7]) beam(on(a, r + o, 0, 1.2), on(a, r + o, 0, y - 0.1), 0.3, st.timber);
        if (i % 2 === 0) wbox(a, r + 1.15, 0, y + 0.2, 0.16, 1.15, 0.16, st.timber);
        if (i % 2 === 0 && i + 2 < N) {
          const k2 = (i + 2) / N, yy = y0 + (y1 - y0) * k2, b = F - 0.35 + k2 * TAU2 * step2;
          beam(on(a, r + 1.15, 0, y + 1.3), on(b, girth(yy, b) + 1.15, 0, yy + 1.3), 0.14, st.timber);
        }
        if (i % 8 === 4) lantern(Math.cos(a) * (r + 1.15), Math.sin(a) * (r + 1.15), y + 1.35);
      }
      poly(0, 0, y1 - 0.4, 9.4, 0.5, 14, PLANK2[1]);
      poly(0, 0, y1 - 3, 5, 2.6, 14, st.timber, 9, false);
      rail(14, 8.9, y1 + 0.1, 1.2, 0, 0, st.timber);
      for (let i = 0; i < 4; i++) {
        const a = F + 0.9 + i / 4 * TAU2, u = Math.cos(a) * 7.1, v2 = Math.sin(a) * 7.1;
        poly(u, v2, y1 + 0.1, 1.5, 2.6, 8, st.wall);
        lancet(a, 1.4, 0, y1 + 0.6, 0.9, 1.7, true, true, st.timber, u, v2);
        spire(u, v2, y1 + 2.7, 1.8, 3.2, 8, st.roof);
      }
      willowLimbs().forEach((B, i) => {
        for (const t of B.upper ? [0.6] : [0.5, 0.78]) {
          const q = B.at(t), h = H * m, p = [x + q[0] * h, base + 1.6 * m + q[1] * h, z + q[2] * h], d = (5 + i * 7 % 5 * 1.6 + t * 4) * m, e = [p[0], p[1] - d, p[2]];
          beam(p, e, 0.07, IRON);
          P.solid.cyl(e[0], e[1] - 0.1 * m, e[2], 0.5 * m, 0.4 * m, 6, IRON, 0.05 * m);
          P.glow.cyl(e[0], e[1] - 0.9 * m, e[2], 0.3 * m, 0.8 * m, 6, "#ffffff", 0.42 * m);
        }
      });
      return base + (H + 1) * m;
    }
    case "skytower": {
      poly(0, 0, -2.5, 21, 3.7, 8, st.stone);
      poly(0, 0, 1.2, 19.6, 1.2, 8, st.pillar);
      const tiers = [[13.6, 2.4, 27], [11, 29.4, 24], [8.6, 53.4, 21]], ca = Math.cos(Math.PI / 8);
      tiers.forEach(([r, y, h], t) => {
        poly(0, 0, y, r, h, 8, st.wall, r * 0.95);
        poly(0, 0, y, r * 1.05, 1.2, 8, st.stone);
        poly(0, 0, y + h * 0.48, r * 1.02, 0.5, 8, st.stone);
        poly(0, 0, y + h - 1.6, r * 0.98, 1.6, 8, st.stone, r * 1.16, false);
        poly(0, 0, y + h, r * 1.16, 0.5, 8, st.pillar);
        rail(8, r * 1.16 * ca - 0.35, y + h + 0.5, 1.5);
        for (let i = 0; i < 8; i++) {
          const a = F + i / 8 * TAU2, ap2 = r * ca;
          if (t || i) lancet(a, ap2 * 0.985, 0, y + 2.6, r * 0.32, h * 0.4, true, i % 3 === 1);
          for (const o of [-0.17, 0.17]) lancet(a, ap2 * 0.965, o * r, y + h * 0.54, r * 0.2, h * 0.33, true, (i + t) % 4 === 0);
          if (i % 2 === 0 && t < 2) banner(a, ap2 * (t ? 1 : 1.02), 0, y + h - 2, r * 0.26, h * 0.3);
          const e = a + Math.PI / 8;
          for (let k = 0; k < 3; k++) wbox(e, r + 1.3 - k * 0.55, 0, y - (t ? 0 : 1.5) + h * 0.8 * k / 3, 1.6 - k * 0.2, h * 0.27 + (t ? 0 : 1.5), 3 - k * 0.8, st.stone);
          const pu = Math.cos(e) * (r + 0.9), pv = Math.sin(e) * (r + 0.9);
          poly(pu, pv, y + h * 0.8, 0.8, 1.5, 4, st.pillar);
          spire(pu, pv, y + h * 0.8 + 1.5, 0.95, 4.4, 4);
        }
      });
      for (let i = 0; i < 4; i++) {
        const e = F + Math.PI / 4 + i / 4 * TAU2, u = Math.cos(e) * 16.4, v2 = Math.sin(e) * 16.4;
        poly(u, v2, -1, 3.5, 41, 8, st.wall, 3.1);
        for (const y of [14, 27, 39]) poly(u, v2, y, 3.7, 0.6, 8, st.stone);
        poly(u, v2, 38.4, 3.1, 1.6, 8, st.stone, 4, false);
        poly(u, v2, 40, 4, 0.4, 8, st.pillar);
        rail(8, 3.4, 40.4, 1.1, u, v2);
        poly(u, v2, 40.4, 2.6, 4.6, 8, st.wall);
        spire(u, v2, 45, 3, 13, 8, st.roof, true);
        for (const y of [6, 18, 31]) lancet(e, 3.2, 0, y, 1.1, 4, true, y === 18, st.pillar, u, v2);
        for (const y of [22, 34]) beam(on(e, 13.6, 0, y), on(e, 10.6, 0, y + 5), 1.1, st.stone);
      }
      poly(0, 0, 74.4, 6.4, 1.6, 8, st.stone);
      for (let i = 0; i < 8; i++) {
        const e = F + (i + 0.5) / 8 * TAU2, u = Math.cos(e) * 5.6, v2 = Math.sin(e) * 5.6;
        poly(u, v2, 76, 0.65, 8, 6, st.pillar);
        beam(on(e, 5.6, 0, 83), on(e + TAU2 / 16, 5.2, 0, 85), 0.6, st.pillar);
        beam(on(e, 5.6, 0, 83), on(e - TAU2 / 16, 5.2, 0, 85), 0.6, st.pillar);
      }
      {
        const p = at(0, 0, 76.4);
        P.glow.cyl(p[0], p[1], p[2], 1.8 * m, 3.4 * m, 10, "#ffffff", 0.5 * m);
        out.beacon.push([p[0], p[1] + 2 * m, p[2]]);
      }
      poly(0, 0, 76, 2.3, 0.6, 8, BRASS);
      poly(0, 0, 84, 6.6, 1.2, 8, st.stone);
      spire(0, 0, 85.2, 6.4, 34, 8, st.roof);
      for (let i = 0; i < 8; i++) {
        const e = F + (i + 0.5) / 8 * TAU2;
        spire(Math.cos(e) * 6.2, Math.sin(e) * 6.2, 85.2, 0.7, 5, 4);
      }
      const ap = 13.6 * ca;
      wbox(F, ap + 1.2, 0, 0, 10, 14, 3.4, st.stone);
      wbox(F, ap + 2.6, 0, 2.4, 5.4, 9.5, 0.6, "#1d1714");
      lancet(F, ap + 2.85, 0, 2.4, 5.6, 10.5, true, false, st.pillar);
      for (const e of [-1, 1]) {
        wbox(F, ap + 3.1, e * 1.3, 2.4, 2.4, 6.6, 0.25, PLANK2[3]);
        poly(e * 5, ap + 2.4, 0, 0.9, 15, 8, st.pillar);
        spire(e * 5, ap + 2.4, 15, 1.1, 6, 8);
      }
      {
        const A = at(-5.4, ap + 3, 14), B2 = at(5.4, ap + 3, 14), T10 = at(0, ap + 3, 20), A2 = at(-5.4, ap - 0.6, 14), B3 = at(5.4, ap - 0.6, 14), T22 = at(0, ap - 0.6, 20);
        P.solid.tri(A, B2, T10, st.stone);
        P.roof.quad(A, T10, T22, A2, st.roof);
        P.roof.quad(B2, T10, T22, B3, st.roof);
      }
      stairs(19.6 * ca, 2.4, 9, 5);
      return base + 124 * m;
    }
    case "greatdome": {
      const H = 17, col = COPPER;
      box2(0, 0, -2.5, 54, 3.9, 44, st.stone);
      box2(0, 0, 1.4, 50, 0.6, 40, st.pillar);
      box2(0, 0, 2, 34, H, 34, st.wall);
      for (const y of [2, 9.6, H + 1.2]) box2(0, 0, y, 35.2, 0.9, 35.2, st.stone);
      rail(4, 17.2, H + 2.1, 1.4);
      for (const a of [0, Math.PI, -F]) {
        const u = Math.cos(a) * 17, v2 = Math.sin(a) * 17;
        poly(u, v2, 2, 8.4, 12, 18, st.wall);
        poly(u, v2, 13.4, 9, 0.8, 18, st.stone);
        dome(u, v2, 14.2, 8.6, 18, st.roof, 0.62);
        for (const o of [-0.75, 0, 0.75]) lancet(a + o, 8.32, 0, 4.4, 1.9, 6.6, false, o === 0, st.pillar, u, v2);
      }
      for (const a of [0, F, Math.PI, -F]) for (const o of [-13, 13]) {
        lancet(a, 17, o, 4, 2.4, 5, false, o > 0);
        lancet(a, 17, o, 11.4, 2, 4, false);
      }
      for (let i = 0; i < 6; i++) {
        const u = -11 + i * 4.4;
        poly(u, 22, 2, 1, 0.8, 10, st.stone);
        poly(u, 22, 2.8, 0.82, 9.6, 12, st.pillar, 0.7);
        poly(u, 22, 12.4, 0.75, 0.9, 8, st.pillar, 1.2);
      }
      box2(0, 19.6, 13.3, 26, 1.6, 7, st.pillar);
      {
        const A = at(-13, 23.1, 14.9), B2 = at(13, 23.1, 14.9), T10 = at(0, 23.1, 20), A2 = at(-13, 16.6, 14.9), B3 = at(13, 16.6, 14.9), T22 = at(0, 16.6, 20);
        P.solid.tri(A, B2, T10, st.pillar);
        P.roof.quad(A, T10, T22, A2, st.roof);
        P.roof.quad(B2, T10, T22, B3, st.roof);
      }
      lancet(F, 17.05, 0, 2, 5, 9.4, false);
      for (const e of [-1, 1]) {
        wbox(F, 17.3, e * 1.2, 2, 2.2, 6.4, 0.2, PLANK2[3]);
        lancet(F, 17, e * 6.6, 3, 2.2, 7, false, true);
      }
      poly(0, 0, H + 2, 16, 2.4, 8, st.stone);
      poly(0, 0, H + 4.4, 13.4, 11, 24, st.wall);
      for (let i = 0; i < 16; i++) {
        const a = F + i / 16 * TAU2;
        lancet(a, 13.3, 0, H + 6.2, 2, 6.8, false, i % 2 === 0);
        const e = a + TAU2 / 32;
        poly(Math.cos(e) * 14.6, Math.sin(e) * 14.6, H + 4.4, 0.55, 9.4, 8, st.pillar);
      }
      poly(0, 0, H + 13.8, 15.4, 0.9, 24, st.pillar);
      poly(0, 0, H + 14.7, 14, 1.4, 24, st.stone);
      dome(0, 0, H + 16, 13.6, 32, col, 1.08, 16);
      poly(0, 0, H + 30, 2.7, 0.8, 12, st.pillar);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU2;
        poly(Math.cos(a) * 2, Math.sin(a) * 2, H + 30.8, 0.26, 4, 6, st.pillar);
      }
      glow(0, 0, H + 31, 1.6, 2.8, 1.6);
      poly(0, 0, H + 34.8, 2.6, 0.5, 12, st.pillar);
      dome(0, 0, H + 35.3, 2.4, 14, col, 1.2);
      poly(0, 0, H + 38, 0.7, 1.2, 8, GOLD);
      poly(0, 0, H + 39, 0.12, 3.6, 5, GOLD);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const u = a * 19.5, v2 = b * 15.5;
        poly(u, v2, -1, 3.6, 31, 8, st.wall, 3.3);
        for (const y of [9.6, 18, 27]) poly(u, v2, y, 3.9, 0.7, 8, st.stone);
        poly(u, v2, 30, 4.2, 0.6, 8, st.pillar);
        for (let i = 0; i < 8; i++) {
          const e = i / 8 * TAU2;
          poly(u + Math.cos(e) * 2.8, v2 + Math.sin(e) * 2.8, 30.6, 0.36, 5, 6, st.pillar);
        }
        poly(u, v2, 31, 0.9, 1.6, 8, BRASS, 0.5);
        poly(u, v2, 35.6, 3.8, 0.6, 8, st.pillar);
        dome(u, v2, 36.2, 3.3, 14, col, 1.15);
        poly(u, v2, 40, 0.1, 2.6, 5, GOLD);
        for (const y of [4, 12, 20.4]) lancet(b > 0 ? F : -F, 3.3, 0, y, 1.2, 4, false, y === 12, st.pillar, u, v2);
      }
      stairs(22, 2, 22, 5);
      return base + (H + 43) * m;
    }
    case "ziggurat": {
      const S = [62, 50, 38, 27, 17], h = 7.4;
      const leaf = (u, v2, y2, t, k = 1) => {
        const p = at(u, v2, y2);
        if (t === "tree") more.trees.push({ x: p[0], z: p[2], y: p[1], h: 5.4 * k * Math.max(0.7, m), t: 0 });
        else more.bushes.push({ x: p[0], z: p[2], y: p[1], s: 1.5 * k * Math.max(0.6, m) });
      };
      S.forEach((w, i) => {
        const y2 = i * h, r = w / 2 * Math.SQRT2;
        poly(0, 0, y2 - (i ? 0 : 2.5), r + 0.9, h + (i ? 0 : 2.5), 4, st.wall, r);
        box2(0, 0, y2 + h - 0.7, w + 0.8, 0.7, w + 0.8, st.stone);
        box2(0, 0, y2 + h, w - 0.4, 0.08, w - 0.4, st.pillar);
        for (const a of [0, F, Math.PI, -F]) {
          for (const e of [-1, 1]) wbox(a, w / 2 - 0.1, e * (w / 4 + 2), y2 + h, w / 2 - 4.6, 1.1, 0.7, st.wall);
          const n2 = Math.max(1, Math.floor((w / 2 - 6) / 5));
          for (let j = 0; j < n2; j++) for (const e of [-1, 1]) {
            const o = e * (6.4 + j * 5);
            if (Math.abs(o) < w / 2 - 1.6) lancet(a, w / 2 + 0.5, o, y2 + 0.9, 2.3, 4.6, false, (i + j) % 3 === 0, st.pillar);
          }
          for (const e of [-1, 1]) wbox(a, w / 2 + 0.28, e * (w / 4 + 2), y2 + h - 1.5, w / 2 - 4.6, 0.55, 0.3, e > 0 ? "#3f7f8c" : "#3f7f8c");
          if (i < 4) {
            const d = (w + S[i + 1]) / 4 + 0.3, k = Math.floor(w / 9);
            for (let j = 0; j <= k; j++) {
              const o = -w / 2 + 3 + (w - 6) * j / k;
              if (Math.abs(o) < 5 && a === F) continue;
              if (Math.abs(Math.abs(o) - 11) < 2.4 && a === F) continue;
              wbox(a, d + 0.9, o, y2 + h, 2.6, 0.7, 1.7, st.stone);
              leaf(Math.cos(a) * (d + 0.9) - Math.sin(a) * o, Math.sin(a) * (d + 0.9) + Math.cos(a) * o, y2 + h + 0.6, (j + i) % 2 ? "bush" : "tree", 1 - i * 0.08);
            }
          }
          for (let j = 0; j < w / 5; j++) {
            const o = -w / 2 + 2.5 + j * 5;
            if (Math.abs(o) > 6) leaf(Math.cos(a) * (w / 2 + 0.2) - Math.sin(a) * o, Math.sin(a) * (w / 2 + 0.2) + Math.cos(a) * o, y2 + h - 0.6, "bush", 0.62);
          }
        }
        const v0 = i < 4 ? S[i] / 2 : S[4] / 2, run = 6.2, n = 22;
        for (let j = 0; j < n; j++) box2(0, v0 + run * (j + 0.5) / n - 0.3, y2 - (i ? 0 : 1.5), 7 - i * 0.5, h - h * j / n + (i ? 0 : 1.5), run / n + 0.02, j % 2 ? st.stone : st.pillar);
        for (const e of [-1, 1]) {
          beam(at(e * (3.9 - i * 0.25), v0 - 0.4, y2 + h + 0.7), at(e * (3.9 - i * 0.25), v0 + run, y2 + 0.8), 0.9, st.wall);
          wbox(F, v0 + run + 0.1, e * (3.9 - i * 0.25), y2 - 0.4, 1.4, 2.4, 1.4, st.stone);
          lantern(e * (3.9 - i * 0.25), v0 + run + 0.1, y2 + 2);
        }
        if (i < 4) for (const e of [-1, 1]) {
          box2(e * 11, w / 2 + 0.62, y2 + 0.4, 1.7, h - 0.3, 0.16, WATER);
          box2(e * 11, w / 2 - 1.8, y2 + h, 2.2, 0.22, 5, WATER);
          box2(e * 11, w / 2 + 1.7, y2, 3.2, 0.5, 2.2, st.stone);
          box2(e * 11, w / 2 + 1.7, y2 + 0.4, 2.6, 0.16, 1.7, "#cfe4ea");
        }
      });
      const y = 5 * h;
      box2(0, 0, y, 13, 0.8, 13, st.stone);
      box2(0, 0, y + 0.8, 9.6, 7.4, 9.6, st.wall);
      for (const a of [0, F, Math.PI, -F]) {
        lancet(a, 4.8, 0, y + 0.8, 3.2, 6, false, true, GOLD);
        for (const o of [-5.4, 5.4]) poly(Math.cos(a) * 5.8 - Math.sin(a) * o, Math.sin(a) * 5.8 + Math.cos(a) * o, y + 0.8, 0.5, 7.4, 8, st.pillar);
      }
      box2(0, 0, y + 8.2, 13, 0.9, 13, st.pillar);
      poly(0, 0, y + 9.1, 4.6, 1.6, 16, st.wall);
      dome(0, 0, y + 10.7, 4.6, 24, GOLD, 1.15);
      poly(0, 0, y + 15.8, 0.14, 3.4, 5, GOLD);
      {
        const p = at(0, 0, y + 3);
        out.beacon.push(p);
      }
      return base + (y + 19) * m;
    }
    case "pagoda": {
      poly(0, 0, -2.5, 21, 4.1, 8, st.stone);
      poly(0, 0, 1.6, 20, 0.4, 8, st.pillar);
      rail(8, 18, 2, 1.3);
      poly(0, 0, 2, 15.4, 1.6, 8, st.stone);
      let y = 3.6;
      for (let i = 0; i < 9; i++) {
        const r = 10.6 - i * 0.78, h = 5.6 - i * 0.24, ca = Math.cos(Math.PI / 8), R = r + 4.6 - i * 0.2;
        poly(0, 0, y, r, h, 8, i % 2 ? st.wall : st.pillar);
        for (let k = 0; k < 8; k++) {
          const a = F + k / 8 * TAU2, e = a + Math.PI / 8, w = 2 * r * Math.tan(Math.PI / 8) * ca;
          poly(Math.cos(e) * r, Math.sin(e) * r, y, 0.38, h, 7, "#8e2f26");
          if (k % 2 === 0) {
            lancet(a, r * ca, 0, y + 0.1, w * 0.4, h * 0.66, false, true, "#8e2f26");
          } else {
            wbox(a, r * ca + 0.05, 0, y + h * 0.28, w * 0.58, h * 0.42, 0.12, GLASS);
            for (let j = 0; j < 6; j++) wbox(a, r * ca + 0.14, w * (-0.26 + j * 0.104), y + h * 0.28, 0.09, h * 0.42, 0.1, "#8e2f26");
          }
          wbox(a, r * ca + 0.15, 0, y + h - 0.9, w, 0.35, 0.35, "#3f6d63");
          for (const o of [-0.3, 0, 0.3]) beam(on(a, r * ca, o * w, y + h - 0.6), on(a, r * ca + 1.7, o * w, y + h + 0.1), 0.3, "#8e2f26");
          const pr = [[r * 0.8, 2.5, 0], [r + 1.4, 1.15, 0.05], [r + 3, 0.42, 0.35], [R, 0.18, 1.15]], b = a - Math.PI / 8;
          for (let q = 0; q < 3; q++) {
            const [r0, y0, l0] = pr[q], [r1, y1, l1] = pr[q + 1], Y = y + h, mid = (rr, yy) => on(a, rr * ca, 0, Y + yy);
            for (const g2 of [b, e]) {
              const A = on(g2, r1, 0, Y + y1 + l1), D = on(g2, r0, 0, Y + y0 + l0);
              P.roof.tri(A, mid(r1, y1), mid(r0, y0), st.roof);
              P.roof.tri(A, mid(r0, y0), D, st.roof);
            }
          }
          for (const g2 of [b, e]) {
            P.solid.quad(on(g2, R, 0, y + h + 1.33), on(a, R * ca, 0, y + h + 0.18), on(a, R * ca, 0, y + h - 0.1), on(g2, R, 0, y + h + 1.02), GOLD);
            P.solid.tri(on(g2, R * 0.985, 0, y + h + 1.05), on(a, R * ca * 0.985, 0, y + h - 0.08), on(a, r * ca, 0, y + h + 0.05), "#6d3a2c");
            P.solid.tri(on(g2, R * 0.985, 0, y + h + 1.05), on(a, r * ca, 0, y + h + 0.05), on(g2, r, 0, y + h + 0.05), "#6d3a2c");
          }
          for (let q = 0; q < 3; q++) beam(on(e, pr[q][0], 0, y + h + pr[q][1] + pr[q][2] + 0.1), on(e, pr[q + 1][0], 0, y + h + pr[q + 1][1] + pr[q + 1][2] + 0.1), 0.34, st.dark);
          if (k % 2 || i < 4) lantern(Math.cos(e) * (R - 0.3), Math.sin(e) * (R - 0.3), y + h - 0.1, 0.8);
        }
        y += h + 1.5;
        if (i < 8) {
          poly(0, 0, y - 0.4, r + 0.9, 0.5, 8, st.stone);
          rail(8, (r + 0.7) * ca, y + 0.1, 0.95, 0, 0, "#8e2f26");
        }
      }
      poly(0, 0, y - 0.6, 3.6, 2.6, 8, st.roof, 0.8, false, P.roof);
      poly(0, 0, y + 1.6, 1.3, 1, 10, GOLD);
      for (let i = 0; i < 7; i++) poly(0, 0, y + 3 + i * 1.15, 1.5 - i * 0.16, 0.35, 12, GOLD);
      poly(0, 0, y + 2, 0.22, 12, 6, GOLD);
      poly(0, 0, y + 12.2, 0.7, 1.3, 8, GOLD, 0.1);
      const g = 15.4;
      for (const e of [-1, 1]) {
        poly(e * 7, g + 3.4, 2, 1.1, 1.2, 8, st.stone);
        poly(e * 7, g + 3.4, 3.2, 0.7, 1.8, 8, BRASS, 1.1);
        out.smoke.push(at(e * 7, g + 3.4, 5.4));
      }
      stairs(19.2, 2, 8, 4);
      return base + (y + 14) * m;
    }
    case "kinghall": {
      const W1 = 54, D = 34, v0 = -3;
      box2(0, 0, -2.5, 60, 3.7, 44, st.stone);
      const step2 = (w, d, y2, h, col) => {
        box2(0, v0, y2, w, h, d, col);
        box2(0, v0, y2 + h - 0.9, w + 1.2, 0.9, d + 1.2, st.stone);
        box2(0, v0, y2, w + 0.8, 0.8, d + 0.8, st.stone);
      };
      step2(W1, D, 1.2, 18, st.wall);
      step2(W1 * 0.76, D * 0.84, 19.2, 13, st.wall);
      step2(W1 * 0.5, D * 0.66, 32.2, 11, st.wall);
      const f = v0 + D / 2;
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
        const u = e * (11.4 + i * 4.6);
        box2(u, f + 0.9, -1, 2, 19 - i * 2.2, 2.6, st.stone);
        box2(u, f + 0.9, 18 - i * 2.2, 2.5, 0.7, 3.1, st.pillar);
        if (i < 3) {
          box2(u + e * 2.3, f + 0.1, 4, 1.4, 9 - i * 1.6, 0.25, GLASS);
          glow(u + e * 2.3, f + 0.24, 4, 0.4, 9 - i * 1.6, 0.06);
        }
      }
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) for (const [y2, h, d2, w] of [[21, 7, D * 0.42, 5.2], [34, 6, D * 0.33, 3.2]]) {
        box2(e * (2.4 + i * w), v0 + d2 + 0.1, y2, 1.3, h, 0.25, GLASS);
        box2(e * (2.4 + i * w), v0 + d2 + 0.2, y2 + h, 2, 0.6, 0.6, st.pillar);
        if (i % 2) glow(e * (2.4 + i * w), v0 + d2 + 0.25, y2, 0.4, h, 0.06);
      }
      for (let i = 0; i < 4; i++) {
        const w = 17 - i * 1.7, h = 27 - i * 2;
        for (const e of [-1, 1]) {
          const A = at(e * (w / 2 + 0.7), f + 3 - i * 0.7, -0.5), B2 = at(e * (w / 2 - 1.6), f + 3 - i * 0.7, h);
          beam(A, B2, 2, i % 2 ? st.pillar : st.stone);
        }
        box2(0, f + 3 - i * 0.7, h - 0.8, w - 1.6, 2.2, 2, i % 2 ? st.pillar : st.stone);
      }
      box2(0, f + 0.6, 1.2, 10, 19.5, 0.6, "#1d1714");
      for (const e of [-1, 1]) {
        box2(e * 2.5, f + 1, 1.2, 4.8, 18.5, 0.4, BRASS);
        for (let j = 0; j < 5; j++) box2(e * 2.5, f + 1.25, 2.6 + j * 3.6, 4.8, 0.7, 0.3, IRON);
        poly(e * 0.9, f + 1.4, 8, 0.5, 0.6, 8, GOLD);
        for (let j = 0; j < 5; j++) glow(e * 8.6 - e * j * 0.14, f + 4.1, 4 + j * 3.6, 0.7, 1.5, 0.1);
      }
      {
        const A = at(-9, f + 3.6, 27.6), B2 = at(9, f + 3.6, 27.6), T10 = at(0, f + 3.6, 34), A2 = at(-9, f - 3, 27.6), B3 = at(9, f - 3, 27.6), T22 = at(0, f - 3, 34);
        P.solid.tri(A, B2, T10, st.stone);
        P.solid.quad(A, T10, T22, A2, st.dark);
        P.solid.quad(B2, T10, T22, B3, st.dark);
        poly(0, f + 3.7, 29, 1.6, 0.01, 8, GOLD);
        box2(0, f + 3.8, 28.6, 1, 3, 0.3, GOLD);
        box2(0, f + 3.8, 30.6, 3.4, 1.1, 0.3, GOLD);
      }
      for (const e of [-1, 1]) {
        const u = e * 14.5, v2 = f + 6.4, q = st.pillar;
        box2(u, v2, -1.5, 7, 4.3, 6, st.stone);
        box2(u, v2, 2.8, 6.2, 0.5, 5.2, st.pillar);
        for (const k of [-1, 1]) {
          box2(u + k * 1.25, v2, 3.3, 1.7, 3.6, 2.1, q);
          box2(u + k * 1.25, v2 + 0.5, 3.3, 1.9, 0.9, 2.9, st.stone);
          box2(u + k * 2.9, v2 + 0.1, 7.2, 1.4, 4.4, 1.6, q);
          poly(u + k * 2.8, v2, 11, 1.3, 1.3, 8, st.stone, 0.9);
        }
        poly(u, v2, 6.6, 2.5, 5.4, 8, q, 2.7);
        poly(u, v2, 6.8, 2.75, 0.7, 8, GOLD);
        poly(u, v2, 12, 1.5, 2.3, 8, q);
        const A = at(u - 1.4, v2 + 1.45, 13), B2 = at(u + 1.4, v2 + 1.45, 13), T10 = at(u, v2 + 2.7, 7.4);
        P.solid.tri(A, B2, T10, st.stone);
        P.solid.tri(at(u - 1.4, v2 + 1, 13), A, T10, st.stone);
        P.solid.tri(B2, at(u + 1.4, v2 + 1, 13), T10, st.stone);
        poly(u, v2, 13.7, 1.75, 1.5, 8, BRASS, 1.1);
        for (const k of [-1, 1]) beam(at(u + k * 1.4, v2, 14.2), at(u + k * 2.7, v2, 16.4), 0.5, st.pillar);
        beam(at(u + e * 3.6, v2 + 1.4, 3.3), at(u + e * 3.6, v2 + 1.4, 16.5), 0.5, st.timber);
        box2(u + e * 3.6, v2 + 1.4, 13, 3.4, 2.6, 0.4, IRON);
        box2(u + e * 3.6, v2 + 1.4, 13.3, 4.2, 1.9, 0.3, "#8d8f92");
      }
      for (const e of [-1, 1]) {
        const u = e * 8.6, v2 = f + 9;
        box2(u, v2, -1.5, 2.2, 5, 2.2, st.stone);
        poly(u, v2, 3.5, 0.8, 1.1, 8, IRON, 1.7);
        {
          const p = at(u, v2, 4.5);
          P.glow.cyl(p[0], p[1], p[2], 1.1 * m, 1.7 * m, 7, "#ffffff", 0);
          out.beacon.push(p);
        }
      }
      const y = 43.2;
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const u = a * 11.6, v2 = v0 + b * 9.4;
        box2(u, v2, y - 5, 4.6, 12, 4.6, st.wall);
        box2(u, v2, y + 7, 5.6, 1, 5.6, st.stone);
        poly(u, v2, y + 8, 3.6, 4.6, 4, st.dark, 0.6, true, P.roof);
        box2(u, v2, y + 12.4, 0.8, 1.6, 0.8, GOLD);
      }
      box2(0, v0, y, 9, 3, 7, st.stone);
      box2(0, v0, y + 3, 5, 3, 4, IRON);
      box2(0, v0, y + 6, 11, 3, 5, IRON);
      poly(-7.2, v0, y + 6.6, 1.4, 1.8, 6, IRON, 1.4);
      box2(6, v0, y + 7.2, 2.6, 1.8, 3.6, IRON);
      glow(0, v0, y + 9, 4, 0.16, 1.4);
      out.smoke.push(at(0, v0, y + 11));
      stairs(22, 1.2, 14, 4);
      return base + (y + 15) * m;
    }
    case "starspire": {
      poly(0, 0, -2.5, 18, 3.7, 12, st.stone);
      poly(0, 0, 1.2, 17, 0.8, 12, st.pillar);
      rail(12, 15.8, 2, 1.2);
      const R = (y) => 1.1 + 9.4 * Math.pow(Math.max(0, 1 - y / 106), 1.7), n = 34;
      for (let i = 0; i < n; i++) {
        const a = i / n * 104, b = (i + 1) / n * 104, t0 = a * 0.017, t1 = b * 0.017;
        for (let k = 0; k < 6; k++) {
          const g = F - Math.PI / 6 + k / 6 * TAU2, h = g + TAU2 / 6, A = on(g + t0, R(a), 0, 2 + a), B2 = on(h + t0, R(a), 0, 2 + a), C2 = on(h + t1, R(b), 0, 2 + b), D = on(g + t1, R(b), 0, 2 + b);
          P.solid.quad(A, B2, C2, D, i % 6 === 5 ? st.stone : st.wall);
          beam(A, D, 0.55 + R(a) * 0.05, st.dark);
          if (i % 6 === 5) beam(D, C2, 0.5, GOLD);
        }
        if (i > 2 && i % 3 === 1 && i < 30) for (let k = 0; k < 6; k += 2) {
          const w = R(a) * 0.24, g = F + (k + i) % 6 / 6 * TAU2 + (t0 + t1) / 2, d = (R(a) + R(b)) / 2 * Math.cos(Math.PI / 6);
          lancet(g, d + 0.1, 0, 2 + a + 0.3, w, 3, true, true, GOLD);
        }
      }
      for (let k = 0; k < 6; k++) {
        const g = F + Math.PI / 6 + k / 6 * TAU2, pr = [[15.4, 1], [14.6, 14], [12.4, 24], [9.4, 33], [6.6, 41]];
        for (let i = 0; i < 4; i++) beam(on(g, pr[i][0], 0, pr[i][1]), on(g, pr[i + 1][0], 0, pr[i + 1][1]), 1.7 - i * 0.28, i % 2 ? st.stone : st.dark);
        const u = Math.cos(g) * 14.8, v2 = Math.sin(g) * 14.8;
        poly(u, v2, 0, 1.7, 15, 6, st.stone, 1.3);
        spire(u, v2, 15, 1.6, 12, 6);
        lantern(Math.cos(g) * 16.4, Math.sin(g) * 16.4, 3.4);
      }
      const yo = 74, hoop = (r, tilt, spin, t, col) => {
        const N = 40, q = (i) => {
          const a = i / N * TAU2, X = Math.cos(a) * r, Y = Math.sin(a) * r, zz = Y * Math.cos(tilt), yy = Y * Math.sin(tilt);
          return at(X * Math.cos(spin) - zz * Math.sin(spin), X * Math.sin(spin) + zz * Math.cos(spin), yo + yy);
        };
        for (let i = 0; i < N; i++) beam(q(i), q(i + 1), t, col);
      };
      hoop(12, 0.35, 0.4, 0.7, GOLD);
      hoop(10, -0.75, 1.5, 0.55, BRASS);
      hoop(8, 1.25, 2.4, 0.45, GOLD);
      for (const a of [0.4, 2.5, 4.6]) beam(on(a, 1.6, 0, yo), on(a, 7.6, 0, yo + Math.sin(a) * 1.5), 0.35, BRASS);
      for (const [a, r, k] of [[0.9, 12, 1.1], [3.6, 10.2, 0.8], [5.3, 8.2, 0.7]]) {
        const p = on(a, r, 0, yo + Math.sin(a) * 2);
        for (let i = 0; i < 4; i++) {
          const f0 = i / 4 * Math.PI - F, f1 = (i + 1) / 4 * Math.PI - F;
          P.glow.cyl(p[0], p[1] + Math.sin(f0) * k * m, p[2], Math.max(0.01, Math.cos(f0) * k * m), (Math.sin(f1) - Math.sin(f0)) * k * m, 10, "#ffffff", Math.max(0.01, Math.cos(f1) * k * m), false);
        }
      }
      {
        const p = at(0, 0, 106);
        P.glow.cyl(p[0], p[1], p[2], 0.7 * m, 1.6 * m, 6, "#ffffff", 1.5 * m, false);
        P.glow.cyl(p[0], p[1] + 1.6 * m, p[2], 1.5 * m, 3.4 * m, 6, "#ffffff", 0.02 * m, false);
        out.beacon.push([p[0], p[1] + 2 * m, p[2]]);
      }
      lancet(F, 9.4, 0, 2, 4, 9, true, false, GOLD);
      for (const e of [-1, 1]) wbox(F, 9.7, e * 0.95, 2, 1.8, 5.6, 0.2, PLANK2[3]);
      stairs(16.4, 2, 6, 4);
      return base + 112 * m;
    }
    case "meadhall": {
      box2(0, 0, -2.5, 58, 3.9, 32, st.stone);
      box2(0, 0, 1.4, 56, 0.3, 30, PLANK2[3]);
      const slab = (len, wid, y, rise, lift, u0 = 0, across = false) => {
        const n = 10, q = (i, k) => {
          const t = i / n * 2 - 1, uu = t * len / 2, sag = lift * t * t, h = k === 0 ? 0 : k < 1 ? rise * 0.4 : rise, vv = wid / 2 * (1 - (k < 1 ? k : 1));
          return across ? at(u0 + 0, 0, 0) : at(u0 + uu * (1 + 0.03 * k), 0 + vv, y + h + sag);
        };
        const mir = (p) => {
          const dx = p[0] - x, dz = p[2] - z, uu = dx * c + dz * s, vv = -dx * s + dz * c;
          return [x + uu * c + vv * s, p[1], z + uu * s - vv * c];
        };
        for (let i = 0; i < n; i++) for (const [k0, k1] of [[0, 0.42], [0.42, 1]]) {
          const A = q(i, k0), B2 = q(i + 1, k0), C2 = q(i + 1, k1), D = q(i, k1);
          P.roof.quad(A, B2, C2, D, st.roof);
          P.roof.quad(mir(A), mir(D), mir(C2), mir(B2), st.roof);
        }
        for (let i = 0; i < n; i++) {
          beam(q(i, 1), q(i + 1, 1), 0.7, st.timber);
          for (const f of [(p) => p, mir]) beam(f(q(i, 0)), f(q(i + 1, 0)), 0.4, st.timber);
        }
        for (const i of [0, n]) {
          for (const f of [(p) => p, mir]) {
            beam(f(q(i, 0)), f(q(i, 0.42)), 0.55, PLANK2[2]);
            beam(f(q(i, 0.42)), f(q(i, 1)), 0.55, PLANK2[2]);
          }
          P.solid.tri(q(i, 0), mir(q(i, 0)), q(i, 1), PLANK2[1]);
          P.solid.tri(q(i, 0), q(i, 0.42), q(i, 1), PLANK2[1]);
          P.solid.tri(mir(q(i, 0)), mir(q(i, 0.42)), q(i, 1), PLANK2[1]);
          const e = i ? 1 : -1, T10 = q(i, 1), nx = c * e * m, nz = s * e * m, pt = (d, h) => [T10[0] + nx * d, T10[1] + h * m, T10[2] + nz * d], k = Math.min(1, wid / 18);
          beam(pt(-0.6, 0), pt(1.6 * k, 2 * k), 0.8 * k, PLANK2[2]);
          beam(pt(1.6 * k, 2 * k), pt(2.2 * k, 3.8 * k), 0.65 * k, PLANK2[2]);
          beam(pt(2 * k, 3.8 * k), pt(4 * k, 4.1 * k), 0.75 * k, PLANK2[2]);
          beam(pt(2.4 * k, 3.4 * k), pt(3.7 * k, 3.2 * k), 0.35 * k, st.banner);
          beam(pt(2 * k, 4 * k), pt(0.9 * k, 5.2 * k), 0.28 * k, GOLD);
        }
      };
      box2(0, 0, 1.7, 48, 6.3, 20, PLANK2[1]);
      slab(54, 30, 6.6, 7.6, 1.2);
      box2(0, 0, 11, 38, 6.4, 12.4, PLANK2[1]);
      slab(43, 17.6, 16.2, 7, 1.4);
      box2(0, 0, 20.5, 25, 5.6, 7, PLANK2[1]);
      slab(29, 11, 25.4, 6.6, 1.5);
      for (const q of [-1, 1]) {
        for (let i = 0; i <= 12; i++) {
          const u = -25.5 + i * 4.25;
          if (q > 0 && Math.abs(u) < 3) continue;
          poly(u, q * 13.4, 1.4, 0.55, 5.8, 8, PLANK2[2]);
          for (const y of [2.6, 6]) poly(u, q * 13.4, y, 0.7, 0.35, 8, GOLD);
        }
        for (let i = 0; i < 12; i++) {
          const u = -22 + i * 4;
          if (q > 0 && Math.abs(u) < 4) continue;
          for (let k = 0; k < 10; k++) {
            const a = k / 10 * TAU2, b = (k + 1) / 10 * TAU2, p = (t) => at(u + Math.cos(t) * 1.05, q * 10.25, 4.6 + Math.sin(t) * 1.05);
            P.solid.tri(p(a), p(b), at(u, q * 10.42, 4.6), k % 2 ? st.banner : i % 2 ? "#d9c59a" : "#3f6272");
          }
          box2(u, q * 10.4, 4.35, 0.5, 0.5, 0.3, IRON);
        }
        for (let i = 0; i < 8; i++) lancet(q * F, 6.2, -15.5 + i * 4.4, 12.6, 1.3, 2.8, false, i % 2 === 0, PLANK2[2]);
        for (let i = 0; i < 5; i++) lancet(q * F, 3.5, -9 + i * 4.5, 22, 1.1, 2.6, false, true, PLANK2[2]);
      }
      box2(0, 12, 1.7, 7.4, 6.8, 6, PLANK2[1]);
      box2(0, 15.06, 1.7, 4, 5.2, 0.14, "#1d1714");
      for (const e of [-1, 1]) {
        box2(e * 1, 15.2, 1.7, 1.9, 5, 0.16, PLANK2[3]);
        for (const y of [2.6, 4, 5.4]) box2(e * 1, 15.32, y, 1.7, 0.22, 0.08, IRON);
        poly(e * 4.2, 15.6, 1.4, 0.75, 9.4, 8, PLANK2[2]);
        for (const y of [2.4, 5, 7.6]) poly(e * 4.2, 15.6, y, 0.95, 0.5, 8, y === 5 ? st.banner : GOLD);
        lantern(e * 4.2, 16.7, 6.4, 1.2);
      }
      {
        const A = at(-5.4, 16.6, 8), B2 = at(5.4, 16.6, 8), T10 = at(0, 16.9, 15), A2 = at(-5.4, 9, 8), B3 = at(5.4, 9, 8), T22 = at(0, 6, 15);
        P.roof.quad(A, T10, T22, A2, st.roof);
        P.roof.quad(B2, T10, T22, B3, st.roof);
        P.solid.tri(at(-4.9, 16, 8.2), at(4.9, 16, 8.2), at(0, 16.2, 14.6), PLANK2[0]);
        beam(A, at(0.7, 17, 15.9), 0.5, PLANK2[2]);
        beam(B2, at(-0.7, 17, 15.9), 0.5, PLANK2[2]);
      }
      for (const e of [-1, 1]) {
        const u = e * 9, v2 = 18.6;
        poly(u, v2, -1, 1.5, 1.6, 8, st.stone);
        poly(u, v2, 0.6, 0.7, 0.8, 8, IRON, 1.3);
        const p = at(u, v2, 1.3);
        P.glow.cyl(p[0], p[1], p[2], 0.8 * m, 1.3 * m, 7, "#ffffff", 0);
      }
      out.smoke.push(at(-8, 0, 33), at(8, 0, 33));
      stairs(15.9, 1.4, 8, 3.4);
      return base + 39 * m;
    }
    case "clockwork": {
      box2(0, 0, -2.5, 32, 3.9, 32, st.stone);
      box2(0, 0, 1.4, 30, 0.5, 30, st.pillar);
      rail(4, 14.6, 1.9, 1.2);
      const H = [[21, 1.9, 20], [18, 21.9, 18], [19.5, 39.9, 19]];
      H.forEach(([w, y, h], t) => {
        box2(0, 0, y, w, h, w, t === 1 ? PLANK2[1] : st.wall);
        box2(0, 0, y, w + 1.2, 1, w + 1.2, st.stone);
        box2(0, 0, y + h - 1, w + 1.6, 1, w + 1.6, t === 1 ? BRASS : st.stone);
        for (const a of [-1, 1]) for (const b of [-1, 1]) {
          box2(a * w / 2, b * w / 2, y, 1.8, h, 1.8, t === 1 ? BRASS : st.stone);
        }
      });
      const gear = (a, d, o, y, r, col, teeth) => {
        for (let i = 0; i < 24; i++) {
          const g = i / 24 * TAU2, h = (i + 1) / 24 * TAU2, p = (q, rr, k) => on(a, d + k, o + Math.cos(q) * rr, y + Math.sin(q) * rr);
          P.solid.quad(p(g, r * 0.74, 0.5), p(h, r * 0.74, 0.5), p(h, r, 0.5), p(g, r, 0.5), col);
          P.solid.quad(p(g, r, 0), p(h, r, 0), p(h, r, 0.5), p(g, r, 0.5), col);
          P.solid.quad(p(g, r * 0.74, 0), p(h, r * 0.74, 0), p(h, r * 0.74, 0.5), p(g, r * 0.74, 0.5), col);
          P.solid.tri(p(g, r * 0.2, 0.55), p(h, r * 0.2, 0.55), on(a, d + 0.7, o, y), IRON);
        }
        for (let i = 0; i < teeth; i++) {
          const g = i / teeth * TAU2;
          beam(on(a, d + 0.25, o + Math.cos(g) * r * 0.98, y + Math.sin(g) * r * 0.98), on(a, d + 0.25, o + Math.cos(g) * r * 1.13, y + Math.sin(g) * r * 1.13), 0.5, col);
        }
        for (let i = 0; i < 5; i++) {
          const g = i / 5 * TAU2 + o;
          beam(on(a, d + 0.3, o + Math.cos(g) * r * 0.1, y + Math.sin(g) * r * 0.1), on(a, d + 0.3, o + Math.cos(g) * r * 0.8, y + Math.sin(g) * r * 0.8), r * 0.12, col);
        }
      };
      for (let k = 0; k < 4; k++) {
        const a = F + k * F, d = 9.75, y = 49.4, r = 7.4;
        for (let i = 0; i < 36; i++) {
          const g = i / 36 * TAU2, h = (i + 1) / 36 * TAU2, p = (q, rr, e) => on(a, d + e, Math.cos(q) * rr, y + Math.sin(q) * rr);
          P.solid.tri(p(g, r, 0.2), p(h, r, 0.2), on(a, d + 0.2, 0, y), "#ece2c4");
          P.solid.quad(p(g, r, 0.6), p(h, r, 0.6), p(h, r * 1.13, 0.6), p(g, r * 1.13, 0.6), GOLD);
          P.solid.quad(p(g, r * 1.13, 0), p(h, r * 1.13, 0), p(h, r * 1.13, 0.6), p(g, r * 1.13, 0.6), BRASS);
          P.solid.quad(p(g, r, 0.2), p(h, r, 0.2), p(h, r, 0.6), p(g, r, 0.6), BRASS);
        }
        for (let i = 0; i < 12; i++) {
          const g = i / 12 * TAU2, L22 = i % 3 ? 0.84 : 0.74;
          beam(on(a, d + 0.3, Math.cos(g) * r * L22, y + Math.sin(g) * r * L22), on(a, d + 0.3, Math.cos(g) * r * 0.95, y + Math.sin(g) * r * 0.95), i % 3 ? 0.28 : 0.5, IRON);
        }
        for (const [g, len, t] of [[2.2, 0.55, 0.6], [0.6, 0.82, 0.4]]) beam(on(a, d + 0.5, -Math.cos(g) * r * 0.14, y - Math.sin(g) * r * 0.14), on(a, d + 0.5, Math.cos(g) * r * len, y + Math.sin(g) * r * len), t, IRON);
        gear(a, 9.1, -3.2, 31.4, 5, BRASS, 18);
        gear(a, 9.1, 4.2, 28.2, 2.7, "#8f6a3a", 11);
        gear(a, 9.2, 4.3, 34.6, 3.1, COPPER, 13);
        for (const o of [-9.2, 9.2]) {
          beam(on(a, 11.4, o * 0.86, 1.9), on(a, 11.4, o * 0.86, 24), 0.8, COPPER);
          beam(on(a, 11.4, o * 0.86, 24), on(a, 9.4, o * 0.86, 27), 0.8, COPPER);
          for (const yy of [6, 13, 20]) {
            const p = on(a, 11.4, o * 0.86, yy);
            P.solid.cyl(p[0], p[1], p[2], 0.7 * m, 0.7 * m, 8, BRASS);
          }
        }
        for (const o of [-5.6, 0, 5.6]) {
          if (k || o) lancet(a, 10.5, o, 4.6, 2.4, 5.6, false, o === 0);
          lancet(a, 10.5, o, 13.4, 2, 4.6, false, o !== 0);
        }
      }
      poly(0, 0, 58.9, 15.6, 1.2, 4, st.pillar);
      poly(0, 0, 60.1, 14.6, 9, 4, COPPER, 6.4, true, P.roof);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        poly(a * 9.4, b * 9.4, 59, 1.5, 5, 8, st.wall);
        spire(a * 9.4, b * 9.4, 64, 1.8, 7, 8, COPPER);
      }
      poly(0, 0, 69, 5.2, 4.6, 8, st.wall);
      for (let i = 0; i < 8; i++) lancet(F + i / 8 * TAU2, 4.75, 0, 69.6, 1.6, 3.4, false, true, BRASS);
      poly(0, 0, 73.6, 5.8, 0.6, 8, BRASS);
      dome(0, 0, 74.2, 4.8, 20, COPPER, 0.9, 8);
      poly(0, 0, 78.2, 0.3, 7, 6, BRASS);
      const ball2 = (p, r, col) => {
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI - F, b = (i + 1) / 6 * Math.PI - F;
          P.solid.cyl(p[0], p[1] + Math.sin(a) * r * m, p[2], Math.max(0.01, Math.cos(a) * r * m), (Math.sin(b) - Math.sin(a)) * r * m, 12, col, Math.max(0.01, Math.cos(b) * r * m), false);
        }
      };
      ball2(at(0, 0, 85.6), 1.5, GOLD);
      for (const [a, r, k, col] of [[0.4, 4.4, 0.7, "#4d7fa0"], [2.4, 6, 0.9, "#a5533a"], [4.3, 7.6, 0.8, "#d8cda8"], [5.6, 3, 0.45, COPPER]]) {
        beam(on(a, 0.2, 0, 82.4 + r * 0.25), on(a, r, 0, 82.4 + r * 0.25), 0.18, BRASS);
        beam(on(a, r, 0, 82.4 + r * 0.25), on(a, r, 0, 83.6 + r * 0.25), 0.18, BRASS);
        ball2(on(a, r, 0, 84 + r * 0.25), k, col);
      }
      out.smoke.push(at(10.6, 0, 26), at(-10.6, 0, 26));
      wbox(F, 11, 0, 1.9, 6.4, 9, 2, st.stone);
      lancet(F, 12, 0, 1.9, 4, 7.4, false, false, BRASS);
      for (const e of [-1, 1]) wbox(F, 12.25, e * 0.95, 1.9, 1.8, 5, 0.2, PLANK2[3]);
      stairs(15, 1.9, 7, 4);
      return base + 90 * m;
    }
    default:
      return base + m * buildVariant(kind, { at, box: box2, poly, beam, P, m });
  }
}
init_define_import_meta_env();
var GLASS2 = "#27343d";
var IRON2 = "#2b2a2a";
var ROPE = "#c2a672";
var SACK = "#c9b48a";
var PLANK3 = ["#a97e4f", "#9b7145", "#b58a59", "#8f683f"];
var isWorkyard = (k) => k === "warehouse" || k === "shipyard" || k === "factory" || k === "lighthouse";
function buildYard(kind, P, x, z, rot, L2, W, base, st, out, ground) {
  if (kind === "shipyard") {
    const nx = -Math.sin(rot), nz = Math.cos(rot), low = (q) => Math.min(...[7, 11, 15].map((d) => ground(x + nx * q * (W / 2 + d), z + nz * q * (W / 2 + d))));
    if (low(-1) < low(1) - 0.6) rot += Math.PI;
  }
  const c = Math.cos(rot), s = Math.sin(rot), L22 = L2 / 2, W2 = W / 2;
  const X = (u, v2) => x + u * c - v2 * s, Z = (u, v2) => z + u * s + v2 * c;
  const at = (u, v2, y) => [X(u, v2), base + y, Z(u, v2)];
  const g = (u, v2) => ground(X(u, v2), Z(u, v2)) - base;
  const box2 = (u, v2, y, su, sy, sv, col, turn = 0) => P.solid.box(X(u, v2), base + y, Z(u, v2), su, sy, sv, col, rot + turn);
  const cyl = (u, v2, y, r, h, n, col, r2 = r, cap = true) => P.solid.cyl(X(u, v2), base + y, Z(u, v2), r, h, n, col, r2, cap);
  const glow = (u, v2, y, su, sy, sv) => P.glow.box(X(u, v2), base + y, Z(u, v2), su, sy, sv, "#ffffff", rot);
  const face = (a, b, d, e, m, col, k = 1) => {
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2];
    const o = (ay * bz - az * by) * ((a[0] + d[0]) / 2 - m[0]) + (az * bx - ax * bz) * ((a[1] + d[1]) / 2 - m[1]) + (ax * by - ay * bx) * ((a[2] + d[2]) / 2 - m[2]);
    if (o > 0) P.solid.quad(a, b, d, e, col, k);
    else P.solid.quad(e, d, b, a, col, k);
  };
  const beam = (a, b, t, col, h = t) => {
    const A = at(...[a[0], a[2], a[1]]), B = at(...[b[0], b[2], b[1]]), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1;
    let px = -d[2] / l, pz = d[0] / l;
    const pl = Math.hypot(px, pz);
    if (pl < 0.05) {
      px = c;
      pz = s;
    } else {
      px /= pl;
      pz /= pl;
    }
    const q = [d[1] * pz / l, (d[2] * px - d[0] * pz) / l, -d[1] * px / l], C2 = (o, i, j) => [o[0] + (px * i * t + q[0] * j * h) / 2, o[1] + q[1] * j * h / 2, o[2] + (pz * i * t + q[2] * j * h) / 2], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    const K2 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    K2.forEach(([i, j], n) => {
      const [i2, j2] = K2[(n + 1) % 4];
      face(C2(A, i, j), C2(A, i2, j2), C2(B, i2, j2), C2(B, i, j), m, col);
    });
    for (const o of [A, B]) face(C2(o, -1, -1), C2(o, 1, -1), C2(o, 1, 1), C2(o, -1, 1), m, col);
  };
  const roof = (u, v2, y, su, sv, rise, alongV, side = 0.55, end = 0.6) => {
    if (st.flat) {
      box2(u, v2, y - 0.1, su, 0.22, sv, PLANK3[2]);
      box2(u, v2, y + 0.12, su - 0.3, 0.06, sv - 0.3, st.pillar);
      for (const q of [-1, 1]) {
        box2(u, v2 + q * (sv / 2 - 0.13), y + 0.1, su + 0.1, 0.75, 0.3, st.wall);
        box2(u + q * (su / 2 - 0.13), v2, y + 0.1, 0.3, 0.75, sv + 0.1, st.wall);
        box2(u, v2 + q * (sv / 2 - 0.13), y + 0.85, su + 0.2, 0.1, 0.42, st.pillar);
        box2(u + q * (su / 2 - 0.13), v2, y + 0.85, 0.42, 0.1, sv + 0.2, st.pillar);
      }
      const n = Math.max(2, Math.round(su / 1.5));
      for (let i = 0; i < n; i++) for (const q of [-1, 1]) box2(u - su / 2 + su * (i + 0.5) / n, v2 + q * (sv / 2 + 0.16), y - 0.42, 0.16, 0.16, 0.6, st.timber);
      return;
    }
    const half = (alongV ? su : sv) / 2, len = (alongV ? sv : su) / 2 + end, k = rise / half, H = half + side, low = y - side * k, top = y + rise;
    const p = (a, b, h) => alongV ? at(u + a, v2 + b, h) : at(u + b, v2 + a, h), run = Math.hypot(H, top - low) / 2.4, lt = len * 2 / 2.4, up = p(0, 0, low - 40);
    for (const q of [-1, 1]) {
      const A = p(q * H, -len, low), B = p(q * H, len, low), D = p(0, len, top), E = p(0, -len, top);
      P.roof.tri(A, B, D, st.roof, 1, [0, 0, lt, 0, lt, run]);
      P.roof.tri(A, D, E, st.roof, 1, [0, 0, lt, run, 0, run]);
      const o = 0.16, A2 = p(q * H, -len, low - o), B2 = p(q * H, len, low - o), D2 = p(0, len, top - o), E2 = p(0, -len, top - o), far = p(0, 0, top + 40);
      face(A2, B2, D2, E2, far, st.timber, 0.6);
      face(A, B, B2, A2, up, st.timber, 0.8);
      for (const e of [-1, 1]) {
        const a = p(q * H, e * len, low + 0.05), b = p(0, e * len, top + 0.05), a2 = p(q * H, e * len, low - 0.32), b2 = p(0, e * len, top - 0.32);
        face(a, b, b2, a2, p(0, 0, (low + top) / 2), st.timber);
      }
    }
    if (alongV) box2(u, v2, top - 0.08, 0.34, 0.2, len * 2, st.dark);
    else box2(u, v2, top - 0.08, len * 2, 0.2, 0.34, st.dark);
  };
  const window_ = (u, v2, y, w, h, nu, nv, shut) => {
    const b = (o, d, yy, ww, hh, t, col) => box2(u + nu * d + nv * o, v2 + nv * d + nu * o, yy, nv ? ww : t, hh, nv ? t : ww, col);
    b(0, 0.02, y, w, h, 0.08, GLASS2);
    for (const q of [-1, 1]) b(q * w / 2, 0.06, y - 0.06, 0.12, h + 0.12, 0.14, st.timber);
    b(0, 0.06, y + h, w + 0.24, 0.14, 0.16, st.timber);
    b(0, 0.05, y, 0.06, h, 0.08, st.timber);
    b(0, 0.05, y + h * 0.55, w, 0.06, 0.08, st.timber);
    b(0, 0.13, y - 0.16, w + 0.34, 0.12, 0.3, st.stone);
    if (shut) for (const q of [-1, 1]) b(q * (w / 2 + 0.36), 0.05, y, 0.58, h, 0.08, shut);
  };
  const gate = (u, v2, w, h, nv, open = false) => {
    for (const q of [-1, 1]) box2(u + q * (w / 2 + 0.22), v2 + nv * 0.1, -0.6, 0.44, h + 0.6, 0.4, st.stone);
    const n = 7, r = w / 2 + 0.22;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, rise = 0.42, R = (a, k) => [u - Math.cos(a) * r * k, h + Math.sin(a) * r * rise * k, v2 + nv * 0.12];
      beam(R(a0, 1), R(a1, 1), 0.42, i === 3 ? st.pillar : st.stone, 0.42);
    }
    box2(u, v2 + nv * 0.03, 0, w, h + r * 0.3, 0.1, "#1d1714");
    for (const q of [-1, 1]) {
      const m = 4, lw = w / 2 / m;
      if (open) {
        for (let i = 0; i < m; i++) box2(u + q * (w / 2 + 0.05), v2 + nv * (0.35 + lw * (i + 0.5)), 0.05, 0.1, h, lw - 0.02, PLANK3[(i + 1) % 4]);
        for (const y of [0.5, h - 0.6]) box2(u + q * (w / 2 + 0.12), v2 + nv * (0.3 + w / 4), y, 0.05, 0.12, w / 2 - 0.1, IRON2);
      } else {
        for (let i = 0; i < m; i++) box2(u + q * lw * (i + 0.5), v2 + nv * 0.12, 0.05, lw - 0.02, h, 0.1, PLANK3[(i * 2 + (q > 0 ? 1 : 0)) % 4]);
        for (const y of [0.5, h - 0.6]) box2(u + q * w / 4, v2 + nv * 0.19, y, w / 2 - 0.12, 0.12, 0.05, IRON2);
      }
    }
  };
  const barrel2 = (u, v2, y = g(u, v2), k = 1) => {
    cyl(u, v2, y, 0.3 * k, 0.45 * k, 10, "#8a6238", 0.37 * k, false);
    cyl(u, v2, y + 0.45 * k, 0.37 * k, 0.45 * k, 10, "#8a6238", 0.3 * k);
    for (const h of [0.14, 0.7]) cyl(u, v2, y + h * k, 0.35 * k, 0.07 * k, 10, IRON2, 0.36 * k, false);
  };
  const crate = (u, v2, y = g(u, v2), k = 1, turn = 0) => {
    box2(u, v2, y, k, k * 0.85, k, PLANK3[2], turn);
    for (const h of [0, 0.75]) box2(u, v2, y + h * k, k * 1.05, k * 0.11, k * 1.05, PLANK3[3], turn);
    box2(u, v2, y, k * 0.14, k * 0.86, k * 1.06, PLANK3[3], turn);
    box2(u, v2, y, k * 1.06, k * 0.86, k * 0.14, PLANK3[3], turn);
  };
  const sack = (u, v2, y = g(u, v2)) => {
    cyl(u, v2, y, 0.3, 0.3, 8, SACK, 0.36, false);
    cyl(u, v2, y + 0.3, 0.36, 0.28, 8, SACK, 0.12, false);
    cyl(u, v2, y + 0.56, 0.09, 0.14, 6, "#b39c70", 0.15);
  };
  const pile = (u, v2, len, rows, round = false) => {
    const y = g(u, v2);
    for (const q of [-0.35, 0.35]) box2(u + q * len, v2, y - 0.1, 0.18, 0.25, 1.9, st.timber);
    for (let r = 0; r < rows; r++) for (let i = 0; i < (round ? 5 - r : 5); i++) {
      if (round) {
        const vv = v2 + (i - (4 - r) / 2) * 0.37, yy = y + 0.33 + r * 0.32;
        beam([u - len / 2 + i % 2 * 0.2, yy, vv], [u + len / 2 - r % 2 * 0.25, yy, vv], 0.33, PLANK3[(i + r) % 4]);
      } else box2(u + (i * 7 + r * 3) % 5 * 0.05, v2 + (i - 2) * 0.36, y + 0.15 + r * 0.17, len, 0.14, 0.33, PLANK3[(i + r * 2) % 4]);
    }
  };
  const frame = (u0, u1, v2, y0, y1, nu, nv, bays) => {
    if (st.flat) return;
    const d = 0.09, p = (o, y) => nv ? [o, y, v2 + nv * d] : [v2 + nu * d, y, o];
    for (const y of [y0 + 0.12, y1 - 0.12]) beam(p(u0, y), p(u1, y), 0.2, st.timber, 0.24);
    for (let i = 0; i <= bays; i++) {
      const o = u0 + 0.12 + (u1 - u0 - 0.24) * i / bays;
      beam(p(o, y0), p(o, y1), 0.2, st.timber, 0.2);
    }
    const w = (u1 - u0) / bays;
    beam(p(u0 + w * 0.12, y0 + 0.2), p(u0 + w * 0.6, y1 - 0.25), 0.16, st.timber);
    beam(p(u1 - w * 0.12, y0 + 0.2), p(u1 - w * 0.6, y1 - 0.25), 0.16, st.timber);
  };
  switch (kind) {
    case "warehouse": {
      const n = Math.max(2, Math.round(L2 / 9.5)), w = L2 / n, D = W * 0.86, v0 = -W2 + D / 2, vf = v0 + D / 2, vb = v0 - D / 2, h1 = 4;
      let best = 0;
      for (let i = 0; i < n; i++) {
        const u = -L22 + w * (i + 0.5), tall = i % 2 ? 1.1 : 0, h2 = h1 + 3.1 + tall * 0.4, h3 = st.flat ? h2 : h2 + 2.9 + tall, rise = st.flat ? 0 : w * 0.52, ww = w - 0.06;
        box2(u, v0, -2.4, ww, h1 + 2.4, D, st.stone);
        box2(u, v0, -0.2, ww + 0.16, 0.75, D + 0.3, st.stone);
        box2(u, v0, h1 - 0.12, ww, 0.24, D + 0.36, st.timber);
        box2(u, v0, h1, ww, h3 - h1, D + 0.12, i % 2 || st.flat ? st.wall : PLANK3[1]);
        if (!st.flat) for (const [vv, q] of [[vf + 0.06, 1], [vb - 0.06, -1]]) {
          const a = at(u - ww / 2, vv, h3), b = at(u + ww / 2, vv, h3), t = at(u, vv, h3 + rise), col = i % 2 ? st.wall : PLANK3[1];
          if (q > 0) P.solid.tri(a, b, t, col);
          else P.solid.tri(b, a, t, col);
        }
        roof(u, v0, h3, ww, D, rise, true, 0.12, 0.75);
        for (const [vv, q] of [[vf + 0.06, 1], [vb - 0.06, -1]]) {
          frame(u - ww / 2, u + ww / 2, vv, h1 + 0.1, h2, 0, q, 4);
          frame(u - ww / 2, u + ww / 2, vv, h2, h3, 0, q, 4);
          if (!st.flat) for (const k of [-1, 1]) beam([u + k * ww * 0.3, h3, vv + q * 0.09], [u + k * ww * 0.3, h3 + rise * 0.38, vv + q * 0.09], 0.18, st.timber);
        }
        for (const nv of [1, -1]) {
          const vq = nv > 0 ? vf : vb, yb = st.flat ? h3 - 0.35 : h3 + rise * 0.72, load = st.flat || i % 2 === 0 === nv > 0 ? 1.9 : h1 + 1.2;
          gate(u, vq, 3.2, 2.7, nv, i === 1 === nv > 0);
          for (const [y, hh] of st.flat ? [[h1 + 0.35, 2.1]] : [[h1 + 0.35, 2.1], [h2 + 0.35, 2.1], [h3 + 0.25, 1.5]]) {
            box2(u, vq + nv * 0.1, y, 1.5, hh, 0.1, "#1d1714");
            box2(u, vq + nv * 0.3, y - 0.14, 1.9, 0.14, 0.7, st.timber);
            for (const q of [-1, 1]) {
              box2(u + q * 0.8, vq + nv * 0.14, y, 0.12, hh, 0.2, st.timber);
              const ajar = (i + Math.round(y)) % 2 === 0;
              if (ajar) box2(u + q * 1.22, vq + nv * 0.17, y, 0.72, hh, 0.07, st.banner);
              else box2(u + q * 0.37, vq + nv * 0.19, y, 0.72, hh, 0.07, st.banner);
            }
          }
          beam([u, yb, vq - nv * 0.6], [u, yb, vq + nv * 2], 0.26, st.timber);
          beam([u, yb - 1, vq + nv * 0.1], [u, yb - 0.1, vq + nv * 1.1], 0.16, st.timber);
          const vl = vq + nv * 1.8;
          cyl(u, vl, yb - 0.45, 0.17, 0.14, 10, IRON2);
          box2(u, vl, load + 0.7, 0.04, yb - load - 1, 0.04, ROPE);
          if (load > 3) {
            crate(u, vl, load - 0.3, 0.95);
            for (const q of [-1, 1]) beam([u + q * 0.4, load + 0.5, vl], [u, load + 1, vl], 0.04, ROPE);
          } else for (const q of [-0.24, 0.24]) sack(u + q, vl, load);
          for (const q of [-1, 1]) {
            for (const y of st.flat ? [h1 + 0.9] : [h1 + 0.9, h2 + 0.85]) window_(u + q * ww * 0.33, vq + nv * 0.06, y, 0.75, 1.15, 0, nv);
            window_(u + q * ww * 0.36, vq, 1.5, 0.6, 0.8, 0, nv);
          }
        }
        best = Math.max(best, h3 + rise);
        if (i % 2 === 0) {
          barrel2(u + 2.6, vf + 0.9);
          barrel2(u + 3.4, vf + 0.85);
          barrel2(u + 3, vf + 1.6);
          sack(u - 2.5, vf + 0.7);
          sack(u - 3.1, vf + 0.75);
          sack(u - 2.8, vf + 1.25);
        } else {
          crate(u + 2.9, vf + 0.95, void 0, 1.1, 0.12);
          crate(u + 2.85, vf + 1, g(u + 2.9, vf + 0.95) + 0.94, 0.8, 0.4);
          crate(u - 3, vf + 0.85, void 0, 0.95, -0.2);
          barrel2(u - 2.2, vf + 1.1);
        }
      }
      for (const q of [-1, 1]) for (const vv of [-0.28, 0.04, 0.32]) {
        window_(q * (L22 - 0.03), v0 + vv * D, h1 + 1, 0.75, 1.15, q, 0);
        window_(q * (L22 - 0.03), v0 + vv * D, 1.5, 0.7, 0.9, q, 0);
      }
      return base + best + (st.flat ? 1.1 : 0.4);
    }
    case "shipyard": {
      const S = Math.min(26, L2 * 0.76), B = Math.min(3.1, W * 0.19), vs = W2 - B - 2.1, us = L2 * 0.06, y0 = 1.15, N = 18, T10 = 8;
      const beamAt = (k) => B * (k < 0.55 ? 0.72 + 0.28 * Math.sin(k / 0.55 * 1.571) : Math.pow(Math.max(0, 1 - Math.pow((k - 0.55) / 0.45, 2.3)), 0.8));
      const keelY = (k) => y0 + (k > 0.8 ? Math.pow((k - 0.8) / 0.2, 2) * 1.7 : k < 0.1 ? Math.pow((0.1 - k) / 0.1, 2) * 0.5 : 0), sheer = (k) => y0 + 3.5 + 1.5 * Math.pow(Math.abs(k - 0.42) * 1.7, 2);
      const hull = (k, t, q, off = 0) => {
        const b = beamAt(k), fine = 0.42 + 0.5 * Math.pow(Math.abs(k - 0.45) * 2, 1.6), w = Math.max(0.05, b * Math.pow(Math.sin(Math.min(1, t) * 1.571), fine) * (1 - 0.06 * Math.max(0, t - 0.7)) + off);
        return at(us - S / 2 + S * k, vs + q * w, keelY(k) + (sheer(k) - keelY(k)) * t);
      };
      const done = (k) => k < 0.36 ? T10 : k < 0.5 ? T10 - 1 : k < 0.62 ? T10 - 3 : k < 0.8 ? T10 - 4 : T10 - 5;
      for (let i = 0; i < N; i++) for (const q of [-1, 1]) for (let j = 0; j < T10; j++) {
        const k0 = i / N, k1 = (i + 1) / N;
        if (j >= done(k0 + 0.5 / N)) continue;
        const t0 = j / T10, t1 = (j + 1) / T10 - 6e-3, m = at(us - S / 2 + S * (k0 + k1) / 2, vs, y0 + 2.4), far = [2 * hull(k0, (t0 + t1) / 2, q)[0] - m[0], m[1], 2 * hull(k0, (t0 + t1) / 2, q)[2] - m[2]], col = j === T10 - 1 ? st.banner : PLANK3[(j * 3 + Math.floor(i / 3) * 2) % 4];
        face(hull(k0, t0, q), hull(k1, t0, q), hull(k1, t1, q), hull(k0, t1, q), m, col, 0.82 + 0.2 * t1);
        face(hull(k0, t0, q, -0.09), hull(k1, t0, q, -0.09), hull(k1, t1, q, -0.09), hull(k0, t1, q, -0.09), far, PLANK3[3], 0.7);
      }
      const local = (p) => {
        const dx = p[0] - x, dz = p[2] - z;
        return [dx * c + dz * s, p[1] - base, -dx * s + dz * c];
      };
      for (let i = 1; i < 15; i++) for (const q of [-1, 1]) for (let j = 0; j < 6; j++) {
        const k = 0.04 + 0.9 * i / 15;
        if (j / 6 < done(k) / T10 - 0.25) continue;
        beam(local(hull(k, j / 6, q, -0.12)), local(hull(k, (j + 1) / 6 + (j === 5 ? 0.05 : 0), q, -0.12)), 0.17, PLANK3[j % 2 ? 0 : 2], 0.2);
      }
      for (let j = 1; j < T10; j++) face(hull(0, j / T10, -1), hull(0, j / T10, 1), hull(0, (j + 1) / T10, 1), hull(0, (j + 1) / T10, -1), at(us, vs, y0 + 2), j > 5 ? st.banner : PLANK3[j % 4]);
      for (let i = 0; i < N; i++) beam([us - S / 2 + S * i / N, keelY(i / N) - 0.12, vs], [us - S / 2 + S * (i + 1) / N, keelY((i + 1) / N) - 0.12, vs], 0.34, st.timber, 0.42);
      beam([us + S / 2 - 0.05, keelY(1) - 0.2, vs], [us + S / 2 + 1.1, sheer(1) + 0.7, vs], 0.26, st.timber, 0.36);
      beam([us - S / 2 - 0.1, y0 - 0.1, vs], [us - S / 2 - 0.15, sheer(0) - 0.7, vs], 0.3, st.timber);
      for (let i = 2; i < 13; i++) {
        const k = i / 15, a = local(hull(k, 0.86, -1, -0.15)), b = local(hull(k, 0.86, 1, -0.15));
        beam(a, b, 0.18, PLANK3[3]);
      }
      for (let i = 0; i < 6; i++) {
        const k = 0.02 + i * 0.042, a = local(hull(k, 0.88, -1, -0.12)), b = local(hull(k, 0.88, 1, -0.12));
        beam([a[0], a[1] + 0.12, a[2]], [b[0], b[1] + 0.12, b[2]], S * 0.04, PLANK3[i % 4], 0.08);
      }
      for (let i = 0; i <= 11; i++) {
        const u = us - S / 2 + 0.6 + S * 0.84 * i / 11, f = g(u, vs);
        for (let j = 0; j < 2; j++) box2(u, vs, f - 0.25 + (y0 - 0.33 - f + 0.25) * j / 2, 0.42, (y0 - 0.33 - f + 0.25) / 2, j ? 1.1 : 2.6, j ? PLANK3[3] : st.timber);
      }
      for (const q of [-1, 1]) for (let i = 1; i < 8; i++) {
        const k = 0.08 + i * 0.1, a = local(hull(k, 0.5, q, 0.02)), v2 = vs + q * (B + 1.1);
        beam([a[0], g(a[0], v2) - 0.2, v2], [a[0], a[1], a[2]], 0.18, PLANK3[(i + 1) % 4]);
      }
      for (const q of [-1, 1]) {
        const v1 = vs + q * (B + 0.35), v2 = vs + q * (B + 1.5), n = 6, yy = y0 + 2.7;
        for (let i = 0; i <= n; i++) {
          const u = us - S * 0.42 + S * 0.8 * i / n;
          for (const v3 of [v1, v2]) beam([u, g(u, v3) - 0.2, v3], [u, yy + (v3 === v2 ? 1.05 : 0.1), v3], 0.13, st.timber);
          beam([u, yy - 0.1, v1 - q * 0.1], [u, yy - 0.1, v2 + q * 0.1], 0.13, st.timber);
          if (i < n && i % 2 === 0) beam([u, g(u, v2), v2], [u + S * 0.8 / n, yy - 0.2, v2], 0.1, st.timber);
        }
        for (let j = 0; j < 3; j++) box2(us - S * 0.02, (v1 + v2) / 2 + (j - 1) * 0.37, yy - 0.02, S * 0.82, 0.07, 0.34, PLANK3[(j + 1) % 4]);
        beam([us - S * 0.42, yy + 1, v2], [us + S * 0.38, yy + 1, v2], 0.09, st.timber);
        const lu = us + q * S * 0.2, lv = v2 + q * 0.9;
        if (Math.abs(lv) < W2 + 1.2) {
          for (const e of [-0.24, 0.24]) beam([lu + e, g(lu, lv), lv], [lu + e, yy + 0.7, v2 + q * 0.08], 0.08, PLANK3[0]);
          for (let i = 1; i < 10; i++) {
            const k = i / 10.5, y = g(lu, lv) * (1 - k) + (yy + 0.7) * k;
            box2(lu, lv + (v2 + q * 0.08 - lv) * k, y, 0.5, 0.05, 0.07, PLANK3[1]);
          }
        }
      }
      const cu = us - S * 0.1, top = [cu, y0 + 11.5, vs];
      for (const q of [-1, 1]) beam([cu - 0.4, g(cu, vs + q * (B + 1.9)) - 0.3, vs + q * (B + 1.9)], [top[0], top[1] + 0.5, top[2] - q * 0.12], 0.26, st.timber);
      beam([cu - 0.25, y0 + 8.2, vs - 1.35], [cu - 0.25, y0 + 8.2, vs + 1.35], 0.18, st.timber);
      cyl(cu, vs, y0 + 10.7, 0.24, 0.2, 10, IRON2);
      beam([cu + 0.3, y0 + 1.4, vs], [cu + 0.25, y0 + 10.2, vs], 0.3, PLANK3[2]);
      beam([cu, y0 + 10.8, vs], [cu + 0.26, y0 + 9.4, vs], 0.05, ROPE);
      for (const q of [-1, 1]) beam([top[0], top[1] + 0.3, vs], [us + q * S * 0.56, g(us + q * S * 0.56, vs), vs], 0.05, ROPE);
      const sl = L2 * 0.7, sd = Math.max(4.2, vs - B - 2.6 + W2), su = -L22 + sl / 2, sv = -W2 + sd / 2, h = 4.3, vf = sv + sd / 2;
      box2(su, sv, -2.2, sl, 3.1, sd, st.stone);
      box2(su, sv, 0.9, sl - 0.1, h - 0.9, sd - 0.1, st.flat ? st.wall : PLANK3[1]);
      if (!st.flat) for (let i = 0; i <= 16; i++) box2(su - sl / 2 + 0.1 + (sl - 0.2) * i / 16, vf - 0.02, 0.9, 0.1, h - 0.9, 0.1, i % 4 ? PLANK3[3] : st.timber);
      for (const q of [-1, 1]) {
        const e = su + q * (sl - 0.1) / 2, a = at(e, sv - sd / 2 + 0.05, h), b = at(e, vf - 0.05, h), t = at(e, sv, h + (st.flat ? 0 : sd * 0.46));
        if (q < 0) P.solid.tri(a, b, t, PLANK3[1]);
        else P.solid.tri(b, a, t, PLANK3[1]);
        window_(e, sv, h - 1.8, 0.9, 1.1, q, 0);
      }
      roof(su, sv, h, sl, sd, sd * 0.46, false, 0.5, 0.6);
      gate(su - sl * 0.27, vf, 3.4, 2.5, 1, true);
      for (const q of [0, 0.14, 0.28, 0.42]) window_(su + sl * q, vf - 0.05, 1.7, 1, 1.2, 0, 1, q ? st.banner : void 0);
      const pu = L22 - 2.2, pv = -W2 + 0.8;
      for (const q of [-1, 1]) beam([pu + q * 1.9, g(pu + q * 1.9, pv) - 0.2, pv], [pu + q * 1.9, 4.6, pv], 0.16, st.timber);
      beam([pu - 2.2, 4.5, pv], [pu + 2.2, 4.5, pv], 0.13, st.timber);
      for (let i = 0; i < 8; i++) {
        const a = pu - 1.7 + i * 0.425, f = (k) => pv + 0.12 + Math.sin(k * 1.4) * 0.12;
        const A = at(a, f(i), 4.4), Bq = at(a + 0.425, f(i + 1), 4.4), D = at(a + 0.425, f(i + 1) + 0.25, 1.2), E = at(a, f(i) + 0.25, 1.2), col = i % 2 ? "#e6dcc3" : "#d8cbab";
        face(A, Bq, D, E, at(pu, pv - 9, 3), col);
        face([A[0] - s * -0.03, A[1], A[2] - c * 0.03], [Bq[0] - s * -0.03, Bq[1], Bq[2] - c * 0.03], [D[0] - s * -0.03, D[1], D[2] - c * 0.03], [E[0] - s * -0.03, E[1], E[2] - c * 0.03], at(pu, pv + 9, 3), col, 0.85);
      }
      pile(L22 - 2.6, -W2 + 3.2, 4.4, 4);
      pile(L22 - 2.6, -W2 + 5.6, 4.6, 3, true);
      barrel2(su + sl * 0.5 - 0.9, vf + 0.7);
      barrel2(su + sl * 0.5 - 1.75, vf + 0.65);
      barrel2(su - sl * 0.02, vf + 0.6);
      const ku = su - sl * 0.06, kv = vf + 0.75, kf = g(ku - 1.6, kv);
      cyl(ku - 1.6, kv, kf, 0.45, 0.35, 10, "#5d5a55");
      cyl(ku - 1.6, kv, kf + 0.32, 0.38, 0.5, 10, IRON2, 0.5);
      glow(ku - 1.6, kv, kf + 0.08, 0.5, 0.2, 0.92);
      out.smoke.push([X(ku - 1.6, kv), base + kf + 1.1, Z(ku - 1.6, kv)]);
      const au = -L22 + 1.6, av = W2 - 0.9, af = g(au, av);
      beam([au, af + 0.1, av], [au + 0.7, af + 2.1, av - 0.3], 0.17, IRON2);
      beam([au + 0.2, af + 1.85, av - 0.95], [au + 1.1, af + 1.75, av + 0.45], 0.16, PLANK3[3]);
      beam([au, af + 0.12, av], [au - 0.75, af + 0.55, av - 0.55], 0.15, IRON2);
      beam([au, af + 0.12, av], [au + 0.35, af + 0.35, av + 0.95], 0.15, IRON2);
      for (let i = 0; i < 4; i++) cyl(-L22 + 3.6, W2 - 0.9, g(-L22 + 3.6, W2 - 0.9) + i * 0.13, 0.55 - i * 0.05, 0.13, 12, i % 2 ? ROPE : "#a98c58");
      return base + y0 + 12;
    }
    case "factory": {
      const D = W * 0.68, v0 = -W2 + D / 2, vf = v0 + D / 2, vb = v0 - D / 2, h1 = 3.9, h2 = 7, rise = st.flat ? 0 : D * 0.5, bays = Math.max(4, Math.round(L2 / 5));
      box2(0, v0, -2.4, L2, h1 + 2.4, D, st.stone);
      box2(0, v0, -0.2, L2 + 0.3, 0.8, D + 0.3, st.stone);
      box2(0, v0, h1, L2 - 0.06, h2 - h1, D + 0.1, st.wall);
      for (const [vv, q] of [[vf + 0.05, 1], [vb - 0.05, -1]]) {
        frame(-L22 + 0.05, L22 - 0.05, vv, h1, h2, 0, q, bays * 2);
        for (let i = 0; i < bays * 2; i++) if (i % 2 || q > 0) window_(-L22 + L2 * (i + 0.5) / (bays * 2), vv, h1 + 0.95, 1, 1.35, 0, q, i % 3 === 1 ? st.banner : void 0);
      }
      for (const q of [-1, 1]) {
        const e = q * (L22 - 0.03), a = at(e, vb - 0.05, h2), b = at(e, vf + 0.05, h2), t = at(e, v0, h2 + rise);
        if (q < 0) P.solid.tri(a, b, t, st.wall);
        else P.solid.tri(b, a, t, st.wall);
        frame(vb, vf, e, h1, h2, q, 0, 4);
        for (const o of [-0.25, 0.25]) {
          window_(e, v0 + o * D, h1 + 0.95, 1, 1.35, q, 0);
          window_(e, v0 + o * D, 1.4, 1, 1.3, q, 0);
        }
        if (!st.flat) window_(e, v0, h2 + rise * 0.28, 0.9, 1.1, q, 0);
      }
      roof(0, v0, h2, L2, D, rise, false, 0.55, 0.6);
      const fl = L2 * 0.42, fy = h2 + rise - 0.35;
      if (!st.flat) box2(0, v0, fy - 0.6, fl, 1.7, 1.5, st.timber);
      if (!st.flat) for (let i = 0; i < 9; i++) for (const q of [-1, 1]) box2(-fl / 2 + fl * (i + 0.5) / 9, v0 + q * 0.77, fy + 0.2, fl / 9 - 0.25, 0.7, 0.06, GLASS2);
      if (!st.flat) roof(0, v0, fy + 1.1, fl, 1.5, 0.8, false, 0.3, 0.35);
      const vp = W2 - 0.35, n = bays, yo = 3.75, yi = 2.75;
      for (let i = 0; i <= n; i++) {
        const u = -L22 + 0.3 + (L2 - 0.6) * i / n;
        beam([u, g(u, vp) - 0.3, vp], [u, yi, vp], 0.26, st.timber);
        beam([u, yi + 0.05, vp], [u, yo, vf], 0.16, st.timber);
        for (const q of [-1, 1]) if (i + q >= 0 && i + q <= n) beam([u, yi - 0.9, vp], [u + q * 0.8, yi - 0.1, vp], 0.13, st.timber);
        box2(u, vp, g(u, vp) - 0.3, 0.5, 0.5, 0.5, st.stone);
      }
      beam([-L22, yi, vp], [L22, yi, vp], 0.24, st.timber);
      {
        const A = at(-L22 - 0.3, vp + 0.45, yi - 0.02), B2 = at(L22 + 0.3, vp + 0.45, yi - 0.02), C2 = at(L22 + 0.3, vf, yo + 0.12), E = at(-L22 - 0.3, vf, yo + 0.12), lt = L2 / 2.4, lw = (vp - vf + 0.5) / 2.4;
        P.roof.tri(A, B2, C2, st.roof, 1, [0, 0, lt, 0, lt, lw]);
        P.roof.tri(A, C2, E, st.roof, 1, [0, 0, lt, lw, 0, lw]);
        const dn = (p) => [p[0], p[1] - 0.12, p[2]];
        face(dn(A), dn(B2), dn(C2), dn(E), at(0, vp, 60), st.timber, 0.6);
        face(A, B2, dn(B2), dn(A), at(0, vf, yi), st.timber);
      }
      for (let i = 0; i < n; i++) {
        const u = -L22 + 0.3 + (L2 - 0.6) * (i + 0.5) / n, v2 = (vf + vp) / 2 + 0.1, f = g(u, v2);
        if (i % 3 === 1) gate(u, vf, 2.8, 2.4, 1, i === 1);
        else if (i % 3 === 0) {
          box2(u, vf + 0.75, f - 0.3, 1.7, 1.15, 1.2, "#6f675e");
          glow(u, vf + 0.8, f + 0.82, 1.1, 0.1, 0.7);
          box2(u, vf + 0.45, f + 1.5, 1.7, 0.9, 0.7, "#5d564e");
          for (const q of [-0.75, 0.75]) box2(u + q, vf + 0.3, f + 0.8, 0.16, 0.8, 0.3, "#5d564e");
          cyl(u + 1.5, v2 + 0.5, f, 0.24, 0.5, 9, PLANK3[3]);
          box2(u + 1.5, v2 + 0.5, f + 0.5, 0.75, 0.22, 0.26, IRON2);
          barrel2(u - 1.5, v2 + 0.5);
        } else {
          box2(u, v2, f + 0.75, 2.4, 0.1, 0.8, PLANK3[0]);
          for (const q of [-1, 1]) box2(u + q, v2, f, 0.12, 0.78, 0.6, st.timber);
          box2(u - 0.5, v2, f + 0.85, 0.5, 0.12, 0.3, IRON2);
          box2(u + 0.5, v2 + 0.1, f + 0.85, 0.8, 0.06, 0.12, PLANK3[2]);
          window_(u, vf, 1.35, 1.6, 1.3, 0, 1);
        }
      }
      for (const u of [-L2 * 0.36, L2 * 0.33]) {
        const v2 = v0 - D * 0.24, H = h2 + rise + 2.6;
        box2(u, v2, -1, 2, h2 + 1.2, 1.9, st.stone);
        box2(u, v2, h2, 1.6, H - h2, 1.5, st.stone);
        box2(u, v2, H, 1.95, 0.28, 1.85, st.stone);
        box2(u, v2, H + 0.28, 1.45, 0.5, 1.35, st.dark);
        for (const q of [-0.35, 0.35]) cyl(u + q, v2, H + 0.78, 0.26, 0.65, 9, "#9a5a3c", 0.22);
        out.smoke.push([X(u, v2), base + H + 1.7, Z(u, v2)]);
      }
      return base + h2 + rise + 4.2;
    }
    case "lighthouse": {
      const r = Math.min(L2, W) * 0.34, h = 24, N = 20, R = (y) => r * (0.62 + 0.38 * Math.pow(1 - y / h, 1.5));
      cyl(0, 0, -2.5, r * 1.5, 3.4, 8, st.stone);
      cyl(0, 0, 0.9, r * 1.56, 0.3, 8, st.pillar);
      const steps2 = 12;
      for (let i = 0; i < steps2; i++) {
        const a = h * i / steps2, b = h * (i + 1) / steps2;
        cyl(0, 0, 1.2 + a, R(a), h / steps2, N, i % 4 === 2 ? st.banner : st.wall, R(b), false);
      }
      for (const y of [h * 0.32, h * 0.66]) cyl(0, 0, 1.2 + y, R(y) + 0.14, 0.28, N, st.stone);
      const ring = (a, d, y, su, sy, sv, col) => P.solid.box(X(0, 0) + Math.cos(a) * d, base + y, Z(0, 0) + Math.sin(a) * d, su, sy, sv, col, a + Math.PI / 2);
      for (let i = 0; i < 7; i++) {
        const y = 3.6 + i * 2.7, a = rot + 0.8 + i * 1.35, d = R(y);
        ring(a, d - 0.03, y, 0.62, 1.15, 0.2, GLASS2);
        for (const q of [-0.36, 0.36]) P.solid.box(X(0, 0) + Math.cos(a) * d - Math.sin(a) * q, base + y - 0.1, Z(0, 0) + Math.sin(a) * d + Math.cos(a) * q, 0.14, 1.35, 0.26, st.stone, a + Math.PI / 2);
        ring(a, d, y - 0.22, 0.95, 0.16, 0.42, st.stone);
        ring(a, d, y + 1.2, 0.95, 0.18, 0.34, st.stone);
      }
      const gy = h + 1.2, gr = R(h) + 1.15;
      cyl(0, 0, gy - 1, R(h), 1, N, st.stone, gr - 0.1, false);
      cyl(0, 0, gy, gr, 0.25, N, st.stone);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * 6.2832;
        ring(a, gr - 0.14, gy + 0.25, 0.08, 1, 0.08, IRON2);
      }
      for (const y of [0.7, 1.2]) for (let i = 0; i < 16; i++) {
        const a = (i + 0.5) / 16 * 6.2832;
        ring(a, (gr - 0.14) * Math.cos(Math.PI / 16), gy + y, gr * 0.4, 0.06, 0.06, IRON2);
      }
      const lr = R(h) * 0.72;
      cyl(0, 0, gy + 0.25, lr + 0.1, 0.8, 12, st.wall);
      P.glow.cyl(X(0, 0), base + gy + 1.1, Z(0, 0), lr * 0.55, 1.8, 12, "#ffffff");
      for (let i = 0; i < 12; i++) ring(i / 12 * 6.2832, lr, gy + 1.05, 0.1, 2.1, 0.1, IRON2);
      cyl(0, 0, gy + 3.1, lr + 0.35, 0.18, 14, st.dark);
      cyl(0, 0, gy + 3.28, lr + 0.3, 1, 14, st.dark, lr * 0.62, false);
      cyl(0, 0, gy + 4.28, lr * 0.62, 0.9, 14, st.dark, 0.06, false);
      cyl(0, 0, gy + 5, 0.16, 0.32, 8, "#c9a24a");
      box2(0, 0, gy + 5.2, 0.07, 1.3, 0.07, IRON2);
      box2(0.35, 0, gy + 6, 0.8, 0.34, 0.04, st.banner);
      out.beacon.push([X(0, 0), base + gy + 2, Z(0, 0)]);
      const dv = r * 1.32;
      box2(0, dv, 1.2, 1.9, 2.9, 0.9, st.stone);
      box2(0, dv + 0.42, 1.2, 1.1, 2.2, 0.14, PLANK3[3]);
      for (const y of [1.7, 2.8]) box2(0, dv + 0.51, y, 1, 0.1, 0.05, IRON2);
      for (let i = 0; i < 6; i++) {
        const v2 = dv + 0.75 + i * 0.32;
        box2(0, v2, -1.2, 1.7, 2.35 - i * 0.2, 0.33, st.stone);
      }
      const hu = -L22 + 1.5, hv = -W2 + 1.6;
      box2(hu, hv, -2, 3.6, 4.6, 3.4, st.wall);
      box2(hu, hv, -1, 3.8, 1.5, 3.6, st.stone);
      for (const q of [-1, 1]) {
        const a = at(hu + q * 1.8, hv - 1.7, 2.6), b = at(hu + q * 1.8, hv + 1.7, 2.6), t = at(hu + q * 1.8, hv, st.flat ? 2.6 : 4.3);
        if (q < 0) P.solid.tri(a, b, t, st.wall);
        else P.solid.tri(b, a, t, st.wall);
      }
      roof(hu, hv, 2.6, 3.6, 3.4, 1.7, false, 0.4, 0.35);
      window_(hu - 1.8, hv, 1, 0.8, 1, -1, 0, st.banner);
      window_(hu, hv - 1.7, 1, 0.8, 1, 0, -1, st.banner);
      box2(hu + 0.9, hv - 0.5, 3, 0.6, 2.2, 0.6, st.stone);
      out.smoke.push([X(hu + 0.9, hv - 0.5), base + 5.5, Z(hu + 0.9, hv - 0.5)]);
      return base + gy + 6.5;
    }
  }
}
init_define_import_meta_env();
function countryside(roads, center, w, h, margin, ground, grid) {
  const paths = [];
  const sites = [];
  const ends = roads.flatMap(({ r }) => r.length > 1 ? [r[0], r[r.length - 1]] : []);
  const gap = ([x, z]) => Math.min(x, w - x, z, h - z);
  for (const p of ends.sort((a, b) => gap(a) - gap(b))) {
    if (paths.length >= 4) break;
    if (gap(p) > 0.16 * Math.min(w, h) || ground(...p) < 0.35) continue;
    const a = Math.atan2(p[1] - center[1], p[0] - center[0]);
    const dx = Math.cos(a), dz = Math.sin(a);
    if (paths.some(({ r: r2 }) => Math.hypot(r2[0][0] - p[0], r2[0][1] - p[1]) < 68)) continue;
    const r = [p];
    for (let d = 3; d < margin * 0.89; d += 3) {
      const curve = 8 * Math.sin(d / 48) + 2.8 * Math.sin(d / 19);
      const x = p[0] + dx * d - dz * curve, z = p[1] + dz * d + dx * curve;
      if (gap([x, z]) < -margin || ground(x, z) < 0.45 || grid(x, z) !== 0) break;
      r.push([x, z]);
    }
    if (r.length < 16) continue;
    paths.push({ r, w: 4.4 });
    if (sites.length >= 6) continue;
    for (const j of [9, 17, r.length - 8, r.length - 4, r.length - 1]) {
      if (!r[j]) continue;
      const side = j % 2 ? 11 : -11;
      const x = r[j][0] - dz * side, z = r[j][1] + dx * side, y = ground(x, z);
      if (sites.some((q) => Math.hypot(x - q.x, z - q.z) < 14)) continue;
      if (y < 0.8 || [-6, 0, 6].some((u) => [-6, 0, 6].some((v2) => grid(x + u, z + v2) !== 0 || Math.abs(ground(x + u, z + v2) - y) > 1.6))) continue;
      sites.push({ x, z, mill: sites.length === 0 });
    }
  }
  return { paths, sites };
}
function farms(sites, ground, solid, tile, stone) {
  sites.forEach(({ x, z, mill }, i) => {
    const b = solid(x, z), y = ground(x, z);
    if (mill) {
      b.cyl(x, y - 2, z, 4.3, 14, 9, "#dbc9a6", 2.7);
      b.cyl(x, y + 12, z, 3.4, 4, 9, tile, 0);
      b.box(x, y, z + 3.83, 1.7, 3.2, 0.4, "#503b2b");
      b.box(x, y + 9.5, z + 4, 0.75, 0.75, 4, "#543825");
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + 0.58;
        const tip = (d, u) => [x + Math.cos(a) * d - Math.sin(a) * u, y + 10 + Math.sin(a) * d + Math.cos(a) * u, z + 5.2];
        b.quad(tip(0, -0.18), tip(9, -0.18), tip(9, 0.18), tip(0, 0.18), "#61452e");
        b.quad(tip(2, 0.18), tip(8.7, 0.18), tip(8.7, 1.66), tip(2, 0.8), "#f3e4c4");
      }
    } else {
      b.box(x, y - 1.6, z, 7, 5.6, 5, stone);
      b.box(x, y, z + 2.52, 1.38, 2.4, 0.16, "#564230");
      for (const d of [-1, 1]) {
        b.quad([x - 4, y + 4, z + 3 * d], [x + 4, y + 4, z + 3 * d], [x + 4, y + 7, z], [x - 4, y + 7, z], tile);
        b.tri([x + 3.5 * d, y + 4, z - 2.5], [x + 3.5 * d, y + 4, z + 2.5], [x + 3.5 * d, y + 7, z], stone);
      }
      if (i === 1) {
        b.box(x - 2, y + 4, z, 2, 4, 2, stone);
        for (const d of [-0.8, 0.8]) b.box(x - 2 + d, y + 8, z, 0.36, 2, 0.42, "#594431");
        b.cyl(x - 2, y + 8.3, z, 0.56, 1.25, 7, "#ac8444", 0.24);
        b.cyl(x - 2, y + 10, z, 1.94, 3, 4, tile, 0, true, Math.PI / 4);
      } else b.box(x + 2, y + 5, z, 0.83, 3, 0.88, "#77534a");
    }
  });
}
function moorBoats(b, piers, ground, grid) {
  const used = [];
  for (const { r, w } of piers) {
    if (r.length < 2 || used.length >= 9) continue;
    const a = r[r.length - 2], end = r[r.length - 1], rot = Math.atan2(end[1] - a[1], end[0] - a[0]);
    const dx = Math.cos(rot), dz = Math.sin(rot), off = Math.max(3.2, w) * 0.5 + 2;
    const x = end[0] - dx * 4 - dz * off, z = end[1] - dz * 4 + dx * off;
    if (used.some(([u, v2]) => Math.hypot(x - u, z - v2) < 8)) continue;
    if ([-3, 0, 3].some((d) => ground(x + dx * d, z + dz * d) > -0.35 || grid(x + dx * d, z + dz * d) === -3)) continue;
    used.push([x, z]);
    boat(b, x, z, rot, used.length % 2 === 1);
  }
}
function boat(b, x, z, rot, sail) {
  const dx = Math.cos(rot), dz = Math.sin(rot);
  const p = (d, t, y) => [x + dx * d - dz * t, y, z + dz * d + dx * t];
  b.quad(p(-1.85, -0.83, 0.24), p(-1.85, 0.83, 0.24), p(1.85, 0.83, 0.24), p(1.85, -0.83, 0.24), "#67422a");
  for (const side of [-1, 1]) {
    b.tri(p(1.85 * side, -0.83, 0.24), p(1.85 * side, 0.83, 0.24), p(2.94 * side, 0, 0.24), "#765033");
    b.quad(p(-1.9, side, 0.68), p(-1.7, side * 0.64, -0.2), p(1.7, side * 0.64, -0.2), p(1.9, side, 0.68), "#5a3d2c");
    b.quad(p(-1.9, side, 0.68), p(-1.9, side * 0.87, 0.68), p(1.9, side * 0.87, 0.68), p(1.9, side, 0.68), "#bc8e56");
    for (const k of [-1, 1]) {
      b.quad(p(k * 3, 0, 0.92), p(k * 2.7, 0, -0.2), p(k * 1.7, side * 0.64, -0.2), p(k * 1.9, side, 0.68), "#73513b");
      b.quad(p(k * 3, 0, 0.92), p(k * 2.8, 0, 0.91), p(k * 1.9, side * 0.87, 0.68), p(k * 1.9, side, 0.68), "#bc8e56");
    }
    b.box(x + side * dx, 0.51, z + side * dz, 0.38, 0.09, 1.87, "#c49b64", rot);
  }
  if (sail) {
    b.box(x, 0.12, z, 0.14, 4.6, 0.14, "#69482b");
    b.tri(p(0, 0, 4.7), p(0.1, 0.42, 1.3), p(2.5, 0, 1.27), "#f1dfbf");
  }
}
init_define_import_meta_env();
import * as THREE10 from "three";
var KEY = {
  day: { top: "#5b90c6", hor: "#e6e0cf", sun: "#ffe0b0", sunK: 3.4, hemiK: 1.75, sky: "#e8eaf0", gnd: "#948664" },
  gold: { top: "#4a5f92", hor: "#f0b88e", sun: "#ff9a52", sunK: 2.8, hemiK: 0.98, sky: "#cbbcd0", gnd: "#6e5642" },
  night: { top: "#0a1226", hor: "#243655", sun: "#9db4ff", sunK: 1.1, hemiK: 0.92, sky: "#5566a8", gnd: "#20263a" }
};
var mix = (a, b, t) => "#" + new THREE10.Color(a).lerp(new THREE10.Color(b), t).getHexString();
var lerpKey = (a, b, t) => ({ top: mix(a.top, b.top, t), hor: mix(a.hor, b.hor, t), sun: mix(a.sun, b.sun, t), sunK: a.sunK + (b.sunK - a.sunK) * t, hemiK: a.hemiK + (b.hemiK - a.hemiK) * t, sky: mix(a.sky, b.sky, t), gnd: mix(a.gnd, b.gnd, t) });
var smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function skyAt(hour) {
  const ph = (hour - 6) / 14 * Math.PI;
  const elev = Math.sin(ph);
  const k = elev > 0.34 ? KEY.day : elev > 0 ? lerpKey(KEY.gold, KEY.day, elev / 0.34) : elev > -0.2 ? lerpKey(KEY.night, KEY.gold, 1 + elev / 0.2) : KEY.night;
  const nightK = smooth(0.16, -0.14, elev);
  const az = ph * 0.9 + 0.5;
  const up = elev > 0.02 ? Math.max(0.12, elev) : 0.62;
  const flip = elev > 0.02 ? 1 : -1;
  return {
    k,
    elev,
    nightK,
    windows: Math.min(1, nightK + smooth(0.34, 0.02, elev) * 0.55),
    exposure: 1 + 0.1 * smooth(0.3, 0, elev),
    dir: new THREE10.Vector3(Math.cos(az) * flip, up * 1.05, Math.sin(az) * 0.6 * flip + 0.42).normalize()
  };
}
function hazeRange(radius) {
  return [Math.max(130, radius * 0.75), Math.max(1150, radius * 4)];
}
init_define_import_meta_env();
function joinRoads(roads) {
  const result = roads.filter(({ r, w }) => r.length >= 2 && w > 0).map(({ r, w }) => ({ r: [...r], w }));
  const ends = result.flatMap(({ r }) => [{ r, i: 0 }, { r, i: r.length - 1 }]);
  const anchors = /* @__PURE__ */ new Map();
  const shared = /* @__PURE__ */ new Set();
  for (const { r, i } of ends) {
    const p = r[i], x = Math.floor(p[0]), z = Math.floor(p[1]);
    let best, distance = 1;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const q of anchors.get(`${x + dx}:${z + dz}`) ?? []) {
        const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        if (d <= distance && q !== r[i === 0 ? r.length - 1 : 0]) {
          best = q;
          distance = d;
        }
      }
    }
    if (best) {
      r[i] = best;
      shared.add(best);
    } else {
      const key = `${x}:${z}`;
      const bucket = anchors.get(key) ?? [];
      bucket.push(p);
      anchors.set(key, bucket);
    }
  }
  const segments = result.flatMap(({ r }) => r.slice(1).map((b, i) => ({ r, a: r[i], b })));
  for (const { r, i } of ends) {
    const p = r[i];
    if (shared.has(p)) continue;
    let best = p, distance = 1;
    for (const { r: other, a, b } of segments) {
      if (other === r || p[0] < Math.min(a[0], b[0]) - 1 || p[0] > Math.max(a[0], b[0]) + 1 || p[1] < Math.min(a[1], b[1]) - 1 || p[1] > Math.max(a[1], b[1]) + 1) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = dx * dx + dz * dz;
      if (!len) continue;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len));
      const x = a[0] + t * dx, z = a[1] + t * dz;
      const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
      if (d < distance) {
        best = [x, z];
        distance = d;
      }
    }
    r[i] = best;
  }
  return result;
}
function roadSurface(roads, extra = 0) {
  const path = new Path2D();
  for (const { r, w } of roads) {
    const radius = w / 2 + extra;
    for (let i = 1; i < r.length; i++) {
      const [x, z] = r[i - 1], [xx, zz] = r[i];
      if (x === xx && z === zz) continue;
      const a = Math.atan2(zz - z, xx - x);
      path.moveTo(x + Math.sin(a) * radius, z - Math.cos(a) * radius);
      path.arc(xx, zz, radius, a - Math.PI / 2, a + Math.PI / 2);
      path.arc(x, z, radius, a + Math.PI / 2, a + 3 * Math.PI / 2);
      path.closePath();
    }
  }
  return path;
}
var TILE = 512;
var METRES = 5.12;
function pavingTiles(third) {
  const out = new Uint8Array(TILE * TILE * 4);
  const layer = (channel, draw2) => {
    const c = document.createElement("canvas");
    c.width = c.height = TILE;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#3c3c3c";
    g.fillRect(0, 0, TILE, TILE);
    for (const x of [-TILE, 0, TILE]) for (const y of [-TILE, 0, TILE]) {
      g.save();
      g.translate(x, y);
      draw2(g);
      g.restore();
    }
    const d = g.getImageData(0, 0, TILE, TILE).data;
    for (let i = 0; i < TILE * TILE; i++) out[i * 4 + channel] = d[i * 4];
  };
  const noise = (n) => {
    const v2 = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v2 - Math.floor(v2);
  };
  const stone = (g, x, y, w, h, round, turn, id) => {
    const v2 = 108 + Math.round(noise(id) * 46);
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    const shine = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    shine.addColorStop(0, `rgb(${v2 + 30},${v2 + 30},${v2 + 30})`);
    shine.addColorStop(0.45, `rgb(${v2},${v2},${v2})`);
    shine.addColorStop(1, `rgb(${v2 - 32},${v2 - 32},${v2 - 32})`);
    g.fillStyle = shine;
    g.beginPath();
    g.roundRect(-w / 2, -h / 2, w, h, round);
    g.fill();
    g.restore();
  };
  layer(0, (g) => {
    const n = 26, d = TILE / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const id = j * 97 + i;
      stone(g, (i + j % 2 * 0.5 + (noise(id) - 0.5) * 0.22) * d, (j + 0.5 + (noise(id + 9) - 0.5) * 0.22) * d, d * (0.8 + noise(id + 3) * 0.14), d * (0.78 + noise(id + 5) * 0.14), d * 0.36, (noise(id + 7) - 0.5) * 0.5, id);
    }
  });
  layer(1, (g) => {
    const rows = 6, h = TILE / rows;
    for (let j = 0; j < rows; j++) {
      const cuts = [0, 0.2 + noise(j) * 0.08, 0.46 + noise(j + 20) * 0.08, 0.72 + noise(j + 40) * 0.08, 1];
      for (let i = 0; i < 4; i++) {
        const w = (cuts[i + 1] - cuts[i]) * TILE;
        stone(g, (cuts[i] + noise(j + 60)) * TILE + w / 2, (j + 0.5) * h, w - 5, h - 5, 4, 0, j * 31 + i);
      }
    }
  });
  if (third === "wood") layer(2, (g) => {
    const n = 14, h = TILE / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) stone(g, (i + 0.5 + noise(j)) * TILE / 2, (j + 0.5) * h, TILE / 2 - 4, h - 3, 1, 0, j * 7 + i);
  });
  else layer(2, (g) => {
    const u = TILE / 16;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const q = (i - j + 16) % 4;
      if (q === 0) stone(g, (i + 1) * u, (j + 0.5) * u, u * 2 - 3, u - 3, 2, 0, j * 19 + i);
      if (q === 3) stone(g, (i + 0.5) * u, (j + 1) * u, u - 3, u * 2 - 3, 2, 0, j * 23 + i + 400);
    }
  });
  layer(3, (g) => {
    const S = TILE / 4, bed = (cx, cy, id) => {
      g.save();
      g.beginPath();
      g.moveTo(cx - S / 2, cy + S / 2);
      g.arc(cx, cy + S / 2, S / 2, Math.PI, 0);
      g.arc(cx + S / 2, cy + S, S / 2, -Math.PI / 2, Math.PI, true);
      g.arc(cx - S / 2, cy + S, S / 2, 0, -Math.PI / 2, true);
      g.closePath();
      g.clip();
      g.fillStyle = "#3c3c3c";
      g.fillRect(cx - S, cy - S, S * 2, S * 2);
      for (let k = 0; k < 9; k++) {
        const r = S * (0.055 + k * 0.111), n = Math.max(3, Math.round(r * Math.PI / 13.5));
        for (let i = 0; i <= n; i++) {
          const a = Math.PI + (i + k % 2 * 0.5) / n * Math.PI;
          stone(g, cx + Math.cos(a) * r, cy + S + Math.sin(a) * r, 12.5, 12.2, 3.2, a + Math.PI / 2, id * 71 + k * 13 + i);
        }
      }
      g.restore();
    };
    for (let j = -1; j < 9; j++) for (let i = -1; i < 5; i++) bed((i + (j % 2 ? 0.5 : 0)) * S, j * S / 2, (j + 8) % 8 * 5 + (i + 4) % 4);
  });
  return out;
}
function paintRoads(g, roads, squares, style, rural, palette, tint, paving, plan = { size: [1, 1], quays: [], wards: [], mobile: true }) {
  const materials = { "каменные плиты": "slabs", "кирпич": "brick", "доски": "wood", "булыжник": "cobble" };
  const material = materials[paving ?? ""] ?? (["dragon", "paper", "dwarf", "deep", "desert", "islands", "windtower", "cloud"].includes(style) ? "slabs" : ["olive", "hacienda", "copper", "south", "marble"].includes(style) ? "brick" : "cobble");
  const dirt = rural || paving === "утоптанный грунт";
  const color = dirt ? tint(palette.dirt, "#594434", 0.18) : tint(palette.pave, material === "brick" ? "#9a523a" : material === "wood" ? "#795434" : "#695b4e", material === "brick" || material === "wood" ? 0.55 : 0.19);
  const squareInk = new Path2D();
  for (const ring of squares) {
    if (ring.length < 3) continue;
    squareInk.moveTo(...ring[0]);
    for (const p of ring.slice(1)) squareInk.lineTo(...p);
    squareInk.closePath();
  }
  const roadInk = roadSurface(roads), quayInk = roadSurface(dirt ? [] : plan.quays);
  const main = roads.filter(({ w }) => w >= 5);
  const wall = new Path2D(), beyond = new Path2D(), walled = !dirt && plan.wards.length > 0;
  if (walled) {
    beyond.rect(-9e3, -9e3, 3e4, 3e4);
    for (const r of plan.wards) for (const path of [wall, beyond]) {
      path.moveTo(...r[0]);
      for (const p of r.slice(1)) path.lineTo(...p);
      path.closePath();
    }
  }
  if (walled) {
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.globalAlpha = 0.2;
    g.fill(wall);
    g.restore();
  }
  g.fillStyle = tint(color, walled ? palette.dirt : palette.grass, 0.46);
  g.fill(roadSurface(roads, 0.52));
  g.fillStyle = tint(color, palette.stone, 0.3);
  g.fill(quayInk);
  if (!dirt && main.length) {
    g.fillStyle = tint(palette.stone, "#d4c6ae", 0.36);
    g.fill(roadSurface(main, 0.24));
  }
  g.fillStyle = color;
  g.fill(roadInk);
  if (!dirt) {
    g.fillStyle = tint(color, palette.dirt, 0.42);
    g.fill(roadSurface(roads.filter(({ w }) => w < 3.6)));
    g.fillStyle = color;
    g.fill(roadSurface(roads.filter(({ w }) => w >= 3.6)));
    g.fillStyle = tint(color, "#efe3cb", 0.3);
  }
  g.fill(squareInk, "evenodd");
  if (walled) {
    g.save();
    g.clip(beyond, "evenodd");
    g.globalAlpha = 0.55;
    g.fillStyle = tint(palette.dirt, palette.grass, 0.6);
    g.fill(roadSurface(roads, 1.3));
    g.globalAlpha = 1;
    g.fillStyle = tint(palette.dirt, "#7a5d3e", 0.22);
    g.fill(roadInk);
    g.restore();
  }
  if ((dirt || walled) && roads.length) {
    g.save();
    if (walled) g.clip(beyond, "evenodd");
    g.clip(roadInk);
    g.strokeStyle = walled ? tint(palette.dirt, "#4a3826", 0.5) : tint(color, "#514433", 0.35);
    g.lineWidth = walled ? 0.42 : 0.27;
    const ruts = new Path2D();
    for (const { r, w } of roads) {
      if (w < 2.4) continue;
      for (const side of [-0.74, 0.74]) {
        for (let i = 0; i < r.length; i++) {
          const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
          const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz) || 1;
          const x = r[i][0] - dz * side / length, z = r[i][1] + dx * side / length;
          if (i === 0) ruts.moveTo(x, z);
          else ruts.lineTo(x, z);
        }
      }
    }
    g.stroke(ruts);
    g.restore();
  }
  if (!dirt) {
    g.save();
    if (walled) g.clip(wall);
    g.globalCompositeOperation = "destination-out";
    g.globalAlpha = 0.5;
    g.fill(roadInk);
    g.fill(squareInk, "evenodd");
    g.fill(quayInk);
    g.restore();
  }
  return (three, disposable, land) => {
    if (dirt) return land;
    const tile = new three.DataTexture(pavingTiles(material === "wood" ? "wood" : "brick"), TILE, TILE, three.RGBAFormat);
    tile.wrapS = tile.wrapT = three.RepeatWrapping;
    tile.magFilter = three.LinearFilter;
    tile.minFilter = three.LinearMipmapLinearFilter;
    tile.generateMipmaps = true;
    tile.anisotropy = plan.mobile ? 4 : 8;
    tile.needsUpdate = true;
    const kinds = document.createElement("canvas"), k = Math.min(plan.mobile ? 1 : 2.4, (plan.mobile ? 1024 : 2048) / Math.max(...plan.size));
    kinds.width = Math.max(2, Math.round(plan.size[0] * k));
    kinds.height = Math.max(2, Math.round(plan.size[1] * k));
    const m = kinds.getContext("2d"), own = { cobble: "#000", slabs: "#f00", brick: "#0f0", wood: "#0f0" }[material];
    m.fillStyle = own;
    m.fillRect(0, 0, kinds.width, kinds.height);
    m.scale(k, k);
    if (material === "cobble" || material === "brick") {
      m.fillStyle = "#00f";
      m.fill(roadSurface(main));
    }
    if (material !== "wood") {
      m.fillStyle = material === "slabs" ? "#00f" : "#f00";
      m.fill(quayInk);
      m.fill(squareInk, "evenodd");
    }
    if (material === "slabs") {
      m.fillStyle = "#000";
      m.fill(roadSurface(roads.filter(({ w }) => w < 3.6)));
    }
    const map = new three.CanvasTexture(kinds);
    map.anisotropy = 2;
    disposable.push(tile, map);
    return (sh) => {
      land(sh);
      sh.uniforms.uPaving = { value: tile };
      sh.uniforms.uKinds = { value: map };
      sh.uniforms.uPlan = { value: new three.Vector2(...plan.size) };
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uPaving, uKinds; uniform vec2 uPlan;\n").replace("#include <map_fragment>", `#include <map_fragment>
          float laid = clamp(2.0 - 2.0 * diffuseColor.a, 0.0, 1.0);
          if (laid > 0.0) {
            vec3 kind = texture2D(uKinds, vec2(vGr.x / uPlan.x, 1.0 - vGr.y / uPlan.y)).rgb;
            vec4 mixK = vec4(max(0.0, 1.0 - kind.r - kind.g - kind.b), kind);
            vec4 lay = texture2D(uPaving, vGr / ${METRES});
            float stone = dot(lay, mixK) / max(0.001, dot(mixK, vec4(1.0)));
            float wear = texture2D(uGrain, vGr * 0.021).r - 0.5, hue = texture2D(uGrain, vGr * 0.13 + 0.2).r - 0.5;
            vec3 cut = vec3(stone * 2.0) * (1.0 + wear * 0.34) * (1.0 + hue * vec3(0.3, 0.08, -0.22));
            cut = mix(vec3(0.44, 0.47, 0.36), cut, smoothstep(0.2, 0.36, stone));
            diffuseColor.rgb *= mix(vec3(1.0), cut, laid);
          }
          diffuseColor.a = 1.0;`).replace("#define LAID 0.0", "#define LAID laid").replace("#define STONE(p) 0.0", `float paveRise(vec2 p) { vec3 k = texture2D(uKinds, vec2(p.x / uPlan.x, 1.0 - p.y / uPlan.y)).rgb; vec4 m = vec4(max(0.0, 1.0 - k.r - k.g - k.b), k); return smoothstep(0.12, 0.42, dot(texture2D(uPaving, p / ${METRES}), m) / max(0.001, dot(m, vec4(1.0)))); }
#define STONE(p) paveRise(p)`);
    };
  };
}
init_define_import_meta_env();
var TIERS = [1, 0.84, 0.69, 0.55, 0.42, 0.31];
function buildCitadel(P, x, z, R, fa, base, mobile, out) {
  const white = "#efece3", warm = "#dcd6c8", shade2 = "#c4beb2", slate2 = "#50647c", slate22 = "#62788f", gold2 = "#cfae5a", dark = "#262a36";
  const step2 = Math.max(8, R * 0.105);
  const N = mobile ? 40 : 72;
  const at = (r, a, y2) => [x + Math.cos(a) * r, base + y2, z + Math.sin(a) * r];
  let seed = 977;
  const rnd2 = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const face = (a, b, c, d, u0, u1, col) => {
    const uv = (p, u) => [u / 4, (p[1] - base) / 4, WALL.ashlar, 1];
    P.solid.triF(a, b, c, col, [0.8, 0.8, 1], [...uv(a, u0), ...uv(b, u1), ...uv(c, u1)], [0, 0, 0]);
    P.solid.triF(a, c, d, col, [0.8, 1, 1], [...uv(a, u0), ...uv(c, u1), ...uv(d, u0)], [0, 0, 0]);
  };
  const drum = (r, a, y2, rad2, h, n, col, rad22 = rad2, top2 = true) => {
    const [cx, , cz] = at(r, a, 0);
    for (let i = 0; i < n; i++) {
      const p = (k, q, yy) => {
        const t = a + (k + 0.5) / n * 6.28319;
        return [cx + Math.cos(t) * q, base + yy, cz + Math.sin(t) * q];
      };
      face(p(i, rad2, y2), p(i + 1, rad2, y2), p(i + 1, rad22, y2 + h), p(i, rad22, y2 + h), i / n * 6.283 * rad2, (i + 1) / n * 6.283 * rad2, col);
      if (top2) P.solid.tri([cx, base + y2 + h, cz], p(i + 1, rad22, y2 + h), p(i, rad22, y2 + h), warm);
    }
  };
  const spire = (r, a, y2, rad2, h, n, col = slate2, flag = false) => {
    const [cx, , cz] = at(r, a, 0), ro = a + Math.PI / n;
    P.solid.cyl(cx, base + y2, cz, rad2, h * 0.12, n, col, rad2 * 0.8, false, ro);
    P.solid.cyl(cx, base + y2 + h * 0.12, cz, rad2 * 0.8, h * 0.88, n, slate22, 0, false, ro);
    P.solid.cyl(cx, base + y2 + h - 0.6, cz, 0.16, 2.2, 5, gold2, 0.03);
    if (flag) out.flags.push([cx, base + y2 + h + 1.2, cz]);
  };
  const slit = (r, a, y2, w, h, lit = false) => {
    const [cx, , cz] = at(r, a, 0);
    P.solid.box(cx, base + y2, cz, 0.16, h, w, dark, a);
    if (lit) {
      const p = at(r + 0.12, a, 0);
      P.glow.box(p[0], base + y2 + 0.15, p[2], 0.06, h - 0.3, w * 0.72, "#ffffff", a);
    }
  };
  const half = 0.115;
  TIERS.forEach((k, i) => {
    const r = R * k, y0 = i * step2, y1 = (i + 1) * step2, thick = 2.2, foot = i ? r + 1.1 : r + 3.4;
    for (let j = 0; j < N; j++) {
      const a0 = j / N * 6.28319, a1 = (j + 1) / N * 6.28319;
      face(at(foot, a0, i ? y0 : -4), at(foot, a1, i ? y0 : -4), at(r, a1, y1), at(r, a0, y1), a0 * r, a1 * r, i % 2 ? white : warm);
      P.solid.quad(at(r + 0.45, a0, y1 - 0.5), at(r + 0.45, a1, y1 - 0.5), at(r + 0.45, a1, y1), at(r + 0.45, a0, y1), shade2);
      P.solid.quad(at(r + 0.45, a0, y1), at(r + 0.45, a1, y1), at(r, a1, y1), at(r, a0, y1), white);
      const inner = i < TIERS.length - 1 ? R * TIERS[i + 1] : 0;
      P.solid.quad(at(r, a0, y1), at(r, a1, y1), at(inner, a1, y1), at(inner, a0, y1), "#cfc8b8");
      const am = (a0 + a1) / 2, seg = 6.283 * r / N;
      const off = Math.abs(Math.atan2(Math.sin(am - fa), Math.cos(am - fa)));
      if (off > half / k + 0.02) {
        const m = Math.max(1, Math.round(seg / 3));
        for (let q = 0; q < m; q++) {
          const a = a0 + (q + 0.5) / m * (a1 - a0), p = at(r - 0.35, a, 0);
          P.solid.box(p[0], base + y1, p[2], 0.7, 1.5, seg / m * 0.58, white, a);
        }
      }
      if (!mobile && j % 2 === 0) slit(r + (foot - r) * 0.45 + 0.05, am, y0 + step2 * 0.52, 0.5, 1.9);
    }
    const towers = [14, 12, 10, 8, 8, 6][i];
    for (let j = 0; j < towers; j++) {
      const a = fa + (j + 0.5) / towers * 6.28319, rad2 = Math.max(2.6, R * (0.036 - i * 3e-3)), h = step2 * (i % 2 ? 1.5 : 1.35);
      drum(r, a, i ? y0 - 1 : -4, rad2 * 1.12, h + (i ? 1 : 4), 10, white, rad2);
      drum(r, a, y0 + h, rad2 * 1.18, 2.2, 10, warm);
      if (j % 2 === 0) spire(r, a, y0 + h + 2.2, rad2 * 1.35, rad2 * 3.2, 10, slate2, i % 2 === 0);
      else {
        for (let q = 0; q < 10; q++) {
          const t = q / 10 * 6.283, c = at(r, a, 0);
          P.solid.box(c[0] + Math.cos(t) * rad2 * 1.08, base + y0 + h + 2.2, c[2] + Math.sin(t) * rad2 * 1.08, 0.5, 1.2, rad2 * 0.4, white, t);
        }
        out.beats.push([at(r, a, y0 + h + 2.2)]);
      }
      if (!mobile) for (const t of [0.45, 0.75]) slit(r + rad2 * 1.05, a, y0 + h * t, 0.45, 1.8, true);
      const next = fa + (j + 1.5) / towers * 6.28319, beat = [];
      for (let q = 0; q <= 5; q++) {
        const t = a + (next - a) * (0.14 + 0.72 * q / 5);
        beat.push(at(r - thick * 0.8, t, y1));
      }
      const mid = (a + next) / 2, offm = Math.abs(Math.atan2(Math.sin(mid - fa), Math.cos(mid - fa)));
      if (offm > half / k + 0.1) out.beats.push(beat);
    }
    if (i < TIERS.length - 1) {
      const r1 = R * TIERS[i + 1], room = r - r1, depth = Math.min(9, room * 0.46), rc = r1 + 1.4 + depth / 2;
      let a = half / k + 0.05;
      while (a < 6.28319 - half / k - 0.05) {
        const w = 7 + rnd2() * 5, da = w / rc;
        if (a + da > 6.28319 - half / k - 0.05) break;
        const am = fa + a + da / 2;
        if (rnd2() < 0.16) {
          for (let q = 0; q < 2; q++) {
            const p = at(rc + (q ? 1.8 : -1.5), am + (q ? 0.3 : -0.3) * da, 0), h = 4 + rnd2() * 2.5;
            P.solid.cyl(p[0], base + y1, p[2], 0.22, h * 0.4, 5, "#5d4a35");
            P.solid.cyl(p[0], base + y1 + h * 0.3, p[2], 1.7, h * 0.75, 7, "#4f7a3c", 0.3);
          }
        } else {
          const p = at(rc, am, 0), h = Math.min(step2 * 0.78, 5.5 + rnd2() * 4), d = depth * (0.8 + rnd2() * 0.2), ww = w - 0.5, col = rnd2() < 0.5 ? white : warm;
          P.solid.box(p[0], base + y1, p[2], d, h, ww, col, am);
          const co = Math.cos(am), si = Math.sin(am), e = 0.45, rh = 2.6 + rnd2() * 1.6;
          const V = (u, v2, yy) => [p[0] + u * co - v2 * si, base + y1 + yy, p[2] + u * si + v2 * co];
          const A = V(-d / 2 - e, -ww / 2, h), B = V(-d / 2 - e, ww / 2, h), C2 = V(d / 2 + e, ww / 2, h), D = V(d / 2 + e, -ww / 2, h), E = V(0, -ww / 2, h + rh), F = V(0, ww / 2, h + rh), rc2 = rnd2() < 0.6 ? slate2 : slate22;
          P.solid.quad(D, C2, F, E, rc2);
          P.solid.quad(B, A, E, F, rc2);
          P.solid.tri(A, D, E, col);
          P.solid.tri(C2, B, F, col);
          for (let f = 0; f < Math.floor(h / 3); f++) for (const v2 of [-0.27, 0.27]) {
            const q = V(d / 2 + 0.04, v2 * ww, 0);
            P.solid.box(q[0], base + y1 + 1 + f * 3, q[2], 0.1, 1.5, 0.95, dark, am);
            if (rnd2() < 0.55) P.glow.box(q[0] + co * 0.06, base + y1 + 1.12 + f * 3, q[2] + si * 0.06, 0.06, 1.25, 0.7, "#ffffff", am);
          }
        }
        a += da;
      }
    }
  });
  const H = TIERS.length * step2, top = R * TIERS[TIERS.length - 1], sx = -Math.sin(fa), sz = Math.cos(fa);
  const start = R * 1.2, flights = TIERS.length, wide = R * half;
  const S = (r, o, y2) => [x + Math.cos(fa) * r + sx * o, base + y2, z + Math.sin(fa) * r + sz * o];
  const path = [];
  for (let i = 0; i < flights; i++) {
    const ro = i ? R * TIERS[i - 1] - 1.5 : start, ri = R * TIERS[i] - 1, y0 = i * step2, y1 = (i + 1) * step2;
    const n = mobile ? 10 : 26, run = ro - ri;
    for (let j = 0; j < n; j++) {
      const a = ro - run * j / n, b = ro - run * (j + 1) / n, h0 = y0 + step2 * j / n, h1 = y0 + step2 * (j + 1) / n;
      P.solid.quad(S(a, -wide, h0), S(a, wide, h0), S(a, wide, h1), S(a, -wide, h1), shade2);
      P.solid.quad(S(a, -wide, h1), S(a, wide, h1), S(b, wide, h1), S(b, -wide, h1), white);
    }
    for (const sd of [-1, 1]) {
      face(S(ro, sd * (wide + 1.4), i ? y0 - 1 : -4), S(ri, sd * (wide + 1.4), i ? y0 - 1 : -4), S(ri, sd * (wide + 1.4), y1 + 1.4), S(ro, sd * (wide + 1.4), y0 + 1.4), 0, run, white);
      P.solid.quad(S(ro, sd * wide, y0), S(ri, sd * wide, y1), S(ri, sd * wide, y1 + 1.4), S(ro, sd * wide, y0 + 1.4), warm);
      P.solid.quad(S(ro, sd * wide, y0 + 1.4), S(ri, sd * wide, y1 + 1.4), S(ri, sd * (wide + 1.4), y1 + 1.4), S(ro, sd * (wide + 1.4), y0 + 1.4), white);
      const g = S(ri, sd * (wide + 2.6), 0), rr = Math.hypot(g[0] - x, g[2] - z), ga = Math.atan2(g[2] - z, g[0] - x);
      drum(rr, ga, y0, 2.4, step2 + 5, 8, white);
      spire(rr, ga, y1 + 5, 3.1, 7.5, 8, slate2, i % 2 === 1);
      out.beats.push([S(ri - 2, sd * (wide - 1), y1)]);
    }
    path.push(S(ro, 0, y0), S(ri, 0, y1));
    const arch = S(ri - 0.5, 0, 0);
    P.solid.box(arch[0], base + y1 + 6.2, arch[2], 2.2, 2.6, wide * 2 + 3, white, fa);
    for (let q = -3; q <= 3; q++) {
      const c = S(ri - 0.5, q / 3.5 * wide, 0);
      P.solid.box(c[0], base + y1 + 8.8, c[2], 0.8, 1.2, wide * 0.17, white, fa);
    }
    for (const o of [-0.34, 0.34]) {
      const c = S(ri - 0.5, o * wide, 0);
      P.solid.box(c[0], base + y1, c[2], 1.6, 6.4, 1, warm, fa);
    }
    const cl = S(ri + 0.7, 0, 0);
    P.solid.box(cl[0], base + y1 + 6.4, cl[2], 0.1, 2.1, 2.6, "#a02c2a", fa);
  }
  out.beats.push(path);
  const hall = top * 0.62, hh = step2 * 2.1;
  drum(0, 0, H, hall * 1.12, 2.2, 8, warm);
  drum(0, 0, H + 2.2, hall, hh, 8, white);
  drum(0, 0, H + 2.2 + hh, hall * 1.05, 1.6, 8, warm);
  P.solid.cyl(x, base + H + 3.8 + hh, z, hall * 1.04, step2 * 1.1, 8, slate2, hall * 0.42, false, Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const c = (i + 0.5) * 0.7854, d = i * 0.7854, flat = hall * Math.cos(Math.PI / 8);
    for (const o of [-0.24, 0, 0.24]) {
      const t = c - 0.3927 + 0.3927 + 0, p = [x + Math.cos(d + 0.7854) * (flat + 0.08) - Math.sin(d + 0.7854) * o * hall, 0, z + Math.sin(d + 0.7854) * (flat + 0.08) + Math.cos(d + 0.7854) * o * hall];
      P.solid.box(p[0], base + H + 5.5, p[2], 0.2, hh * 0.68, hall * 0.11, dark, d + 0.7854);
      P.glow.box(p[0] + Math.cos(d + 0.7854) * 0.14, base + H + 5.9, p[2] + Math.sin(d + 0.7854) * 0.14, 0.06, hh * 0.62, hall * 0.075, "#ffffff", d + 0.7854);
    }
    const q = at(hall * 1.16, c, 0);
    P.solid.box(q[0], base + H, q[2], hall * 0.26, hh * 0.86, 1.6, white, c);
    P.solid.cyl(q[0], base + H + hh * 0.86, q[2], 1.3, hh * 0.42, 4, warm, 0, false, c + 0.785);
    P.solid.quad(at(hall * 1.2, c - 0.02, H + hh * 0.7), at(hall * 1.2, c + 0.02, H + hh * 0.7), at(hall * 0.98, c + 0.02, H + hh * 1.05), at(hall * 0.98, c - 0.02, H + hh * 1.05), white);
  }
  for (let i = 0; i < 4; i++) {
    const a = fa + (i + 0.5) * 1.5708, r = top * 0.82, rad2 = top * 0.105, h = step2 * (i % 3 === 0 ? 2.9 : 3.6);
    drum(r, a, H, rad2 * 1.15, h, 10, white, rad2);
    drum(r, a, H + h, rad2 * 1.28, 2.6, 10, warm);
    spire(r, a, H + h + 2.6, rad2 * 1.45, rad2 * 4.6, 10, slate2, true);
    for (let q = 0; q < 5; q++) slit(r + rad2 * 1.1, a + 1e-4, H + h * (0.15 + q * 0.17), 0.6, 2.2, true);
  }
  let y = H + hh * 0.7, rad = hall * 0.4;
  for (let i = 0; i < 4; i++) {
    const h = step2 * (2.3 - i * 0.28);
    drum(0, 0, y, rad, h, 8, white, rad * 0.88);
    for (let q = 0; q < 8; q++) {
      const a = q * 0.7854, f = rad * 0.94 * Math.cos(Math.PI / 8), p = at(f + 0.1, a, 0);
      P.solid.box(p[0], base + y + h * 0.24, p[2], 0.3, h * 0.5, rad * 0.2, dark, a);
      P.glow.box(p[0] + Math.cos(a) * 0.18, base + y + h * 0.27, p[2] + Math.sin(a) * 0.18, 0.06, h * 0.44, rad * 0.13, "#ffffff", a);
      const e = at(rad * 0.98, a + 0.3927, 0);
      P.solid.box(e[0], base + y, e[2], rad * 0.18, h * 1.05, rad * 0.14, warm, a + 0.3927);
      P.solid.cyl(e[0], base + y + h * 1.05, e[2], rad * 0.11, h * 0.26, 4, slate22, 0, false);
    }
    y += h;
    drum(0, 0, y - 0.6, rad * 1.02, 1.5, 8, warm);
    drum(0, 0, y + 0.9, rad * 1.04, 0.35, 8, gold2);
    out.beats.push([at(rad * 0.94, fa, y + 1.25)]);
    rad *= 0.76;
  }
  P.solid.cyl(x, base + y + 1, z, rad * 1.3, step2 * 3.4, 8, slate2, 0, false, Math.PI / 8);
  const tip = y + 1 + step2 * 3.4;
  P.solid.cyl(x, base + tip - 1.5, z, 0.35, 7, 6, gold2, 0.05);
  out.flags.push([x, base + tip + 3, z]);
  return base + tip + 6;
}
init_define_import_meta_env();
import * as THREE11 from "three";
init_define_import_meta_env();
import { BufferGeometry as BufferGeometry6, Float32BufferAttribute as Float32BufferAttribute6, Color as Color6 } from "three";
var Skin = class {
  p = [];
  c = [];
  i = [];
  tri(a, b, d, out) {
    const P = (n) => [this.p[n * 3], this.p[n * 3 + 1], this.p[n * 3 + 2]], [A, B, D] = [P(a), P(b), P(d)], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    const k = (u[1] * v2[2] - u[2] * v2[1]) * out[0] + (u[2] * v2[0] - u[0] * v2[2]) * out[1] + (u[0] * v2[1] - u[1] * v2[0]) * out[2];
    k >= 0 ? this.i.push(a, b, d) : this.i.push(a, d, b);
  }
  away(n, c) {
    return [this.p[n * 3] - c[0], this.p[n * 3 + 1] - c[1], this.p[n * 3 + 2] - c[2]];
  }
  tube(rings, n, base, shade2) {
    const from = this.p.length / 3;
    for (const q of rings) for (let k = 0; k < n; k++) {
      const a = k / n * 6.28319, s = Math.sin(a), h = Math.cos(a), up = h * (h > 0 ? q.u : q.d), v2 = [q.c[0] + s * q.w, q.c[1] + up * Math.cos(q.tilt), q.c[2] - up * Math.sin(q.tilt)];
      this.p.push(...v2);
      const t = new Color6(shade2?.(v2) ?? q.col ?? base);
      this.c.push(t.r, t.g, t.b);
    }
    for (let r = 0; r + 1 < rings.length; r++) for (let k = 0; k < n; k++) {
      const a = from + r * n + k, b = from + r * n + (k + 1) % n;
      const o = this.away(a, rings[r].c);
      this.tri(a, b, a + n, o);
      this.tri(b, b + n, a + n, o);
    }
    for (const [r, e] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const m = this.p.length / 3, q = rings[r];
      this.p.push(...q.c);
      const t = new Color6(shade2?.(q.c) ?? q.col ?? base);
      this.c.push(t.r, t.g, t.b);
      for (let k = 0; k < n; k++) {
        const a = from + r * n + k, b = from + r * n + (k + 1) % n;
        this.tri(m, a, b, [q.c[0] - rings[e].c[0], q.c[1] - rings[e].c[1], q.c[2] - rings[e].c[2]]);
      }
    }
  }
  ball(c, r, col, n = 8) {
    const g = [];
    for (let k = 0; k <= 6; k++) {
      const a = k / 6 * Math.PI, s = Math.max(0.02, Math.sin(a));
      g.push({ c: [c[0], c[1], c[2] - Math.cos(a) * r[2]], w: r[0] * s, u: r[1] * s, d: r[1] * s, tilt: 0 });
    }
    this.tube(g, n, col);
  }
  stick(a, b, r0, r1, col, n = 7) {
    const from = this.p.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, e = d.map((q) => q / l), h = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const s = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]], sl = Math.hypot(...s) || 1, S = s.map((q) => q / sl), U = [e[1] * S[2] - e[2] * S[1], e[2] * S[0] - e[0] * S[2], e[0] * S[1] - e[1] * S[0]], t = new Color6(col);
    for (const [q, r] of [[a, r0], [b, r1]]) for (let k = 0; k < n; k++) {
      const f = k / n * 6.283, x = Math.cos(f) * r, y = Math.sin(f) * r;
      this.p.push(q[0] + S[0] * x + U[0] * y, q[1] + S[1] * x + U[1] * y, q[2] + S[2] * x + U[2] * y);
      this.c.push(t.r, t.g, t.b);
    }
    for (let k = 0; k < n; k++) {
      const m = from + k, o = from + (k + 1) % n;
      const w = this.away(m, a);
      this.tri(m, o, m + n, w);
      this.tri(o, o + n, m + n, w);
    }
    for (let k = 1; k + 1 < n; k++) {
      this.tri(from, from + k + 1, from + k, [-d[0], -d[1], -d[2]]);
      this.tri(from + n, from + n + k, from + n + k + 1, [d[0], d[1], d[2]]);
    }
  }
  box(x, y, z, l, h, w, col, tilt = 0) {
    const t = new Color6(col), c = Math.cos(tilt), s = Math.sin(tilt), q = (a, b, e) => {
      const dy = b * h / 2, dz = e * w / 2;
      return [x + a * l / 2, y + dy * c - dz * s, z + dy * s + dz * c];
    };
    for (const [A, B, C2, D] of [[q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1)], [q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1)], [q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1)], [q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1)], [q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1)], [q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1)]]) {
      const m = this.p.length / 3;
      for (const v2 of [A, B, C2, D]) {
        this.p.push(...v2);
        this.c.push(t.r, t.g, t.b);
      }
      this.i.push(m, m + 1, m + 2, m, m + 2, m + 3);
    }
  }
  strip(a, b, col) {
    for (const o of [1, -1]) {
      const m = this.p.length / 3, t = new Color6(col);
      a.forEach((v2, k) => {
        this.p.push(...v2, ...b[k]);
        this.c.push(t.r, t.g, t.b, t.r, t.g, t.b);
      });
      for (let k = 0; k + 1 < a.length; k++) {
        const q = m + k * 2;
        o > 0 ? this.i.push(q, q + 1, q + 3, q, q + 3, q + 2) : this.i.push(q, q + 3, q + 1, q, q + 2, q + 3);
      }
    }
  }
  geometry() {
    const g = new BufferGeometry6();
    g.setAttribute("position", new Float32BufferAttribute6(this.p, 3));
    g.setAttribute("color", new Float32BufferAttribute6(this.c, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
};
var HIDE = "#ffffff";
var MANE = "#7d6a60";
var LEATHER = "#a07a5c";
var WOOD2 = "#8a6440";
var PLANK4 = "#a88256";
var IRON3 = "#4b4a4c";
function horseBody() {
  const s = new Skin(), R = (z, y, w, u, d, tilt = 0) => ({ c: [0, y, z], w, u, d, tilt });
  s.tube([R(-0.86, 1.2, 0.05, 0.08, 0.1), R(-0.8, 1.2, 0.17, 0.19, 0.24), R(-0.64, 1.2, 0.265, 0.27, 0.33), R(-0.42, 1.2, 0.3, 0.29, 0.33), R(-0.15, 1.19, 0.305, 0.245, 0.35), R(0.15, 1.18, 0.31, 0.24, 0.385), R(0.42, 1.19, 0.285, 0.28, 0.375), R(0.62, 1.2, 0.245, 0.3, 0.33), R(0.78, 1.2, 0.18, 0.22, 0.25), R(0.86, 1.19, 0.08, 0.1, 0.12)], 14, HIDE, ([, y]) => y < 0.9 ? "#d9cec2" : null);
  s.tube([R(0.48, 1.3, 0.2, 0.3, 0.3, 0.75), R(0.68, 1.46, 0.165, 0.26, 0.28, 0.8), R(0.86, 1.63, 0.13, 0.2, 0.22, 0.86), R(1.02, 1.8, 0.105, 0.15, 0.17, 0.9), R(1.12, 1.92, 0.095, 0.12, 0.14, 0.7), R(1.17, 1.98, 0.06, 0.06, 0.09, 0.4)], 12, HIDE);
  s.tube([R(1.05, 1.96, 0.06, 0.07, 0.08, -0.7), R(1.12, 1.92, 0.105, 0.1, 0.13, -0.7), R(1.23, 1.83, 0.105, 0.095, 0.135, -0.72), R(1.36, 1.71, 0.082, 0.075, 0.1, -0.74), R(1.48, 1.6, 0.068, 0.062, 0.075, -0.74), R(1.57, 1.52, 0.072, 0.062, 0.07, -0.7), R(1.62, 1.47, 0.045, 0.035, 0.045, -0.7)], 10, HIDE, ([, y, z]) => z > 1.5 ? "#7d6a62" : y < 0 ? null : null);
  for (const d of [-1, 1]) {
    s.stick([d * 0.065, 1.99, 1.09], [d * 0.085, 2.15, 1.12], 0.042, 4e-3, "#e2d6cc", 6);
    s.ball([d * 0.1, 1.86, 1.23], [0.02, 0.03, 0.034], "#140e0b", 6);
    s.ball([d * 0.05, 1.525, 1.6], [0.016, 0.02, 0.018], "#2a1d1a", 5);
  }
  for (let k = 0; k < 11; k++) {
    const f = k / 10, z = 0.4 + f * 0.7, y = 1.56 + f * 0.46, d = k % 2 ? 1 : -1;
    s.stick([0, y, z], [d * (0.14 + 0.03 * Math.sin(k * 2)), y - 0.3 + 0.06 * Math.sin(k * 3), z + 0.02], 0.062, 0.022, MANE, 6);
    s.stick([0, y - 0.03, z - 0.03], [0, y + 0.05, z + 0.05], 0.05, 0.03, MANE, 6);
  }
  s.stick([0, 2, 1.13], [0.02, 1.83, 1.31], 0.05, 0.012, MANE, 6);
  s.tube([R(-0.8, 1.36, 0.045, 0.045, 0.045, 0.6), R(-0.92, 1.3, 0.065, 0.06, 0.06, 1), R(-0.99, 1.1, 0.09, 0.07, 0.07, 1.45), R(-1, 0.8, 0.1, 0.075, 0.075, 1.57), R(-0.97, 0.52, 0.07, 0.05, 0.05, 1.65), R(-0.95, 0.36, 0.015, 0.012, 0.012, 1.65)], 8, MANE);
  s.tube([R(0.6, 1.3, 0.25, 0.345, 0.38, 0.32), R(0.66, 1.3, 0.285, 0.38, 0.41, 0.32), R(0.74, 1.31, 0.275, 0.365, 0.4, 0.32), R(0.77, 1.31, 0.22, 0.31, 0.35, 0.32)], 14, LEATHER);
  s.tube([R(0.08, 1.18, 0.318, 0.252, 0.395), R(0.2, 1.18, 0.318, 0.252, 0.395)], 14, "#b8644e");
  s.box(0, 1.45, 0.14, 0.26, 0.07, 0.24, LEATHER);
  for (const d of [-1, 1]) {
    s.strip([[d * 0.315, 1.34, -0.5], [d * 0.325, 1.3, 0.1], [d * 0.29, 1.3, 0.66]], [[d * 0.315, 1.27, -0.5], [d * 0.325, 1.23, 0.1], [d * 0.29, 1.23, 0.66]], LEATHER);
    s.strip([[d * 0.108, 1.93, 1.19], [d * 0.086, 1.68, 1.36]], [[d * 0.108, 1.9, 1.15], [d * 0.092, 1.64, 1.32]], LEATHER);
    s.strip([[d * 0.09, 1.66, 1.36], [d * 0.3, 1.5, 0.5], [d * 0.28, 1.52, -0.9]], [[d * 0.09, 1.635, 1.36], [d * 0.3, 1.475, 0.5], [d * 0.28, 1.495, -0.9]], LEATHER);
  }
  return s.geometry();
}
function horseThigh(hind) {
  const s = new Skin(), k = hind ? 1.25 : 1;
  const Y = (y, z, w, d) => ({ c: [0, y, z], w, u: d, d, tilt: Math.PI / 2 });
  s.tube([Y(0.14, 0, 0.05 * k, 0.09 * k), Y(0.05, 0, 0.115 * k, 0.17 * k), Y(-0.12, hind ? -0.01 : 0, 0.1 * k, 0.14 * k), Y(-0.3, hind ? -0.04 : 0, 0.07 * k, 0.088 * k), Y(-0.42, hind ? -0.07 : 0, 0.058, 0.066), Y(-0.48, hind ? -0.08 : 0, 0.062, 0.07), Y(-0.52, hind ? -0.08 : 0, 0.05, 0.055)], 9, HIDE);
  return s.geometry();
}
function horseShin() {
  const s = new Skin(), Y = (y, z, w, d, col) => ({ c: [0, y, z], w, u: d, d, tilt: Math.PI / 2, col });
  s.tube([Y(0.03, 0, 0.05, 0.058), Y(-0.06, 0, 0.047, 0.055, "#d2c3b6"), Y(-0.24, 0, 0.037, 0.042, "#6a5148"), Y(-0.34, 0, 0.046, 0.052, "#4a372f"), Y(-0.4, 0.02, 0.043, 0.048, "#4a372f"), Y(-0.44, 0.035, 0.055, 0.064, "#2c2320"), Y(-0.52, 0.05, 0.072, 0.085, "#241d1a")], 8, HIDE);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i - 2) * 0.6;
    s.stick([Math.sin(a) * 0.04, -0.34, Math.cos(a) * 0.045], [Math.sin(a) * 0.075, -0.46, Math.cos(a) * 0.085 + 0.02], 0.02, 6e-3, "#d8cbbb", 5);
  }
  return s.geometry();
}
function cartWheel(r = 0.62) {
  const s = new Skin(), n = 20;
  for (let k = 0; k < n; k++) {
    const a = k / n * 6.283, b = (k + 1) / n * 6.283, q = (t, e, x) => [x, Math.cos(t) * e, Math.sin(t) * e], t0 = 0.05;
    const face = (p, col, out) => {
      const m = s.p.length / 3, c = new Color6(col);
      for (const v2 of p) {
        s.p.push(...v2);
        s.c.push(c.r, c.g, c.b);
      }
      s.tri(m, m + 1, m + 2, out);
      s.tri(m, m + 2, m + 3, out);
    }, O = [0, Math.cos(a), Math.sin(a)];
    face([q(a, r, -t0), q(b, r, -t0), q(b, r, t0), q(a, r, t0)], IRON3, O);
    face([q(b, r - 0.1, -t0), q(a, r - 0.1, -t0), q(a, r - 0.1, t0), q(b, r - 0.1, t0)], WOOD2, [0, -O[1], -O[2]]);
    face([q(a, r - 0.1, t0), q(a, r, t0), q(b, r, t0), q(b, r - 0.1, t0)], "#9a7148", [1, 0, 0]);
    face([q(b, r - 0.1, -t0), q(b, r, -t0), q(a, r, -t0), q(a, r - 0.1, -t0)], "#9a7148", [-1, 0, 0]);
  }
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * 6.283;
    s.stick([0, Math.cos(a) * 0.08, Math.sin(a) * 0.08], [0, Math.cos(a) * (r - 0.08), Math.sin(a) * (r - 0.08)], 0.034, 0.024, PLANK4, 6);
  }
  s.stick([-0.15, 0, 0], [0.15, 0, 0], 0.095, 0.095, WOOD2, 10);
  s.stick([-0.19, 0, 0], [0.19, 0, 0], 0.045, 0.045, IRON3, 8);
  return s.geometry();
}
function cartFrame(load) {
  const s = new Skin(), F = 0.86, B = -1.15, y = 0.88, W = 0.62;
  s.stick([-0.86, 0.62, 0], [0.86, 0.62, 0], 0.05, 0.05, WOOD2, 8);
  s.box(0, 0.72, 0, 1.2, 0.14, 0.16, WOOD2);
  for (const x of [-0.42, 0.42]) s.box(x, 0.81, (F + B) / 2, 0.1, 0.1, F - B + 0.2, WOOD2);
  for (let k = 0; k < 7; k++) s.box(-W + 0.09 + k * 0.177, y, (F + B) / 2, 0.165, 0.05, F - B, k % 2 ? PLANK4 : "#9c774c");
  for (const d of [-1, 1]) {
    for (const h of [0.14, 0.34, 0.54]) s.box(d * (W + 0.03 + h * 0.1), y + h, (F + B) / 2, 0.04, 0.15, F - B + 0.08, h === 0.34 ? "#9c774c" : PLANK4);
    for (const z of [B + 0.08, (F + B) / 2, F - 0.08]) s.stick([d * (W + 0.03), y - 0.1, z], [d * (W + 0.13), y + 0.68, z], 0.032, 0.03, WOOD2, 6);
    s.stick([d * 0.5, 0.86, 0.7], [d * 0.44, 1.06, 2.1], 0.042, 0.04, WOOD2, 7);
    s.stick([d * 0.44, 1.06, 2.1], [d * 0.37, 1.22, 3.62], 0.04, 0.03, WOOD2, 7);
    s.stick([d * 0.43, 1.06, 2.9], [d * 0.33, 1.4, 2.95], 0.018, 0.018, LEATHER, 5);
  }
  for (const h of [0.14, 0.34]) {
    s.box(0, y + h, B, W * 2 + 0.1, 0.15, 0.04, PLANK4);
    s.box(0, y + h, F, W * 2 + 0.1, 0.15, 0.04, PLANK4);
  }
  if (load === 0) {
    for (let k = 0; k < 9; k++) s.ball([(k % 3 - 1) * 0.36, y + 0.42 + k % 2 * 0.12, B + 0.42 + Math.floor(k / 3) * 0.52], [0.36, 0.42, 0.42], k % 2 ? "#d9b652" : "#c9a344");
    s.ball([0, y + 0.86, -0.25], [0.5, 0.34, 0.66], "#e0bf5e", 10);
  } else if (load === 1) for (const [x, z, h] of [[-0.3, -0.8, 0], [0.32, -0.8, 0], [-0.3, -0.12, 0], [0.32, -0.12, 0]]) {
    const q = y + 0.03 + h;
    s.stick([x, q, z], [x, q + 0.34, z], 0.23, 0.285, "#94683f", 12);
    s.stick([x, q + 0.34, z], [x, q + 0.68, z], 0.285, 0.23, "#94683f", 12);
    for (const e of [0.12, 0.5]) s.stick([x, q + e, z], [x, q + e + 0.05, z], 0.272, 0.28, IRON3, 12);
  }
  else {
    for (const [x, z, h] of [[-0.3, -0.85, 0.2], [0.28, -0.9, 0.2], [-0.26, -0.35, 0.2], [0.02, -0.65, 0.5]]) s.ball([x, y + h, z], [0.3, 0.21, 0.36], h > 0.4 ? "#d8c69c" : "#c4ae82", 9);
    s.box(0.3, y + 0.28, -0.22, 0.52, 0.5, 0.5, "#8d683f");
    s.box(0.3, y + 0.55, -0.22, 0.56, 0.05, 0.54, "#6f5030");
  }
  s.box(0, y + 0.5, F - 0.02, 1.1, 0.07, 0.36, WOOD2);
  const R = (h, z, w, d, col) => ({ c: [0, y + h, F + z], w, u: d, d, tilt: Math.PI / 2, col }), coat = ["#5d6b4a", "#6b3a34", "#41566b"][load];
  s.tube([R(0.42, 0.02, 0.24, 0.2), R(0.58, 0, 0.25, 0.2), R(0.8, -0.02, 0.2, 0.15), R(1.02, 0, 0.23, 0.14), R(1.13, 0.01, 0.17, 0.11), R(1.18, 0.02, 0.07, 0.07)], 12, coat);
  s.ball([0, y + 1.31, F + 0.04], [0.095, 0.13, 0.11], "#e2b797", 10);
  s.ball([0, y + 1.35, F - 0.01], [0.105, 0.12, 0.115], "#6d4a2e", 9);
  s.stick([0, y + 1.4, F + 0.02], [0, y + 1.42, F + 0.02], 0.24, 0.23, "#a98a50", 14);
  s.stick([0, y + 1.42, F + 0.02], [0, y + 1.55, F + 0.01], 0.125, 0.1, "#a98a50", 12);
  for (const d of [-1, 1]) {
    s.stick([d * 0.21, y + 1.07, F], [d * 0.27, y + 0.83, F + 0.1], 0.07, 0.055, coat, 8);
    s.stick([d * 0.27, y + 0.83, F + 0.1], [d * 0.12, y + 0.82, F + 0.36], 0.055, 0.042, coat, 8);
    s.ball([d * 0.11, y + 0.82, F + 0.4], [0.045, 0.045, 0.05], "#e2b797", 7);
    s.stick([d * 0.12, y + 0.56, F + 0.1], [d * 0.13, y + 0.52, F + 0.42], 0.095, 0.08, "#4a3d30", 8);
    s.stick([d * 0.13, y + 0.52, F + 0.42], [d * 0.14, y + 0.12, F + 0.44], 0.075, 0.055, "#4a3d30", 8);
    s.ball([d * 0.14, y + 0.08, F + 0.5], [0.06, 0.05, 0.12], "#2f2119", 7);
    s.stick([d * 0.11, y + 0.82, F + 0.42], [d * 0.28, 1.5, 2.55], 0.011, 0.011, LEATHER, 4);
  }
  return s.geometry();
}
init_define_import_meta_env();
function meetingPlaces(pois, vendors, free) {
  const stops = [];
  function reserve(cx, cz, a, radius) {
    const dx = Math.sin(a), dz = Math.cos(a);
    const x = cx - radius * dx, z = cz - radius * dz;
    for (let d = 0; d <= 2; d += 0.25) {
      if (!free(x - d * dx, z - d * dz)) return false;
      if (stops.some((p) => Math.hypot(p.x - x + d * dx, p.z - z + d * dz) < 1.15)) return false;
    }
    stops.push({ x, z, a, back: 0, wait: 3 + stops.length % 6, returning: false });
    return true;
  }
  for (const v2 of vendors) reserve(v2.x, v2.z, v2.a + Math.PI, 3.42);
  for (let i = 1; i < pois.length; i++) {
    const [x, z] = pois[i - 1], [xx, zz] = pois[i];
    if (Math.abs(x - xx - 9) > 1e-3 || Math.abs(z - zz - 7) > 1e-3) continue;
    for (const side of [0, Math.PI]) {
      for (let k = 0; k < 6; k++) if (reserve(x - 5, z - 2, side + 0.48 * k, 2.45)) break;
    }
  }
  return stops;
}
function gatherings(hubs, stops, free, max) {
  const groups = [];
  for (let i = 0; i < 36 && groups.length < max; i++) {
    for (const [cx, cz] of hubs) {
      const t = i * 2.4, radius = 6.5 + i % 7 * 1.65;
      const x = cx + Math.sin(t) * radius, z = cz + Math.cos(t) * radius;
      if (!free(x, z) || groups.some((g) => g.some((p) => Math.hypot(p.x - x, p.z - z) < 3))) continue;
      if (stops.some((s) => Math.hypot(s.x - x, s.z - z) < 4)) continue;
      const n = groups.length % 2 ? 2 : 3;
      const circle2 = Array.from({ length: n }, (_, j) => {
        const a = t + j * 2 * Math.PI / n;
        return { x: x - 0.99 * Math.sin(a), z: z - 0.99 * Math.cos(a), a };
      });
      if (circle2.every((p) => free(p.x, p.z))) groups.push(circle2);
      if (groups.length >= max) break;
    }
  }
  return groups;
}
function visit(p, stop, dt) {
  const target = stop.a + (stop.returning || stop.wait > 0 && !stop.back ? 0 : Math.PI);
  const turn = Math.atan2(Math.sin(target - p.a), Math.cos(target - p.a));
  p.a += Math.max(-dt * 3, Math.min(dt * 3, turn));
  if (stop.wait > 0) {
    stop.wait -= dt;
    return false;
  }
  if (Math.abs(turn) > 0.05) return false;
  stop.back = Math.max(0, Math.min(2, stop.back + (stop.returning ? -1 : 1) * dt * p.speed));
  p.x = stop.x - Math.sin(stop.a) * stop.back;
  p.z = stop.z - Math.cos(stop.a) * stop.back;
  if (stop.back === 0 || stop.back === 2) {
    stop.returning = !stop.returning;
    stop.wait = stop.back ? 1.8 : 6 + p.speed;
  }
  return true;
}
init_define_import_meta_env();
function detour(path, blocked) {
  const step2 = 0.6, pts = [], hit = [], keep = [];
  let any = false;
  for (let i = 0; i + 3 < path.length; i += 2) {
    const ax = path[i], az = path[i + 1], bx = path[i + 2], bz = path[i + 3];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step2));
    for (let k = 0; k < n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, h = blocked(x, z);
      pts.push(x, z);
      hit.push(h);
      keep.push(k === 0);
      any ||= h;
    }
  }
  if (!any) return path;
  pts.push(path[path.length - 2], path[path.length - 1]);
  hit.push(false);
  keep.push(true);
  const count = hit.length, dx = new Float32Array(count), dz = new Float32Array(count);
  for (let i = 1; i < count; i++) {
    if (!hit[i] || hit[i - 1]) continue;
    let end = i;
    while (end < count && hit[end]) end++;
    if (end >= count - 1) break;
    const a = i - 1, vx = pts[end * 2] - pts[a * 2], vz = pts[end * 2 + 1] - pts[a * 2 + 1], l = Math.hypot(vx, vz);
    if (l > 0.1) {
      const nx = -vz / l, nz = vx / l;
      const from = Math.max(0, a - 6), to = Math.min(count - 1, end + 6);
      const share = (j) => {
        const u = j < a ? (j - from) / (a - from) : j > end ? (to - j) / (to - end) : 1;
        return j === 0 || j === count - 1 ? 0 : u * u * (3 - 2 * u);
      };
      let side = 0, best = 13;
      for (const s of [-1, 1]) for (let d = 0.8; d < best; d += 0.4) {
        let free = true;
        for (let j = from; j <= to && free; j++) {
          const w = d * share(j), side2 = hit[j] ? [-0.5, 0, 0.5] : [0];
          for (const m of side2) if (w && blocked(pts[j * 2] + nx * s * (w + m), pts[j * 2 + 1] + nz * s * (w + m))) free = false;
        }
        if (free) {
          best = d;
          side = s;
          break;
        }
      }
      if (side) for (let j = from; j <= to; j++) {
        const w = side * best * share(j);
        dx[j] = nx * w;
        dz[j] = nz * w;
        keep[j] = true;
      }
    }
    i = end;
  }
  const out = [];
  for (let i = 0; i < count; i++) if (keep[i]) out.push(pts[i * 2] + dx[i], pts[i * 2 + 1] + dz[i]);
  return new Float32Array(out);
}
init_define_import_meta_env();
init_define_import_meta_env();
init_define_import_meta_env();
import * as T3 from "three";
function citizenAtlas() {
  const size = 128, width = size * 4, data = new Uint8Array(width * size * 2 * 4);
  let seed = 62;
  const bell2 = (x) => Math.exp(-x * x);
  for (let tile = 0; tile < 8; tile++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i - 4) / 119, y = (j - 4) / 119;
    const noise = (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296 - 0.5;
    let l = 255, warm = 0;
    switch (tile) {
      case 0 /* Linen */:
        l = 241 + 9 * noise + 3 * Math.cos(i * 2.1) * Math.sin(j * 2.1) - 21 * bell2(2 * Math.sin(x * 29 + y * 1.3));
        break;
      case 1 /* Leather */:
        l = 223 + noise * 26 + 15 * Math.sin(17 * x + Math.sin(7 * y)) - 40 * bell2((y - 0.07) * 55);
        if (Math.abs(y - 0.12) < 8e-3 && i % 8 < 6) l = 255;
        break;
      case 2 /* Steel */:
        l = 176 + 79 * bell2(6 * (x - 0.35 - y * 0.21)) + 40 * Math.sin(y * 9) + noise * 8;
        break;
      case 3 /* Hair */:
        l = 213 + 18 * Math.sin(113 * x + 4 * y) + 15 * Math.sin(48 * x - y) + 10 * noise;
        break;
      case 4 /* Face */: {
        const u = Math.abs(x - 0.5) * 6.28;
        const cheeks = bell2((u - 0.61) * 3) * bell2((y - 0.39) * 10);
        const socket = bell2((u - 0.4) * 4) * bell2((y - 0.535) * 15);
        l = 248 - 50 * socket - 26 * bell2((u - 1.32) * 3) - 55 * bell2(y * 5) - 30 * bell2((y - 0.85) * 8) + noise * 6;
        warm = 14 * cheeks + 6 * socket + 6;
        break;
      }
      case 5 /* Braid */:
        l = y < 0.12 || y > 0.88 || Math.abs(Math.abs(x * 18 % 1 - 0.5) + Math.abs(y - 0.5) - 0.34) < 0.09 ? 250 : 144;
        break;
      case 6 /* Skin */:
        l = 240 + 11 * noise - 19 * bell2(y * 7);
        break;
      case 7 /* Plain */: {
        if (y > 0.75) break;
        const dx = (x - 0.5) * 2, dy = (y - 0.36) * 1.6;
        const r = Math.hypot(dx, dy);
        l = 201 - 68 * dy - 28 * dx * dx;
        if (r < 0.447) {
          l = r < 0.227 ? 23 : r > 0.386 ? 46 : 108 - 55 * dy + 17 * Math.sin(37 * Math.atan2(dy, dx));
          warm = r < 0.227 ? 0 : -17;
        }
        if (Math.hypot(dx + 0.086, dy - 0.115) < 0.062) l = 255;
        break;
      }
    }
    const offset = (tile % 4 * size + i + ((tile >> 2) * size + j) * width) * 4;
    data[offset] = Math.min(255, l + warm / 3);
    data[offset + 1] = Math.min(255, l - warm);
    data[offset + 2] = Math.min(255, l - warm * 0.8);
    data[offset + 3] = 255;
  }
  const texture = new T3.DataTexture(data, width, size * 2);
  texture.colorSpace = T3.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = T3.LinearMipMapLinearFilter;
  texture.magFilter = T3.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
function fade(a, b, t) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
var circles = /* @__PURE__ */ new Map();
function circle(n) {
  if (!circles.has(n)) circles.set(n, Array.from({ length: n }, (_, i) => {
    const a = i * Math.PI * 2 / n;
    return [Math.sin(a), Math.cos(a)];
  }));
  return circles.get(n);
}
var Tailor = class {
  constructor(fine, audit) {
    this.fine = fine;
    this.audit = audit;
  }
  positions = [];
  uv = [];
  colors = [];
  indices = [];
  joints = [];
  weights = [];
  bones = [];
  offsets = /* @__PURE__ */ new Map();
  palette = /* @__PURE__ */ new Map();
  shade = [];
  seams = [];
  painted = /* @__PURE__ */ new Set();
  dress(frame, x, y, z, dx, dz, layers, paint3, u, v2, ao, blend) {
    const gap = layers.reduce((a, b) => a + b, 0);
    const id = this.point(frame, x + dx * gap, y, z + dz * gap, paint3, u, v2, ao, blend);
    if (this.audit) {
      const o = this.offsets.get(frame);
      const p = new T3.Vector3(x + o.x, y + o.y, z + o.z);
      const normal = new T3.Vector3(dx, 0, dz);
      for (const d of layers) {
        this.audit.layers.push({ id, inner: p.clone(), outer: p.addScaledVector(normal, d).clone(), normal });
      }
    }
    return id;
  }
  panel(low, high, paint3, v0, v1, reverse = false) {
    const n = low.length;
    let last = null, a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const mat = paint3(i);
      if (!mat) {
        last = null;
        continue;
      }
      const j = (i + 1) % n, braid = mat[1] === 5 /* Braid */;
      const u = i / n, next = (i + 1) / n;
      if (last !== mat) {
        a = this.dye(low[i], mat, u, braid ? 0 : v0, 0.98);
        b = this.dye(high[i], mat, u, braid ? 1 : v1);
      }
      const c = this.dye(low[j], mat, next, braid ? 0 : v0, 0.98);
      const d = high[j] === high[i] ? b : this.dye(high[j], mat, next, braid ? 1 : v1);
      if (low[i] !== low[j]) this.indices.push(a, reverse ? d : c, reverse ? c : d);
      if (high[i] !== high[j]) this.indices.push(a, reverse ? b : d, reverse ? d : b);
      a = c;
      b = d;
      last = mat;
    }
  }
  joint(parent, x = 0, y = 0, z = 0) {
    const bone2 = new T3.Bone();
    bone2.position.set(x, y, z);
    const offset = bone2.position.clone();
    if (parent) {
      parent.add(bone2);
      offset.add(this.offsets.get(parent));
    }
    this.offsets.set(bone2, offset);
    this.bones.push(bone2);
    return bone2;
  }
  point(frame, x, y, z, [color, tile], u, v2, ao = 1, blend) {
    const p = this.offsets.get(frame), id = this.positions.length / 3;
    this.shade.push(ao);
    this.positions.push(x + p.x, y + p.y, z + p.z);
    if (tile === 7 /* Plain */) v2 = 0.9;
    if (tile === 8 /* Iris */) {
      tile = 7 /* Plain */;
      v2 = 0.1 + 0.47 * v2;
    }
    this.uv.push((tile % 4 + 0.035 + 0.93 * u) / 4, ((tile >> 2) + 0.035 + 0.93 * v2) / 2);
    let c = this.palette.get(color);
    if (!c) this.palette.set(color, c = new T3.Color(color));
    this.colors.push(c.r * ao, c.g * ao, c.b * ao);
    if (blend) {
      for (const [b, w] of blend) {
        this.joints.push(this.bones.indexOf(b));
        this.weights.push(w);
      }
      for (let j = blend.length; j < 4; j++) {
        this.joints.push(0);
        this.weights.push(0);
      }
    } else {
      this.joints.push(this.bones.indexOf(frame), 0, 0, 0);
      this.weights.push(1, 0, 0, 0);
    }
    return id;
  }
  between(a, b, t, lift) {
    const id = this.point(this.bones[0], 0, 0, 0, ["#ffffff", 7 /* Plain */], 0, 0);
    for (let i = 0; i < 3; i++) this.positions[id * 3 + i] = this.positions[a * 3 + i] * (1 - t) + this.positions[b * 3 + i] * t;
    this.positions[id * 3 + 1] += lift;
    const weights = /* @__PURE__ */ new Map();
    for (const k of [a, b]) for (let i = 0; i < 4; i++) {
      const bone2 = this.joints[k * 4 + i], w = this.weights[k * 4 + i];
      if (w > 0) weights.set(bone2, (weights.get(bone2) ?? 0) + w * (k === a ? 1 - t : t));
    }
    let slot = id * 4;
    for (const [bone2, w] of weights) {
      this.joints[slot] = bone2;
      this.weights[slot++] = w;
    }
    return id;
  }
  dye(id, [color, tile], u, v2, ao = 1) {
    ao *= this.shade[id];
    if (!this.painted.has(id)) {
      this.painted.add(id);
      let c = this.palette.get(color);
      if (!c) this.palette.set(color, c = new T3.Color(color));
      this.colors[3 * id] = c.r * ao;
      this.colors[3 * id + 1] = c.g * ao;
      this.colors[3 * id + 2] = c.b * ao;
      this.uv[2 * id] = (tile % 4 + 0.035 + 0.93 * u) / 4;
      this.uv[2 * id + 1] = ((tile >> 2) + 0.035 + 0.93 * v2) / 2;
      return id;
    }
    const copy = this.point(this.bones[0], 0, 0, 0, [color, tile], u, v2, ao);
    for (let i = 0; i < 3; i++) this.positions[copy * 3 + i] = this.positions[id * 3 + i];
    for (let i = 0; i < 4; i++) {
      this.joints[copy * 4 + i] = this.joints[id * 4 + i];
      this.weights[copy * 4 + i] = this.weights[id * 4 + i];
    }
    this.seams.push(id, copy);
    return copy;
  }
  strip(low, high, reverse = false, skip) {
    for (let i = 0; i < low.length; i++) {
      if (skip?.(i)) continue;
      const j = (i + 1) % low.length;
      const a = low[i], b = low[j], c = high[j], d = high[i];
      if (a !== b) this.indices.push(a, reverse ? c : b, reverse ? b : c);
      if (c !== d) this.indices.push(a, reverse ? d : c, reverse ? c : d);
    }
  }
  loft(bone2, color, surface, rings, segments = 12, folds = 0) {
    const n = this.fine ? segments : Math.max(4, Math.floor(segments * 0.38));
    let prev;
    const paint3 = [color, surface];
    rings.forEach(([y, rx, rz, z = 0, x = 0], j) => {
      const v2 = j / (rings.length - 1);
      const row = !rx && !rz ? Array(n).fill(this.point(bone2, x, y, z, paint3, 0.5, v2)) : circle(n).map(([dx, dz], i) => {
        const pleat = folds * Math.sin(10 * Math.PI * i / n + 0.8 * v2);
        return this.point(bone2, x + dx * (rx + pleat), y, z + dz * (rz + pleat), paint3, i / n, v2, 0.78 + 0.22 * v2 + pleat * 12);
      });
      if (prev) this.strip(prev, row);
      prev = row;
    });
  }
  oval(bone2, color, surface, x, y, z, w, h, d, n = 8) {
    const rows = this.fine ? 5 : 3;
    this.loft(bone2, color, surface, Array.from({ length: rows + 1 }, (_, i) => {
      const a = Math.PI * i / rows, k = i === rows ? 0 : Math.sin(a);
      return [y - h * Math.cos(a), w * k, d * k, z, x];
    }), n);
  }
  finish(material) {
    const g = new T3.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute("position", new T3.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new T3.Float32BufferAttribute(this.colors, 3));
    g.setAttribute("uv", new T3.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("skinIndex", new T3.Uint16BufferAttribute(this.joints, 4));
    g.setAttribute("skinWeight", new T3.Float32BufferAttribute(this.weights, 4));
    const normal = new Float32Array(this.positions.length);
    const source = new Uint16Array(normal.length / 3);
    for (let i = 0; i < source.length; i++) source[i] = i;
    for (let i = 0; i < this.seams.length; i += 2) source[this.seams[i + 1]] = this.seams[i];
    const a = new T3.Vector3(), b = new T3.Vector3(), c = new T3.Vector3();
    for (let i = 0; i < this.indices.length; i += 3) {
      a.fromArray(this.positions, 3 * this.indices[i]);
      b.fromArray(this.positions, 3 * this.indices[i + 1]);
      c.fromArray(this.positions, 3 * this.indices[i + 2]);
      b.sub(a).cross(c.sub(a)).normalize();
      for (let j = i; j < i + 3; j++) {
        const offset = source[this.indices[j]] * 3;
        normal[offset] += b.x;
        normal[offset + 1] += b.y;
        normal[offset + 2] += b.z;
      }
    }
    for (let i = 0; i < source.length; i++) {
      a.fromArray(normal, 3 * source[i]).normalize().toArray(normal, 3 * i);
    }
    g.setAttribute("normal", new T3.BufferAttribute(normal, 3));
    const mesh = new T3.SkinnedMesh(g, material);
    mesh.add(this.bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T3.Skeleton(this.bones));
    mesh.boundingSphere = new T3.Sphere(new T3.Vector3(0, 1, 0), 2);
    return mesh;
  }
};
init_define_import_meta_env();
var palettes = /* @__PURE__ */ new Map();
function wardrobe(state, style) {
  const cut = ["dragon", "paper"].includes(style) ? "east" : ["desert", "south", "desert", "windtower"].includes(style) ? "south" : style.startsWith("orc-camp-") || ["redclay", "orcish"].includes(style) ? "clan" : "north";
  const palette = palettes.get(state);
  const vestments = null;
  return (base) => {
    const { role, seed, race } = base;
    const f = role === "woman", adult = f || role === "man";
    const roll = seed % 100;
    const high = adult && race.id === "skugga" && roll < 7;
    const calling = role === "guard" ? "стражник" : role === "vendor" ? "торговец" : role === "child" ? "ребёнок" : high || roll < 7 && race.id !== "skugga" ? "знать" : roll < 13 ? f ? "жрица" : roll < 10 ? "монах" : "священник" : cut === "coast" && roll < 79 ? f ? "морячка" : "моряк" : roll < 43 ? f ? "ремесленница" : "ремесленник" : f ? "крестьянка" : "крестьянин";
    const regional = cut === "coast" ? ["#214262", "#436886", "#c4b998"] : cut === "south" ? ["#b95638", "#257678", "#ecd6a5"] : cut === "east" ? ["#304e59", "#8b3130", "#526851"] : [base.cloth];
    const colors2 = palette?.length ? palette : regional;
    const local = colors2[(seed >>> 9) % colors2.length];
    const priest = calling === "монах" || calling === "священник" || calling === "жрица";
    const rich = calling === "знать" || role === "vendor";
    const cloth = calling === "монах" ? vestments?.[0] ?? "#735038" : priest ? vestments?.[0] ?? local : role === "guard" || seed % 4 === 1 ? local : regional[(seed >>> 6) % regional.length];
    const trim = priest ? vestments?.[1] ?? "#dfc595" : rich || role === "guard" ? "#e5b859" : cut === "coast" ? "#eee5c8" : "#cdb693";
    const sash = cut === "coast" ? "#973c30" : local === cloth ? colors2[(1 + (seed >>> 9)) % colors2.length] : local;
    const long = priest || adult && (cut === "east" || cut === "south");
    return { ...base, cut, calling, high, trim, sash, cloth, skirt: long ? cloth : base.skirt };
  };
}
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
var boot = ["#583928", 1 /* Leather */];
var sole = ["#30221e", 1 /* Leather */];
function measure(l) {
  const child = l.role === "child", woman = l.role === "woman";
  const strong = l.race.feats?.some((f) => f === "tusks" || f === "crab");
  const roll = Math.imul(l.seed ^ l.seed >>> 16, 73244475) >>> 0;
  const build2 = strong ? 2 : (roll >>> 20) % 4, age = child ? 0 : (roll >>> 25) % 7;
  const old = age === 6;
  const width = [0.83, 1, 1.2, 1.09][build2] * (woman ? 0.92 : child ? 0.94 : 1);
  const waist = [0.124, 0.143, 0.157, 0.186][build2] * (woman ? 0.9 : 1);
  const shoulder = 0.189 * width, hip = (woman ? 0.178 : 0.159) * [0.93, 1, 1.04, 1.12][build2];
  const lean = strong ? 0.064 : old ? 0.061 : 0.027;
  const stature = 0.88 + 0.24 * ((roll >>> 8) % 101) / 100;
  const neckWidth = strong ? 0.106 : woman || child ? 0.052 : 0.066;
  const bend = old || strong && l.race.h > 1.3;
  return { child, woman, old, width, waist, shoulder, hip, lean, build: build2, stature, neckWidth, bend };
}
function mix2(a, b, w) {
  return [[a, 1 - w], [b, w]];
}
function body(m, l, trunk, neck, root, skirt, cape) {
  const { width, waist, shoulder, hip, lean, woman, old, build: build2, neckWidth, bend } = measure(l);
  const n = m.fine ? 24 : 12, k = n / 6, half = n / 2;
  const skin = [l.skin, 6 /* Skin */], shirt = [l.cloth, 0 /* Linen */], pants = [l.legs, 0 /* Linen */];
  const cut = pattern(l);
  const trim = [l.trim, 5 /* Braid */], sash = [l.sash, 0 /* Linen */], metal = ["#9daab3", 2 /* Steel */];
  const belt = ["east", "south"].includes(l.cut) ? sash : boot;
  const apron = cut.artisan ? ["#855034", 1 /* Leather */] : ["#eedbb2", 0 /* Linen */];
  const coat = cut.guard ? metal : cut.vest ? sash : shirt;
  const frontWidth = l.cut === "east" ? 2 : 1;
  const arms = [], limbs = [];
  const sides2 = [-1, 1];
  for (const s of sides2) {
    const arm = m.joint(trunk, s * (shoulder + 0.025), 0.511);
    arms.push({ arm, elbow: m.joint(arm, 0, -0.29) });
    const thigh = m.joint(root, s * 0.098, 0.826), knee = m.joint(thigh, 0, -0.4);
    limbs.push({ hip: thigh, knee, foot: m.joint(knee, 0, -0.4) });
  }
  const belly = build2 === 3 ? 0.036 : 0;
  const rows = [
    [-0.064, hip, 0.113],
    [0.022, hip + 6e-3, 0.123],
    [0.098, waist + 0.013, 0.112 + belly],
    [0.15, waist, 0.106 + belly],
    [0.205, waist + 4e-3, 0.113 + belly, belly * 0.48],
    [0.302, 0.156 * width, 0.12 + belly * 0.64, belly * 0.43],
    [0.37, 0.145 * width, 0.129 + belly * 0.4],
    [0.419, 0.178 * width, woman ? 0.151 : 0.134],
    [0.474, 0.186 * width, 0.128],
    [0.531, shoulder, 0.118],
    [0.558, shoulder - 3e-3, 0.103],
    [0.588, 0.129 * width, 0.09, lean * 0.3],
    [0.621, neckWidth + 0.023, 0.079, lean * 0.46],
    [0.642, neckWidth + 7e-3, 0.067, lean * 0.54],
    [0.683, neckWidth, 0.061, lean * 0.8],
    [0.727, neckWidth * 0.93, 0.06, lean]
  ];
  const levels = m.fine ? rows.map((_, i) => i) : [0, 2, 3, 5, 6, 8, 10, 12, 13, 15];
  const front = (s, u) => (n + s * (k + u)) % n;
  const index = (j) => levels.indexOf(j);
  const torso = levels.map((j) => {
    const [y, rx, rz, z = 0] = rows[j];
    return circle(n).map(([dx, dz], i) => {
      const side = dx > 0 ? 1 : 0, edge = Math.abs(Math.abs(i - half) - n / 4);
      if (j > 6 && j < 10 && edge < k / 2) return -1;
      const delt = fade(0.38, 0.54, y) * fade(0.618, 0.55, y) * fade(0.58, 1, Math.abs(dx));
      const weight = y < 0.09 ? mix2(trunk, limbs[side].hip, fade(0.09, -0.09, y) * Math.abs(dx) * 0.8) : y > 0.61 ? mix2(trunk, neck, fade(0.612, 0.745, y)) : mix2(trunk, arms[side].arm, delt * 0.45);
      const neckLine = fade(0.58, 0.65, y);
      const ripple = 3e-3 * Math.cos(i * 12 * Math.PI / n + y * 10);
      const layers = j > 12 ? [] : [5e-3 + ripple];
      if (j >= 2 && j <= 12) {
        layers.push(cut.vest ? 9e-3 : 4e-3);
        if (cut.apron && dz > 0.78 && j <= 7) layers.push(6e-3);
        if (j <= 3) layers.push(0.014);
      }
      return m.dress(
        trunk,
        dx * rx,
        y - Number(old) * dx * dx * 0.012 * fade(0.33, 0.56, y) - neckLine * fade(0.68, 0.61, y) * 0.018 * Math.max(0, dz),
        z + dz * rz + (bend ? 0.042 : 0) * fade(0.3, 0.65, y) + (j >= 13 ? 4e-3 * Math.sin(5 * Math.acos(dz)) : 0),
        dx,
        dz,
        layers,
        j > 12 ? skin : shirt,
        i / n,
        (y + 0.07) / 0.83,
        j === 13 ? 0.61 : j === 4 ? 0.78 : 0.91 + 0.08 * dz + 8 * ripple,
        weight
      );
    });
  });
  for (let j = 1; j < levels.length; j++) {
    const window2 = levels[j] > 6 && levels[j] <= 10;
    const level = levels[j];
    m.panel(torso[j - 1], torso[j], (i) => {
      const a = Math.min(i + 0.5, n - i - 0.5);
      if (window2 && Math.abs(a - n / 4) < k / 2) return null;
      if (level > 12) return skin;
      if (level === 12) return trim;
      if (level <= 2) return pants;
      if (level === 3) return a < 1 && m.fine ? trim : belt;
      if (cut.apron && a <= k * 0.5 && level <= 7) return apron;
      if (cut.vest && a < frontWidth) return shirt;
      if (cut.rich && a < 2 || l.cut === "east" && a < 1) return trim;
      return coat;
    }, (j - 1) / levels.length, j / levels.length);
  }
  let hem = torso[index(2)];
  m.audit?.hems.push(hem);
  for (let j = 0; j < index(2); j++) m.audit?.legs.push(...torso[j]);
  const drop = cut.hem, long = !!l.skirt, skirtPaint = [l.skirt ?? l.cloth, 0 /* Linen */];
  const tiers = m.fine ? [0.05, 0, -drop * 0.26, -drop * 0.56, -drop + 0.042, -drop + 0.014, -drop] : [0, -drop * 0.55, -drop + 0.039, -drop];
  for (const [j, y] of tiers.entries()) {
    const t = (0.098 - y) / (0.098 + drop);
    const ring = circle(n).map(([dx, dz], i) => {
      const ripple = (4e-3 + 0.011 * t) * Math.cos(2 * Math.PI * i * (m.fine ? 8 : 4) / n + t * 0.72);
      const r = Math.max(0.206, hip + 0.028) + (long ? 0.078 : 0.024) * t + cut.flare * t;
      const d = (0.163 + Math.min(0.165, Math.max(0, -y) * 0.53) + belly * 0.58) * (1 + 0.44 * dx * dx);
      const layers = [0.018 + ripple];
      if (cut.apron && dz > 0.69) layers.push(9e-3);
      if (cut.bag && dx < -0.65 && dz > 0.22 && dz < 0.76 && y > -0.14) layers.push(0.048 * fade(-0.14, -0.045, y));
      return m.dress(trunk, dx * r, y, dz * d, dx, dz, layers, skirtPaint, i / n, t, 0.89 + 8 * ripple, mix2(trunk, skirt, t));
    });
    m.panel(ring, hem, (i) => {
      const a = (i + 0.5) * Math.PI * 2 / n;
      if (cut.bag && m.fine && i >= n - 5 && i < n - 3 && j < 3) return j === 1 ? ["#70412a", 1 /* Leather */] : boot;
      if (cut.apron && Math.cos(a) > 0.69) return j === tiers.length - 2 ? belt : apron;
      return j === tiers.length - (m.fine ? 2 : 1) ? trim : skirtPaint;
    }, 1 - t, 1 - j / tiers.length);
    m.audit?.hems.push(ring);
    hem = ring;
  }
  if (cut.cape && !l.high && !l.race.feats?.some((f) => ["wings", "tail", "tailThick"].includes(f))) {
    const count = k * 2;
    let prev = torso[index(12)].slice(half - k, half + k + 1).reverse();
    const length = 0.91 + cut.flare * 4;
    for (const t of m.fine ? [0.07, 0.145, 0.23, 0.42, 0.67, 0.95, 1] : [0.14, 0.36, 0.67, 1]) {
      const row = Array.from({ length: count + 1 }, (_, i) => {
        const u = 2 * i / count - 1;
        const wave = 0.019 * Math.sin(u * 10 + t * 2);
        return m.point(
          trunk,
          u * (0.108 + 0.116 * fade(0, 0.15, t) + 0.082 * t),
          0.602 - length * t - 0.02 * u * u,
          -0.146 - 0.075 * fade(0, 0.18, t) - 0.235 * t * t + 0.023 * u * u + wave,
          sash,
          i / count,
          1 - t,
          0.93 + wave * 8,
          mix2(trunk, cape, fade(0, 0.35, t))
        );
      });
      if (prev.length) m.panel(row, prev, (i) => i === count ? null : t === 1 ? trim : sash, 1 - t, 1, true);
      prev = row;
    }
  }
  const bridge = Array.from({ length: k - 1 }, (_, i) => {
    const t = (i + 1) / k;
    return m.point(
      trunk,
      0,
      -0.064 - 0.047 * Math.sin(Math.PI * t),
      0.113 * (2 * t - 1),
      pants,
      0.5,
      1,
      0.62,
      [[trunk, 0.44], [limbs[0].hip, 0.28], [limbs[1].hip, 0.28]]
    );
  });
  for (const [side, s] of sides2.entries()) {
    const { arm, elbow } = arms[side], { hip: thigh, knee, foot } = limbs[side];
    const edge = (u, v2) => torso[index(6) + v2][front(s, u)];
    let rim2 = [];
    for (let i = 0; i < k; i++) rim2.push(edge(0, i));
    for (let i = 0; i < k; i++) rim2.push(edge(i, k));
    for (let i = 0; i < k; i++) rim2.push(edge(k, k - i));
    for (let i = 0; i < k; i++) rim2.push(edge(k - i, 0));
    rim2 = rim2.slice(k / 2).concat(rim2.slice(0, k / 2));
    const bicep = 0.057 * width;
    const sleeve = [
      [0.461, bicep * 0.79, 0.074],
      [0.422, bicep * 0.93, 0.075],
      [0.377, bicep * 0.92, 0.071],
      [0.325, bicep * 0.9, 0.061],
      [0.26, 0.051, 0.056],
      [0.225, 0.049, 0.051],
      [0.188, 0.051, 0.053],
      [0.143, 0.052, 0.054],
      [0.077, 0.044, 0.046],
      [-6e-3, 0.032, 0.036],
      [-0.032, 0.029, 0.034],
      [-0.052, 0.024, 0.034],
      [-0.093, 0.025, 0.048],
      [-0.127, 0.023, 0.046],
      [-0.147, 0.017, 0.041]
    ];
    const armLevels = m.fine ? sleeve.map((_, i) => i) : [1, 2, 4, 5, 7, 10, 12, 14];
    for (const j of armLevels) {
      const [y, r, d] = sleeve[j];
      const x = shoulder + 0.044 + fade(0.48, 0.08, y) * 6e-3;
      const ring = circle(4 * k).map(([dx, dz], i) => {
        const h = y + (j < 3 ? dx > 0 ? (0.064 - j * 0.019) * dx : [0.103, 0.073, 0.04][j] * dx : 0);
        const w = y > 0.34 ? mix2(trunk, arm, 1 - 0.23 * fade(0.36, 0.56, h)) : mix2(arm, elbow, fade(0.317, 0.128, y));
        const layers = j > cut.sleeve ? [] : [6e-3 + cut.fullness * fade(0.32, -0.04, y) + 2e-3 * Math.sin(i * 2.35 + j)];
        if (j === cut.sleeve || cut.guard && j < 2) layers.push(7e-3 * (1 + Math.min(0, dx) * 0.95));
        return m.dress(
          trunk,
          s * (x + dx * r - (j === 0 ? 0.016 : j === 1 ? 5e-3 : 0) * Math.max(0, dx)),
          h,
          dz * d,
          s * dx,
          dz,
          layers,
          shirt,
          i / (4 * k),
          j / 15,
          j < 3 ? 0.86 + 0.14 * dx : 0.95,
          w
        );
      });
      const fabric = j > cut.sleeve + 1 ? skin : j > cut.sleeve ? coat : j === cut.sleeve ? trim : cut.guard && j < 3 ? metal : shirt;
      if (j === 0) {
        const shoulderLine = ring.map((id, i) => m.between(rim2[i], id, 0.53, 9e-3 * Math.max(0, circle(4 * k)[i][0])));
        m.panel(shoulderLine, rim2, () => fabric, 0, 0.03, s < 0);
        rim2 = shoulderLine;
      }
      m.panel(ring, rim2, () => fabric, j / 16, (j + 1) / 16, s < 0);
      rim2 = ring;
    }
    const tip = m.point(elbow, s * 0.017, -0.378, 0, skin, 0.5, 0.5);
    m.strip(Array(4 * k).fill(tip), rim2, s < 0);
    fingers(m, elbow, l, s);
    const top = Array.from({ length: half + 1 }, (_, i) => torso[0][(n + s * i) % n]).concat(bridge);
    rim2 = top.slice(k / 2).concat(top.slice(0, k / 2));
    const barefoot = l.role === "child" && l.seed % 3 === 0;
    const shoeTop = cut.guard ? 7 : 7 + (l.seed >>> 6) % 4;
    const leg = [
      [-0.137, 0.083, 0.101],
      [-0.212, 0.082, 0.095],
      [-0.312, 0.067, 0.078],
      [-0.365, 0.058, 0.068],
      [-0.4, 0.057, 0.064],
      [-0.446, 0.057, 0.062],
      [-0.504, 0.061, 0.067, -7e-3],
      [-0.574, 0.059, 0.061, -8e-3],
      [-0.606, 0.054, 0.056],
      [-0.718, 0.042, 0.049],
      [-0.775, 0.045, 0.054],
      [-0.797, 0.048, 0.083, 0.021],
      [-0.813, 0.054, 0.117, 0.05],
      [-0.836, 0.058, 0.131, 0.062],
      [-0.847, 0.06, 0.133, 0.062],
      [-0.87, 0.06, 0.133, 0.062]
    ];
    for (const j of m.fine ? leg.map((_, i) => i) : [0, 2, 4, 6, 8, 10, 12, 13, 15]) {
      const [y, r, d, z = 0] = leg[j];
      const w = y > -0.57 ? mix2(thigh, knee, fade(-0.303, -0.497, y)) : mix2(knee, foot, fade(-0.71, -0.798, y));
      const ring = circle(4 * k).map(([dx, dz], i) => {
        const shoe = j > 10, toe = shoe ? Math.max(0, dz) : 0;
        return m.dress(
          trunk,
          s * (0.098 + r * dx * (1 + toe * 0.3) - toe * 9e-3),
          y,
          z + dz * d,
          s * dx,
          dz,
          j >= shoeTop && !barefoot ? [j === shoeTop ? 0.012 : 4e-3] : [3e-3],
          j >= 14 ? sole : j >= 7 ? boot : pants,
          i / (4 * k),
          1 + j / -16,
          0.94,
          w
        );
      });
      m.audit?.legs.push(...ring);
      m.panel(ring, rim2, () => barefoot && j >= 9 ? skin : j >= 15 ? sole : j > shoeTop ? boot : j === shoeTop ? belt : pants, 1 - (j + 1) / 16, 1 - j / 16, s < 0);
      rim2 = ring;
    }
    const center = m.point(foot, 0, -0.07, 0.062, barefoot ? skin : sole, 0.5, 0.5);
    m.strip(Array(4 * k).fill(center), rim2, s < 0);
  }
  return { arms, limbs };
}
function fingers(m, bone2, l, s) {
  if (l.race.feats?.includes("crab")) {
    for (const sign2 of [-1, 1]) m.loft(bone2, l.skin, 6 /* Skin */, [
      [-0.472, 0, 0, 0.026 * sign2],
      [-0.421, 0.032, 0.031, 0.056 * sign2],
      [-0.36, 0.047, 0.048, 0.042 * sign2],
      [-0.311, 0.018, 0.024]
    ], 10);
    return;
  }
  if (m.fine) for (let j = 0; j < 4; j++) {
    const z = 0.032 - 0.021 * j, y = -0.35 - [0.073, 0.081, 0.075, 0.061][j];
    const bend = l.role === "guard" && s > 0 || l.calling === "фонарщик" && s < 0 ? 0.026 : 6e-3;
    m.loft(bone2, l.skin, 6 /* Skin */, [
      [y + bend * 0.55, 0, 0, z * 1.14, -s * bend],
      [y + 8e-3 + bend * 0.42, 9e-3, 9e-3, z * 1.13, -s * bend * 0.71],
      [-0.382, 0.01, 98e-4, z * 1.07, s * 0.014],
      [-0.347, 0.011, 0.0105, z, s * 0.018]
    ], 7);
  }
  m.loft(bone2, l.skin, 6 /* Skin */, [
    [-0.374, 0, 0, 0.052, -s * 0.015],
    [-0.36, 0.011, 0.012, 0.055, -s * 0.012],
    [-0.326, 0.016, 0.018, 0.043, -s * 5e-3],
    [-0.3, 0.01, 0.014, 0.026, s * 0.01]
  ], 8);
}
import * as T8 from "three";
init_define_import_meta_env();
var bell = (v2) => Math.exp(-v2 * v2);
function sculpt(m, head, l) {
  const { race, skin, seed } = l, f = race.feats ?? [];
  const { woman, child, old } = measure(l);
  const tusks = f.includes("tusks"), elf = f.includes("earsLong");
  let state = seed ^ 1103515245;
  const vary = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296 - 0.5) * 2;
  const w = (elf ? 0.078 : woman ? 0.083 : tusks ? 0.1 : 0.09) + vary() * 6e-3;
  const height = (child ? 0.114 : 0.121) + vary() * 5e-3;
  const jaw = (tusks ? 1.05 : woman || elf ? 0.715 : 0.902) + vary() * 0.065;
  const chin = 7e-3 + vary() * 4e-3, cheek = 9e-3 + vary() * 3e-3;
  const bridge = tusks ? 0.021 : 0.012 + vary() * 3e-3, nose = (tusks ? 0.012 : f.includes("earsBig") ? 0.051 : child ? 0.017 : woman ? 0.024 : 0.03) + vary() * 5e-3;
  const tip = -0.029 + vary() * 5e-3, mouth = (tusks ? 0.04 : 0.03) + vary() * 5e-3;
  const smile = vary() * 3e-3 + (child ? 3e-3 : 15e-4);
  const spacing = (f.includes("snout") || f.includes("beak") ? 0.041 : 0.033) + vary() * 2e-3, opening = (child ? 6e-3 : 5e-3) + vary() * 9e-4;
  const tilt = (elf ? 3e-3 : 7e-4) + vary() * 12e-4, brow = 0.022 + vary() * 3e-3;
  const depth = 0.103 + vary() * 4e-3, lips = (woman ? 56e-4 : 43e-4) + vary() * 14e-4;
  const hair = old && !race.bald ? "#ab9e8e" : l.hair;
  const eye = m.joint(head, 0, 0, 0);
  const flesh = [skin, 6 /* Skin */];
  const profile = [
    [-1, 0.19, 0.3, 0.052],
    [-0.96, 0.4, 0.48, 0.04],
    [-0.89, 0.7 * jaw, 0.69, 0.023],
    [-0.76, 0.93 * jaw, 0.83, 9e-3],
    [-0.62, jaw, 0.92, 3e-3],
    [-0.52, 0.63 * jaw + 0.354, 0.953, 2e-3],
    [-0.43, 0.47 * jaw + 0.505, 0.97, 2e-3],
    [-0.34, 0.25 * jaw + 0.738, 0.994, 0],
    [-0.285, 0.961, 1, 0],
    [-0.235, 0.977, 1, 0],
    [-0.17, 0.992, 1, 0],
    [-0.09, 1, 1, 0],
    [0, 0.996, 1, 0],
    [0.075, 0.99, 1, 0],
    [0.16, 0.986, 1.016, 0],
    [0.25, 0.99, 1.023, -2e-3],
    [0.4, 1, 1.02, -6e-3],
    [0.56, 0.964, 0.978, -9e-3],
    [0.72, 0.87, 0.86, -0.011],
    [0.85, 0.682, 0.675, -0.013],
    [0.96, 0.407, 0.4, -0.014],
    [1.012, 0, 0, -0.015]
  ];
  function sculptZ(x, y) {
    const u = Math.abs(x);
    const socket = bell((u - spacing) / 0.022);
    const ridge = bell(x / bridge);
    return cheek * bell((u - 0.048) / 0.029) * bell((y + 0.021) / 0.019) + socket * ((woman ? 6e-3 : 9e-3) * bell((y - 0.021) / 0.012) - 8e-3 * bell(y / 0.013)) + nose * (0.82 * ridge * bell((y - tip) / 0.014) + 0.48 * bell(x / (bridge * 0.76)) * bell((y + 7e-3) / 0.027)) + 8e-3 * bell((u - 0.012) / 6e-3) * bell((y - tip + 5e-3) / 6e-3) + 6e-3 * bell(x / 0.027) * bell((y + 0.057) / 0.016) + chin * bell(x / 0.028) * bell((y + 0.101) / 0.018) + (tusks ? 0.022 : 0) * bell((y + 0.068) / 0.044);
  }
  const front = (x, y) => {
    const h = y / height;
    let j = 0;
    while (j < profile.length - 2 && profile[j + 1][0] < h) j++;
    const a = profile[j], b = profile[j + 1], t = (h - a[0]) / (b[0] - a[0]);
    const lerp = (i) => a[i] + t * (b[i] - a[i]);
    return lerp(3) + lerp(2) * depth * Math.sqrt(Math.max(0, 1 - (x / (w * lerp(1))) ** 2)) + sculptZ(x, y);
  };
  let prev = [];
  const n = m.fine ? 44 : 12;
  for (const j of m.fine ? profile.map((_, i) => i) : [0, 3, 6, 9, 12, 15, 17, 19, 21]) {
    const [h, r, d, z] = profile[j], y = h * height;
    const row = r === 0 ? Array(n).fill(m.point(head, 0, y, z, flesh, 0.5, 1)) : Array.from({ length: n }, (_, i) => {
      const theta = Math.PI * (2 * i / n - 1), a = theta - 0.54 * Math.sin(theta);
      const x = w * r * Math.sin(a), c = Math.cos(a);
      const dz = c > 0 ? sculptZ(x, y) * fade(0, 0.45, c) : 0;
      const shade2 = old && c > 0.48 && [5, 11, 15, 17].includes(j) ? 0.89 : 1;
      return m.point(head, x, y, z + depth * d * c + dz, [skin, 4 /* Face */], 0.5 + a / (2 * Math.PI), 0.5 + h * 0.48, shade2);
    });
    if (prev.length) m.strip(prev, row);
    else m.strip(Array(n).fill(m.point(head, 0, y - 2e-3, z, flesh, 0.5, 0)), row);
    prev = row;
  }
  function line(bone2, paint3, x0, rx, curve, thick, offset, count = 10) {
    const strip = (v2) => Array.from({ length: count + 1 }, (_, i) => {
      const t = 2 * i / count - 1, x = x0 + rx * t, y = curve(t) + v2 * thick(t);
      return m.point(bone2, x, y, front(x, y) + offset, paint3, i / count, (v2 + 1) * 0.5);
    });
    m.strip(strip(-1), strip(1), false, (i) => i === count);
  }
  for (const s of [-1, 1]) {
    const x = s * spacing, arc = (t) => Math.max(0.035, 1 - t * t);
    const gaze = (t) => s * t * tilt + 6e-4 * arc(t);
    if (m.fine) {
      line(eye, ["#ffffff", 8 /* Iris */], x, elf ? 0.017 : 0.015, gaze, (t) => opening * arc(t), 2e-3);
      for (const v2 of [-1, 1]) line(
        eye,
        [v2 > 0 ? "#52332b" : skin, 7 /* Plain */],
        x,
        elf ? 0.0175 : 0.0155,
        (t) => gaze(t) + v2 * (opening + 8e-4) * arc(t),
        (t) => 35e-5 + 11e-4 * arc(t),
        28e-4
      );
      line(
        head,
        [race.bald ? "#57392b" : hair, 7 /* Plain */],
        x,
        0.021,
        (t) => brow + 4e-3 * arc(t) - 2e-3 * s * t,
        (t) => 2e-4 + (woman ? 2e-3 : 3e-3) * Math.sqrt(arc(t)),
        17e-4
      );
      if (old) for (const y of [0.037, 0.046, -0.014]) line(head, [skin, 4 /* Face */], x, 0.018, (t) => y + 2e-3 * arc(t), () => 55e-5, 1e-3, 6);
    } else line(eye, ["#392a27", 7 /* Plain */], x, 0.014, gaze, (t) => 5e-3 * arc(t), 4e-3, 4);
    if (elf || f.includes("earsBig") || tusks) {
      const size = f.includes("earsBig") ? 0.105 : elf ? 0.062 : 0.077;
      m.loft(head, skin, 6 /* Skin */, [
        [-0.038, 0.011, 0.014, 0, s * w],
        [3e-3, 0.024, 0.021, -6e-3, s * (w + 0.014)],
        [0.034, 0.019, 0.016, -0.024, s * (w + size * 0.6)],
        [elf ? 0.082 : 0.056, 0, 0, elf ? -0.106 : -0.06, s * (w + size)]
      ], 9);
    } else if (f.includes("earsCat")) m.loft(head, hair, 3 /* Hair */, [[0.048, 0.033, 0.036, 0, s * 0.064], [0.16, 0, 0, 0, s * 0.097]], 9);
    else m.oval(head, skin, 6 /* Skin */, s * w, -0.012, -5e-3, 0.014, 0.032, 0.016, 8);
    if (tusks) m.loft(head, "#f4e3ba", 7 /* Plain */, [[-0.079, 0, 0, 0.108, s * 0.023], [-0.067, 0.01, 0.014, 0.122, s * 0.026], [-0.055, 8e-3, 0.01, 0.135, s * 0.028], [-0.039, 5e-3, 6e-3, 0.142, s * 0.027], [-0.028, 0, 0, 0.144, s * 0.023]], 10);
    if (f.includes("horns") || f.includes("hornsBig")) m.loft(head, "#ceb894", 1 /* Leather */, [
      [0.064, 0.036, 0.04, 0, 0.061 * s],
      [0.133, 0.027, 0.028, -0.02, 0.108 * s],
      [0.183, 0.019, 0.02, -0.05, 0.118 * s],
      [f.includes("hornsBig") ? 0.263 : 0.218, 0, 0, -0.08, 0.088 * s]
    ], 9);
  }
  if (f.includes("snout")) {
    m.loft(head, skin, 6 /* Skin */, [
      [-0.096, 0, 0, 0.11],
      [-0.08, 0.04, 0.055, 0.12],
      [-0.055, 0.052, 0.076, 0.124],
      [-0.032, 0.048, 0.082, 0.127],
      [-0.018, 0.027, 0.059, 0.111],
      [-9e-3, 0, 0, 0.09]
    ], 14);
    m.loft(head, "#40352d", 7 /* Plain */, [[-0.063, 0.043, 0.071, 0.124], [-0.059, 0.047, 0.074, 0.124]], 14);
    if (m.fine) for (const s of [-1, 1]) m.oval(head, "#40352d", 7 /* Plain */, s * 0.017, -0.029, 0.199, 6e-3, 3e-3, 3e-3, 6);
  } else if (f.includes("beak")) {
    m.loft(head, "#dfa449", 7 /* Plain */, [
      [-0.082, 0, 0, 0.206],
      [-0.053, 0.028, 0.05, 0.158],
      [-0.032, 0.05, 0.076, 0.14],
      [-0.018, 0.037, 0.061, 0.118],
      [-6e-3, 0.013, 0.031, 0.101],
      [4e-3, 0, 0, 0.082]
    ], 14);
  } else if (f.includes("earsCat") && !tusks) {
    for (const s of [-1, 1]) m.oval(head, skin, 6 /* Skin */, s * 0.016, -0.052, 0.106, 0.022, 0.019, 0.027, 9);
    m.loft(head, "#503633", 7 /* Plain */, [[-0.051, 0, 0, 0.135], [-0.038, 0.015, 8e-3, 0.127], [-0.034, 9e-3, 6e-3, 0.124]], 9);
  } else if (m.fine) {
    const mouthY = (t) => -0.056 + smile * t * t - 1e-3 * bell(t * 6);
    line(head, [tusks ? "#594339" : "#ae6558", 7 /* Plain */], 0, mouth, mouthY, (t) => lips * (1.12 - t * t), 22e-4);
    line(head, ["#643732", 7 /* Plain */], 0, mouth, mouthY, (t) => 3e-4 + 7e-4 * (1 - t * t), 28e-4);
    for (const s of [-1, 1]) line(head, ["#724636", 7 /* Plain */], 0.01 * s, 33e-4, () => tip - 8e-3, (t) => 14e-4 * (1.1 - t * t), 14e-4, 5);
  }
  headdress(m, head, l, hair, w, height);
  return eye;
}
var styles = [
  [0.05, 6e-3, 0, 0.012, 0],
  [0.079, 0.012, 1, 0.026, 0],
  [0.089, 0.018, -1, 0.048, 0],
  [0.106, 0.023, 0, 0.057, 0],
  [0.13, 0.016, 1, 0.081, 0],
  [0.085, 9e-3, -1, 0.02, 1],
  [0.121, 0.011, 0, 0.093, 2],
  [0.098, 0.013, 1, 0.055, 3],
  [0.071, 0.027, -1, 0.035, 0],
  [0.144, 0.022, 0, 0.118, 0],
  [0.065, 0.017, 1, 0.014, 1],
  [0.119, 0.018, -1, 0.079, 3],
  [0.139, 0.01, 1, 0.11, 2],
  [0.093, 0.025, 0, 0.049, 1],
  [0.151, 0.021, -1, 0.12, 3],
  [0.11, 0.012, 1, 0.087, 1]
];
function headdress(m, head, l, hair, w, h) {
  const { seed, role, race } = l, f = race.feats ?? [];
  const hat = f.some((v2) => ["horns", "hornsBig", "leaves", "earsCat", "beak", "snout"].includes(v2)) ? "" : pattern(l).hat;
  const k = Math.imul(seed ^ 3161, 73244475) >>> 16;
  const [length, bulk, part2, temple, knot] = styles[(k + (role === "woman" ? 6 : 0)) % styles.length];
  if (!race.bald && !f.includes("beak") && hat !== "hood") {
    const volume = hat ? 7e-3 : bulk + 5e-3;
    const n = m.fine ? 40 : 10, rows = m.fine ? 9 : 4;
    let prev = [];
    for (let j = 0; j <= rows; j++) {
      const v2 = j / rows;
      const ring = j === rows ? Array(n).fill(m.point(head, 0, h + volume, -0.012, [hair, 3 /* Hair */], 0.5, 1)) : Array.from({ length: n }, (_, i) => {
        const a = Math.PI * (2 * i / n - 1), c = Math.cos(a), s = Math.sin(a);
        const line = c > 0 ? -temple + (0.067 + temple) * fade(0.12, 0.81, c) + 0.012 * part2 * s - 4e-3 * Math.cos(a * 4) : -temple + (length - temple) * c;
        const y = line + (h + volume - line) * Math.sin(v2 * Math.PI / 2) + 4e-3 * Math.sin(6 * a + part2 * v2 * 3) * fade(0.3, -0.05, v2);
        const r = Math.sqrt(1 - (Math.max(0, y) / (h + volume)) ** 2) * (1 - 0.16 * fade(0.02, -0.115, y)) * (1 - 0.092 * fade(0.24, 0, v2));
        const wave = volume * (0.87 + 0.11 * Math.cos(9 * a + part2 * v2 * 3));
        return m.point(
          head,
          (w + wave + 0.01) * r * s + 8e-3 * part2 * v2 * (1 - v2),
          y,
          -0.012 + (0.126 + wave) * c * r,
          [hair, 3 /* Hair */],
          i / n,
          v2,
          0.74 + 0.25 * v2
        );
      });
      if (j) m.strip(prev, ring);
      prev = ring;
    }
    if (m.fine && !hat) for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = s * (w + volume * 0.54 - 0.013 * j), z = 0.023 + j * 0.026;
        m.loft(head, hair, 3 /* Hair */, [
          [-temple * 0.63 + 0.035 * j, 0, 0, z, x],
          [0.021 + j * 0.017, 0.011, 0.019, z, x],
          [0.063 + j * 0.012, 0.014, 0.021, z - 5e-3, x * 0.85],
          [0.089 + j * 5e-3, 0.021, 0.022, z - 0.018, x * 0.54],
          [h + volume * 0.88, 0, 0, z * 0.43, part2 * 0.017]
        ], 7);
      }
    }
    if (!hat && knot === 1) m.oval(head, hair, 3 /* Hair */, 0, 0.091, -0.099, 0.059, 0.059, 0.065, 12);
    if (!hat && knot >= 2) for (const s of knot === 2 ? [-1, 1] : [0]) {
      const x = s * 0.078;
      m.loft(head, hair, 3 /* Hair */, [
        [-0.279, 0, 0, -0.16, x],
        [-0.231, 0.02, 0.021, -0.161, x],
        [-0.134, 0.032, 0.031, -0.127, x],
        [-0.051, 0.042, 0.047, -0.095, x],
        [0.05, 0.034, 0.046, -0.067, x]
      ], 10, 3e-3);
    }
    const big = f.includes("beardBig");
    if (role !== "child" && role !== "woman" && !f.includes("tusks") && !f.includes("earsCat") && (big || f.includes("beard") || !f.includes("earsLong") && k % 3 === 0)) {
      const style = (k >>> 4) % 8;
      const len = [0.022, 0.052, 0.082, 0.122, 0.069, 0.094, 0.048, 0.155][style] + (big ? 0.108 : 0);
      const count = m.fine ? 11 : 5;
      for (let i = 0; i < count; i++) {
        const u = (i / (count - 1) - 0.5) * 2, t = Math.abs(u), a = u * (style === 4 ? 0.65 : 1.28);
        const x = Math.sin(a) * w, z = 0.106 * Math.cos(a);
        const r = m.fine ? 0.016 : 0.027;
        const split = style === 3 || style === 6;
        const y = -h - len * (1 - (split ? 0.56 * bell(u * 4) : 0.73 * t * t)) + 8e-3 * Math.cos(17 * u);
        m.loft(head, hair, 3 /* Hair */, [
          [y, 0, 0, z + 8e-3 + len * 0.31, x * (split ? 0.91 : 0.58)],
          [y + 0.017, r * 0.8, r, z + 9e-3 + len * 0.27, x * 0.8],
          [-0.096, r * 1.22, r * 1.4, z - 7e-3, x * 0.92],
          [-0.081 + 0.046 * t ** 3, r * 0.87, r * 0.84, z - 0.014, x * 0.94],
          [-0.065 + 0.055 * t ** 3, 0, 0, z - 0.028, x * 0.83]
        ], 6);
      }
      for (const s of [-1, 1]) m.loft(head, hair, 3 /* Hair */, [
        [-0.073, 0, 0, 0.104, 0.037 * s],
        [-0.056, 0.02, 0.012, 0.112, 0.024 * s],
        [-0.049, 0.016, 9e-3, 0.112, 0.015 * s],
        [-0.044, 0, 0, 0.105, 3e-3 * s]
      ], 8);
    }
  }
  if (hat) {
    const n = m.fine ? 32 : 12;
    const hood = hat === "hood", helm = hat === "helm", cone = hat === "cone", brim = hat === "brim";
    const fabric = helm ? ["#a6b0bd", 2 /* Steel */] : cone ? ["#cca36b", 0 /* Linen */] : [hat === "wrap" ? "#f0d7b2" : l.cloth, 0 /* Linen */];
    const edge = [l.trim, 5 /* Braid */];
    const r = brim ? 0.196 : cone ? 0.253 : helm ? 0.132 : hood ? 0.137 : 0.145;
    const rows = hood ? [[0.07, 1], [0.085, 1.015], [0.107, 0.99], [0.136, 0.92], [0.168, 0.73], [0.187, 0.5], [0.194, 0.24], [0.197, 0]] : cone ? [[0.045, 0.53], [0.065, 1], [0.073, 1], [0.114, 0.73], [0.22, 0]] : brim ? [[0.047, 0.62], [0.059, 1], [0.068, 1], [0.074, 0.68], [0.108, 0.667], [0.16, 0.592], [0.173, 0.48], [0.18, 0]] : [[0.047, 0.97], [0.069, 1], [0.093, helm ? 0.98 : 1.04], [0.124, 0.94], [0.152, 0.76], [0.171, 0.49], [0.18, 0]];
    let prev = [];
    if (!hood) rows.unshift([0.042, 0.081 / r]);
    for (let j = 0; j < rows.length; j++) {
      if (!m.fine && j > 2 && j % 2 && j < rows.length - 1) continue;
      const [y, scale] = rows[j];
      const row = !scale ? Array(n).fill(m.point(head, 0, y, hood ? -0.068 : 0, fabric, 0.5, 1)) : Array.from({ length: n }, (_, i) => {
        const a = Math.PI * 2 * i / n, c = Math.cos(a), u = Math.sin(a);
        const back = hood ? fade(0.83, 0.23, c) : 0;
        const tuck = back * (1 - j / (rows.length - 1));
        return m.point(
          head,
          u * (r * scale + 0.019 * tuck) + (hat === "cap" ? 0.028 * j / rows.length : 0),
          y - 0.212 * tuck,
          c * (r + 0.026) * scale - 0.047 * back - 0.011,
          [l.cloth, 0 /* Linen */],
          i / n,
          j / rows.length
        );
      });
      if (prev.length) m.panel(prev, row, () => j === (hood ? 1 : brim || cone ? 3 : 2) ? edge : fabric, (j - 1) / rows.length, j / rows.length);
      prev = row;
    }
  }
  if (f.includes("leaves")) for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.sin(a), z = Math.cos(a);
    m.loft(head, i % 2 ? "#527337" : "#78974c", 0 /* Linen */, [
      [0.024, 0, 0, z * 0.075, x * 0.076],
      [0.11, 0.048, 0.043, z * 0.068, x * 0.066],
      [0.17 + 0.045 * (i % 2), 0, 0, z * 0.123, x * 0.127]
    ], 8);
  }
}
init_define_import_meta_env();
import * as T6 from "three";
import binUrl from "../assets/folk/folk.bin?url";
import skinUrl from "../assets/folk/skin.webp";
import hairUrl from "../assets/folk/hair.webp";
import eyesUrl from "../assets/folk/eyes.webp";
init_define_import_meta_env();
import * as T5 from "three";
import meta from "../assets/folk/folk.json";
init_define_import_meta_env();
import * as T4 from "three";
var HULL_COLS = 24;
var G = 9.8;
var SKIN = 0.012;
var v = new T4.Vector3();
var mt = new T4.Matrix4();
var ma = new T4.Matrix4();
var mb = new T4.Matrix4();
var Cloth = class {
  constructor(s, hull) {
    this.s = s;
    this.hull = hull;
    const { cols, rows, closed, rest } = s, L2 = [], K2 = [];
    this.P = Float32Array.from(rest);
    this.Q = Float32Array.from(rest);
    const id = (r, c) => r * cols + c % cols, add = (a, b, k) => {
      L2.push(a, b);
      K2.push(k);
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const right = closed || c + 1 < cols;
      if (r) {
        add(id(r - 1, c), id(r, c), 1);
        if (right) r + c & 1 ? add(id(r - 1, c), id(r, c + 1), 0.5) : add(id(r - 1, c + 1), id(r, c), 0.5);
      }
      if (r && right) add(id(r, c), id(r, c + 1), 0.9);
      if (r > 1) add(id(r - 2, c), id(r, c), 0.08);
    }
    this.links = Uint16Array.from(L2);
    this.soft = Float32Array.from(K2);
    this.len = new Float32Array(K2.length);
    for (let i = 0; i < K2.length; i++) {
      const a = L2[i * 2] * 3, b = L2[i * 2 + 1] * 3;
      this.len[i] = Math.hypot(rest[a] - rest[b], rest[a + 1] - rest[b + 1], rest[a + 2] - rest[b + 2]);
    }
    this.fc = closed ? cols * 2 : cols * 2 - 1;
    this.fr = rows * 2 - 1;
    this.fine = new Float32Array(this.fc * this.fr * 3);
    this.nor = new Float32Array(this.fc * this.fr * 3);
  }
  P;
  Q;
  links;
  len;
  soft;
  caps = [];
  was = [];
  trunk = new T4.Matrix4();
  wasTrunk = new T4.Matrix4();
  last = -1;
  left = 0;
  at = [0, 0, 0];
  yaw = 0;
  fine;
  nor;
  fc;
  fr;
  calm = 0;
  dt = 1 / 60;
  set far(on) {
    this.dt = on ? 1 / 30 : 1 / 60;
  }
  body(b) {
    const g = this.hull, out = [];
    b.trunk.updateMatrix();
    this.trunk.copy(b.trunk.matrix);
    const p = (m, q) => {
      q ? v.copy(q) : v.set(0, 0, 0);
      v.applyMatrix4(m);
      return [v.x, v.y, v.z];
    };
    for (const S of ["L", "R"]) {
      const h = b["hip" + S], k = b["knee" + S], f = b["foot" + S];
      h.updateMatrix();
      k.updateMatrix();
      f.updateMatrix();
      ma.multiplyMatrices(h.matrix, k.matrix);
      mb.multiplyMatrices(ma, f.matrix);
      const hip = p(h.matrix), knee = p(ma), foot = p(mb), calf = [knee[0] * 0.68 + foot[0] * 0.32, knee[1] * 0.68 + foot[1] * 0.32, knee[2] * 0.68 + foot[2] * 0.32];
      out.push({ a: hip, b: knee, ra: g.leg[0], rb: g.leg[1] }, { a: knee, b: calf, ra: g.leg[1], rb: g.leg[2] }, { a: calf, b: foot, ra: g.leg[2], rb: g.leg[3] });
    }
    if (this.s.arms) for (const S of ["L", "R"]) {
      const a = b["arm" + S], e = b["fore" + S];
      a.updateMatrix();
      e.updateMatrix();
      mt.multiplyMatrices(this.trunk, a.matrix);
      ma.multiplyMatrices(mt, e.matrix);
      const elbow = p(ma), hand = p(ma, v.set(0, -0.2, 0).clone());
      out.push({ a: p(mt), b: elbow, ra: g.arm, rb: g.arm * 0.85 }, { a: elbow, b: hand, ra: g.arm * 0.85, rb: g.arm * 0.7 });
    }
    this.caps = out;
  }
  hit(caps, M2, seat, floor) {
    const { P, hull: g } = this, { cols } = this.s, e = M2.elements, C2 = new Float64Array(caps.length * 9);
    caps.forEach((c, i) => {
      const x = c.b[0] - c.a[0], y = c.b[1] - c.a[1], z = c.b[2] - c.a[2];
      C2.set([...c.a, x, y, z, 1 / (x * x + y * y + z * z), c.ra + SKIN, c.rb - c.ra], i * 9);
    });
    for (let i = cols * 3; i < P.length; i += 3) {
      let x = P[i], y = P[i + 1], z = P[i + 2];
      for (let j = 0; j < C2.length; j += 9) {
        const px = x - C2[j], py = y - C2[j + 1], pz = z - C2[j + 2], dx = C2[j + 3], dy = C2[j + 4], dz = C2[j + 5];
        let k = (px * dx + py * dy + pz * dz) * C2[j + 6];
        k = k < 0 ? 0 : k > 1 ? 1 : k;
        const r = C2[j + 7] + C2[j + 8] * k, ox = px - dx * k, oy = py - dy * k, oz = pz - dz * k, d = ox * ox + oy * oy + oz * oz;
        if (d < r * r && d > 1e-9) {
          const q = r / Math.sqrt(d) - 1;
          x += ox * q;
          y += oy * q;
          z += oz * q;
        }
      }
      const tx = x - e[12], ty = y - e[13], tz = z - e[14], lx = tx * e[0] + ty * e[1] + tz * e[2], ly = tx * e[4] + ty * e[5] + tz * e[6], lz = tx * e[8] + ty * e[9] + tz * e[10];
      const h = (ly - g.y0) / g.dy;
      if (h > 0 && h < g.levels - 1) {
        const a = (Math.atan2(lx, lz) + Math.PI) / (2 * Math.PI) * HULL_COLS - 0.5 + HULL_COLS, j = Math.floor(a), ka = a - j, q = Math.floor(h), kh = h - q, R = g.ring, j0 = j % HULL_COLS, j1 = (j + 1) % HULL_COLS;
        const r = (R[q * HULL_COLS + j0] * (1 - ka) + R[q * HULL_COLS + j1] * ka) * (1 - kh) + (R[(q + 1) * HULL_COLS + j0] * (1 - ka) + R[(q + 1) * HULL_COLS + j1] * ka) * kh + SKIN * 0.8, d = Math.hypot(lx, lz);
        if (d < r && d > 1e-5) {
          const s = r / d - 1, ax = lx * s, az = lz * s;
          x += ax * e[0] + az * e[8];
          y += ax * e[1] + az * e[9];
          z += ax * e[2] + az * e[10];
        }
      }
      if (seat && Math.abs(x) < seat.x && z > seat.z0 && z < seat.z1 && y < seat.y + 0.01 && y > seat.y - 0.12) {
        const up = seat.y + 0.01 - y, front = seat.z1 - z, back = z - seat.z0;
        if (up < front && up < back) y += up;
        else if (front < back) z += front;
        else z -= back;
      }
      if (y < floor) y = floor;
      P[i] = x;
      P[i + 1] = y;
      P[i + 2] = z;
    }
  }
  step(caps, M2, seat, floor, ease, wind) {
    const { P, Q, links, len, soft: soft2 } = this, { cols, hold, rest } = this.s, e = M2.elements, h2 = this.dt * this.dt;
    for (let i = 0; i < P.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        const o = i + c, now = P[o], d = Math.max(-0.05, Math.min(0.05, (now - Q[o]) * 0.93));
        Q[o] = now;
        P[o] = now + d;
      }
      P[i + 1] -= G * h2;
      P[i + 2] += wind * h2 * (1 - hold[i / 3 / cols | 0]);
    }
    const pin = (n) => {
      for (let r = 0; r < this.s.rows; r++) {
        const w = Math.max(hold[r], n ? 0 : ease);
        if (!w) continue;
        for (let c = 0; c < cols; c++) {
          const o = (r * cols + c) * 3, x = rest[o], y = rest[o + 1] - this.pivot, z = rest[o + 2];
          P[o] += (e[0] * x + e[4] * y + e[8] * z + e[12] - P[o]) * w;
          P[o + 1] += (e[1] * x + e[5] * y + e[9] * z + e[13] - P[o + 1]) * w;
          P[o + 2] += (e[2] * x + e[6] * y + e[10] * z + e[14] - P[o + 2]) * w;
        }
      }
    };
    pin(0);
    for (let n = 0; n < 3; n++) {
      for (let i = 0; i < len.length; i++) {
        const a = links[i * 2] * 3, b = links[i * 2 + 1] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        const k = (d > len[i] ? soft2[i] : soft2[i] * 0.25) * (d - len[i]) / d, fa = a < cols * 3 ? 0 : 0.5, fb = b < cols * 3 ? 0 : 0.5, s = fa + fb;
        if (!s) continue;
        P[a] += x * k * fa / s;
        P[a + 1] += y * k * fa / s;
        P[a + 2] += z * k * fa / s;
        P[b] -= x * k * fb / s;
        P[b + 1] -= y * k * fb / s;
        P[b + 2] -= z * k * fb / s;
      }
      pin(1);
      if (n) this.hit(caps, M2, seat, floor);
    }
  }
  get first() {
    return this.s.first;
  }
  get count() {
    return this.s.node.length;
  }
  pivot = 0;
  update(b, mesh, t, seat, floor) {
    const first = this.last < 0, dt = t - this.last;
    if (!first && dt >= 0 && dt < 1e-4) return false;
    this.body(b);
    const flat = (q) => q.flatMap((c) => [...c.a, ...c.b]), now = flat(this.caps);
    if (first) {
      const y = this.pivot, L2 = (S) => (S === "L" ? 1 : -1) * Math.abs(b["hip" + S].position.x);
      this.wasTrunk.makeTranslation(0, y, 0);
      this.was = [];
      this.caps.forEach((c, i) => {
        if (i > 5) {
          this.was.push(...c.a, ...c.b);
          return;
        }
        const S = i < 3 ? "L" : "R", q = i % 3, th = b["knee" + S].position.length(), sh = b["foot" + S].position.length(), at = [y, y - th, y - th - sh * 0.32, y - th - sh], x = L2(S);
        this.was.push(x, at[q], 0, x, at[q + 1], 0);
      });
    } else {
      const ry = mesh.rotation.y, c = Math.cos(ry), s = Math.sin(ry), k = 0.4 / mesh.scale.y, dx = mesh.position.x - this.at[0], dy = mesh.position.y - this.at[1], dz = mesh.position.z - this.at[2];
      let lx = (dx * c - dz * s) * k, lz = (dx * s + dz * c) * k;
      const l = Math.hypot(lx, lz), cap = l > 0.5 ? 0 : Math.min(1, 0.03 / (l || 1));
      lx *= cap;
      lz *= cap;
      const ly = Math.max(-0.02, Math.min(0.02, dy * k)) * (cap ? 1 : 0), turn = Math.atan2(Math.sin(ry - this.yaw), Math.cos(ry - this.yaw)), w = Math.max(-0.12, Math.min(0.12, turn * 0.4)), ct = Math.cos(-w), st = Math.sin(-w);
      for (const A of [this.P, this.Q]) for (let i = this.s.cols * 3; i < A.length; i += 3) {
        const x = A[i] - lx, z = A[i + 2] - lz;
        A[i] = x * ct + z * st;
        A[i + 1] -= ly;
        A[i + 2] = z * ct - x * st;
      }
    }
    const STEP = this.dt, drift = Math.hypot(mesh.position.x - this.at[0], mesh.position.z - this.at[2]) + Math.abs(mesh.rotation.y - this.yaw);
    this.at = [mesh.position.x, mesh.position.y, mesh.position.z];
    this.yaw = mesh.rotation.y;
    this.last = t;
    let far = 0;
    for (let i = 0; i < now.length; i++) far = Math.max(far, Math.abs(now[i] - this.was[i]));
    if (first || far > 6e-3 || drift > 2e-3) this.calm = 0;
    else this.calm += dt;
    if (this.calm > 0.9) return false;
    this.left = Math.min(3 * STEP, this.left + (first || dt < 0 || dt > 0.5 ? STEP : dt));
    const due = Math.floor(this.left / STEP + 1e-3), n = Math.min(60, Math.max(due, Math.ceil(far / 0.035), first ? 40 : 0));
    this.left = Math.max(0, this.left - due * STEP);
    if (!n) return false;
    const lift = Math.min(1, Math.max(...[0, 3].map((i) => {
      const c = this.caps[i], d = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]);
      return 1 + (c.b[1] - c.a[1]) / d;
    })) * 1.4), wind = Math.sin(t * 1.3 + this.at[0]) * 0.5 + Math.sin(t * 2.9 + this.at[2]) * 0.3;
    for (let q = 1; q <= n; q++) {
      const k = Math.min(1, q / Math.max(1, n - (first ? 16 : 0))), caps = this.caps.map((c, i) => {
        const o = i * 6, m = (j) => this.was[o + j] + (now[o + j] - this.was[o + j]) * k;
        return { a: [m(0), m(1), m(2)], b: [m(3), m(4), m(5)], ra: c.ra, rb: c.rb };
      });
      for (let i = 0; i < 16; i++) mt.elements[i] = this.wasTrunk.elements[i] + (this.trunk.elements[i] - this.wasTrunk.elements[i]) * k;
      this.step(caps, mt, seat, floor, 0.07 * (1 - lift), wind);
    }
    this.was = now;
    this.wasTrunk.copy(this.trunk);
    return true;
  }
  write(pos, nor) {
    const { P, fine: F, nor: N, fc, fr } = this, { cols, rows, closed, node, off, first } = this.s;
    const col = (c) => closed ? (c + cols) % cols : Math.max(0, Math.min(cols - 1, c)), fcol = (c) => closed ? (c + fc) % fc : Math.max(0, Math.min(fc - 1, c));
    for (let r = 0; r < rows; r++) for (let c = 0; c < fc; c++) {
      const o = (r * 2 * fc + c) * 3, h = c >> 1, a = (r * cols + col(h)) * 3;
      if (c & 1) {
        const z = (r * cols + col(h - 1)) * 3, b = (r * cols + col(h + 1)) * 3, d = (r * cols + col(h + 2)) * 3;
        for (let q = 0; q < 3; q++) F[o + q] = (P[a + q] + P[b + q]) * 0.5625 - (P[z + q] + P[d + q]) * 0.0625;
      } else for (let q = 0; q < 3; q++) F[o + q] = P[a + q];
    }
    for (let r = 1; r < fr; r += 2) for (let c = 0; c < fc; c++) {
      const at = (e) => (Math.max(0, Math.min(fr - 1, e)) * fc + c) * 3, o = at(r), a = at(r - 1), b = at(r + 1), z = at(r - 3), d = at(r + 3);
      for (let q = 0; q < 3; q++) F[o + q] = (F[a + q] + F[b + q]) * 0.5625 - (F[z + q] + F[d + q]) * 0.0625;
    }
    for (let r = 0; r < fr; r++) for (let c = 0; c < fc; c++) {
      const u = (Math.max(0, r - 1) * fc + c) * 3, d = (Math.min(fr - 1, r + 1) * fc + c) * 3, l = (r * fc + fcol(c - 1)) * 3, k = (r * fc + fcol(c + 1)) * 3, o = (r * fc + c) * 3;
      const ax = F[d] - F[u], ay = F[d + 1] - F[u + 1], az = F[d + 2] - F[u + 2], bx = F[k] - F[l], by = F[k + 1] - F[l + 1], bz = F[k + 2] - F[l + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, s = Math.hypot(x, y, z) || 1;
      N[o] = x / s;
      N[o + 1] = y / s;
      N[o + 2] = z / s;
    }
    for (let i = 0; i < node.length; i++) {
      const o = (first + i) * 3, n = node[i] * 3;
      for (let q = 0; q < 3; q++) {
        pos[o + q] = F[n + q] + N[n + q] * off[i];
        nor[o + q] = N[n + q];
      }
    }
  }
};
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
var folkFits = (l) => !(l.race.feats ?? []).some((f) => ["snout", "beak", "crab", "leaves", "earsCat", "wings", "tailThick"].includes(f)) && !l.high;
var part = () => ({ pos: [], nor: [], uv: [], col: [], si: [], sw: [], idx: [] });
var rgb = (hex, k = 1) => {
  const c = new T5.Color(hex);
  return [c.r * k, c.g * k, c.b * k];
};
var mix3 = (a, b, k) => "#" + new T5.Color(a).lerp(new T5.Color(b), k).getHexString();
function shapeFolk(l, fine, buf) {
  const I16 = (r) => new Int16Array(buf, r[0], r[1]), U16 = (r) => new Uint16Array(buf, r[0], r[1]), F32 = (r) => new Float32Array(buf, r[0], r[1]), U8 = (r) => new Uint8Array(buf, r[0], r[1]);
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
    const pair2 = M.face[name], r = x > 0 ? pair2[0] : pair2[1];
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
  const body2 = facesOf("body", lod), tights = facesOf("tights", lod), skirt = facesOf("skirt", lod);
  for (const f of [body2, tights, skirt]) normals(V, N, f.tri, f.src);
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
  const pale = new T5.Color(l.skin).getHSL({ h: 0, s: 0, l: 0 }).l, tone = rgb(mix3(l.skin, "#d08c6a", Math.max(0, pale - 0.62) * 2), (0.84 - Math.max(0, pale - 0.6) * 0.55) / Math.pow(170 / 255, 2.2));
  const page = (female ? 1 : 0) + (old ? 2 : 0), pu = page % 2, pv = page >> 1;
  {
    const map = /* @__PURE__ */ new Map(), cover2 = hairStyle().cover;
    for (let i = 0; i < body2.tri.length; i += 3) {
      const a = [body2.tri[i], body2.tri[i + 1], body2.tri[i + 2]], s = a.map((q) => body2.src[q]);
      if (!s.some((q) => {
        const b = main(q);
        return b === NECK || b === TRUNK && ruff(q) < 0.06 || isFore(b) && t(q) > sleeveT - 0.16;
      })) continue;
      if (cover2 && !elf && s.every((q) => flag[q])) continue;
      for (const q of a) {
        let v2 = map.get(q);
        if (v2 === void 0) {
          const o = body2.src[q] * 3;
          const s0 = body2.src[q], b0 = main(s0), deep = b0 === TRUNK || isArm(b0) ? Math.max(0, Math.min(0.03, ruff(s0) * 0.7)) : isFore(b0) ? Math.max(0, Math.min(0.012, (sleeveT - t(s0)) * 0.1)) : 0;
          map.set(q, v2 = vert(skin, V[o] - N[o] * deep, V[o + 1] - N[o + 1] * deep, V[o + 2] - N[o + 2] * deep, N[o], N[o + 1], N[o + 2], (body2.uv[q * 2] + pu) / 2, (1 - body2.uv[q * 2 + 1] + pv) / 2 * 0.8, tone, body2.src[q]));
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
  const tint = old ? mix3(l.hair, "#c9c6c2", 0.7) : l.hair;
  worn("lashes", hair, strand("#1a1512"), tile(15));
  if (!race.bald || id === "tsions") worn(female ? "browA" : R() < 0.5 ? "browA" : "browB", hair, strand(mix3(tint, "#1c140f", 0.35)), tile(female ? 13 : 14));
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
    const pick2 = list[Math.floor(r * list.length)], name = P.hat === "helm" && !child && !["short1", "short2", "short3", "short4"].includes(pick2) ? "short2" : pick2;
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
    const grow2 = (wide2, down, out) => (q) => {
      const d = Math.max(0, chin + 0.03 - q[1]);
      q[0] *= 1 + wide2 * Math.min(1, d * 9);
      q[1] -= d * down;
      q[2] += out * Math.min(1, d * 12) - Math.max(0, d * down - 0.12) * 0.25;
    };
    worn("beard", hair, strand(tint), tile(11), grow2(0.45 * full, 1.1 * full, 0.012 + 0.03 * full));
    if (full > 0.3) shag = { full, chin };
    worn("moustache", hair, strand(tint), tile(12), dwarf ? (q) => {
      q[0] *= 1.22;
      q[1] -= Math.abs(q[0]) * 0.35;
      q[2] += 6e-3;
    } : void 0);
  }
  const weave = 9;
  const wrinkle = (x, y, z) => Math.sin(x * 41 + y * 23 + l.seed % 7) * Math.sin(y * 37 - z * 29) * 0.5 + Math.sin(y * 61 + x * 17) * 0.3;
  const near2 = /* @__PURE__ */ new Map();
  for (let i = 0; i < tights.tri.length; i += 3) for (let e = 0; e < 3; e++) {
    const x = tights.src[tights.tri[i + e]], y = tights.src[tights.tri[i + (e + 1) % 3]];
    for (const [u, v2] of [[x, y], [y, x]]) {
      let q = near2.get(u);
      if (!q) near2.set(u, q = /* @__PURE__ */ new Set());
      q.add(v2);
    }
  }
  const loose = (out, times) => {
    let D = Float32Array.from(V);
    for (const i of near2.keys()) {
      const d = out(i);
      for (let c = 0; c < 3; c++) D[i * 3 + c] += N[i * 3 + c] * d;
    }
    for (let n = 0; n < times; n++) {
      const E = Float32Array.from(D);
      for (const [i, q] of near2) {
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
      for (const i of near2.keys()) {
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
      const shade2 = 0.95 + 0.035 * Math.max(-1, Math.min(1, w / 4e-3)) - (main(s) === TRUNK && N[o + 1] < 0.2 ? Math.max(0, 0.14 - Math.abs(Math.abs(V[o]) - 0.17) * 3) : 0);
      map.set(key, v2 = vert(cloth, p[0], p[1], p[2], N[o], N[o + 1], N[o + 2], f.uv[q2 * 2] * weave, f.uv[q2 * 2 + 1] * weave, [base[0] * shade2, base[1] * shade2, base[2] * shade2], c.weigh?.(p) ?? s));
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
  const legs = mix3(["#4a4036", "#5b5348", "#3d3a3a", "#6a5a44"][(l.seed >>> 3) % 4], l.cloth, 0.12);
  const linen2 = "#d8ceb6", main1 = l.cloth, second = l.sash;
  const hipY = J.hipL[1], waist = hipY + (J.neck[1] - hipY) * (female ? 0.27 : 0.2);
  const legL = hipY - J.ankleL[1];
  const hemK = long ? P.priest ? 0.97 : 0.8 + 0.14 * R() : female ? 0.72 + 0.2 * R() : child ? 0.3 : P.artisan ? 0.2 : 0.24 + 0.24 * R();
  const hemY = hipY - legL * hemK;
  sew({ from: "tights", take: (i) => isHip(main(i)) || isKnee(main(i)) || main(i) === TRUNK ? hipY + 0.03 - V[i * 3 + 1] : -0.1, over: loose(() => 8e-3, 3), out: () => 0, hex: legs, soft: 4e-3 });
  const boot2 = P.guard || P.rich ? 0.22 : 0.48 + 0.2 * R(), bootF = (i) => isFoot(main(i)) ? 0.5 : isKnee(main(i)) ? t(i) - boot2 : -0.5;
  const sole2 = (i, p) => {
    if (isFoot(main(i)) && p[1] < 0.02) p[1] = Math.max(-2e-3, p[1] - 6e-3);
  };
  sew({ from: "tights", take: bootF, out: () => 0.015, hex: leather, soft: 3e-3, shape: sole2 });
  sew({ from: "tights", take: (i) => bootF(i) + 0.01, band: 0.13, out: () => 0.023, hex: mix3(leather, "#8a6a48", 0.45), soft: 2e-3 });
  const bodice = 0.014 + P.fullness * 0.3;
  const wide = loose((i) => isFore(main(i)) ? bodice * 0.75 + (P.priest ? 0.03 : 3e-3) * Math.max(0, t(i)) : isArm(main(i)) ? bodice * 0.8 : bodice, fine ? 18 : 8);
  const collar = (i, down = 0) => cutout(wide, i, down);
  const reach = (i) => {
    const L2 = wide[i * 3] > 0, a = L2 ? J.elbowL : J.elbowR, b = L2 ? J.wristL : J.wristR, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return ((wide[i * 3] - a[0]) * d[0] + (wide[i * 3 + 1] - a[1]) * d[1] + (wide[i * 3 + 2] - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
  };
  const coat = (i) => {
    const b = main(i);
    return isArm(b) ? Math.min(0.5, collar(i), (sleeveT - reach(i)) * 0.25) : isFore(b) ? Math.min(collar(i), (sleeveT - reach(i)) * 0.25) : b === TRUNK || b === NECK ? collar(i) : 0.4;
  };
  sew({ from: "tights", take: (i) => coat(i) + 0.013, band: 0.05, over: wide, out: () => -6e-3, hex: P.guard ? "#6d6f73" : linen2, soft: 2e-3 });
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
  const drape = (cols2, rows, closed, at, hold, layers, shade2, arms) => {
    const rest = new Float32Array(cols2 * rows * 3), h = new Float32Array(rows), fc = closed ? cols2 * 2 : cols2 * 2 - 1, fr = rows * 2 - 1, node = [], off = [], first = cloth.pos.length / 3;
    for (let y = 0; y < rows; y++) {
      h[y] = hold(y);
      for (let x = 0; x < cols2; x++) rest.set(at(y, x), (y * cols2 + x) * 3);
    }
    const put = (y, x, o, c2, k) => {
      const q = shade2(x / 2, y / 2) * k, n = y * fc + x % fc, a = (Math.min(rows - 1, y >> 1) * cols2 + (x >> 1) % cols2) * 3;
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
    const body3 = y > hipY - 0.02 ? profileAt(y, a) + 0.014 : leg;
    return Math.max(girth(a) + 5e-3 + slope * d, girth(a) + 5e-3 + (body3 - girth(a) - 5e-3) * Math.min(1, d / 0.17) ** 0.8) + k * (robe ? 1.4 : 1) * (0.017 * Math.sin(a * folds + ph) + 8e-3 * Math.sin(a * (folds + 3) + ph * 2));
  };
  function profileAt(y, a) {
    const h = Math.max(0, Math.min(levels - 1.001, (y - hull.y0) / hull.dy)), q = Math.floor(h), x = (a + Math.PI) / (2 * Math.PI) * HULL_COLS - 0.5 + HULL_COLS, i = Math.floor(x), kx = x - i, g = (l2) => hull.ring[l2 * HULL_COLS + i % HULL_COLS] * (1 - kx) + hull.ring[l2 * HULL_COLS + (i + 1) % HULL_COLS] * kx;
    return g(q) * (1 - h + q) + g(q + 1) * (h - q);
  }
  {
    const nc = fine ? 28 : 16, nr = Math.max(5, Math.min(18, Math.round((waist - hemY) / (fine ? 0.06 : 0.1)) + 1)), fr = nr * 2 - 1, mid = nc, wide2 = Math.round(nc * 0.2), layers = [{ hex: main1, rows: [0, fr - 1], off: 0 }];
    if (P.apron && !P.priest) layers.push({ hex: P.artisan ? mix3(leather, "#8a6a4a", 0.5) : linen2, rows: [0, Math.round((fr - 1) * 0.82)], cols: [mid - wide2, mid + wide2], off: 8e-3 });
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
    for (const i of near2.keys()) for (let c = 0; c < 4; c++) if (wi[i * 4 + c] === TRUNK) tw[i] += ww[i * 4 + c] / 255;
    for (let n = 0; n < 6; n++) {
      const q = Float32Array.from(tw);
      for (const [i, z] of near2) {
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
    for (let r = 0; r < rows; r++) for (let c = 0; c <= cols2; c++) P2.push(new T5.Vector3(...at(r, arc[0] + (arc[1] - arc[0]) * c / cols2)));
    const n = P2.map(() => new T5.Vector3()), tri = [];
    for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < cols2; c++) {
      const a = r * (cols2 + 1) + c;
      tri.push(a, a + cols2 + 1, a + 1, a + 1, a + cols2 + 1, a + cols2 + 2);
    }
    const e1 = new T5.Vector3(), e2 = new T5.Vector3();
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
      }, mix3(leather, "#7a5a3a", 0.4), trunkW);
    }
  }
  if (P.cape && !child && hat !== "hood") {
    const y1 = J.neck[1] - 0.02, y0 = hipY - legL * (P.rich || P.guard ? 0.72 : 0.5), sh = J.shoulderL[0] + 0.02;
    const back = /* @__PURE__ */ new Map(), cellOf = (x, y) => Math.round(x / 0.03) + 40 + Math.round(y / 0.03) * 100;
    for (let i = 0; i < cloth.pos.length; i += 3) if (Math.abs(cloth.pos[i]) < sh + 0.05) for (let e = -1; e <= 1; e++) for (let g = -1; g <= 1; g++) {
      const c = cellOf(cloth.pos[i] + e * 0.03, cloth.pos[i + 1] + g * 0.03);
      back.set(c, Math.min(back.get(c) ?? 9, cloth.pos[i + 2]));
    }
    const nc = fine ? 14 : 9, nr = fine ? 12 : 7, fr = nr * 2 - 1, layers = [{ hex: mix3(second, "#2a2622", 0.15), rows: [0, fr - 1], off: 0 }];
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
    const L2 = 0.03 + 0.24 * full, n = fine ? 14 : 7;
    for (const [lay, uShift] of fine ? [[0, 0], [1, 0.37]] : [[0, 0]]) surface(n, fine ? 44 : 18, (q, a) => {
      const k0 = q / (n - 1), side = Math.abs(a) / A, lock = Math.sin(a * 23 + lay * 2 + Math.sin(k0 * 5 + a * 3)) * 6e-3 * Math.min(1, k0 * 3) + Math.sin(a * 51 + lay) * 3e-3 * Math.min(1, k0 * 3);
      const y0 = chin + 0.018 + Math.pow(side, 1.7) * 0.06, len = L2 * (0.32 + 0.68 * Math.pow(Math.cos(side * 1.45), 0.7)) * (1 - lay * 0.22), taper = 1 - 0.42 * k0 * k0 * Math.min(1, full + 0.2);
      const r = rad(a) + 4e-3 + lay * 7e-3 + (0.014 + 0.028 * full) * Math.sin(Math.min(1, k0 * 1.5) * Math.PI * 0.5) * (1 - side * 0.85) + lock * (1 - side * 0.6);
      return [Math.sin(a) * r * taper, y0 - len * k0, cz + Math.cos(a) * r * (1 - 0.1 * k0) + 0.02 * full * k0];
    }, mix3(tint, "#1a120c", lay ? 0.05 : 0.3), [[NECK, 0.8], [TRUNK, 0.2]], [-A, A], false, hair, (u, v2) => tile(10)(0.04 + (u * 0.9 + uShift) % 1 * 0.52, 0.99 - v2 * 0.97));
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
  } else if (hat === "cap") dome([[1.03, -0.12], [1.12, -0.06], [1.15, 0.12], [1.13, 0.2], [1.17, 0.6], [1, 1], [0.6, 1.22], [1e-3, 1.28]], (r) => r < 3 ? mix3(second, "#cdbb9a", 0.35) : second);
  else if (hat === "brim") dome([[1.05, 0.02], [1.72, -0.1], [1.76, -0.06], [1.7, -0.02], [1.12, 0.12], [1.1, 0.24], [1.08, 0.3], [1.04, 0.85], [0.92, 1.12], [0.5, 1.24], [1e-3, 1.22]], (r) => r === 4 || r === 5 ? l.trim : mix3(second, "#3a2c22", 0.45), 0.012);
  else if (hat === "cone") dome([[2.05, -0.12], [2.08, -0.09], [1.4, 0.35], [0.7, 0.95], [0.12, 1.42], [1e-3, 1.46]], "#c2a264");
  else if (hat === "wrap") {
    dome([[1.02, -0.1], [1.2, -0.04], [1.3, 0.16], [1.2, 0.36], [1.26, 0.5], [1.22, 0.76], [0.98, 0.98], [1, 1.08], [0.6, 1.3], [1e-3, 1.34]], (r) => r % 3 === 0 ? mix3(second, "#000000", 0.15) : second, 0.014);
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
    }, (r) => r === n - 1 ? l.trim : mix3(main1, "#1e1a18", 0.18), [[NECK, 0.6], [TRUNK, 0.4]], [-Math.PI * 1.73, -Math.PI * 0.27], false);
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
var loading = null;
var kit = null;
var folkKit = () => kit;
var image = async (url) => {
  const i = new Image();
  i.src = url;
  await i.decode();
  return i;
};
function loadFolk() {
  return loading ??= (async () => {
    const [skin, hair, eyes] = await Promise.all([image(skinUrl), image(hairUrl), image(eyesUrl)]);
    const small = window.matchMedia("(pointer: coarse)").matches ? 0.5 : 1;
    const sheet = document.createElement("canvas");
    sheet.width = 2048 * small;
    sheet.height = 2560 * small;
    const g = sheet.getContext("2d");
    g.drawImage(skin, 0, 0, 2048 * small, 2048 * small);
    g.drawImage(eyes, 0, 2048 * small, 2048 * small, 512 * small);
    const tex = (s, srgb = true) => {
      const t = new T6.CanvasTexture(s);
      t.colorSpace = srgb ? T6.SRGBColorSpace : T6.NoColorSpace;
      t.anisotropy = 4;
      t.flipY = false;
      return t;
    };
    const hc = document.createElement("canvas");
    hc.width = hc.height = 2048 * small;
    hc.getContext("2d").drawImage(hair, 0, 0, hc.width, hc.height);
    const weave = tex(weaveNormal(), false);
    weave.wrapS = weave.wrapT = T6.RepeatWrapping;
    const skinT = tex(sheet), hairT = tex(hc);
    kit = {
      skin: new T6.MeshStandardMaterial({ map: skinT, vertexColors: true, roughness: 0.62, metalness: 0 }),
      hair: new T6.MeshStandardMaterial({ map: hairT, vertexColors: true, roughness: 0.55, metalness: 0, alphaTest: 0.42, side: T6.DoubleSide }),
      cloth: new T6.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, normalMap: weave, normalScale: new T6.Vector2(0.22, 0.22), side: T6.DoubleSide }),
      dispose() {
        for (const m of [this.skin, this.hair, this.cloth]) m.dispose();
        skinT.dispose();
        hairT.dispose();
        weave.dispose();
      }
    };
    return kit;
  })();
}
function weaveNormal() {
  const n = 256, c = document.createElement("canvas"), h = new Float32Array(n * n);
  c.width = c.height = n;
  const w = (v2) => v2 * 2 * Math.PI / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const over = (x >> 2) + (y >> 2) & 1;
    h[y * n + x] = (over ? Math.sin(w(x * 32)) ** 2 : Math.sin(w(y * 32)) ** 2) * 0.32 + 1.5 * Math.sin(w(x * 2) + 1.7 * Math.sin(w(y))) * Math.sin(w(y * 1) + 0.9 * Math.sin(w(x * 3))) + 0.8 * Math.sin(w(x * 3 + y * 2) + Math.sin(w(y * 2)));
  }
  const g = c.getContext("2d"), d = g.createImageData(n, n), at = (x, y) => h[(y + n) % n * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = at(x - 1, y) - at(x + 1, y), dy = at(x, y - 1) - at(x, y + 1), l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    d.data[i] = 128 + dx / l * 127;
    d.data[i + 1] = 128 + dy / l * 127;
    d.data[i + 2] = 128 + 127 / l;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}
var bytes = () => new Promise((ok, no) => {
  const x = new XMLHttpRequest();
  x.open("GET", new URL(binUrl, document.baseURI).href);
  x.responseType = "arraybuffer";
  x.onload = () => x.response ? ok(x.response) : no(new Error("нет folk.bin"));
  x.onerror = () => no(new Error("нет folk.bin"));
  x.send();
});
var tailor = null;
function folkTailor() {
  return tailor ??= (async () => {
    const buf = await bytes(), jobs = /* @__PURE__ */ new Map();
    let n = 0, w = null;
    const here = (l, fine, done) => {
      setTimeout(() => done(shapeFolk(l, fine, buf)), 0);
    };
    const fail = () => {
      w?.terminate();
      w = null;
      for (const [l, f, d] of jobs.values()) here(l, f, d);
      jobs.clear();
    };
    try {
      w = new Worker(new URL("./folkWorker.js", import.meta.url), { type: "module" });
      w.onerror = fail;
      w.onmessage = (e) => {
        const j = jobs.get(e.data.id);
        jobs.delete(e.data.id);
        j?.[2](e.data.shape);
      };
      w.postMessage({ buf });
    } catch {
      w = null;
    }
    return (l, fine, done) => {
      if (!w) return here(l, fine, done);
      jobs.set(++n, [l, fine, done]);
      w.postMessage({ id: n, look: l, fine });
    };
  })();
}
function wearFolk(f, k) {
  const { J, hipY, height } = f, geo = new T6.BufferGeometry(), set = (n, a, w, norm = false) => {
    geo.setAttribute(n, new T6.BufferAttribute(a, w, norm));
  };
  set("position", f.pos, 3);
  set("normal", f.nor, 3);
  set("uv", f.uv, 2);
  set("color", f.col, 3);
  set("skinIndex", f.si, 4);
  set("skinWeight", f.sw, 4, true);
  geo.setIndex(new T6.BufferAttribute(f.idx, 1));
  for (const g of f.groups) geo.addGroup(...g);
  const mesh = new T6.SkinnedMesh(geo, [k.skin, k.hair, k.cloth]), bones = {};
  mesh.boundingSphere = new T6.Sphere(new T6.Vector3(0, height / 2, 0), height * 0.8);
  const spot = { trunk: [0, hipY, 0], neck: J.neck, armL: J.shoulderL, foreL: J.elbowL, armR: J.shoulderR, foreR: J.elbowR, hipL: J.hipL, kneeL: J.kneeL, footL: J.ankleL, hipR: J.hipR, kneeR: J.kneeR, footR: J.ankleR };
  const parent = { neck: "trunk", armL: "trunk", armR: "trunk", foreL: "armL", foreR: "armR", kneeL: "hipL", kneeR: "hipR", footL: "kneeL", footR: "kneeR" };
  for (const n of FOLK_BONES) {
    const b = bones[n] = new T6.Bone(), p = parent[n], o = p ? spot[p] : [0, 0, 0];
    b.position.set(spot[n][0] - o[0], spot[n][1] - o[1], spot[n][2] - o[2]);
    (p ? bones[p] : mesh).add(b);
  }
  const free = new T6.Bone();
  mesh.add(free);
  mesh.updateMatrixWorld(true);
  mesh.bind(new T6.Skeleton([...FOLK_BONES.map((n) => bones[n]), free]));
  const cloths = f.sheets.map((s) => {
    const c = new Cloth(s, f.hull);
    c.pivot = hipY;
    return c;
  });
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = f.fine ? "Житель вблизи" : "Житель на улице";
  if (f.spear) {
    const spear = new T6.Group();
    const paint3 = (g, hex) => {
      const c = new T6.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      g.setAttribute("color", new T6.BufferAttribute(a, 3));
      const m = new T6.Mesh(g, k.cloth);
      m.castShadow = true;
      return m;
    };
    const pole = paint3(new T6.CylinderGeometry(0.014, 0.016, 2.1, 8), "#5a3f2a"), tip = paint3(new T6.ConeGeometry(0.028, 0.24, 4), "#b8c0c6");
    tip.scale.z = 0.35;
    tip.position.y = 1.16;
    spear.add(pole, tip);
    bones.foreL.add(spear);
    spear.position.set(J.wristL[0] - J.elbowL[0], J.wristL[1] - J.elbowL[1] - 0.075, J.wristL[2] - J.elbowL[2] + 0.02);
    spear.rotation.x = 1.22;
  }
  return { mesh, bones, J, hipY, height, fine: f.fine, tris: f.idx.length / 3, cloths, legR: f.hull.leg[0] };
}
function freeFolk(f) {
  f.mesh.removeFromParent();
  f.mesh.geometry.dispose();
  f.mesh.skeleton.dispose();
  f.mesh.traverse((o) => {
    if (o !== f.mesh && o.isMesh && !o.userData.shared) o.geometry.dispose();
  });
}
init_define_import_meta_env();
import * as T7 from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
var TASKS = {
  cry: { name: "глашатай", say: ["Всё сказано. Кому мало, приходите завтра.", "Голос садится. Мёду бы."] },
  listen: { name: "слушает глашатая", say: ["Тише, дай дослушать!", "И что теперь будет?", "Ну, началось…", "Опять подати поднимут, помяни моё слово."] },
  cheer: { name: "слушает глашатая", say: ["Давно пора!", "Верно говорит!", "Слышали? Слышали?"] },
  sweep: { name: "метёт двор", say: ["Метёшь, метёшь, а они ходят.", "Ноги вытирай!", "Осень придёт, вот тогда наметусь."] },
  chop: { name: "колет дрова", say: ["Берёза колется, вяз ругается.", "До зимы бы успеть.", "Отойди, щепкой заденет."] },
  hammer: { name: "куёт", say: ["Куй, пока горячо. Старая шутка, а верная.", "Подкова за полмонеты, гвозди отдельно.", "Не слышу! Громче!"] },
  dig: { name: "копает грядку", say: ["Земля тут жирная, камней больше, чем земли.", "Репа будет с голову.", "Спина моя, спина…"] },
  wash: { name: "стирает", say: ["Холодная вода, хоть плачь.", "Чья это рубаха? Уже ничья.", "Осторожно, мокро."] },
  fish: { name: "удит рыбу", say: ["Тс-с. Клюёт.", "Вчера вот такая сорвалась.", "Не шуми, рыба уйдёт."] },
  read: { name: "читает указы", say: ["Мелко пишут, нарочно.", "Тут сказано «до заката». А если пасмурно?", "Грамотный? Прочти мне вот эту строку."] },
  play: { name: "играет на лютне", say: ["Монетку музыканту!", "Эту песню ещё дед мой пел.", "Струна лопнула, а я и на трёх могу."] },
  dance: { name: "пляшет", say: ["Давай в круг!", "Ноги сами идут!"] },
  sit: { name: "отдыхает", say: ["Присядь, ноги не казённые.", "Сижу, никого не трогаю.", "Раньше тут липа росла."] },
  eat: { name: "обедает", say: ["Хлеб да лук, что ещё надо.", "Приятного и тебе."] },
  saw: { name: "пилит доски", say: ["Семь раз отмерь… а я три.", "Это будет лавка. Или гроб. Смотря кто заплатит."] },
  carry: { name: "несёт корзину", say: ["Дорогу, дорогу! Тяжело!", "На рынок опаздываю.", "Яйца тут, не толкай."] },
  sack: { name: "несёт мешок", say: ["Мука. Чихать не вздумай.", "Ещё два таких, и домой."] },
  yoke: { name: "несёт воду", say: ["Расплещу, посторонись!", "Третий раз к колодцу за утро."] },
  spar: { name: "упражняется", say: ["Щит выше!", "Ещё раз. Медленнее, но злее."] },
  pray: { name: "молится", say: ["…", "И за соседа тоже попрошу."] },
  paint: { name: "белит стену", say: ["Не прислоняйся!", "К празднику велели белую."] },
  draw: { name: "набирает воду", say: ["Ведро с дыркой, быстрее пей.", "Колодец глубокий, эхо доброе."] },
  hoop: { name: "играет", say: ["Догоняй!", "Ты водишь!", "Чур, я рыцарь!"] }
};
var paint = (g, hex) => {
  const c = new T7.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new T7.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
};
var box = (x, y, z, w, h, d, hex, rx = 0, rz = 0) => paint(new T7.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z), hex);
var rod = (x, y, z, r0, r1, h, hex, rx = 0, rz = 0, n = 10) => paint(new T7.CylinderGeometry(r1, r0, h, n).rotateX(rx).rotateZ(rz).translate(x, y, z), hex);
var join = (...g) => mergeGeometries(g);
var WOOD3 = "#7a5636";
var DARK2 = "#4e3826";
var STEEL = "#aeb5ba";
var STRAW = "#c9a75c";
var WATER2 = "#5f8ea6";
var LINEN = "#e2d9c4";
var CLAY = "#a2603c";
var HELD = {
  cry: () => join(box(0, 0.02, 0.02, 0.24, 0.34, 6e-3, "#e9dcb8"), rod(0, 0.2, 0.02, 0.014, 0.014, 0.3, WOOD3, 0, Math.PI / 2), rod(0, -0.16, 0.02, 0.014, 0.014, 0.3, WOOD3, 0, Math.PI / 2), box(0.05, -0.09, 0.026, 0.05, 0.05, 6e-3, "#a02a22")),
  read: () => box(0, 0, 0, 1e-3, 1e-3, 1e-3, WOOD3),
  sweep: () => join(rod(0, -0.25, 0, 0.014, 0.014, 1.35, WOOD3), rod(0, -1.02, 0, 0.1, 0.03, 0.34, STRAW)),
  chop: () => join(rod(0, 0.3, 0, 0.016, 0.018, 0.8, WOOD3), box(0, 0.64, 0.07, 0.035, 0.14, 0.18, STEEL)),
  hammer: () => join(rod(0, 0.12, 0, 0.014, 0.014, 0.36, WOOD3), box(0, 0.31, 0, 0.07, 0.08, 0.16, "#5b6066")),
  dig: () => join(rod(0, -0.25, 0, 0.016, 0.016, 1.1, WOOD3), box(0, -0.9, 0, 0.17, 0.26, 0.016, STEEL)),
  wash: () => box(0, -0.06, 0.06, 0.2, 0.16, 0.05, LINEN),
  fish: () => join(rod(0, 0.9, 0, 0.012, 4e-3, 2.1, "#8c6a3e"), rod(0, 1.32, 0.42, 15e-4, 15e-4, 1.5, "#ddd", -0.55, 0, 4)),
  play: () => join(rod(-0.12, 0.1, 0.1, 0.13, 0.15, 0.08, "#a8713c", Math.PI / 2), box(0.22, 0.2, 0.1, 0.5, 0.045, 0.03, DARK2, 0, 0.3)),
  eat: () => rod(0, 0.05, 0.03, 0.045, 0.05, 0.09, WOOD3),
  saw: () => join(box(0, 0, 0.32, 6e-3, 0.12, 0.62, STEEL), box(0, 0.02, 0, 0.03, 0.12, 0.08, WOOD3)),
  carry: () => join(paint(new T7.CylinderGeometry(0.2, 0.15, 0.2, 14, 1, true).translate(0.2, 0.03, 0.14), "#a98246"), rod(0.2, 0.09, 0.14, 0.17, 0.17, 0.05, "#7f9a4a"), paint(new T7.SphereGeometry(0.05, 8, 6).translate(0.14, 0.13, 0.18), "#b8432f"), paint(new T7.SphereGeometry(0.05, 8, 6).translate(0.25, 0.13, 0.12), "#c98a2e"), paint(new T7.TorusGeometry(0.2, 0.012, 6, 16).translate(0.2, 0.13, 0.14).rotateX(0), WOOD3)),
  spar: () => join(rod(0, 0.36, 0, 0.02, 0.014, 0.75, "#b08a58"), box(0, 0.02, 0, 0.17, 0.03, 0.03, WOOD3)),
  paint: () => join(rod(0, 0.18, 0, 0.012, 0.012, 0.42, WOOD3), box(0, 0.42, 0, 0.14, 0.09, 0.05, "#efeadd")),
  draw: () => join(rod(0, -0.2, 0.02, 0.1, 0.13, 0.2, WOOD3), rod(0, -0.105, 0.02, 0.12, 0.12, 0.01, WATER2)),
  hoop: () => paint(new T7.TorusGeometry(0.3, 0.014, 6, 24).rotateY(Math.PI / 2).translate(0, -0.12, 0.3), "#b58a50")
};
var WORN = {
  sack: () => paint(new T7.SphereGeometry(0.2, 14, 10).scale(1.25, 0.9, 0.95).translate(-0.02, 0.5, -0.19), "#b9a276"),
  yoke: () => join(rod(0, 0.52, -0.09, 0.02, 0.02, 1.3, WOOD3, 0, Math.PI / 2), ...[-0.62, 0.62].flatMap((x) => [rod(x, 0.2, -0.09, 5e-3, 5e-3, 0.64, "#6a5a40", 0, 0, 4), rod(x, -0.2, -0.09, 0.11, 0.14, 0.24, WOOD3), rod(x, -0.09, -0.09, 0.128, 0.128, 0.01, WATER2)]))
};
var PLACE = {
  chop: () => join(rod(0, 0.22, 0.72, 0.2, 0.19, 0.44, "#8a6844"), rod(0, 0.52, 0.72, 0.07, 0.07, 0.18, "#b28a5a"), ...[0, 1, 2, 3, 4, 5].map((i) => rod(-0.85 + i % 3 * 0.16 + (i > 2 ? 0.08 : 0), 0.08 + (i > 2 ? 0.14 : 0), 0.6, 0.08, 0.08, 0.5, i % 2 ? "#a07a4e" : "#8c6840", Math.PI / 2))),
  hammer: () => join(rod(0, 0.26, 0.55, 0.19, 0.17, 0.52, DARK2), box(0, 0.59, 0.55, 0.34, 0.14, 0.17, "#4d5257"), rod(0.25, 0.61, 0.55, 0.055, 4e-3, 0.2, "#4d5257", 0, -Math.PI / 2), box(-0.05, 0.675, 0.55, 0.2, 0.02, 0.05, "#ff8b3a"), rod(0.85, 0.4, 0.5, 0.3, 0.36, 0.8, "#6f675e"), rod(0.85, 0.8, 0.5, 0.26, 0.26, 0.04, "#ff6a28")),
  dig: () => join(box(0, 0.05, 0.85, 1.7, 0.1, 1.1, "#54402c"), ...[-0.55, -0.18, 0.2, 0.58].map((x) => rod(x, 0.17, 1.1, 0.07, 0.01, 0.18, "#5f8a3a", 0, 0, 6))),
  wash: () => join(rod(0, 0.22, 0.6, 0.32, 0.38, 0.44, WOOD3, 0, 0, 16), rod(0, 0.445, 0.6, 0.35, 0.35, 0.01, WATER2, 0, 0, 16), rod(0.95, 0.6, 0.6, 0.03, 0.03, 1.2, WOOD3), rod(-0.95, 0.6, 1, 0.03, 0.03, 1.2, WOOD3), box(-0.3, 0.93, 0.87, 0.36, 0.42, 0.015, LINEN, 0, 0), box(0.3, 0.95, 0.73, 0.3, 0.38, 0.015, "#a9b8c4")),
  fish: () => rod(0.4, 0.12, 0.1, 0.1, 0.13, 0.24, WOOD3),
  read: () => join(rod(-0.5, 0.95, 0.75, 0.04, 0.04, 1.9, DARK2), rod(0.5, 0.95, 0.75, 0.04, 0.04, 1.9, DARK2), box(0, 1.42, 0.75, 1.2, 0.8, 0.05, WOOD3), box(0, 1.88, 0.72, 1.36, 0.06, 0.24, DARK2), box(-0.3, 1.45, 0.715, 0.3, 0.42, 0.01, "#eadfbf", 0, 0.04), box(0.08, 1.5, 0.715, 0.26, 0.34, 0.01, "#e4d6b0", 0, -0.05), box(0.4, 1.38, 0.715, 0.24, 0.36, 0.01, "#efe6cc", 0, 0.02)),
  sit: () => join(box(0, 0.42, -0.02, 1.5, 0.06, 0.36, WOOD3), box(-0.6, 0.2, -0.02, 0.08, 0.4, 0.3, DARK2), box(0.6, 0.2, -0.02, 0.08, 0.4, 0.3, DARK2)),
  saw: () => join(box(0, 0.72, 0.62, 1.5, 0.05, 0.26, "#b9935f"), ...[-0.5, 0.5].flatMap((x) => [box(x, 0.35, 0.62, 0.06, 0.78, 0.06, WOOD3, 0.35), box(x, 0.35, 0.62, 0.06, 0.78, 0.06, WOOD3, -0.35)])),
  draw: () => join(rod(0, 0.4, 0.95, 0.55, 0.55, 0.8, "#8f8a80", 0, 0, 18), rod(0, 0.81, 0.95, 0.42, 0.42, 0.02, "#1f2a30", 0, 0, 18), box(-0.5, 1.2, 0.95, 0.09, 1.7, 0.09, DARK2), box(0.5, 1.2, 0.95, 0.09, 1.7, 0.09, DARK2), rod(0, 1.75, 0.95, 0.06, 0.06, 1.05, WOOD3, 0, Math.PI / 2), box(0, 2.2, 0.75, 1.4, 0.05, 0.62, "#8a4a34", -0.62), box(0, 2.2, 1.15, 1.4, 0.05, 0.62, "#8a4a34", 0.62)),
  pray: () => join(box(0, 0.35, 0.8, 0.4, 0.7, 0.3, "#a8a398"), box(0, 0.76, 0.8, 0.52, 0.1, 0.4, "#b8b3a8"), rod(-0.13, 0.87, 0.8, 0.02, 0.02, 0.12, "#f3ead0"), rod(0.13, 0.86, 0.8, 0.02, 0.02, 0.1, "#f3ead0")),
  play: () => rod(0.55, 0.05, 0.4, 0.17, 0.2, 0.07, CLAY)
};
PLACE.eat = PLACE.sit;
var cacheOf = (src) => {
  const had = /* @__PURE__ */ new Map();
  return (a) => {
    if (!had.has(a)) had.set(a, src[a]?.() ?? null);
    return had.get(a);
  };
};
var heldTool = cacheOf(HELD);
var wornLoad = cacheOf(WORN);
var placeProps = (a) => PLACE[a]?.() ?? null;
function podium(c1, c2) {
  const p = [], H = 0.95;
  for (let i = 0; i < 7; i++) p.push(box(0, H - 0.03, -0.9 + i * 0.3, 2.7, 0.06, 0.285, i % 2 ? "#8b6540" : "#7d5a38"));
  for (const x of [-1.25, 1.25]) for (const z of [-0.95, 0.95]) p.push(box(x, H / 2 - 0.03, z, 0.14, H - 0.06, 0.14, DARK2));
  const cloth = (x, z, w, ry) => {
    const n = Math.round(w / 0.16);
    for (let i = 0; i < n; i++) p.push(paint(new T7.BoxGeometry(w / n + 0.01, H - 0.2, 0.02).rotateY(i % 2 ? 0.35 : -0.35).translate(-w / 2 + (i + 0.5) * (w / n), H / 2 + 0.03, 0).rotateY(ry).translate(x, 0, z), Math.floor(i / 2) % 2 ? c1 : c2));
  };
  cloth(0, 1.03, 2.6, 0);
  cloth(1.36, 0, 2, Math.PI / 2);
  cloth(-1.36, 0, 2, Math.PI / 2);
  p.push(box(0, H - 0.09, 1.05, 2.8, 0.07, 0.05, "#b8923f"));
  for (let i = 0; i < 4; i++) p.push(box(0.6, H * (4 - i) / 5 / 2, -1.22 - i * 0.3, 0.95, H * (4 - i) / 5, 0.3, i % 2 ? "#7a5636" : "#866140"));
  for (const x of [-1.2, 1.2]) p.push(rod(x, H + 1.35, -0.92, 0.045, 0.04, 2.7, DARK2), paint(new T7.SphereGeometry(0.07, 10, 8).translate(x, H + 2.75, -0.92), "#c9a24a"));
  p.push(rod(-0, H + 2.5, -0.92, 0.03, 0.03, 2.4, DARK2, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) p.push(box(-0.62 + i * 0.14, H + 1.72 - (i === 0 || i === 5 ? 0 : 0.05), -0.9 + (i % 2 ? 0.015 : -0.015), 0.142, 1.5 - (i === 0 || i === 5 ? 0.1 : 0), 0.015, i === 0 || i === 5 ? c2 : c1));
  p.push(paint(new T7.ConeGeometry(0.13, 0.2, 14, 1, true).translate(0.75, H + 2.2, -0.92), "#c9a24a"), rod(0.75, H + 2.38, -0.92, 0.01, 0.01, 0.2, DARK2), paint(new T7.SphereGeometry(0.03, 8, 6).translate(0.75, H + 2.09, -0.92), "#8a6a2a"));
  return join(...p);
}
var PODIUM = { h: 0.95, foot: [0.6, -2.7], step: [0.6, -1.1], stand: [0, 0.55] };
var STRIDE = 1.04;
var strideFor = (look) => look.skirt ? 0.78 : STRIDE;
function step(phase, moving, stride = STRIDE) {
  const u = (phase / Math.PI % 2 + 2) % 2, swing = u > 1;
  const forward = moving ? stride * 0.5 * (swing ? -0.5 * Math.cos(Math.PI * (u - 1)) : 0.5 - u) : 0;
  const lift = moving && swing ? 0.103 * Math.sin(Math.PI * (u - 1)) ** 2 : 0;
  const rise = moving ? 0.041 * Math.sin(phase) ** 2 : 0.041;
  const drop = 0.756 + rise - lift;
  const half = Math.acos(Math.min(1, Math.hypot(drop, forward) / 0.8));
  return { rise, hip: -Math.atan2(forward, drop) - half, knee: 2 * half };
}
function build(l, fine, material, audit) {
  const m = new Tailor(fine, audit);
  const { race, skin } = l;
  const guard = l.role === "guard", f = race.feats ?? [];
  const leather = "#563729", metal = "#afb8bf";
  const root = m.joint(null), trunk = m.joint(root, 0, 0.826);
  const { stature, lean, bend } = measure(l);
  const neck = m.joint(trunk, 0, 0.754, lean + (bend ? 0.042 : 0));
  const cape = m.joint(trunk, 0, 0.565, -0.068), skirt = m.joint(trunk, 0, 0.094);
  const { arms, limbs } = body(m, l, trunk, neck, root, skirt, cape);
  const eyes = sculpt(m, neck, l);
  const wings = [];
  for (const s of [-1, 1]) {
    if (f.includes("wings") || l.high) {
      const wing = m.joint(trunk, s * 0.114, 0.489, -0.158);
      wings.push(wing);
      for (let i = 0; i < (fine ? 9 : 5); i++) {
        const a = i / (fine ? 8 : 4);
        m.loft(wing, i % 2 ? hairColor(l) : l.hair, 3 /* Hair */, [[-1 + a * 0.78, 0, 0, -0.27, s * (0.38 + 0.58 * a)], [-0.34 + a * 0.48, 0.102, 0.052, -0.147, s * (0.21 + 0.51 * a)], [0.018 + 0.432 * a, 0.087, 0.054, -0.104, s * (0.053 + 0.568 * a)], [0.08 + 0.46 * a, 0, 0, -0.09, s * 0.59 * a]], 8);
      }
    }
  }
  const prop = guard ? m.joint(arms[1].elbow, 8e-3, -0.325, 0.033) : null;
  if (prop) {
    m.loft(prop, leather, 1 /* Leather */, [[-1, 0.018, 0.018], [0.975, 0.018, 0.018]], 8);
    m.loft(prop, metal, 2 /* Steel */, [[0.929, 0.023, 0.023], [1.01, 0.047, 0.018], [1.206, 0, 0]], 8);
  }
  const tail = m.joint(trunk, 0, 0.017, -0.107);
  if (f.includes("tail") || f.includes("tailThick")) {
    const r = f.includes("tailThick") ? 0.108 : 0.035;
    m.loft(tail, skin, 6 /* Skin */, [[-0.54, 6e-3, 0.012, -0.873], [-0.438, r, 0.113, -0.604], [-0.21, r, 0.127, -0.244], [0.021, r, 0.096]]);
  }
  const mesh = m.finish(material);
  if (prop) prop.rotation.x = 1.22;
  mesh.name = fine ? "Житель вблизи" : "Житель на улице";
  return { mesh, stature, trunk, cape, skirt, neck, eyes, wings, tail, arms, limbs, fine };
}
function hairColor(l) {
  return l.high ? "#777485" : l.sash;
}
var resting = [
  [-1, 0.14, 0.28, 0.13],
  [1, 0.32, 0.05, -0.12],
  [-0.65, 0.53, 0.27, -0.16],
  [0.73, 0.1, 0.79, 0.19],
  [0.48, 0.48, 0.19, 0.04],
  [-0.72, 0.24, 0.64, -0.08],
  [0.92, 0.58, 0.57, 0.11],
  [-0.46, 0.08, 0.08, -0.14]
];
function animate(r, p, t) {
  const { race, role, seed } = p.look;
  const sw = p.moving ? Math.cos(p.ph) : 0;
  const idle = Math.sin(t * 1.7 + seed % 23);
  const sway = p.moving ? Math.sin(p.ph) : idle * 0.16;
  const stance = resting[(Math.imul(seed, 73244475) >>> 19) % 8];
  const rest = p.moving ? 0 : stance[0] * 0.105;
  r.mesh.position.set(p.x, p.y, p.z);
  r.mesh.rotation.y = p.a;
  r.mesh.scale.set(p.scale * race.w, p.scale * race.h * r.stature, p.scale * race.h);
  r.limbs.forEach(({ hip, knee, foot }, i) => {
    const s = i ? 1 : -1;
    const a = step(p.ph + i * Math.PI, p.moving, strideFor(p.look));
    hip.position.y = 0.826 + a.rise;
    hip.rotation.x = a.hip;
    knee.rotation.x = a.knee;
    foot.rotation.x = -a.hip - a.knee;
    const { arm, elbow } = r.arms[i];
    const gesture = p.talking && i === 1 ? Math.max(0, Math.sin(t * 1.63 + seed % 19)) : 0;
    const carry = role === "guard" && i === 1 || p.torch && i === 0;
    const lift = i === 0 ? p.lift ?? 0 : 0;
    arm.rotation.z = s * (0.12 + gesture * 0.32 + rest * 0.32);
    arm.rotation.x = carry ? i === 1 ? 0.04 : -0.19 - lift * 1.38 : -0.31 * s * sw + 0.063 + rest * s;
    elbow.rotation.x = carry ? -1.26 + lift * 0.54 : role === "vendor" ? -0.74 + idle * 0.22 : -(p.moving ? 0.224 : stance[i + 1]) - sw * 0.107 * s + idle * 0.028 - gesture * 1.27;
  });
  r.trunk.position.y = r.limbs[0].hip.position.y + (p.moving ? 0 : 3e-3 * idle);
  r.trunk.position.x = -0.014 * sway + rest * 0.35;
  r.trunk.rotation.z = -0.028 * sway + rest * 0.55;
  r.trunk.rotation.y = sw * 0.065 + (p.talking ? idle * 0.105 : p.moving ? 0 : stance[3]);
  r.skirt.rotation.z = -r.trunk.rotation.z - rest * 0.49;
  r.skirt.scale.z = p.moving ? 1 : 0.68;
  r.neck.rotation.x = (p.talking ? 0.065 : 0.017) * idle;
  r.neck.rotation.z = 0.014 * sway - rest * 0.28;
  const headSize = role === "child" ? 1.28 : race.h < 0.8 ? 1.14 : 1;
  r.neck.scale.set(headSize * Math.sqrt(race.h / race.w), headSize, headSize);
  r.neck.rotation.y = Math.sin(t * 0.87 + seed % 13) * (p.moving ? 0.13 : 0.4);
  const blink = Math.abs((t + seed % 120 / 30) % 4.7 - 0.115);
  r.eyes.scale.y = Math.min(1, 0.065 + blink * 9);
  r.skirt.rotation.y = -0.113 * sw - (p.moving ? 0 : r.trunk.rotation.y * 0.84);
  r.cape.rotation.x = 0.066 + Math.abs(sw) * 0.083 + idle * 0.023;
  r.tail.rotation.y = idle * 0.31;
  r.wings.forEach((b, i) => {
    b.rotation.y = (i ? 1 : -1) * (0.44 + idle * 0.081);
  });
}
var BENCH = 0.45;
function working(r, p, t, idle) {
  const { bones: b, J } = r, k = t + p.look.seed % 100 * 0.37, saw = Math.sin(k * 4.6);
  const R = (x, z = 0, e = 0, y = 0) => {
    b.armR.rotation.set(x, y, -z);
    b.foreR.rotation.x = e;
  };
  const L2 = (x, z = 0, e = 0, y = 0) => {
    b.armL.rotation.set(x, y, z);
    b.foreL.rotation.x = e;
  };
  const down = (seat, thigh, shin) => {
    for (const S of ["L", "R"]) {
      b["hip" + S].position.y = J.hipL[1] - seat;
      b["hip" + S].rotation.x = -thigh;
      b["knee" + S].rotation.x = shin;
      b["foot" + S].rotation.x = thigh - shin;
    }
    return seat;
  };
  const up = J.hipL[1] - J.kneeL[1];
  const bench = () => {
    const top = BENCH / r.mesh.scale.y, h = Math.min(J.hipL[1], top + r.legR), thigh = up, shin = J.kneeL[1], e = Math.max(-0.12, Math.min(0.55, Math.asin(Math.max(-1, Math.min(1, (shin - h) / thigh)))));
    return down(J.hipL[1] - h, Math.PI / 2 + e, Math.PI / 2 + e);
  };
  switch (p.act) {
    case "cry": {
      const g = Math.max(0, Math.sin(k * 1.9)) ** 2;
      R(-0.55, 0.1, -1.35 + 0.04 * idle);
      L2(-0.35 - g * 1.5, 0.15 + g * 0.35, -0.9 + g * 0.6);
      b.neck.rotation.set(0.1 - g * 0.22, Math.sin(k * 0.7) * 0.5, 0);
      return { bend: -0.05 + g * 0.09, seat: 0 };
    }
    case "listen":
      b.neck.rotation.set(-0.12 + 0.05 * idle, Math.sin(k * 0.31) * 0.18, 0.05 * Math.sin(k * 0.23));
      if (p.look.seed % 3 === 0) {
        R(-0.35, -0.05, -1.75, 0.5);
        L2(-0.3, -0.05, -1.55, -0.5);
      }
      return { bend: 0, seat: 0 };
    case "cheer": {
      const g = Math.abs(Math.sin(k * 5));
      R(-2.5 - g * 0.25, 0.2, -0.5 + g * 0.3);
      b.neck.rotation.x = -0.2;
      return { bend: -0.04, seat: 0 };
    }
    case "sweep":
      R(-0.55 + saw * 0.12, -0.1 + saw * 0.22, -0.75);
      L2(-0.85 + saw * 0.12, -0.25 + saw * 0.22, -0.9);
      b.trunk.rotation.y = saw * 0.28;
      b.neck.rotation.set(0.35, 0, 0);
      return { bend: 0.22, seat: 0 };
    case "chop":
    case "spar": {
      const c = k * 0.55 % 1, g = c < 0.6 ? Math.sin(c / 0.6 * Math.PI * 0.5) : Math.max(0, 1 - (c - 0.6) / 0.09), a = p.act === "chop" ? 2.55 : 1.9;
      R(-0.55 - g * a * 0.85, -0.12, -0.55 - g * 0.6);
      if (p.act === "chop") L2(-0.55 - g * a * 0.85, -0.22, -0.6 - g * 0.6);
      else L2(-0.7, 0.2, -1.3);
      return { bend: 0.42 - g * 0.5, seat: 0 };
    }
    case "hammer": {
      const g = Math.abs(Math.sin(k * 2.7));
      R(-0.55 - g * 0.9, 0.05, -0.8 - g * 0.75);
      L2(-0.6, -0.05, -0.75);
      b.neck.rotation.set(0.35, 0, 0);
      return { bend: 0.24 - g * 0.08, seat: 0 };
    }
    case "dig": {
      const g = Math.sin(k * 1.8);
      R(-0.5 + g * 0.3, -0.05, -0.45 - g * 0.2);
      L2(-0.9 + g * 0.3, -0.25, -0.5 - g * 0.2);
      b.neck.rotation.x = 0.2;
      return { bend: 0.5 + g * 0.16, seat: 0 };
    }
    case "wash":
      R(-0.95 + saw * 0.22, -0.12, -0.35 - saw * 0.2);
      L2(-0.95 - saw * 0.22, -0.12, -0.35 + saw * 0.2);
      b.neck.rotation.x = 0.15;
      return { bend: 0.72, seat: down(up * 0.2, 0.62, 1.1) };
    case "saw": {
      const g = Math.sin(k * 3.4);
      R(-0.55 + g * 0.42, 0, -1 + g * 0.42);
      L2(-0.75, 0.1, -0.35);
      b.neck.rotation.x = 0.25;
      return { bend: 0.42, seat: 0 };
    }
    case "fish":
      R(-0.55, 0, -0.65 + 0.03 * idle);
      L2(-0.75, -0.2, -0.75);
      return { bend: 0.05, seat: 0 };
    case "read":
      R(0.05, 0.05, -0.2);
      L2(-0.2, -0.05, -1.95, -0.35);
      b.neck.rotation.set(-0.08, Math.sin(k * 0.8) * 0.22, 0.04);
      return { bend: 0.08, seat: 0 };
    case "play":
      R(-0.35, -0.02, -1.25 + Math.sin(k * 9) * 0.1, 0.45);
      L2(-0.55, 0.12, -1.35, -0.25);
      b.neck.rotation.set(0.12, 0.25, Math.sin(k * 2.2) * 0.1);
      b.trunk.rotation.z = Math.sin(k * 2.2) * 0.05;
      return { bend: 0.02, seat: 0 };
    case "dance": {
      const g = Math.sin(k * 5);
      R(-2.2 + g * 0.3, 0.35, -0.6);
      L2(-2.2 - g * 0.3, 0.35, -0.6);
      const s = Math.max(0, g) * 0.5, q = Math.max(0, -g) * 0.5;
      b.hipL.rotation.x = -s;
      b.kneeL.rotation.x = s * 1.6;
      b.hipR.rotation.x = -q;
      b.kneeR.rotation.x = q * 1.6;
      b.trunk.rotation.y = g * 0.3;
      return { bend: -0.04, seat: 0 };
    }
    case "sit":
      R(-0.36, -0.02, -0.46);
      L2(-0.36, -0.02, -0.46);
      return { bend: 0.06, seat: bench() };
    case "eat": {
      const g = Math.max(0, Math.sin(k * 0.9));
      R(-0.5 - g * 0.35, -0.05, -0.8 - g * 1.25, 0.2);
      L2(-0.45, 0, -0.7);
      b.neck.rotation.x = g * 0.1;
      return { bend: 0.08, seat: bench() };
    }
    case "pray":
      R(-0.62, -0.12, -1.5, 0.35);
      L2(-0.62, -0.12, -1.5, -0.35);
      b.neck.rotation.x = 0.38 + 0.05 * idle;
      return { bend: 0.1, seat: down(up * 0.97, 0.12, 1.62) };
    case "paint": {
      const g = Math.sin(k * 2.4);
      R(-1.75 + g * 0.4, 0.1, -0.55);
      L2(0.05, 0.08, -0.2);
      b.neck.rotation.x = -0.12;
      return { bend: 0, seat: 0 };
    }
    case "draw": {
      const g = Math.sin(k * 1.6);
      R(-0.95 + g * 0.35, -0.1, -0.6 - g * 0.3);
      L2(-0.95 - g * 0.35, -0.1, -0.6 + g * 0.3);
      return { bend: 0.28, seat: 0 };
    }
    case "carry":
      R(-0.42, -0.16, -1.1, 0.3);
      L2(-0.5, -0.24, -1.12, -0.35);
      return { bend: -0.04, seat: 0 };
    case "sack":
      R(-0.75, 0.25, -2.25, 0.2);
      return { bend: 0.24, seat: 0 };
    case "yoke":
      R(-0.35, 1, -1.3);
      L2(-0.35, 1, -1.3);
      return { bend: 0.06, seat: 0 };
    case "hoop":
      R(-0.65, 0, -0.35 + saw * 0.2);
      return { bend: 0.12, seat: 0 };
    default:
      return { bend: 0, seat: 0 };
  }
}
function animateFolk(r, p, t, near2 = true) {
  const { race, role, seed } = p.look, { bones: b, J } = r;
  const own = race.id === "dwarves" || race.id === "orcs" || race.id === "ogres" || race.id === "trolls";
  const size = p.scale * race.h * 1.78 * (0.96 + (seed >>> 5) % 9 / 100) / r.height * (role === "woman" ? 0.95 : 1), wide = own ? 1 : Math.max(0.92, Math.min(1.14, race.w / race.h));
  const sw = p.moving ? Math.cos(p.ph) : 0, idle = Math.sin(t * 1.7 + seed % 23), sway = p.moving ? Math.sin(p.ph) : idle * 0.16;
  const stance = resting[(Math.imul(seed, 73244475) >>> 19) % 8], rest = p.moving ? 0 : stance[0] * 0.105;
  r.mesh.position.set(p.x, p.y, p.z);
  r.mesh.rotation.y = p.a;
  r.mesh.scale.set(size * wide, size, size * wide);
  const thigh = J.hipL[1] - J.kneeL[1], shin = J.kneeL[1] - J.ankleL[1], leg = thigh + shin, far = p.scale * race.h / (size * wide);
  const low = p.moving ? 0.012 + 0.05 * leg * (1 - Math.sin(p.ph) ** 2) : 8e-3;
  for (const i of [0, 1]) {
    const S = i ? "L" : "R", s = i ? 1 : -1, ph = p.ph + i * Math.PI;
    const u = (ph / Math.PI % 2 + 2) % 2, swing = u > 1, stride = strideFor(p.look);
    const forward = p.moving ? stride * 0.5 * far * (swing ? -0.5 * Math.cos(Math.PI * (u - 1)) : 0.5 - u) : 0;
    const lift = p.moving && swing ? 0.12 * leg * Math.sin(Math.PI * (u - 1)) ** 2 : 0;
    const drop = leg - low - lift, d = Math.min(leg * 0.9995, Math.hypot(drop, forward));
    const hip = -Math.atan2(forward, drop) - Math.acos(Math.min(1, (thigh * thigh + d * d - shin * shin) / (2 * thigh * d))), knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (thigh * thigh + shin * shin - d * d) / (2 * thigh * shin))));
    b["hip" + S].position.y = J.hipL[1] - low;
    b["hip" + S].rotation.x = hip;
    b["knee" + S].rotation.x = knee;
    b["foot" + S].rotation.x = -hip - knee + (p.moving && swing ? 0.45 * Math.sin(Math.PI * (u - 1)) * (1.5 - u) : 0);
    const gesture = p.talking && i === 1 ? Math.max(0, Math.sin(t * 1.63 + seed % 19)) : 0;
    const carry = role === "guard" && i === 1 || p.torch && i === 0, up = i === 0 ? p.lift ?? 0 : 0;
    b["arm" + S].rotation.z = s * (0.02 + gesture * 0.28 + Math.abs(rest) * 0.2);
    b["arm" + S].rotation.x = carry ? i === 1 ? 0.04 : -0.19 - up * 1.38 : -0.36 * s * sw + 0.05 + rest * s * 0.6;
    b["fore" + S].rotation.x = carry ? -1.26 + up * 0.54 : role === "vendor" ? -0.74 + idle * 0.22 : -(p.moving ? 0.18 : stance[i + 1] * 0.7) - sw * 0.12 * s + idle * 0.028 - gesture * 1.27;
    b["fore" + S].rotation.y = -s * gesture * 0.3;
  }
  let bend = 0, seat = 0;
  if (p.act) {
    const w = working(r, p, t, idle);
    bend = w.bend;
    seat = w.seat;
  }
  b.trunk.position.y = r.hipY - low - seat + (p.moving ? 0 : 3e-3 * idle);
  b.trunk.position.x = -0.014 * sway + rest * 0.2;
  b.trunk.rotation.x = (p.moving ? 0.035 : 8e-3 * idle) + bend;
  b.trunk.rotation.z = -0.022 * sway + rest * 0.3;
  b.trunk.rotation.y = sw * 0.065 + (p.talking ? idle * 0.105 : p.moving ? 0 : stance[3] * 0.7);
  b.neck.rotation.x = (p.talking ? 0.065 : 0.017) * idle;
  b.neck.rotation.z = 0.014 * sway - rest * 0.2;
  b.neck.rotation.y = Math.sin(t * 0.87 + seed % 13) * (p.moving ? 0.13 : 0.4);
  const k = 1 / size, on = p.act === "sit" || p.act === "eat" ? { y: BENCH * k, x: 0.76 / (size * wide), z0: -0.225 * k, z1: 0.185 * k } : null, geo = r.mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal;
  let fresh = false;
  for (const c of r.cloths) if (c.far = !near2, c.update(b, r.mesh, t, on, 0.012)) {
    c.write(pos.array, nor.array);
    if (!fresh) {
      pos.clearUpdateRanges();
      nor.clearUpdateRanges();
    }
    pos.addUpdateRange(c.first * 3, c.count * 3);
    nor.addUpdateRange(c.first * 3, c.count * 3);
    fresh = true;
  }
  if (fresh) pos.needsUpdate = nor.needsUpdate = true;
}
function createCitizens(scene, capacity) {
  const map = citizenAtlas();
  const material = new T8.MeshLambertMaterial({ map, vertexColors: true, side: T8.DoubleSide });
  const cache = /* @__PURE__ */ new Map();
  const folks = /* @__PURE__ */ new Map(), waiting = /* @__PURE__ */ new Set();
  let sew = null, alive = true, broken = typeof Worker === "undefined";
  if (!broken) void Promise.all([folkTailor(), loadFolk()]).then(([s]) => {
    sew = s;
  }).catch((e) => {
    broken = true;
  });
  function release(r) {
    scene.remove(r.mesh);
    r.mesh.geometry.dispose();
    r.mesh.skeleton.dispose();
  }
  const hand = new T8.Vector3();
  const gear = /* @__PURE__ */ new WeakMap();
  function equip(f, act) {
    let g = gear.get(f);
    if (!g) {
      if (!act) return;
      const make = (bone2) => {
        const m = new T8.Mesh(void 0, folkKit().cloth);
        m.userData.shared = true;
        bone2.add(m);
        return m;
      };
      gear.set(f, g = { held: make(f.bones.foreR), worn: make(f.bones.trunk) });
      g.held.position.set(f.J.wristR[0] - f.J.elbowR[0], f.J.wristR[1] - f.J.elbowR[1] - 0.07, f.J.wristR[2] - f.J.elbowR[2] + 0.03);
      g.held.rotation.x = 0.9;
      const none = g;
      none.held.visible = none.worn.visible = false;
    }
    if (g.act === act) return;
    g.act = act;
    const h = act ? heldTool(act) : null, w = act ? wornLoad(act) : null;
    if (h) g.held.geometry = h;
    if (w) g.worn.geometry = w;
    g.held.visible = !!h;
    g.worn.visible = !!w;
  }
  const shown = (key) => folks.get(key)?.find((f) => f?.mesh.visible) ?? null;
  function folk(p, t, near2) {
    let pair2 = folks.get(p.key);
    if (pair2) folks.delete(p.key);
    else pair2 = [null, null];
    folks.set(p.key, pair2);
    const want = p.fine ? 1 : 0;
    if (!pair2[want] && sew && waiting.size < 3 && !waiting.has(p.key)) {
      waiting.add(p.key);
      sew(p.look, p.fine, (shape) => {
        waiting.delete(p.key);
        const now = folks.get(p.key);
        if (!alive || !shape || !now || now[want]) return;
        const f2 = now[want] = wearFolk(shape, folkKit());
        f2.mesh.visible = false;
        scene.add(f2.mesh);
      });
    }
    const f = pair2[want] ?? pair2[1 - want];
    if (!f) return;
    f.mesh.visible = true;
    equip(f, p.act);
    animateFolk(f, p, t, near2);
  }
  return {
    hand(key, target) {
      const f = shown(key);
      if (f) {
        f.bones.foreR.localToWorld(target.copy(hand.set(f.J.wristR[0] - f.J.elbowR[0], f.J.wristR[1] - f.J.elbowR[1] - 0.075, f.J.wristR[2] - f.J.elbowR[2] + 0.02)));
        return true;
      }
      const rig = cache.get(key);
      if (!rig?.mesh.visible) return false;
      rig.arms[0].elbow.localToWorld(target.set(-8e-3, -0.325, 0.033));
      return true;
    },
    visible(key) {
      return !!shown(key) || cache.get(key)?.mesh.visible === true;
    },
    show(list, t) {
      let built = 0, rank = 0;
      const start = performance.now();
      for (const r of cache.values()) r.mesh.visible = false;
      for (const pair2 of folks.values()) for (const f of pair2) if (f) f.mesh.visible = false;
      for (const p of list) {
        if (!broken && folkFits(p.look)) {
          folk(p, t, p.fine && rank++ < 6);
          continue;
        }
        let rig = cache.get(p.key);
        if (rig) cache.delete(p.key);
        if ((!rig || p.fine !== rig.fine) && (built === 3 || built > 0 && performance.now() - start > 3)) {
          if (!rig || rig.fine) {
            if (rig) cache.set(p.key, rig);
            continue;
          }
        } else if (!rig || p.fine !== rig.fine) {
          built++;
          if (rig) release(rig);
          rig = build(p.look, p.fine, material);
          scene.add(rig.mesh);
        }
        cache.set(p.key, rig);
        rig.mesh.visible = true;
        animate(rig, p, t);
      }
      while (cache.size > capacity * 2) {
        const key = cache.keys().next().value;
        release(cache.get(key));
        cache.delete(key);
      }
      while (folks.size > capacity * 2) {
        const key = folks.keys().next().value;
        folks.get(key).forEach((f) => f && freeFolk(f));
        folks.delete(key);
      }
    },
    dispose() {
      alive = false;
      cache.forEach(release);
      cache.clear();
      for (const pair2 of folks.values()) pair2.forEach((f) => f && freeFolk(f));
      folks.clear();
      material.dispose();
      map.dispose();
    }
  };
}
init_define_import_meta_env();
import * as T9 from "three";
import { mergeGeometries as mergeGeometries2 } from "three/examples/jsm/utils/BufferGeometryUtils.js";
function loft(rings, n, color = "#ffffff") {
  const pos = [], idx = [];
  for (const [x, y, z, w, d] of rings) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    pos.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n;
    idx.push(a, b, b + n, a, b + n, a + n);
  }
  const g = new T9.BufferGeometry();
  g.setAttribute("position", new T9.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint2(g, color);
}
function paint2(g, color) {
  const c = new T9.Color(color), n = g.getAttribute("position").count;
  g.setAttribute("color", new T9.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
  g.deleteAttribute("uv");
  return g;
}
var ball = (x, y, z, w, h, d, color = "#ffffff", n = 8) => paint2(new T9.SphereGeometry(1, n, Math.max(5, n - 2)).scale(w, h, d).translate(x, y, z), color);
function spike(a, b, w, d, bend = 0, color = "#ffffff") {
  const from = new T9.Vector3(...a), to = new T9.Vector3(...b), len = from.distanceTo(to);
  const g = loft([[0, 0, 0, w, d], [0, len * 0.4, bend, w * 0.74, d * 0.74], [0, len * 0.75, bend * 0.8, w * 0.4, d * 0.4], [0, len, 0, 3e-3, 3e-3]], 6, color);
  return g.applyQuaternion(new T9.Quaternion().setFromUnitVectors(new T9.Vector3(0, 1, 0), to.sub(from).normalize())).translate(from.x, from.y, from.z);
}
function join2(...parts) {
  const g = mergeGeometries2(parts);
  parts.forEach((p) => p.dispose());
  return g;
}
var pair = (f) => join2(...f(-1), ...f(1));
var farTorso = () => join2(
  loft([[0, 0.7, 0, 0.2, 0.15], [0, 0.84, 0, 0.185, 0.135], [0, 0.98, 5e-3, 0.158, 0.115], [0, 1.14, 0.01, 0.19, 0.13], [0, 1.27, 5e-3, 0.2, 0.125], [0, 1.345, 0, 0.15, 0.1], [0, 1.4, 0, 0.066, 0.062]], 10),
  ...[-1, 1].map((s) => loft([[s * 0.285, 0.8, 0.05, 0.034, 0.038], [s * 0.28, 0.92, 0.025, 0.044, 0.047], [s * 0.255, 1.08, 0, 0.053, 0.056], [s * 0.215, 1.24, 0, 0.064, 0.066], [s * 0.165, 1.335, 0, 0.05, 0.055], [s * 0.12, 1.36, 0, 3e-3, 3e-3]], 7, "#f1f1f1"))
);
var farHead = () => join2(
  loft([[0, 1.36, 0, 0.055, 0.055], [0, 1.44, 4e-3, 0.05, 0.052]], 7),
  loft([[0, 1.415, 0.03, 3e-3, 3e-3], [0, 1.43, 0.03, 0.045, 0.045], [0, 1.475, 0.018, 0.078, 0.085], [0, 1.54, 6e-3, 0.092, 0.104], [0, 1.6, 0, 0.09, 0.105], [0, 1.65, -5e-3, 0.062, 0.076], [0, 1.673, -5e-3, 3e-3, 3e-3]], 9),
  ...[-1, 1].map((s) => ball(s * 0.287, 0.755, 0.06, 0.032, 0.056, 0.04, "#ffffff", 6))
);
var farHair = () => loft([[0, 1.5, -0.055, 0.07, 0.06], [0, 1.555, -0.032, 0.1, 0.09], [0, 1.61, -0.016, 0.102, 0.108], [0, 1.655, -0.01, 0.078, 0.09], [0, 1.688, -0.01, 3e-3, 3e-3]], 9);
var farLong = () => loft([[0, 1.16, -0.13, 0.04, 0.02], [0, 1.27, -0.125, 0.085, 0.035], [0, 1.42, -0.095, 0.098, 0.05], [0, 1.56, -0.055, 0.098, 0.07], [0, 1.64, -0.03, 0.05, 0.05]], 8);
var farSkirt = () => loft([[0, 0.035, 0, 0.3, 0.27], [0, 0.22, 0, 0.272, 0.24], [0, 0.5, 0, 0.225, 0.185], [0, 0.74, 0, 0.19, 0.14], [0, 0.9, 0, 0.163, 0.12]], 12);
var farLeg = () => join2(
  loft([[0, -0.76, 0, 0.042, 0.048], [0, -0.56, -8e-3, 0.058, 0.064], [0, -0.4, 4e-3, 0.056, 0.06], [0, -0.18, 0, 0.076, 0.08], [0, 0, 0, 0.082, 0.088]], 7),
  ball(0, -0.785, 0.04, 0.05, 0.04, 0.115, "#8d7a68", 6)
);
var farGear = () => join2(
  loft([[0, 1.565, -5e-3, 0.118, 0.13], [0, 1.6, -5e-3, 0.112, 0.124], [0, 1.67, -5e-3, 0.082, 0.092], [0, 1.72, -5e-3, 3e-3, 3e-3]], 9, "#8a8a90"),
  loft([[0.32, 0, 0.1, 0.017, 0.017], [0.32, 2.2, 0.1, 0.015, 0.015]], 6, "#4a3522"),
  loft([[0.32, 2.18, 0.1, 0.012, 0.012], [0.32, 2.26, 0.1, 0.042, 0.014], [0.32, 2.46, 0.1, 3e-3, 3e-3]], 6, "#b8b8c0"),
  ball(-0.325, 0.98, 0.1, 0.03, 0.27, 0.2, "#7a2f2f", 9)
);
var FAR_FEATURES = {
  earsLong: () => pair((s) => [spike([s * 0.085, 1.535, 0], [s * 0.27, 1.65, -0.07], 0.034, 0.014)]),
  earsBig: () => pair((s) => [spike([s * 0.08, 1.53, 0], [s * 0.34, 1.58, -0.04], 0.058, 0.018)]),
  earsCat: () => pair((s) => [spike([s * 0.062, 1.635, 0], [s * 0.085, 1.77, 0], 0.042, 0.022)]),
  beard: () => loft([[0, 1.31, 0.085, 0.012, 0.012], [0, 1.38, 0.085, 0.05, 0.034], [0, 1.45, 0.066, 0.076, 0.056], [0, 1.5, 0.05, 0.08, 0.06]], 8),
  beardBig: () => loft([[0, 0.98, 0.15, 0.012, 0.012], [0, 1.12, 0.15, 0.07, 0.035], [0, 1.3, 0.115, 0.1, 0.048], [0, 1.43, 0.072, 0.092, 0.062], [0, 1.5, 0.05, 0.082, 0.062]], 9),
  horns: () => pair((s) => [spike([s * 0.055, 1.63, 0.02], [s * 0.1, 1.84, -0.03], 0.024, 0.024, 0.025, "#d8cdb0")]),
  hornsBig: () => pair((s) => [spike([s * 0.06, 1.62, 0], [s * 0.17, 1.95, -0.06], 0.042, 0.042, 0.06, "#d8cdb0")]),
  tail: () => spike([0, 0.88, -0.1], [0, 0.36, -0.75], 0.04, 0.04, -0.08),
  tailThick: () => spike([0, 0.86, -0.06], [0, 0.1, -1.05], 0.1, 0.1, -0.12),
  tusks: () => pair((s) => [spike([s * 0.036, 1.455, 0.1], [s * 0.045, 1.53, 0.122], 0.011, 0.011, 0, "#efe8d0")]),
  snout: () => join2(ball(0, 1.5, 0.125, 0.055, 0.042, 0.115), ball(0, 1.465, 0.105, 0.046, 0.022, 0.095, "#dcdcdc")),
  beak: () => spike([0, 1.53, 0.075], [0, 1.47, 0.25], 0.038, 0.03, 0.012, "#d9a441"),
  wings: () => pair((s) => [0, 1, 2, 3, 4].map((i) => spike([s * (0.08 + i * 0.035), 1.3 - i * 0.02, -0.12], [s * (0.72 - i * 0.1), 1.2 - i * 0.19, -0.32 + i * 0.015], 0.085, 0.012))),
  leaves: () => join2(...[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const a = i * 0.9;
    return spike([Math.sin(a) * 0.05, 1.62, Math.cos(a) * 0.05], [Math.sin(a) * 0.16, 1.8 + i % 3 * 0.035, Math.cos(a) * 0.16], 0.042, 0.014, 0, i % 2 ? "#4f8a38" : "#5f9a40");
  })),
  crab: () => join2(
    loft([[0, 0.8, 0, 0.3, 0.26], [0, 0.92, 0, 0.46, 0.38], [0, 1.08, 0, 0.44, 0.36], [0, 1.24, 0, 0.24, 0.2], [0, 1.28, 0, 3e-3, 3e-3]], 12),
    ...[-1, 1].map((s) => ball(s * 0.5, 1, 0.3, 0.075, 0.075, 0.2, "#ececec")),
    ...[-1, 1].map((s) => ball(s * 0.5, 1.02, 0.52, 0.12, 0.1, 0.15))
  )
};
init_define_import_meta_env();
var L = {
  any: ["Доброго дня.", "Погода сегодня хороша.", "Ищете ночлег? Спросите у ворот.", "Дорогу! Телега идёт!", "Говорят, цены опять выросли.", "Осторожнее на мостовой, скользко."],
  guard: ["Проходи, не задерживайся.", "На стене всё спокойно.", "Оружие держи в ножнах."],
  vendor: ["Свежий хлеб! Подходите!", "Лучшее сукно в городе!", "Для вас уступлю."],
  child: ["Догоняй!", "А я видел рыцаря!", "Мама зовёт домой."],
  dusk: ["Скоро закроют ворота.", "Пора зажигать фонари.", "Ночью лучше сидеть дома."]
};
function phrase(o) {
  const a = [...L.any, ...L[o.role] ?? [], ...L[o.role] ?? [], ...o.night > 0.35 ? [...L.dusk, ...L.dusk] : []];
  return a[Math.floor(o.rnd() * a.length)];
}
var CLOTHES = {
  gloom: ["#2a2630", "#3a3540", "#322a30", "#4a4048", "#3a3028", "#2e2e36"],
  church: ["#d8d2c2", "#8a8678", "#3f4f6a", "#a89f8a", "#6a7a8a", "#c9c2ae"],
  south: ["#b8553a", "#d9a23c", "#3f7a7a", "#8a3f5a", "#cdb88a", "#5a7a3a", "#c97a3a"],
  turf: ["#6a6a48", "#7d5f3a", "#4a5a3a", "#8a7a52", "#5a4a30"],
  stone: ["#5a4038", "#3f4a5a", "#6a5a40", "#4a4a4a", "#7a6a58"],
  empire: ["#7a3b2e", "#3f5f7a", "#6a7a3a", "#8a6a3a", "#5a4a6a", "#a8a08a", "#3f6a4a", "#9a5f3a"]
};
var GUARD = { styria: "#1e1a22", church: "#e6e0d0", south: "#7a2f2f", kalt: "#4a5230", argus: "#3a3a40", empire: "#8f2f2f" };
function createLife(o) {
  if (o.abandoned) {
    return { tick() {
    }, setSun() {
    }, setMarks() {
    }, pick: () => null, speak: () => null, setNews() {
    }, crying: () => null, stages: [], census: [], dispose() {
    } };
  }
  const { scene, streets, heightAt, doors, pois, gates, rnd: R } = o;
  const boards = [];
  const gridAt = (x, z) => {
    for (const b of boards) if ((b.x - x) ** 2 + (b.z - z) ** 2 < 5.3) return -1;
    return o.gridAt(x, z);
  };
  const lot = (n) => {
    let q = Math.imul(n ^ 625341585, 2654435761) >>> 0;
    q ^= q >>> 15;
    return (Math.imul(q, 2246822507) >>> 0) / 4294967296;
  };
  {
    const [hx, hz] = o.hub ?? o.center, clear = (x, z) => o.gridAt(x, z) === 0 && heightAt(x, z) > 0.2;
    const want = o.buildings < 10 ? 0 : Math.max(1, o.news?.length ?? 1);
    const found = [];
    for (let rr = 0; rr <= 44; rr += 2) for (let k = 0; k < (rr ? 14 : 1); k++) {
      const x = hx + Math.sin(k * 0.4488 + rr) * rr, z = hz + Math.cos(k * 0.4488 + rr) * rr, y = heightAt(x, z);
      let ok = clear(x, z);
      for (let j = 0; ok && j < 12; j++) for (const d of [1.2, 2.3]) {
        const xx = x + Math.sin(j * 0.5236) * d, zz = z + Math.cos(j * 0.5236) * d;
        if (!clear(xx, zz) || Math.abs(heightAt(xx, zz) - y) > 0.45) {
          ok = false;
          break;
        }
      }
      if (!ok || o.vendors.some((v2) => Math.hypot(v2.x - x, v2.z - z) < 4.5)) continue;
      for (let j = 0; j < 12; j++) {
        const a = j * 0.5236;
        let room = 0;
        for (let q = -2; q <= 2; q++) for (let d = 3; d <= 8; d += 1.25) if (clear(x + Math.sin(a + q * 0.28) * d, z + Math.cos(a + q * 0.28) * d)) room++;
        if (clear(x - Math.sin(a) * 2.8, z - Math.cos(a) * 2.8)) room += 2;
        found.push({ x, z, a, v: room - rr * 0.3 });
      }
    }
    found.sort((a, b) => b.v - a.v);
    for (const f of found) {
      if (boards.length >= want) break;
      if (boards.every((b) => Math.hypot(b.x - f.x, b.z - f.z) > 20)) boards.push(f);
    }
  }
  const dress = wardrobe(o.state ?? "", o.style);
  const clothes = CLOTHES[o.style] ?? CLOTHES.empire;
  const N = o.buildings;
  const inTheWay = (x, z) => {
    const v2 = gridAt(x, z);
    return v2 === -1 || v2 > N;
  };
  const trip = (a, b) => {
    const path = streets?.trip(a, b);
    return path ? detour(path, inTheWay) : null;
  };
  const pick2 = (a) => a[Math.floor(R() * a.length)];
  const disposable = [];
  const meshes = [];
  const pMat = new THREE11.MeshLambertMaterial({ vertexColors: true });
  disposable.push(pMat);
  const people = [];
  const total = o.population.reduce((a, q) => a + q.weight, 0) || 1;
  const drawRace = (filter) => {
    const list = filter ? o.population.filter((q) => filter(q.race)) : o.population;
    const sum = list.reduce((a, q) => a + q.weight, 0);
    let x = R() * sum;
    for (const q of list) {
      x -= q.weight;
      if (x <= 0) return q.race;
    }
    return list[0]?.race ?? o.population[0].race;
  };
  const guaranteed = N > 150 ? o.population.map((q) => q.race).slice(0, Math.min(o.population.length, 60)) : o.population.filter((q) => q.weight / total > 0.02).map((q) => q.race);
  const add = (kind, x, z, a, race = drawRace()) => {
    const small2 = kind === 2 /* Child */;
    const p = { kind, x, z, a, ph: R() * 6.28, speed: (1 + R() * 0.55) * (0.75 + race.h * 0.3), side: (0.12 + R() * 0.42) * (N > 150 ? 3.6 : 1.7), scale: small2 ? 0.62 : 0.94 + R() * 0.12, path: null, seg: 0, laneX: 0, laneZ: 0, pushX: 0, pushZ: 0, rest: 0, home: [x, z], inside: false, race, slots: [], shown: true, y: 0, wander: false, dx: x, dz: z, moving: false, look: null };
    if (small2) p.speed *= 1.25;
    people.push(p);
    return p;
  };
  const walkers = Math.min(o.mobile ? 160 : 1100, Math.round(N * (o.mobile ? 0.38 : 0.95)) + 16);
  const focusNow = new THREE11.Vector3(o.center[0], 0, o.center[1]);
  let nearR = Math.max(90, Math.min(220, o.radius * 0.6));
  const hub = o.hub ?? o.center;
  const central = doors.filter(([x, z]) => Math.hypot(x - hub[0], z - hub[1]) < Math.max(50, o.radius * 0.29));
  const busyDoor = () => pick2(central.length && R() < 0.58 ? central : doors);
  const nearDoor = () => {
    let d = busyDoor();
    for (let i = 0; i < 14; i++) {
      if (Math.hypot(d[0] - focusNow.x, d[1] - focusNow.z) < nearR) return d;
      d = busyDoor();
    }
    return d;
  };
  const turnBy = (da, dt) => Math.max(-dt * 5, Math.min(dt * 5, da * Math.min(1, dt * 6)));
  const settle = (p) => {
    p.x += p.laneX;
    p.z += p.laneZ;
    p.laneX = p.laneZ = 0;
  };
  const nextTrip = (p, teleport = !p.path) => {
    if (!streets || !doors.length) return;
    if (!teleport) settle(p);
    const from = teleport ? nearDoor() : [p.x, p.z];
    const roll = R();
    let to = roll < 0.15 && pois.length ? pick2(pois) : nearDoor();
    if (roll >= 0.15 && roll < 0.8) for (let i = 0; i < 20; i++) {
      const d = pick2(doors);
      if (Math.hypot(d[0] - from[0], d[1] - from[1]) < 45) {
        to = d;
        break;
      }
    }
    const path = trip(from, to);
    if (!teleport) {
      if (!path && p.path) for (let i = 0, back = p.path.slice(), n = back.length / 2; i < n; i++) {
        p.path[i * 2] = back[(n - 1 - i) * 2];
        p.path[i * 2 + 1] = back[(n - 1 - i) * 2 + 1];
      }
      else p.path = path;
      p.seg = 0;
      if (!p.path) p.wander = true;
      return;
    }
    p.path = path ?? trip(nearDoor(), nearDoor()) ?? trip(pick2(doors), pick2(doors));
    p.seg = 0;
    p.laneX = p.laneZ = 0;
    if (p.path) {
      p.x = p.path[0];
      p.z = p.path[1];
    }
  };
  for (let i = 0; i < walkers && doors.length; i++) {
    const r = R();
    const race = i < guaranteed.length ? guaranteed[i] : drawRace();
    const p = add(r < 0.42 ? 0 /* Man */ : r < 0.86 ? 1 /* Woman */ : 2 /* Child */, 0, 0, 0, race);
    nextTrip(p);
    if (!p.path) {
      const d = busyDoor();
      p.wander = true;
      p.x = d[0];
      p.z = d[1];
      p.a = R() * 6.283;
      continue;
    }
    if (i % 5 < 3) {
      p.wander = true;
      const d = busyDoor();
      p.x = d[0];
      p.z = d[1];
      p.a = R() * 6.283;
      p.path = null;
      continue;
    }
    p.seg = Math.floor(R() * (p.path.length / 2 - 1)) * 2;
    p.x = p.path[p.seg];
    p.z = p.path[p.seg + 1];
  }
  for (const v2 of o.vendors) add(4 /* Vendor */, v2.x, v2.z, v2.a);
  const guardRace = (r) => r.h >= 0.72 && !r.feats?.includes("wings") && !r.feats?.includes("crab");
  for (const g of gates) for (const sd of [-1, 1]) {
    const x = g[0] + sd * 1.6, z = g[1] + sd * 1.1;
    if (gridAt(x, z) === 0) add(3 /* Guard */, x, z, R() * 6.28, drawRace(guardRace));
  }
  const unstick = (p) => {
    for (let r = 1.5; r <= 12; r += 1.5) for (let k = 0; k < 12; k++) {
      const a = k / 12 * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (gridAt(x, z) === 0 && groundY(x, z) >= 0.2) {
        p.x = x;
        p.z = z;
        p.a = a;
        return;
      }
    }
  };
  const patrols = Math.min(o.mobile ? 8 : 30, Math.floor(N / 40));
  for (let i = 0; i < patrols; i++) {
    const p = add(3 /* Guard */, 0, 0, 0, drawRace(guardRace));
    nextTrip(p);
    if (!p.path) {
      people.pop();
      continue;
    }
    p.speed = 1.05;
  }
  const beats = o.beats ?? [], rank = o.rank ?? 0;
  const watch = Math.min(beats.length, (o.mobile ? 8 : 18) + rank * (o.mobile ? 6 : 24));
  for (let i = 0; i < watch; i++) {
    const beat = beats[Math.floor(i * beats.length / watch)];
    const leg = Math.floor(R() * Math.max(1, beat.length - 1)), u = beat.length > 1 ? R() : 0;
    const A = beat[leg], B = beat[Math.min(beat.length - 1, leg + 1)];
    const p = add(3 /* Guard */, A[0] + (B[0] - A[0]) * u, A[2] + (B[2] - A[2]) * u, Math.atan2(A[0] - o.center[0], A[2] - o.center[1]), drawRace(guardRace));
    p.beat = beat;
    p.leg = leg;
    p.dir = 1;
    p.side = 0;
    p.speed = 0.95;
    p.high = A[1] + (B[1] - A[1]) * u;
  }
  const squads = N < 170 || !streets ? 0 : Math.min(o.mobile ? 2 : 8, 1 + rank + Math.floor(N / 900));
  for (let q = 0; q < squads; q++) {
    const lead = add(3 /* Guard */, 0, 0, 0, drawRace(guardRace));
    nextTrip(lead);
    if (!lead.path) {
      people.pop();
      break;
    }
    lead.speed = 1.15;
    lead.side = 0;
    lead.scale = 1.03;
    lead.trail = [];
    for (let j = 0; j < 6 + rank * 2; j++) {
      const p = add(3 /* Guard */, lead.x, lead.z, lead.a, lead.race);
      p.lead = lead;
      p.back = 1.7 + Math.floor(j / 2) * 1.35;
      p.side = j % 2 ? 0.55 : -0.55;
      p.scale = 0.98;
      p.speed = 1.15;
    }
  }
  if (N >= 40 && o.vendors.length) {
    const v2 = o.vendors[Math.floor(o.vendors.length / 2)];
    const x = v2.x + Math.sin(v2.a) * 5.85, z = v2.z + Math.cos(v2.a) * 5.85;
    if (gridAt(x, z) === 0 && heightAt(x, z) > 0.2) add(3 /* Guard */, x, z, v2.a + Math.PI * 0.78, drawRace(guardRace));
  }
  const stops = meetingPlaces(pois, o.vendors, (x, z) => gridAt(x, z) === 0 && heightAt(x, z) >= 0.2);
  let served = 0;
  for (const p of people) {
    if (served >= Math.min(stops.length, Math.ceil(walkers * 0.15))) break;
    if (!p.wander || p.kind === 2 /* Child */ || p.race.h > 1.4 || p.race.id === "vampires") continue;
    const stop = stops[served++];
    p.stop = stop;
    p.x = stop.x;
    p.z = stop.z;
    p.a = stop.a;
    p.wander = false;
  }
  const free = (x, z) => gridAt(x, z) === 0 && heightAt(x, z) > 0.2;
  const available = people.filter((p) => p.wander && p.kind !== 2 /* Child */ && p.race.h < 1.4 && p.race.id !== "vampires");
  const hubs = [hub];
  for (const v2 of o.vendors) if (hubs.every(([x, z]) => Math.hypot(v2.x - x, v2.z - z) > 26)) hubs.push([v2.x, v2.z]);
  const circles2 = gatherings(hubs, stops, free, Math.min(o.mobile ? 4 : 15, Math.ceil(walkers / 31)));
  for (const circle2 of circles2) {
    if (available.length < circle2.length) break;
    for (const spot of circle2) Object.assign(available.pop(), spot, { wander: false, talking: true });
  }
  const spots = [];
  const roomy = (x, z, a, ahead) => {
    for (const [d, w] of [[0, 0], [0, 0.6], [0, -0.6], [ahead * 0.6, 0.5], [ahead * 0.6, -0.5], [ahead, 0]]) {
      const xx = x + Math.sin(a) * d + Math.cos(a) * w, zz = z + Math.cos(a) * d - Math.sin(a) * w;
      if (!free(xx, zz) || Math.abs(heightAt(xx, zz) - heightAt(x, z)) > 0.35) return false;
    }
    return spots.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > 9) && stops.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > 9) && boards.every((b) => Math.hypot(b.x - x, b.z - z) > 9);
  };
  const trades = ["sweep", "chop", "wash", "hammer", "saw", "dig", "sit", "paint", "draw", "eat", "sweep", "read", "play", "dance", "pray", "chop", "sit", "wash", "spar"];
  const wantSpots = Math.min(o.mobile ? 26 : 130, Math.max(4, Math.round(N * 0.4)));
  const byHub = [...doors].sort((a, b) => Math.hypot(a[0] - hub[0], a[1] - hub[1]) - Math.hypot(b[0] - hub[0], b[1] - hub[1]));
  for (let i = 0; i < wantSpots * 3 && spots.length < wantSpots && byHub.length; i++) {
    const act = trades[spots.length % trades.length], d = byHub[Math.floor((i % 2 ? lot(i) : lot(i) ** 2.4) * byHub.length)], central2 = act === "play" || act === "dance" || act === "read";
    const [cx, cz] = central2 ? [hub[0] + (lot(i * 7) - 0.5) * 44, hub[1] + (lot(i * 7 + 1) - 0.5) * 44] : d;
    for (let k = 0; k < 10; k++) {
      const q = lot(i * 31 + k) * 6.283, rr = 1.4 + k * 0.35, x = cx + Math.sin(q) * rr, z = cz + Math.cos(q) * rr, a = act === "sweep" ? q + 1.2 : act === "sit" || act === "eat" ? Math.atan2(hub[0] - x, hub[1] - z) : q;
      if (!roomy(x, z, a, act === "sweep" || act === "sit" || act === "eat" ? 0.8 : 1.3)) continue;
      spots.push({ act, x, z, a, busy: false });
      if (act === "spar") {
        const x2 = x + Math.sin(a) * 1.7, z2 = z + Math.cos(a) * 1.7;
        if (free(x2, z2)) spots.push({ act, x: x2, z: z2, a: a + Math.PI, busy: false });
      }
      if (act === "play") for (const e of [-0.5, 0.5]) {
        const x2 = x + Math.sin(a + e) * 3, z2 = z + Math.cos(a + e) * 3;
        if (free(x2, z2)) spots.push({ act: "dance", x: x2, z: z2, a: a + e + Math.PI, busy: false });
      }
      break;
    }
  }
  for (let i = 0, got = 0; i < 700 && got < (o.mobile ? 3 : 9); i++) {
    const q = lot(i + 9e3) * 6.283, d = o.radius * (0.2 + lot(i + 9500) * 1), x = o.center[0] + Math.cos(q) * d, z = o.center[1] + Math.sin(q) * d;
    if (x < 3 || z < 3 || x > o.size[0] - 3 || z > o.size[1] - 3 || !free(x, z)) continue;
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785;
      if (heightAt(x + Math.sin(a) * 2.4, z + Math.cos(a) * 2.4) < -0.05 && spots.every((s) => Math.hypot(s.x - x, s.z - z) > 6)) {
        spots.push({ act: "fish", x, z, a, busy: false });
        got++;
        break;
      }
    }
  }
  const fits = (p, act) => act === "hammer" || act === "chop" || act === "saw" || act === "spar" ? p.kind === 0 /* Man */ || act === "spar" && p.kind === 3 /* Guard */ : act === "wash" ? p.kind === 1 /* Woman */ : true;
  const loads = ["carry", "sack", "yoke", void 0, void 0, void 0];
  const nextJob = (p) => {
    const j = p.job;
    if (j.spot) j.spot.busy = false;
    j.spot = null;
    p.act = void 0;
    let best = null, bd = 1e9;
    for (let i = 0; i < 14; i++) {
      const q = spots[Math.floor(R() * spots.length)];
      if (q.busy || !fits(p, q.act)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 6 && d < bd) {
        bd = d;
        best = q;
      }
    }
    if (!best) {
      j.left = 4;
      return;
    }
    best.busy = true;
    j.spot = best;
    j.left = 90 + R() * 170;
    j.load = p.kind === 0 /* Man */ || p.kind === 1 /* Woman */ ? loads[Math.floor(R() * loads.length)] : void 0;
    if (p.kind === 1 /* Woman */ && j.load === "sack") j.load = "carry";
    p.path = trip([p.x, p.z], [best.x, best.z]);
    p.seg = 0;
    p.laneX = p.laneZ = 0;
    p.rest = 0;
    if (!p.path) {
      best.busy = false;
      j.spot = null;
      j.left = 4;
    }
  };
  {
    const hands = people.filter((p) => p.wander && (p.kind === 0 /* Man */ || p.kind === 1 /* Woman */) && p.race.h < 1.4 && p.race.id !== "vampires" && !p.talking);
    let i = 0;
    for (const q of spots) {
      const at = hands.findIndex((p2, k) => k >= 0 && fits(p2, q.act));
      if (at < 0) break;
      if (i++ % 6 === 5) continue;
      const p = hands.splice(at, 1)[0];
      q.busy = true;
      Object.assign(p, { wander: false, path: null, x: q.x, z: q.z, a: q.a, act: q.act, inside: false, rest: 0, job: { spot: q, left: 40 + R() * 200 } });
    }
    let kids = 0;
    for (const p of people) if (p.kind === 2 /* Child */ && p.wander && kids++ % 2 === 0) p.act = "hoop";
    let walk = 0;
    for (const p of people) if (p.path && !p.job && (p.kind === 0 /* Man */ || p.kind === 1 /* Woman */) && walk++ % 5 === 0) p.act = p.kind === 1 /* Woman */ ? walk % 2 ? "carry" : "yoke" : walk % 2 ? "sack" : "carry";
  }
  const stages = boards.map((b, i) => {
    const man = add(0 /* Man */, b.x, b.z, b.a, [...o.population].filter((q) => guardRace(q.race)).sort((c, d) => d.weight - c.weight)[0]?.race ?? drawRace());
    man.crier = true;
    man.scale = 1.03;
    man.side = 0;
    man.speed = 1.1;
    return { ...b, y: heightAt(b.x, b.z), man, phase: "cry", clock: i * 1.5, line: 0, way: 0, news: o.news?.[i] ?? null, crowd: [] };
  });
  const onStage = (s, x, z) => [s.x + Math.cos(s.a) * x + Math.sin(s.a) * z, s.z - Math.sin(s.a) * x + Math.cos(s.a) * z];
  const gather = (s, now) => {
    const size = Math.min(o.mobile ? 9 : 26, 5 + Math.floor(walkers * 0.2)), idle = people.filter((p) => (p.wander || p.path && !p.job && !p.trail) && !p.hear && !p.crier && !p.lead && !p.stop && !p.talking && p.kind !== 3 /* Guard */ && p.kind !== 4 /* Vendor */ && p.race.id !== "vampires");
    idle.sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z));
    let n = 0;
    for (let row = 0; row < 5 && n < size; row++) for (let k = 0; k < 7 + row * 2 && n < size; k++) {
      const spread2 = 1.7, a = s.a + ((k + 0.5) / (7 + row * 2) - 0.5) * spread2 + (lot(row * 40 + k) - 0.5) * 0.1, d = 3.7 + row * 1.15 + (lot(row * 77 + k * 3) - 0.5) * 0.45;
      const x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d;
      if (!free(x, z) || lot(row * 13 + k * 5) < 0.12) continue;
      const p = idle[n];
      if (!p) break;
      if (!now && Math.hypot(p.x - x, p.z - z) > 60) {
        n = size;
        break;
      }
      n++;
      if (!now) settle(p);
      const way = now ? null : trip([p.x, p.z], [x, z]);
      if (!now && !way) continue;
      p.hear = { x, z, a: a + Math.PI, stage: s, there: now };
      p.act = now ? "listen" : void 0;
      p.wander = false;
      p.inside = false;
      p.rest = 0;
      p.laneX = p.laneZ = 0;
      p.seg = 0;
      if (now) {
        p.x = x;
        p.z = z;
        p.a = a + Math.PI;
        p.path = null;
      } else p.path = way;
      s.crowd.push(p);
    }
  };
  const dismiss = (s) => {
    for (const p of s.crowd) {
      p.hear = void 0;
      p.act = void 0;
      p.path = null;
      p.wander = false;
      nextTrip(p, false);
      p.rest = R() * 5;
    }
    s.crowd = [];
  };
  for (const s of stages) {
    const [x, z] = onStage(s, PODIUM.stand[0], PODIUM.stand[1]);
    Object.assign(s.man, { x, z, a: s.a, high: s.y + PODIUM.h, act: "cry" });
    if (s.news) gather(s, true);
  }
  const preach = (s, dt, awake) => {
    const p = s.man, route = [PODIUM.foot, PODIUM.step, PODIUM.stand].map((q) => onStage(s, q[0], q[1])), high = [s.y, s.y + PODIUM.h, s.y + PODIUM.h];
    if (s.phase === "wait") {
      p.act = void 0;
      s.clock -= dt;
      if (s.clock <= 6 && !s.crowd.length && awake && s.news) gather(s, false);
      if (s.clock <= 0 && awake && s.news) {
        s.phase = "up";
        s.way = 0;
      }
      return false;
    }
    if (s.phase === "cry") {
      p.act = "cry";
      p.a += turnBy(Math.atan2(Math.sin(s.a - p.a), Math.cos(s.a - p.a)), dt);
      s.clock += dt;
      const text2 = s.news?.lines[s.line] ?? "";
      if (s.clock > 3.2 + text2.length * 0.062) {
        s.clock = 0;
        s.line++;
        for (const q of s.crowd) if (q.hear?.there) q.act = lot(s.line * 97 + Math.round(q.x * 31)) < 0.22 ? "cheer" : "listen";
      }
      if (!s.news || s.line >= s.news.lines.length || !awake) {
        s.phase = "down";
        s.way = 0;
        s.line = 0;
        s.clock = 0;
        dismiss(s);
      }
      return false;
    }
    p.act = void 0;
    const order = s.phase === "up" ? [0, 1, 2] : [2, 1, 0], from = order[s.way], to = order[s.way + 1];
    if (to === void 0) {
      if (s.phase === "up") {
        s.phase = "cry";
        s.line = 0;
        s.clock = 0;
      } else {
        s.phase = "wait";
        s.clock = 22 + R() * 16;
      }
      return false;
    }
    const dx = route[to][0] - p.x, dz = route[to][1] - p.z, l = Math.hypot(dx, dz), st = 1.05 * dt, whole = Math.hypot(route[to][0] - route[from][0], route[to][1] - route[from][1]) || 1;
    if (l <= st) {
      p.x = route[to][0];
      p.z = route[to][1];
      p.high = high[to];
      s.way++;
    } else {
      p.x += dx / l * st;
      p.z += dz / l * st;
      p.a += turnBy(Math.atan2(Math.sin(Math.atan2(dx, dz) - p.a), Math.cos(Math.atan2(dx, dz) - p.a)), dt);
      p.high = high[to] + (high[from] - high[to]) * Math.min(1, l / whole);
    }
    return true;
  };
  const posts = [...o.lamps ?? []].sort((a, b) => Math.hypot(a.x - hub[0], a.z - hub[1]) - Math.hypot(b.x - hub[0], b.z - hub[1]));
  let keepers = 0;
  for (const lamp of posts) {
    if (keepers >= (o.mobile ? 3 : 9)) break;
    const a = Math.atan2(lamp.x - hub[0], lamp.z - hub[1]);
    const stop = meetingPlaces([], [{ ...lamp, a: a + Math.PI, x: lamp.x + 2.35 * Math.sin(a), z: lamp.z + 2.35 * Math.cos(a) }], free)[0];
    if (!stop) continue;
    const keeper = add(0 /* Man */, stop.x, stop.z, stop.a, drawRace(guardRace));
    keeper.stop = stop;
    keeper.lamplighter = true;
    stop.wait = 1 + keepers++ * 0.81;
  }
  for (const p of people) if (p.wander && p.act !== "hoop") {
    p.wander = false;
    nextTrip(p, true);
    if (!p.path) {
      p.wander = true;
      continue;
    }
    p.seg = Math.floor(R() * (p.path.length / 2 - 1)) * 2;
    p.x = p.path[p.seg];
    p.z = p.path[p.seg + 1];
  }
  const occupied = /* @__PURE__ */ new Set();
  const cellKey = (x, z) => Math.round(x) + ":" + Math.round(z);
  for (const p of people) if (!p.wander) occupied.add(cellKey(p.x, p.z));
  for (const p of people) if (p.wander) {
    if (occupied.has(cellKey(p.x, p.z))) {
      for (let k = 0; k < 18; k++) {
        const a = p.a + k * 2.4, r = 1.15 + k * 0.14;
        const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
        if (occupied.has(cellKey(x, z)) || gridAt(x, z) !== 0 || heightAt(x, z) < 0.2) continue;
        p.x = x;
        p.z = z;
        break;
      }
    }
    occupied.add(cellKey(p.x, p.z));
  }
  const inst = (g, n, shadow = false) => {
    const m = new THREE11.InstancedMesh(g, pMat, Math.max(1, n));
    m.count = n;
    m.frustumCulled = false;
    m.castShadow = shadow;
    scene.add(m);
    meshes.push(m);
    disposable.push(g);
    return m;
  };
  const part2 = (f) => {
    const b = new Bucket();
    f(b);
    return b.geometry();
  };
  const torsoG = farTorso(), skirtG = farSkirt(), legG = farLeg(), headG = farHead(), hairG = farHair(), longG = farLong(), gearG = farGear();
  const FEAT = Object.fromEntries(Object.entries(FAR_FEATURES).map(([k, f]) => [k, f()]));
  const FEAT_NAMES = Object.keys(FEAT);
  const skirted = (p) => p.kind === 1 /* Woman */ && !p.race.feats?.some((f) => f === "crab" || f === "snout" || f === "beak" || f === "leaves");
  const guards = people.filter((p) => p.kind === 3 /* Guard */);
  const longHaired = people.filter((p) => p.kind === 1 /* Woman */ && !p.race.bald && !p.race.feats?.includes("crab"));
  const col = new THREE11.Color();
  const featOf = (p) => p.look?.high ? ["wings"] : (p.race.feats ?? []).filter((f) => !((f === "beard" || f === "beardBig") && p.kind !== 0 /* Man */ && p.kind !== 3 /* Guard */ && p.kind !== 4 /* Vendor */));
  people.forEach((p, i) => {
    const r = p.race;
    const skin = pick2(r.skin), hc = pick2(r.hair);
    const role = p.kind === 1 /* Woman */ ? "woman" : p.kind === 2 /* Child */ ? "child" : p.kind === 3 /* Guard */ ? "guard" : p.kind === 4 /* Vendor */ ? "vendor" : "man";
    const cl = pick2(r.cloth ?? clothes);
    const legs2 = r.feats?.some((f) => ["snout", "beak", "crab", "leaves"].includes(f)) || r.id === "tabaxi" ? skin : "#3a332c";
    p.look = dress({ race: r, role, skin, hair: hc, cloth: role === "guard" ? GUARD[o.style] ?? GUARD.empire : cl, legs: legs2, skirt: null, seed: i * 2654435761 >>> 0 });
    if (p.crier) {
      const c = stages.find((s) => s.man === p)?.news?.colors ?? ["#7a2a26", "#e0c070"];
      Object.assign(p.look, { calling: "знать", cloth: c[0], trim: "#e0b84a", sash: c[1], high: false, skirt: null });
    }
    if (p.lamplighter) Object.assign(p.look, { calling: "фонарщик", cloth: "#bb7029", high: false, skirt: null });
  });
  for (const p of people) if (skirted(p)) {
    const color = pick2(p.race.cloth ?? clothes);
    p.look.skirt ??= color;
  }
  const robes = people.filter((p) => p.look.skirt);
  const torso = inst(torsoG, people.length), skirt = inst(skirtG, robes.length);
  const legs = inst(legG, (people.length - robes.length) * 2);
  const head = inst(headG, people.length), hair = inst(hairG, people.length);
  const gear = inst(gearG, guards.length), longM = inst(longG, longHaired.length);
  const featCount = /* @__PURE__ */ new Map();
  people.forEach((p) => featOf(p).forEach((f) => featCount.set(f, (featCount.get(f) ?? 0) + 1)));
  const featMeshes = /* @__PURE__ */ new Map();
  for (const f of FEAT_NAMES) {
    const n = featCount.get(f);
    if (n) featMeshes.set(f, inst(FEAT[f], n, f === "wings" || f === "crab"));
    else FEAT[f].dispose();
  }
  const featList = [...featMeshes.keys()];
  const featUsed = /* @__PURE__ */ new Map();
  const leg2 = /* @__PURE__ */ new Map();
  let lIdx = 0;
  people.forEach((p, i) => {
    const { skin, hair: hc, cloth, legs: legC, race: r } = p.look;
    torso.setColorAt(i, col.set(cloth));
    head.setColorAt(i, col.set(skin));
    hair.setColorAt(i, col.set(p.kind === 3 /* Guard */ ? "#55555c" : r.bald ? skin : hc));
    if (!p.look.skirt) {
      leg2.set(p, lIdx);
      legs.setColorAt(lIdx++, col.set(legC));
      legs.setColorAt(lIdx++, col.set(legC));
    }
    p.slots = featOf(p).map((f) => {
      const slot = featUsed.get(f) ?? 0;
      featUsed.set(f, slot + 1);
      const m = featMeshes.get(f);
      if (f === "beard" || f === "beardBig" || f === "wings") m.setColorAt(slot, col.set(hc));
      else if (f === "horns" || f === "hornsBig" || f === "tusks" || f === "leaves" || f === "beak") m.setColorAt(slot, col.set("#ffffff"));
      else m.setColorAt(slot, col.set(skin));
      return [featList.indexOf(f), slot];
    });
  });
  robes.forEach((p, i) => skirt.setColorAt(i, col.set(p.look.skirt)));
  const DETAIL = o.mobile ? 14 : 48;
  const CLOSE = o.mobile ? 4 : 12;
  const DETAIL_R = o.mobile ? 34 : 65;
  const detailed = createCitizens(scene, DETAIL);
  const close = /* @__PURE__ */ new Set();
  let near2 = [];
  let nearCheck = 0;
  const lastFocus = new THREE11.Vector3(Infinity, 0, Infinity);
  longHaired.forEach((p, i) => longM.setColorAt(i, col.set(p.look.hair)));
  guards.forEach((_, i) => gear.setColorAt(i, col.set("#ffffff")));
  const skirtIdx = new Map(robes.map((p, i) => [p, i]));
  const longIdx = new Map(longHaired.map((p, i) => [p, i]));
  const gearIdx = new Map(guards.map((p, i) => [p, i]));
  const shadeG = new THREE11.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const soft8 = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const u = Math.abs((i % 32 + 0.5) / 16 - 1), v2 = 1 - (Math.floor(i / 32) + 0.5) / 32, S = THREE11.MathUtils.smoothstep;
    soft8[i * 4 + 3] = 255 * (1 - S(u, 0.25, 1)) * S(v2, 0, 0.22) * (1 - S(v2, 0.3, 1));
  }
  const shadeT = new THREE11.DataTexture(soft8, 32, 32);
  shadeT.magFilter = shadeT.minFilter = THREE11.LinearFilter;
  shadeT.needsUpdate = true;
  const shadeMat = new THREE11.MeshBasicMaterial({ color: "#0d0c14", map: shadeT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 });
  const shades = new THREE11.InstancedMesh(shadeG, shadeMat, people.length + 90);
  shades.count = 0;
  shades.frustumCulled = false;
  shades.name = "Тени прохожих";
  scene.add(shades);
  meshes.push(shades);
  disposable.push(shadeG, shadeMat, shadeT);
  const sunWay = { x: 0.7, z: -0.7, long: 0.8 };
  const S0 = new THREE11.Vector3(), SX = new THREE11.Vector3(), SY = new THREE11.Vector3(), SZ = new THREE11.Vector3(), SM = new THREE11.Matrix4();
  const shade2 = (x, y, z, w, h) => {
    if (shades.count >= people.length + 90) return;
    const long = Math.min(1.9, h * sunWay.long), fx = x + sunWay.x * long, fz = z + sunWay.z * long;
    let end = gridAt(fx, fz) === 0 ? groundY(fx, fz) : y, reach = long;
    if (gridAt(fx, fz) !== 0 || Math.abs(end - y) > long * 0.7) {
      end = y;
      reach = 0.15;
    }
    const r = w * 0.5;
    SZ.set(sunWay.x * (reach + r * 2), end - y, sunWay.z * (reach + r * 2));
    SX.set(sunWay.z * w, 0, -sunWay.x * w);
    SY.crossVectors(SZ, SX).normalize();
    S0.set(x - sunWay.x * r, y + 0.07, z - sunWay.z * r);
    shades.setMatrixAt(shades.count++, SM.makeBasis(SX, SY, SZ).setPosition(S0));
  };
  const discG = new THREE11.CircleGeometry(0.62, 14);
  discG.rotateX(-Math.PI / 2);
  const discMat = new THREE11.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false });
  const discs = new THREE11.InstancedMesh(discG, discMat, Math.max(1, people.length));
  discs.count = people.length;
  discs.frustumCulled = false;
  discs.visible = false;
  discs.renderOrder = 5;
  people.forEach((p, i) => discs.setColorAt(i, col.set(p.race.mark)));
  scene.add(discs);
  meshes.push(discs);
  disposable.push(discG, discMat);
  const carts = [], HITCH = 2.7, HIDES = ["#93674a", "#7a5540", "#b99a76", "#b5afa8", "#5d4b42", "#a2765a"];
  if (streets && N > 60 && doors.length) {
    const from = gates.length ? gates : doors.slice(0, 6);
    const to = pois.length ? pois : doors;
    const count = Math.min(o.mobile ? 2 : 7, Math.floor(N / 60) + 1);
    for (let i = 0; i < count; i++) {
      const path = trip(pick2(from), pick2(to));
      if (!path || path.length < 12) continue;
      const seg = Math.floor(R() * (path.length / 2 - 1)) * 2;
      const a = Math.atan2(path[seg + 2] - path[seg], path[seg + 3] - path[seg + 1]);
      carts.push({ path, seg, x: path[seg], z: path[seg + 1], a, along: R() * 9, bx: path[seg] - Math.sin(a) * HITCH, bz: path[seg + 1] - Math.cos(a) * HITCH, rest: 0, side: 0, load: i % 3, hide: pick2(HIDES), go: 0 });
    }
  }
  const frames = [0, 1, 2].map((q) => inst(cartFrame(q), carts.filter((c) => c.load === q).length));
  const wheels = inst(cartWheel(), carts.length * 2);
  const horses = inst(horseBody(), carts.length), thighF = inst(horseThigh(false), carts.length * 2), thighH = inst(horseThigh(true), carts.length * 2), shins = inst(horseShin(), carts.length * 4);
  horses.name = "Лошади";
  const cartMeshes = [...frames, wheels, horses, thighF, thighH, shins];
  const beasts = [];
  const small = Math.min(o.mobile ? 24 : 70, Math.round(N * 0.35) + 6);
  for (let i = 0; i < small && doors.length; i++) {
    const d = pick2(doors);
    beasts.push({ x: d[0] + (R() - 0.5) * 5, z: d[1] + (R() - 0.5) * 5, a: R() * 6.28, v: 0, rest: R() * 3, type: R() < 0.8 ? 0 : 1, home: d });
  }
  for (let i = 0, g = 0; g < (o.mobile ? 2 : 5) && i < 400; i++) {
    const a = R() * 6.283, d = o.radius * (1.1 + R() * 0.9);
    const x = o.center[0] + Math.cos(a) * d, z = o.center[1] + Math.sin(a) * d;
    if (x < 0 || z < 0 || x > o.size[0] || z > o.size[1] || gridAt(x, z) !== 0 || heightAt(x, z) < 0.5) continue;
    const type = R() < 0.7 ? 2 : 3;
    for (let k = 0; k < 7; k++) beasts.push({ x: x + (R() - 0.5) * 14, z: z + (R() - 0.5) * 14, a: R() * 6.28, v: 0, rest: R() * 8, type, home: [x, z] });
    g++;
  }
  for (let i = 0; i < (o.mobile ? 12 : 32); i++) {
    const [cx, cz] = hubs[Math.floor(i / 8) % hubs.length];
    const a = i * 2.4, r = 5 + i % 6, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    if (free(x, z)) beasts.push({ x, z, a, v: 0, rest: i % 4, type: i % 5 ? 5 : 4, home: [x, z] });
  }
  const GEO = [part2(hen), part2((b) => quadruped(b, false)), part2(sheep), part2(cow), part2(cat), part2(pigeon)].map(soft);
  const paws = inst(part2((b) => b.cyl(0, -0.31, 0, 0.027, 0.32, 6, "#eeeeee", 0.041)), beasts.filter((b) => b.type === 1).length * 4);
  const TINT = [["#e8e0d0", "#c9843a", "#3a3a3a", "#a85a30"], ["#6e4a2c", "#3a3028", "#b8a888"], ["#e6e0d2", "#d8d2c4", "#c9c2b2"], ["#7a5a3c", "#d8cdbc", "#3a3028"]];
  TINT.push(["#ffffff", "#beb7b0"], ["#ffffff", "#dfdfef"]);
  const bm = GEO.map((g, t) => inst(g, beasts.filter((b) => b.type === t).length));
  bm[4].name = "Кошки";
  bm[5].name = "Голуби";
  const byType = GEO.map((_, t) => beasts.filter((b) => b.type === t));
  const tints = byType.map((list, t) => list.map(() => new THREE11.Color(pick2(TINT[t]))));
  const carriers = [...guards, ...people.filter((p) => p.lamplighter)];
  const lit = /* @__PURE__ */ new Set();
  const handles = inst(part2((b) => {
    b.cyl(0, -0.96, 0, 0.026, 0.91, 6, "#593824", 0.042);
    b.cyl(0, -0.14, 0, 0.055, 0.14, 7, "#342c27", 0.085);
  }), carriers.length);
  handles.name = "Факелы";
  const fire = inst(part2((b) => b.cyl(0, 0, 0, 0.078, 0.26, 6, "#ffb43a", 0)), carriers.length);
  fire.material = new THREE11.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposable.push(fire.material);
  const torchGeo = new THREE11.BufferGeometry();
  const torchPos = new Float32Array(carriers.length * 3);
  torchGeo.setAttribute("position", new THREE11.BufferAttribute(torchPos, 3));
  const torchMat = new THREE11.PointsMaterial({ map: o.dot, color: "#ffa04a", size: 3.4, transparent: true, opacity: 0, depthWrite: false, blending: THREE11.AdditiveBlending, fog: false });
  const torchPts = new THREE11.Points(torchGeo, torchMat);
  torchPts.frustumCulled = false;
  scene.add(torchPts);
  disposable.push(torchGeo, torchMat);
  const solid = (g, name) => {
    const m = new THREE11.Mesh(g, pMat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    fixtures.push(m);
    disposable.push(g);
  };
  const fixtures = [];
  for (const s of stages) {
    const c = s.news?.colors ?? ["#7a2a26", "#e0c070"];
    solid(podium(c[0], c[1]).rotateY(s.a).translate(s.x, s.y, s.z), "Помост глашатая");
  }
  for (const act of new Set(spots.map((q) => q.act))) {
    const g = placeProps(act), list = spots.filter((q) => q.act === act);
    if (!g) continue;
    const m = inst(g, list.length, true), k = new THREE11.Matrix4();
    m.receiveShadow = true;
    m.name = "Утварь: " + TASKS[act].name;
    list.forEach((q, i) => m.setMatrixAt(i, k.makeRotationY(q.a).setPosition(q.x, heightAt(q.x, q.z), q.z)));
    m.computeBoundingSphere();
    m.frustumCulled = true;
  }
  const M2 = new THREE11.Matrix4(), Q = new THREE11.Quaternion(), Q2 = new THREE11.Quaternion(), Pos = new THREE11.Vector3(), Sc = new THREE11.Vector3(), UP = new THREE11.Vector3(0, 1, 0), RX = new THREE11.Vector3(1, 0, 0), L2 = new THREE11.Vector3();
  const axle = new THREE11.Matrix4();
  const ZERO = new THREE11.Matrix4().makeScale(0, 0, 0);
  const ID = new THREE11.Quaternion();
  const groundY = (x, z) => heightAt(x, z);
  const hideProxy = (i, p) => {
    torso.setMatrixAt(i, ZERO);
    head.setMatrixAt(i, ZERO);
    hair.setMatrixAt(i, ZERO);
    const si = skirtIdx.get(p), li = longIdx.get(p), gi = gearIdx.get(p), l2 = leg2.get(p);
    if (si !== void 0) skirt.setMatrixAt(si, ZERO);
    if (li !== void 0) longM.setMatrixAt(li, ZERO);
    if (l2 !== void 0) {
      legs.setMatrixAt(l2, ZERO);
      legs.setMatrixAt(l2 + 1, ZERO);
    }
    if (gi !== void 0) gear.setMatrixAt(gi, ZERO);
    for (const [m, s] of p.slots) featMeshes.get(featList[m]).setMatrixAt(s, ZERO);
  };
  const index = new Map(people.map((p, i) => [p, i]));
  let nightNow = 0;
  const crowdCells = /* @__PURE__ */ new Map();
  const spread = (dt, focus, boost) => {
    if (boost > 3) return;
    crowdCells.clear();
    const R2 = (o.mobile ? 40 : 75) ** 2, near3 = [];
    for (const p of people) {
      if (!p.shown || p.high !== void 0 || (p.dx - focus.x) ** 2 + (p.dz - focus.z) ** 2 > R2) {
        p.pushX *= 0.9;
        p.pushZ *= 0.9;
        continue;
      }
      const k = Math.floor(p.dx) * 8191 + Math.floor(p.dz), c = crowdCells.get(k);
      c ? c.push(p) : crowdCells.set(k, [p]);
      near3.push(p);
    }
    for (const p of near3) {
      const fixed = !p.moving && (!!p.job || !!p.hear || !!p.stop || !!p.crier || p.kind === 4 /* Vendor */), mine = 0.34 * p.race.w * p.scale;
      let fx = 0, fz = 0;
      const i = Math.floor(p.dx), j = Math.floor(p.dz);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of crowdCells.get((i + a) * 8191 + j + b) ?? []) {
        if (q === p || p.lead && (q === p.lead || q.lead === p.lead)) continue;
        let dx = p.dx - q.dx, dz = p.dz - q.dz, l = Math.hypot(dx, dz);
        const need = mine + 0.34 * q.race.w * q.scale + 0.06;
        if (l >= need) continue;
        if (l < 0.02) {
          dx = Math.cos(p.ph + p.speed * 9);
          dz = Math.sin(p.ph + p.speed * 9);
          l = 1;
        }
        const k = (need - l) / l;
        fx += dx * k;
        fz += dz * k;
        if (p.moving) {
          const s = 0.5 * (need - l);
          fx += Math.cos(p.a) * s;
          fz -= Math.sin(p.a) * s;
        }
      }
      for (const c of carts) {
        const ax = c.x - c.bx, az = c.z - c.bz, l = Math.hypot(ax, az) || 1, ux = ax / l, uz = az / l, ox = uz * c.side, oz = -ux * c.side, rx = p.dx - c.bx - ox, rz = p.dz - c.bz - oz, u = rx * ux + rz * uz, v2 = rx * uz - rz * ux;
        if (u < -1.7 || u > 4.9 || Math.abs(v2) > 1.35) continue;
        const s = (v2 < 0 ? -1 : 1) * (1.35 - Math.abs(v2));
        fx += uz * s * 1.6;
        fz -= ux * s * 1.6;
      }
      if (fixed) {
        fx *= 0.12;
        fz *= 0.12;
      }
      const pull = fx || fz ? 0 : 0.7;
      let nx = p.pushX + fx * Math.min(1, dt * 7) - p.pushX * Math.min(1, dt * pull), nz = p.pushZ + fz * Math.min(1, dt * 7) - p.pushZ * Math.min(1, dt * pull);
      const sx = nx - p.pushX, sz = nz - p.pushZ, sl = Math.hypot(sx, sz), max = 1.3 * dt;
      if (sl > max) {
        nx = p.pushX + sx / sl * max;
        nz = p.pushZ + sz / sl * max;
      }
      const far = Math.hypot(nx, nz);
      if (far > 1.8) {
        nx *= 1.8 / far;
        nz *= 1.8 / far;
      }
      if (gridAt(p.x + p.laneX + nx, p.z + p.laneZ + nz) === 0 || Math.hypot(nx, nz) < Math.hypot(p.pushX, p.pushZ)) {
        p.pushX = nx;
        p.pushZ = nz;
      }
    }
  };
  const tick = (dt, t, night, focus, boost) => {
    focusNow.copy(focus);
    nightNow = night;
    const body2 = 1 + (boost - 1) * 0.1;
    nearR = Math.min(o.radius * 1.4, 70 + 16 * boost * boost + (boost > 1 ? 60 : 0));
    for (let c = 0; c < 14 && people.length; c++) {
      const i = Math.floor(R() * people.length), p = people[i];
      if (!p.path && !p.wander || p.trail || p.job || p.hear || i % 6 === 0) continue;
      if (Math.hypot(p.x - focus.x, p.z - focus.z) < nearR * 1.8) continue;
      if (p.wander) {
        const d = nearDoor();
        p.x = d[0];
        p.z = d[1];
        p.inside = true;
        p.rest = 0.5 + R() * 4;
        continue;
      }
      nextTrip(p, true);
      if (p.path) {
        const seg = Math.floor(R() * Math.max(0, p.path.length / 2 - 1)) * 2;
        if (boost > 2 || Math.hypot(p.path[seg] - focus.x, p.path[seg + 1] - focus.z) > 60) {
          p.seg = seg;
          p.x = p.path[seg];
          p.z = p.path[seg + 1];
          p.inside = true;
          p.rest = 0.1;
        } else {
          p.inside = true;
          p.rest = 0.5 + R() * 4;
        }
      }
    }
    spread(dt, focus, boost);
    const out = night > 0.55;
    fire.count = handles.count = shades.count = 0;
    shadeMat.opacity = 0.66 - 0.3 * night;
    lit.clear();
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      let moving = false;
      const hiddenByNight = p.lamplighter ? night < 0.08 || night > 0.92 : p.race.id === "vampires" ? !out : out && (p.stop || p.talking || p.job || p.crier || p.hear || p.kind === 4 /* Vendor */ || p.kind === 2 /* Child */ || p.kind !== 3 /* Guard */ && i % 4 !== 0);
      const stage = p.crier ? stages.find((s) => s.man === p) : void 0;
      if (stage) moving = preach(stage, dt, !out);
      else if (p.hear?.there) {
      } else if ((p.hear || p.job) && !p.path) {
        const to = p.hear ?? p.job.spot;
        if (!to) {
          p.job.left -= dt;
          if (p.job.left <= 0) nextJob(p);
        } else {
          const dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz), st = p.speed * dt;
          if (l > st && l > 0.02) {
            p.x += dx / l * st;
            p.z += dz / l * st;
            const da = Math.atan2(Math.sin(Math.atan2(dx, dz) - p.a), Math.cos(Math.atan2(dx, dz) - p.a));
            p.a += turnBy(da, dt);
            moving = true;
            p.act = p.job?.load;
          } else {
            const da = Math.atan2(Math.sin(to.a - p.a), Math.cos(to.a - p.a));
            p.a += Math.max(-dt * 3, Math.min(dt * 3, da));
            if (Math.abs(da) > 0.05) p.act = void 0;
            else if (p.hear) {
              p.hear.there = true;
              p.act = "listen";
            } else {
              p.act = p.job.spot.act;
              p.job.left -= dt;
              if (p.job.left <= 0) nextJob(p);
            }
          }
        }
      } else if (p.beat) {
        if (p.rest > 0) p.rest -= dt;
        else if (p.beat.length > 1) {
          const to = p.beat[p.leg + (p.dir === 1 ? 1 : 0)], dx = to[0] - p.x, dz = to[2] - p.z, l = Math.hypot(dx, dz), st = p.speed * dt;
          if (l <= st) {
            p.x = to[0];
            p.z = to[2];
            p.high = to[1];
            const n = p.leg + p.dir;
            if (n < 0 || n >= p.beat.length - 1) {
              p.dir = p.dir === 1 ? -1 : 1;
              p.rest = 3 + R() * 9;
              p.a = Math.atan2(p.x - o.center[0], p.z - o.center[1]);
            } else p.leg = n;
          } else {
            p.x += dx / l * st;
            p.z += dz / l * st;
            p.high += (to[1] - p.high) * st / l;
            p.a = Math.atan2(dx, dz);
            moving = true;
          }
        }
      } else if (p.lead) {
        const tr = p.lead.trail, k = Math.max(0, tr.length - 2 - Math.round(p.back / 0.35) * 2);
        if (tr.length > 3) {
          const j = Math.min(k + 4, tr.length - 2), hx = tr[j] - tr[k], hz = tr[j + 1] - tr[k + 1], l = Math.hypot(hx, hz);
          if (l > 0.05) {
            let da = Math.atan2(hx, hz) - p.a;
            while (da > Math.PI) da -= 6.283;
            while (da < -Math.PI) da += 6.283;
            p.a += turnBy(da, dt);
          }
          const gx = tr[k] + Math.cos(p.a) * p.side - p.x, gz = tr[k + 1] - Math.sin(p.a) * p.side - p.z, g = Math.hypot(gx, gz);
          const st = g > 9 ? g : Math.min(g, p.speed * 1.5 * dt);
          if (g > 0.02) {
            p.x += gx / g * st;
            p.z += gz / g * st;
          }
          moving = p.lead.moving && g > 0.02;
        }
      } else if (p.stop) moving = visit(p, p.stop, dt);
      else if (p.rest > 0) p.rest -= dt;
      else if (p.wander) {
        p.inside = false;
        p.aim ??= p.a;
        const off = Math.atan2(Math.sin(p.aim - p.a), Math.cos(p.aim - p.a));
        p.a += Math.max(-dt * 3.4, Math.min(dt * 3.4, off));
        const st = p.speed * dt, ax = Math.sin(p.a), az = Math.cos(p.a);
        if (Math.abs(off) > 0.7) {
        } else if (gridAt(p.x + ax * 1.6, p.z + az * 1.6) !== 0 || groundY(p.x + ax * 1.6, p.z + az * 1.6) < 0.2) {
          if (gridAt(p.x, p.z) !== 0 && gridAt(p.x, p.z) !== -3) unstick(p);
          for (let k = 0; k < 8; k++) {
            p.aim = p.a + (R() < 0.5 ? -1 : 1) * (0.8 + R() * 2.3);
            if (gridAt(p.x + Math.sin(p.aim) * 3, p.z + Math.cos(p.aim) * 3) === 0) break;
          }
          if (R() < 0.3) p.rest = 1 + R() * 4;
        } else {
          p.x += ax * st;
          p.z += az * st;
          moving = true;
          if (R() < dt * 0.25) p.aim += (R() - 0.5) * 1.2;
          if (R() < dt * 0.04) p.rest = 2 + R() * 7;
        }
      } else if (p.path) {
        const tx = p.path[p.seg + 2], tz = p.path[p.seg + 3], turn = tx === void 0 || Math.hypot(tx - p.x, tz - p.z) < 0.3 ? 1 : Math.max(0.12, Math.cos(Math.atan2(tx - p.x, tz - p.z) - p.a));
        let left = p.speed * dt * turn;
        while (left > 0 && p.path) {
          const nx = p.path[p.seg + 2], nz = p.path[p.seg + 3];
          if (nx === void 0) {
            if (p.hear || p.job) {
              p.path = null;
              p.x += p.laneX;
              p.z += p.laneZ;
              p.laneX = p.laneZ = 0;
              break;
            }
            p.inside = p.kind !== 3 /* Guard */ && R() < 0.6;
            p.rest = p.inside ? 3 + R() * 18 : 2 + R() * 8;
            const keep = p.path;
            nextTrip(p, p.inside);
            if (!p.path) p.path = keep;
            break;
          }
          const dx = nx - p.x, dz = nz - p.z, l = Math.hypot(dx, dz);
          if (l <= left || l < 1e-3) {
            p.x = nx;
            p.z = nz;
            p.seg += 2;
            left -= l;
          } else {
            p.x += dx / l * left;
            p.z += dz / l * left;
            left = 0;
            let da = Math.atan2(dx, dz) - p.a;
            while (da > Math.PI) da -= 6.283;
            while (da < -Math.PI) da += 6.283;
            p.a += turnBy(da, dt);
            moving = true;
          }
        }
        if (p.job && moving) p.act = p.job.load;
        if (moving) p.inside = false;
      }
      const gone = hiddenByNight || p.inside && p.rest > 0;
      p.shown = !gone;
      const si = skirtIdx.get(p), li = longIdx.get(p), gi = gearIdx.get(p), l2 = leg2.get(p);
      if (gone) {
        hideProxy(i, p);
        if (discs.visible) discs.setMatrixAt(i, ZERO);
        continue;
      }
      if (p.path && moving) {
        let side = p.side;
        for (let q = 0; q < 3 && side; q++) {
          if (gridAt(p.x + Math.cos(p.a) * side, p.z - Math.sin(p.a) * side) === 0) break;
          side = q < 2 ? side * 0.5 : 0;
        }
        const ox = Math.cos(p.a) * side - p.laneX, oz = -Math.sin(p.a) * side - p.laneZ;
        const k = Math.min(1, dt * 0.7 / (Math.hypot(ox, oz) || 1));
        p.laneX += ox * k;
        p.laneZ += oz * k;
      }
      const x = p.x + p.laneX + p.pushX, z = p.z + p.laneZ + p.pushZ;
      if (moving) {
        const metres = Math.min(Math.hypot(x - p.dx, z - p.dz), dt * (p.speed + 0.7));
        p.ph = (p.ph + 2 * Math.PI * metres / (strideFor(p.look) * p.race.h * p.scale)) % (2 * Math.PI);
      }
      p.y = p.high ?? groundY(x, z);
      if (p.trail) {
        const n = p.trail.length;
        if (!n || Math.hypot(x - p.trail[n - 2], z - p.trail[n - 1]) > 0.35) p.trail.push(x, z);
        if (p.trail.length > 160) p.trail.splice(0, 40);
      }
      const y = p.y + (moving ? Math.abs(Math.sin(p.ph)) * 0.04 : 0);
      p.dx = x;
      p.dz = z;
      if (boost < 4 && (x - focus.x) ** 2 + (z - focus.z) ** 2 < (o.mobile ? 70 : 170) ** 2) shade2(x, p.y, z, 0.72 * p.race.w * p.scale, 1.7 * p.race.h * p.scale);
      p.moving = moving;
      Q.setFromAxisAngle(UP, p.a);
      const sh = p.scale * p.race.h * body2, sw = p.scale * p.race.w * body2;
      Sc.set(sw, sh, sw);
      Pos.set(x, y, z);
      M2.compose(Pos, Q, Sc);
      torso.setMatrixAt(i, M2);
      head.setMatrixAt(i, M2);
      hair.setMatrixAt(i, M2);
      if (si !== void 0) skirt.setMatrixAt(si, M2);
      if (li !== void 0) longM.setMatrixAt(li, M2);
      for (const [m, s] of p.slots) featMeshes.get(featList[m]).setMatrixAt(s, M2);
      if (gi !== void 0) gear.setMatrixAt(gi, M2);
      if ((p.lamplighter || gi !== void 0) && night > 0.08 && boost < 4 && (x - focus.x) ** 2 + (z - focus.z) ** 2 < (o.mobile ? 75 : 125) ** 2) {
        const raise = p.lamplighter && !moving && p.stop?.back === 0 && p.stop.wait > 0.35;
        p.lift = THREE11.MathUtils.damp(p.lift ?? 0, raise ? 1 : 0, 7, dt);
        lit.add(p);
      }
      if (l2 !== void 0) {
        const swing = moving ? Math.cos(p.ph) * 0.34 : 0;
        for (const sd of [-1, 1]) {
          Q2.setFromAxisAngle(RX, swing * sd);
          Q2.premultiply(Q);
          L2.set(sd * 0.11 * sw, 0.82 * sh, 0).applyQuaternion(Q).add(Pos);
          M2.compose(L2, Q2, Sc);
          legs.setMatrixAt(l2 + (sd > 0 ? 1 : 0), M2);
        }
      }
      if (discs.visible) {
        const dk = Math.max(boost, 1.2) * Math.max(0.8, p.race.w);
        Sc.set(dk, 1, dk);
        Pos.set(x, y + 0.12, z);
        M2.compose(Pos, ID, Sc);
        discs.setMatrixAt(i, M2);
      }
    }
    nearCheck -= dt;
    if (nearCheck <= 0 || lastFocus.distanceToSquared(focus) > 16 || boost >= 2.2 && near2.length) {
      lastFocus.copy(focus);
      nearCheck = 0.14;
      near2 = boost < 2.2 ? people.filter((p) => p.shown && p.look && (p.dx - focus.x) ** 2 + (p.dz - focus.z) ** 2 < DETAIL_R * DETAIL_R).sort((a, b) => (a.dx - focus.x) ** 2 + (a.dz - focus.z) ** 2 - ((b.dx - focus.x) ** 2 + (b.dz - focus.z) ** 2)).slice(0, DETAIL) : [];
      const previous = new Set(close);
      close.clear();
      for (const p of near2) {
        if (close.size >= CLOSE) break;
        const radius = (previous.has(p) ? 11 : 9) * Math.max(1, p.race.h);
        if ((p.dx - focus.x) ** 2 + (p.dz - focus.z) ** 2 < radius * radius) close.add(p);
      }
    }
    const live = near2.filter((p) => p.shown);
    detailed.show(live.map((p) => ({ key: p, act: p.act === "hoop" && !p.moving ? void 0 : p.act, fine: close.has(p), talking: p.talking, torch: lit.has(p), lift: lit.has(p) ? p.lift : 0, look: p.look, x: p.dx, y: p.y, z: p.dz, a: p.a, scale: p.scale, moving: p.moving, ph: p.ph })), t);
    for (const p of live) if (detailed.visible(p)) hideProxy(index.get(p), p);
    if (discs.visible) discs.instanceMatrix.needsUpdate = true;
    longM.instanceMatrix.needsUpdate = true;
    for (const m of featMeshes.values()) m.instanceMatrix.needsUpdate = true;
    for (const m of [torso, head, hair, skirt, legs, gear]) m.instanceMatrix.needsUpdate = true;
    for (const p of lit) {
      const scale = p.scale * body2;
      if (!detailed.hand(p, L2)) {
        Q.setFromAxisAngle(UP, p.a);
        L2.set(-0.26 * p.race.w, 0.99 * p.race.h, 0.28 * p.race.h).multiplyScalar(scale).applyQuaternion(Q);
        L2.x += p.dx;
        L2.y += p.y;
        L2.z += p.dz;
      }
      const lift = p.lift ?? 0;
      Pos.set(0, 0.84 * scale, 0);
      if (p.lamplighter && lift > 0) {
        Pos.lerp(Sc.set(p.dx + Math.sin(p.a) * 0.99 - L2.x, p.y + 2.73 - L2.y, p.dz + Math.cos(p.a) * 0.99 - L2.z), lift);
      }
      Sc.set(scale, Pos.length() / 0.84, scale);
      L2.add(Pos);
      Q.setFromUnitVectors(UP, Pos.normalize());
      handles.setMatrixAt(handles.count++, axle.compose(L2, Q, Sc));
      L2.toArray(torchPos, fire.count * 3);
      Sc.y = scale * (1 + Math.sin(t * 16 + fire.count) * 0.24);
      fire.setMatrixAt(fire.count++, axle.compose(L2, ID, Sc));
    }
    torchGeo.setDrawRange(0, fire.count);
    fire.instanceMatrix.needsUpdate = handles.instanceMatrix.needsUpdate = true;
    torchPts.visible = fire.count > 0;
    torchMat.opacity = night * 0.85;
    torchGeo.attributes.position.needsUpdate = true;
    for (const m of cartMeshes) m.count = 0;
    carts.forEach((c, me) => {
      const seen = boost <= 4 && (c.x - focus.x) ** 2 + (c.z - focus.z) ** 2 <= (o.mobile ? 115 : 210) ** 2;
      if (c.rest > 0) {
        c.rest -= dt;
        c.go = Math.max(0, c.go - dt * 1.6);
        if (c.rest <= 0) {
          const next = trip([c.x, c.z], pick2(R() < 0.5 && gates.length ? gates : pois.length ? pois : doors));
          if (next && next.length > 11) {
            c.path = next;
            c.seg = 0;
          } else c.rest = 4;
        }
      } else {
        const nx = c.path[c.seg + 2], nz = c.path[c.seg + 3];
        if (nx === void 0) c.rest = 6 + R() * 10;
        else {
          const want = Math.atan2(nx - c.x, nz - c.z), off = Math.atan2(Math.sin(want - c.a), Math.cos(want - c.a)), ax = Math.sin(c.a), az = Math.cos(c.a);
          const blocked = carts.some((q, j) => j !== me && [[q.x, q.z], [q.bx, q.bz]].some(([x, z]) => {
            const d = (x - c.x) * ax + (z - c.z) * az;
            return d > 0.5 && d < 5.4 && Math.abs((x - c.x) * az - (z - c.z) * ax) < 1.5;
          }) && (Math.cos(q.a - c.a) > 0.2 || j < me));
          c.go += ((blocked ? 0 : 1) - c.go) * Math.min(1, dt * 2);
          const st = 1.45 * c.go * Math.max(0.25, Math.cos(off)) * dt;
          c.a += Math.max(-dt * 0.9, Math.min(dt * 0.9, off * Math.min(1, dt * 3))) * (0.3 + 0.7 * c.go);
          const l = Math.hypot(nx - c.x, nz - c.z);
          if (l <= Math.max(st, 0.5)) c.seg += 2;
          else {
            const k = Math.abs(off) > 1.2 ? 0.35 : 1;
            c.x += (Math.sin(c.a) * (1 - k * 0.6) + (nx - c.x) / l * k * 0.6) * st;
            c.z += (Math.cos(c.a) * (1 - k * 0.6) + (nz - c.z) / l * k * 0.6) * st;
          }
          c.along += st;
          const hx = c.x - c.bx, hz = c.z - c.bz, h = Math.hypot(hx, hz) || 1;
          c.bx = c.x - hx / h * HITCH;
          c.bz = c.z - hz / h * HITCH;
        }
      }
      if (!seen) return;
      const yaw = Math.atan2(c.x - c.bx, c.z - c.bz), yH = groundY(c.x, c.z), yC = groundY(c.bx, c.bz), step2 = c.along * 2.05;
      const rx = Math.cos(yaw), rz = -Math.sin(yaw), clear = gridAt(c.x + rx * 2.2, c.z + rz * 2.2) === 0 && gridAt(c.bx + rx * 2.2, c.bz + rz * 2.2) === 0;
      c.side += ((clear ? 0.9 : 0) - c.side) * Math.min(1, dt * 0.8);
      const sx = rx * c.side, sz = rz * c.side;
      Sc.setScalar(body2);
      Q.setFromAxisAngle(UP, yaw).multiply(Q2.setFromAxisAngle(RX, -Math.atan2(yH - yC, HITCH)));
      M2.compose(Pos.set(c.bx + sx, yC, c.bz + sz), Q, Sc);
      const f = frames[c.load];
      f.setMatrixAt(f.count++, M2);
      for (const d of [-1, 1]) {
        L2.set(d * 0.78, 0.62, 0).applyMatrix4(M2);
        Q2.setFromAxisAngle(RX, c.along / 0.62).premultiply(Q);
        wheels.setMatrixAt(wheels.count++, axle.compose(L2, Q2, Sc));
      }
      const i = horses.count, bob = Math.sin(step2 * 2) * 0.018 * c.go;
      Q.setFromAxisAngle(UP, c.a * 0.5 + (c.a + Math.atan2(Math.sin(yaw - c.a), Math.cos(yaw - c.a))) * 0.5);
      M2.compose(Pos.set(c.x + sx, yH + bob, c.z + sz), Q, Sc);
      horses.setMatrixAt(i, M2);
      horses.setColorAt(i, col.set(c.hide));
      horses.count++;
      shade2(c.bx + sx, yC, c.bz + sz, 2.2, 1.5);
      shade2(c.x + sx, yH, c.z + sz, 1.3, 1.7);
      for (let j = 0; j < 4; j++) {
        const side = j % 2 ? 1 : -1, hind = j > 1, ph = step2 + (hind ? 0 : Math.PI / 2) + (side > 0 ? Math.PI : 0), swing = Math.sin(ph) * 0.36 * c.go, lift = Math.max(0, Math.cos(ph)) * c.go, m = hind ? thighH : thighF;
        L2.set(side * 0.17, 1.03, hind ? -0.56 : 0.55).applyMatrix4(M2);
        Q2.setFromAxisAngle(RX, -swing - (hind ? 0 : lift * 0.22)).premultiply(Q);
        m.setMatrixAt(m.count, axle.compose(L2, Q2, Sc));
        m.setColorAt(m.count++, col);
        L2.set(0, -0.5, hind ? -0.08 : 0).applyMatrix4(axle);
        Q2.setFromAxisAngle(RX, -swing * 0.55 + lift * (hind ? 0.55 : 0.8)).premultiply(Q);
        shins.setMatrixAt(shins.count, axle.compose(L2, Q2, Sc));
        shins.setColorAt(shins.count++, col);
      }
    });
    for (const m of cartMeshes) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    byType.forEach((list, t2) => {
      bm[t2].count = 0;
      list.forEach((b, original) => {
        if (b.rest > 0) b.rest -= dt;
        else {
          const step2 = (t2 === 0 || t2 === 4 ? 0.5 : t2 === 1 ? 1.5 : 0.28) * dt;
          const nx = b.x + Math.sin(b.a) * step2, nz = b.z + Math.cos(b.a) * step2;
          const far = Math.hypot(nx - b.home[0], nz - b.home[1]) > (t2 === 2 || t2 === 3 ? 22 : 9);
          if (far || gridAt(nx + Math.sin(b.a) * 0.6, nz + Math.cos(b.a) * 0.6) !== 0) b.a += 1 + R() * 2.5;
          else {
            b.x = nx;
            b.z = nz;
            b.v += step2;
          }
          if (R() < dt * 0.5) {
            b.rest = 1 + R() * (t2 > 1 ? 14 : 5);
            b.a += (R() - 0.5) * 2.5;
          }
        }
        const range = (t2 >= 4 ? 54 : t2 < 2 ? 110 : 290) * (o.mobile ? 0.53 : 1);
        if (out && (t2 < 2 || t2 === 5) || boost >= (t2 >= 4 ? 2 : 4) || (b.x - focus.x) ** 2 + (b.z - focus.z) ** 2 > range ** 2) return;
        const i = bm[t2].count++;
        bm[t2].setColorAt(i, tints[t2][original]);
        Q.setFromAxisAngle(UP, b.a);
        Pos.set(b.x, groundY(b.x, b.z), b.z);
        Sc.setScalar(body2);
        M2.compose(Pos, Q, Sc);
        bm[t2].setMatrixAt(i, M2);
        if (t2 > 1) shade2(b.x, Pos.y, b.z, t2 === 2 || t2 === 3 ? 1.1 : 0.4, t2 === 2 || t2 === 3 ? 0.8 : 0.25);
        if (t2 === 1) for (let j = 0; j < 4; j++) {
          const side = j % 2 ? 1 : -1, front = j < 2 ? 1 : -1;
          paws.setColorAt(4 * i + j, tints[t2][original]);
          L2.set(side * 0.076, 0.31, front * 0.21).applyMatrix4(M2);
          Q2.setFromAxisAngle(RX, b.rest > 0 ? 0 : side * front * 0.38 * Math.sin(b.v * 12)).premultiply(Q);
          paws.setMatrixAt(4 * i + j, axle.compose(L2, Q2, Sc));
        }
      });
      bm[t2].instanceMatrix.needsUpdate = true;
      if (bm[t2].instanceColor) bm[t2].instanceColor.needsUpdate = true;
      if (t2 === 1) {
        paws.count = bm[t2].count * 4;
        paws.instanceMatrix.needsUpdate = true;
        if (paws.instanceColor) paws.instanceColor.needsUpdate = true;
      }
    });
    shades.instanceMatrix.needsUpdate = true;
  };
  tick(1e-3, 0, 0, focusNow, 1);
  const census = o.population.map((q) => ({ race: q.race, count: people.filter((p) => p.race === q.race).length })).filter((q) => q.count > 0).sort((a, b) => b.count - a.count);
  const ROLE = { [0 /* Man */]: "горожанин", [1 /* Woman */]: "горожанка", [2 /* Child */]: "ребёнок", [3 /* Guard */]: "стражник", [4 /* Vendor */]: "торговец" };
  const SROLE = { [0 /* Man */]: "man", [1 /* Woman */]: "woman", [2 /* Child */]: "child", [3 /* Guard */]: "guard", [4 /* Vendor */]: "vendor" };
  const cool = /* @__PURE__ */ new Map();
  let nextAny = -99;
  const said = /* @__PURE__ */ new Map();
  const sayOf = (p, fresh) => {
    const dusk = nightNow > 0.35;
    const had = said.get(p);
    if (had && had.dusk === dusk && !fresh) return had.text;
    let s = (index.get(p) ?? 0) * 2654435761 + (fresh ? Math.floor(Math.random() * 1e6) : 0) >>> 0;
    const rnd2 = () => {
      s = Math.imul(s, 1664525) + 1013904223 >>> 0;
      return s / 4294967296;
    };
    const own = p.act && rnd2() < 0.7 ? TASKS[p.act].say : null;
    const text2 = own ? own[Math.floor(rnd2() * own.length)] : phrase({ style: o.style, culture: o.culture ?? "", state: o.state ?? "", gov: o.gov ?? "", role: SROLE[p.kind] ?? "man", night: nightNow, rnd: rnd2 });
    said.set(p, { text: text2, dusk });
    return text2;
  };
  return {
    tick,
    setSun: (dir) => {
      const h = Math.hypot(dir.x, dir.z) || 1;
      sunWay.x = -dir.x / h;
      sunWay.z = -dir.z / h;
      sunWay.long = Math.min(1.2, h / Math.max(0.1, dir.y));
    },
    census,
    stages: boards,
    setNews: (list) => stages.forEach((s, i) => {
      const next = list[i] ?? list[0] ?? null;
      if (next === s.news) return;
      s.news = next;
      s.line = 0;
      s.clock = 0;
    }),
    crying: (at) => {
      let best = null, bd = 70;
      for (const s of stages) {
        const d = Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z);
        if (s.phase === "cry" && s.man.shown && s.news && d < bd) {
          bd = d;
          best = s;
        }
      }
      return best && best.news.lines[best.line] ? { id: best.line, who: best.news.who, text: best.news.lines[best.line], x: best.man.dx, y: best.man.y + best.man.scale * best.man.race.h * 1.78 + 0.25, z: best.man.dz } : null;
    },
    setMarks: (on) => {
      discs.visible = on;
    },
    pick: (ro, rd, maxT) => {
      let best = null, bt = maxT;
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (!p.shown) continue;
        torso.getMatrixAt(i, M2);
        Sc.setFromMatrixScale(M2);
        const h = (Sc.y || p.scale * p.race.h) * 1.7, cx = p.dx, cy = p.y + h / 2, cz = p.dz;
        const dx = cx - ro.x, dy = cy - ro.y, dz = cz - ro.z;
        const t = dx * rd.x + dy * rd.y + dz * rd.z;
        if (t < 0 || t > bt) continue;
        const px = ro.x + rd.x * t - cx, py = ro.y + rd.y * t - cy, pz = ro.z + rd.z * t - cz;
        const tol = Math.max(0.55, h * 0.55);
        if (px * px + py * py + pz * pz < tol * tol) {
          bt = t;
          best = p;
        }
      }
      return best ? { race: best.race, role: best.crier ? stages.find((s) => s.man === best)?.news?.who.toLowerCase() ?? "глашатай" : best.act ? TASKS[best.act].name : best.look?.calling ?? ROLE[best.kind], say: sayOf(best, true) } : null;
    },
    speak: (ro, rd, range, t) => {
      if (t < nextAny) return null;
      let best = null, bd = range, near3 = 0;
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (!p.shown || p.crier) continue;
        const dx = p.dx - ro.x, dz = p.dz - ro.z, d = Math.hypot(dx, dz);
        if (d < range * 2) near3++;
        if (d > bd || d < 0.01) continue;
        if ((dx * rd.x + dz * rd.z) / (d * Math.hypot(rd.x, rd.z) || 1) < 0.55) continue;
        if ((cool.get(p) ?? -99) > t) continue;
        bd = d;
        best = p;
      }
      if (!best) return null;
      cool.set(best, t + 30);
      nextAny = t + Math.min(16, 6 + near3 * 0.6);
      const h = best.scale * best.race.h * 1.7;
      return { id: index.get(best) ?? 0, text: sayOf(best, true), x: best.dx, y: best.y + h + 0.12, z: best.dz };
    },
    dispose: () => {
      detailed.dispose();
      scene.remove(...meshes, ...fixtures, torchPts);
      meshes.forEach((m) => m.dispose());
      disposable.forEach((d) => d.dispose());
    }
  };
}
init_define_import_meta_env();
var PALE = ["#f0d2bc", "#ecc8ae", "#f3dac8", "#e8c6aa"];
var BROWN = ["#5b4630", "#8a6a3c", "#c9a860", "#3a2a20", "#a8733c", "#6a5a48"];
var FUR = ["#5a4630", "#6e5a40", "#7a6a50", "#4a3c2c"];
var RACES = [
  { id: "humans", name: "Люди", h: 1, w: 1, skin: PALE, hair: BROWN, mark: "#c9a45c" },
  { id: "nords", name: "Северяне", h: 1.09, w: 1.1, skin: ["#f5e2d4", "#f0d8c8"], hair: ["#14121a", "#14121a", "#c96a2e", "#d9c07a"], cloth: FUR, feats: ["beard"], mark: "#6fa8c9" },
  { id: "southerners", name: "Южане", h: 0.9, w: 0.88, skin: ["#8a5c3a", "#7a4f30"], hair: ["#3a2618", "#2a1c12"], cloth: ["#d9c4a0", "#c97a3a", "#a8553a"], mark: "#b8703a" },
  { id: "halflings", name: "Полурослики", h: 0.76, w: 0.92, skin: PALE, hair: BROWN, cloth: ["#3f5f7a", "#6a5a8a", "#7a6a3a"], mark: "#8a7ac9" },
  { id: "dwarves", name: "Дварфы", h: 0.74, w: 1.42, skin: ["#d9a48a", "#c98a70", "#8a5c44"], hair: ["#c9602a", "#3a2a20", "#7a7a7a", "#14121a"], cloth: ["#5a5048", "#6a4a30", "#4a4a52"], feats: ["beardBig"], mark: "#c9602a" },
  { id: "gnomes", name: "Гномы", h: 0.56, w: 0.9, skin: ["#b98a60", "#a87a50"], hair: ["#d9c07a", "#c9a860"], cloth: ["#4a6a5a", "#6a5a4a", "#3f5f7a"], feats: ["beard", "earsBig"], mark: "#e8d040" },
  { id: "high-elves", name: "Высшие эльфы", h: 1.08, w: 0.82, skin: ["#c9965a", "#efe6e8", "#e2dcef"], hair: ["#e0c050", "#d8e0ef", "#3f5fb0", "#b0602a"], cloth: ["#e8e0c8", "#3f5f8a", "#c9b060"], feats: ["earsLong"], mark: "#f2f0a0" },
  { id: "wood-elves", name: "Лесные эльфы", h: 1.02, w: 0.82, skin: ["#b07a50", "#a87a4a", "#a08a50"], hair: ["#3a2a20", "#5b4630", "#3f7a3f"], cloth: ["#3f6a3a", "#5a6a30", "#6a5a30"], feats: ["earsLong"], mark: "#5fc05f" },
  { id: "dark-elves", name: "Тёмные эльфы", h: 0.94, w: 0.8, skin: ["#1e1a24", "#2a2430"], hair: ["#f4f4f4"], cloth: ["#2a1f3a", "#3a2a4a", "#1a1a22"], feats: ["earsLong"], mark: "#a060e0" },
  { id: "treefolk", name: "Древесный народ", h: 1, w: 0.9, skin: ["#6a5a30", "#5a6a30", "#7a5a2c"], hair: ["#6a5a30"], bald: true, cloth: ["#5a6a30", "#4a5a2c", "#6a5a30"], feats: ["leaves"], mark: "#7fe07f" },
  { id: "tieflings", name: "Тифлинги", h: 1, w: 0.95, skin: ["#b03a30", "#c9a080", "#9a2f2a"], hair: ["#14121a", "#5a1a20", "#2a2a6a"], cloth: ["#2a1f2a", "#4a1f2a"], feats: ["hornsBig", "tail"], mark: "#e04030" },
  { id: "vampires", name: "Вампиры", h: 1.04, w: 0.9, skin: ["#f4f2f0", "#ece8ea"], hair: ["#0e0c10"], cloth: ["#120e14", "#2a0e14"], mark: "#e0e0f0" },
  { id: "goliaths", name: "Голиафы", h: 1.26, w: 1.4, skin: ["#f4f4f0", "#ececea"], hair: ["#f4f4f0"], bald: true, cloth: ["#4a4038", "#3a3a3a"], mark: "#ffffff" },
  { id: "orcs", name: "Орки", h: 1.03, w: 1.3, skin: ["#6a7a4a", "#5f7050", "#7a8a58"], hair: ["#1a1a14", "#2a2618"], cloth: ["#7a2020", "#a8862e", "#3a3020"], feats: ["tusks", "earsCat"], mark: "#6fa030" },
  { id: "ogres", name: "Огры", h: 1.5, w: 1.6, skin: ["#9a8a60", "#8a7a58"], hair: ["#3a3020"], bald: true, cloth: ["#5a4630", "#4a3a28"], feats: ["tusks"], mark: "#a89a50" },
  { id: "trolls", name: "Тролли", h: 2.8, w: 2.2, skin: ["#827e75", "#6d716a", "#979286"], hair: ["#36332d", "#655c4d"], cloth: ["#685442", "#806747", "#897a68"], feats: ["tusks"], mark: "#989084" },
  { id: "goblins", name: "Гоблины", h: 0.63, w: 0.79, skin: ["#819450", "#738545", "#767b42"], hair: ["#382c1e"], bald: true, cloth: ["#5b402e", "#594232"], feats: ["earsBig"], mark: "#869542" },
  { id: "dragonborn", name: "Драконорождённые", h: 1.16, w: 1.22, skin: ["#b0703a", "#c9a040", "#a84a2a", "#5a8a5a"], hair: ["#8a5a2a"], bald: true, cloth: ["#4a3a30", "#6a2a20"], feats: ["snout", "horns"], mark: "#e08020" },
  { id: "lizardfolk", name: "Людоящеры", h: 1.02, w: 1.02, skin: ["#4f7a3a", "#3f6a4a", "#5f8a3f"], hair: ["#3f6a3a"], bald: true, cloth: ["#5a4a2a", "#4a3a20"], feats: ["snout", "tailThick"], mark: "#30a070" },
  { id: "catfolk", name: "Кошачий народ", h: 1.03, w: 0.9, skin: ["#d9a23c", "#c98a30", "#b87a2a"], hair: ["#7a4a18"], cloth: ["#3f6a5a", "#8a3f2a", "#6a5a30"], feats: ["earsCat", "tail"], mark: "#f0a030" },
  { id: "birdfolk", name: "Птичий народ", h: 0.86, w: 0.86, skin: ["#d9402a", "#e08020", "#e0c030", "#8a6a4a"], hair: ["#c9402a", "#e09020", "#8a6a4a"], cloth: ["#7a6a4a"], feats: ["beak", "wings"], mark: "#f05030" }
];
var RACE_BY_ID = new Map(RACES.map((r) => [r.id, r]));
function populationFor(i) {
  const list = String(i.population || "humans:100").split(",").map((q) => q.split(":")).map(([id, w]) => ({ race: RACE_BY_ID.get(id), weight: +w || 0 })).filter((q) => q.race && q.weight > 0);
  return (list.length ? list : [{ race: RACES[0], weight: 100 }]).sort((a, b) => b.weight - a.weight);
}
var stub_exports = {};
__export(stub_exports, {
  bowlRadius: () => bowlRadius,
  buildOathSquare: () => buildOathSquare,
  campStyles: () => campStyles,
  ruinedCurtain: () => ruinedCurtain,
  shelter: () => shelter,
  uglukNames: () => uglukNames,
  uglukStyles: () => uglukStyles
});
init_define_import_meta_env();
var campStyles = {};
var uglukStyles = {};
var uglukNames = {};
var buildOathSquare = () => {
};
var bowlRadius = () => 1;
var ruinedCurtain = () => {
};
var shelter = () => {
};
var CUSTOM_MODULES = {};
var STYLES = {
  ...uglukStyles,
  ...campStyles,
  norse: { plaster: ["#5a4232", "#4e3a2c", "#634a38", "#463427", "#6b5240"], roof: ["#5b7340", "#4f6638", "#66784a", "#6d6a4a", "#4a5a36", "#5a4a36"], timber: "#2a1e16", stone: "#6e6c66", wall: "#5a4a3a", shutter: ["#7a2a22", "#2f4a6a", "#3a5a3a"], pitch: 1.3, framed: false, floors: 0, grass: "#6a7f4e", grass2: "#748a56", dirt: "#8a7a5e", pave: "#7f7668", lit: 0.32, conifer: 0.9, tower: "#3a2e26" },
  fjord: { plaster: ["#4a3626", "#553e2b", "#3f2e20", "#5c4430", "#47331f"], roof: ["#3a2e24", "#43352a", "#2f2620", "#4a3a2c", "#383028"], timber: "#1e140e", stone: "#5e5a54", wall: "#4a3828", shutter: ["#1e140e"], pitch: 1.7, framed: false, floors: 0, grass: "#5f7448", grass2: "#6a7e50", dirt: "#7a6a52", pave: "#6e6558", lit: 0.22, conifer: 0.95, tower: "#2e2219" },
  grey: { plaster: ["#b8b4aa", "#a9a59a", "#c4c0b6", "#9d998e"], roof: ["#5a2626", "#4a2222", "#3f3d44", "#6a2c2a", "#47434a"], timber: "#2e2420", stone: "#76726a", wall: "#8a867c", shutter: ["#5a1414", "#2e2a28"], pitch: 1.25, framed: false, floors: 0, grass: "#6a7a52", grass2: "#74845a", dirt: "#9a8f74", pave: "#8f897a", lit: 0.3, conifer: 0.9, tower: "#3e2a2a" },
  dwarf: { plaster: ["#8d8579", "#7d766c", "#9a9184", "#867c6e"], roof: ["#5b5550", "#4f4a45", "#625a52", "#56504a"], timber: "#3a2e24", stone: "#6a645c", wall: "#7a746a", shutter: ["#3b3633"], pitch: 0.5, framed: false, floors: 0, grass: "#6a7454", grass2: "#737c5a", dirt: "#8a8070", pave: "#7a756c", lit: 0.45, conifer: 0.95, tower: "#4a4440" },
  abyss: { plaster: ["#6a6670", "#5a5660", "#7a7680", "#4e4a58", "#867f8a"], roof: ["#2a2630", "#34303c", "#1e1a26", "#3e3a48", "#4a3844"], timber: "#2a2024", stone: "#5a5660", wall: "#6a6670", shutter: ["#6a3a4a", "#2a2a3a", "#4a3a2a"], pitch: 1.05, framed: false, floors: 1, grass: "#6a7a62", grass2: "#788870", dirt: "#7a7068", pave: "#6a6870", lit: 0.4, conifer: 0.5, tower: "#c8788a" },
  frost: { plaster: ["#8e8e98", "#7e7e88", "#9a9aa4", "#6e6e7a", "#a4a4ae"], roof: ["#3a3a52", "#2e2e44", "#464660", "#2a2a3c", "#52526a"], timber: "#2a2a32", stone: "#7a7a84", wall: "#868690", shutter: ["#4a4a7a", "#7a7aa8", "#2e2e44"], pitch: 1.3, framed: false, floors: 2, grass: "#7a8a78", grass2: "#8a9a86", dirt: "#8a8478", pave: "#82828c", lit: 0.6, conifer: 0.8, tower: "#c8c8e8" },
  league: { plaster: ["#e8e2d6", "#d8d0c0", "#c8c4bc", "#dcd4c4", "#b8b4ac"], roof: ["#3a4a5a", "#2e3a48", "#5a4a3a", "#4a5a5a", "#7a3a2e"], timber: "#2e2a26", stone: "#8a8c8e", wall: "#94968e", shutter: ["#3a6ac8", "#c83a3a", "#3a9a4a", "#d8b83a"], pitch: 1, framed: false, floors: 2, grass: "#7a8a6a", grass2: "#8a9a72", dirt: "#948c7c", pave: "#8a8c8a", lit: 0.5, conifer: 0.75, tower: "#c83a3a" },
  flint: { plaster: ["#c8c0b0", "#b8b0a0", "#d4ccbc", "#a8a090", "#c0b8a4"], roof: ["#3a3e48", "#44474f", "#2e3038", "#4a4440", "#5a3a30"], timber: "#3a3028", stone: "#8a8680", wall: "#9a948a", shutter: ["#1f3a6a", "#5a2a4a", "#3a5a2a"], pitch: 1.2, framed: false, floors: 2, grass: "#7a8a68", grass2: "#8a9874", dirt: "#948a78", pave: "#8c8880", lit: 0.55, conifer: 0.85, tower: "#1f3a6a" },
  timber: { plaster: ["#8a6a48", "#7a5c3e", "#94724e", "#6e5236", "#a07c56"], roof: ["#3a3430", "#4a4038", "#2e2a28", "#5a4a3a", "#6a2a26"], timber: "#3a2818", stone: "#8a8a88", wall: "#7a7470", shutter: ["#c8303a", "#e8dcc0", "#3a5a6a"], pitch: 1.35, framed: false, floors: 1, grass: "#8a9a78", grass2: "#a8b49a", dirt: "#9a9080", pave: "#8e8a84", lit: 0.5, conifer: 0.95, tower: "#c8303a" },
  pale: { plaster: ["#e4e2da", "#d8d6ce", "#eceae2", "#cfccc2", "#e0ded6"], roof: ["#2e3a52", "#283246", "#34405a", "#3a4458", "#2a344a"], timber: "#3a3a40", stone: "#b8b6ae", wall: "#c8c6be", shutter: ["#2e3a52", "#4a4a52"], pitch: 1.1, framed: false, floors: 1, grass: "#5e7a4a", grass2: "#6a8652", dirt: "#8a8270", pave: "#c0beb4", lit: 0.12, conifer: 0.7, tower: "#c8c8e8" },
  marble: { plaster: ["#f2ece0", "#ece2cc", "#f6f0e4", "#e2d4b8", "#efe6d2"], roof: ["#b8763a", "#c8863e", "#a8662e", "#c9a45c", "#b06a34"], timber: "#5a4024", stone: "#d8d0c0", wall: "#e0d8c8", shutter: ["#1a1a1a", "#2a4a6a", "#6a2a1a"], pitch: 0.55, framed: false, floors: 2, grass: "#6e8a4a", grass2: "#7a9450", dirt: "#a89a78", pave: "#d8d2c4", lit: 0.6, conifer: 0.2, tower: "#c9a45c" },
  rose: { plaster: ["#e8c8b8", "#ecd8a8", "#f0e0c8", "#d8a890", "#e8d0b0"], roof: ["#b85a3a", "#c86a44", "#a84e32", "#c87a50", "#b86040"], timber: "#5a3a24", stone: "#c8b8a0", wall: "#d8c8b0", shutter: ["#3a6a4a", "#2a5a7a", "#6a8a3a"], pitch: 0.5, framed: false, floors: 1, grass: "#7a8a4a", grass2: "#869452", dirt: "#a8946a", pave: "#d0c4ac", lit: 0.5, conifer: 0.1, tower: "#b85a3a" },
  iron: { plaster: ["#8a8278", "#7a736a", "#6e685f", "#948c80", "#5f5a52"], roof: ["#3a3430", "#4a3e34", "#2e2a28", "#5a4a3a", "#403a36"], timber: "#2a2018", stone: "#6a645c", wall: "#7a746a", shutter: ["#2a2420", "#3a2e24"], pitch: 1.2, framed: false, floors: 1, grass: "#6a6a48", grass2: "#74704c", dirt: "#7a6a52", pave: "#6e6658", lit: 0.12, conifer: 0.9, tower: "#3a3430" },
  terem: { plaster: ["#7a5a3a", "#6a4c30", "#86643e", "#5e4228", "#735436"], roof: ["#4a3a2a", "#5a2a1e", "#3e3226", "#6a3a24", "#4a4030"], timber: "#3a2616", stone: "#7a7266", wall: "#6a5a46", shutter: ["#c8503a", "#d8a040", "#3a6a3a"], pitch: 1.6, framed: false, floors: 1, grass: "#557a3e", grass2: "#608648", dirt: "#7a6648", pave: "#8a7a60", lit: 0.4, conifer: 0.75, tower: "#5a2a1e" },
  violet: { plaster: ["#c8c0d0", "#bcb2c6", "#d4ccdc", "#b0a6ba", "#c4bccc"], roof: ["#2a1e38", "#34244a", "#221a2e", "#3a2a50", "#2e2240"], timber: "#2a2030", stone: "#8a8294", wall: "#9a92a6", shutter: ["#6a3a8a", "#3a2a5a", "#8a5aa8"], pitch: 1.5, framed: false, floors: 1, grass: "#5a7a4a", grass2: "#668652", dirt: "#8a7c6a", pave: "#a8a0b0", lit: 0.55, conifer: 0.4, tower: "#3a2a50" },
  slate: { plaster: ["#6e6a62", "#625e58", "#77726a", "#5a5650", "#6a665e"], roof: ["#2a2a30", "#232328", "#30303a", "#2e2a2c", "#26282e"], timber: "#1e1812", stone: "#5e5a54", wall: "#6e6a62", shutter: ["#c86a24", "#2a4a8a", "#3a2a22"], pitch: 1.75, framed: false, floors: 2, grass: "#56703e", grass2: "#607a44", dirt: "#7a6c54", pave: "#6a665e", lit: 0.4, conifer: 0.85, tower: "#2a2a30" },
  oak: { plaster: ["#efe6d2", "#e4d6bc", "#f2eadb", "#d9c9ae", "#e8dcc4"], roof: ["#7a2a26", "#6a2622", "#4a4650", "#5a2a22", "#8a3a2e"], timber: "#2a1c12", stone: "#8a867c", wall: "#a29c90", shutter: ["#c03538", "#2a4a7a", "#2f5a3a"], pitch: 1.1, framed: true, floors: 2, grass: "#6a8a48", grass2: "#789850", dirt: "#988666", pave: "#9c9688", lit: 0.45, conifer: 0.7, tower: "#c03538" },
  highland: { plaster: ["#f1ece0", "#e8dfcc", "#f4efe4", "#ddd3bf", "#ece4d2"], roof: ["#4a4650", "#3e3a44", "#7a3a2a", "#5a4a40", "#6a3226"], timber: "#2f2014", stone: "#8c8a82", wall: "#a6a298", shutter: ["#2f5a3a", "#7a2a22", "#c8a040"], pitch: 1.05, framed: true, floors: 1, grass: "#6a8c4a", grass2: "#76984f", dirt: "#9a8a68", pave: "#9e988a", lit: 0.45, conifer: 0.8, tower: "#4f8a74" },
  river: { plaster: ["#f0e8d4", "#e6dcc0", "#f4ecdc", "#dccfb0", "#ece2c8"], roof: ["#3f6a4a", "#2f5a3c", "#6a2a22", "#7a3328", "#4a5a3a"], timber: "#3a2614", stone: "#8f8a7c", wall: "#a8a496", shutter: ["#2f5a3a", "#7a2a22", "#c8a040"], pitch: 0.98, framed: true, floors: 1, grass: "#6f9a4a", grass2: "#7aa650", dirt: "#b09a72", pave: "#a8a08a", lit: 0.45, conifer: 0.5, tower: "#3f7a54" },
  olive: { plaster: ["#f4eadb", "#ecdcc4", "#f6eee0", "#e0cfb4", "#efe2cc"], roof: ["#b5553a", "#a64a30", "#c2623f", "#9a4430", "#b85c3c"], timber: "#6a5a4a", stone: "#cfc6b4", wall: "#c4bba8", shutter: ["#7a3b2e", "#3f5a6a", "#8a6a2e"], pitch: 0.5, framed: false, floors: 1, grass: "#7a9a4e", grass2: "#86a458", dirt: "#bda884", pave: "#cfc4ac", lit: 0.45, conifer: 0.15, tower: "#b5553a" },
  amber: { plaster: ["#e2c48e", "#d8b47c", "#ecd2a0", "#cfa874", "#e6c898"], roof: ["#b0532e", "#a24828", "#bc5e34", "#94402a", "#c06a3a"], timber: "#5a3a22", stone: "#c4a878", wall: "#b89a6c", shutter: ["#8a2a22", "#3a5a6a", "#6a4a2a"], pitch: 0.55, framed: false, floors: 1, grass: "#9a9a5a", grass2: "#a8a464", dirt: "#c8a874", pave: "#c8b48c", lit: 0.4, conifer: 0.2, tower: "#a8342a" },
  plain: { plaster: ["#e8e4d8", "#dcd6c4", "#efeadc", "#d2cab4", "#e4ddcc"], roof: ["#4a4e5a", "#3e4250", "#5a5448", "#6a3a30", "#46505a"], timber: "#3a2a1e", stone: "#9a968a", wall: "#a8a498", shutter: ["#2a4a7a", "#7a2a2a", "#e0d8c0"], pitch: 1, framed: true, floors: 2, grass: "#6a9450", grass2: "#76a05a", dirt: "#a89a7a", pave: "#9e9a8c", lit: 0.45, conifer: 0.4, tower: "#3a5a8a" },
  tent: { plaster: ["#efe6d0", "#e6dabc", "#f2ead6", "#dccfae", "#ece0c4"], roof: ["#8a6a2e", "#9a7a38", "#7a5a28", "#a88840", "#6a5a3a"], timber: "#4a3a22", stone: "#cfc4a8", wall: "#bcb094", shutter: ["#e0b84a", "#7a3a5a", "#3a5a6a"], pitch: 0.7, framed: false, floors: 1, grass: "#7a9a50", grass2: "#86a45a", dirt: "#bba884", pave: "#cfc4a8", lit: 0.6, conifer: 0.25, tower: "#d8b050" },
  yew: { plaster: ["#c8a878", "#bc9c6c", "#d4b888", "#b08c60", "#c4a070"], roof: ["#3a5a34", "#2e4a2c", "#4a6a3a", "#34502e", "#58704a"], timber: "#5a3a1e", stone: "#9a9078", wall: "#7a5a38", shutter: ["#3a6a3a", "#a88a3a", "#e0e8c0"], pitch: 1.15, framed: true, floors: 2, grass: "#5a8a3a", grass2: "#68964a", dirt: "#8a7a54", pave: "#8a8068", lit: 0.5, conifer: 0.9, tower: "#4a7a3a" },
  mist: { plaster: ["#d8d4cc", "#cdc8be", "#e2ded4", "#c4beb0", "#d4cfc2"], roof: ["#3a4048", "#32383f", "#464c54", "#2e343a", "#505860"], timber: "#6a2a1a", stone: "#a8a8a4", wall: "#8a8a86", shutter: ["#6a2a1a", "#3a5a7a", "#c8b868"], pitch: 0.65, framed: true, floors: 1, grass: "#7a8a5a", grass2: "#86965e", dirt: "#a09478", pave: "#a8a8a4", lit: 0.55, conifer: 0.55, tower: "#3a5a8a" },
  brick: { plaster: ["#e8e2d4", "#dcd4c0", "#f0ebdd", "#d4c8b0", "#e2dac6"], roof: ["#a8452f", "#9a3c28", "#b4503a", "#8a3424", "#6a2c20"], timber: "#2e2a26", stone: "#8a8478", wall: "#a8503a", shutter: ["#2a4a6a", "#3a5a3a", "#8a3a2a"], pitch: 1.15, framed: true, floors: 2, grass: "#6a9a48", grass2: "#76a652", dirt: "#9a8a64", pave: "#8e8672", lit: 0.4, conifer: 0.1, tower: "#8a3a28" },
  thatch: { plaster: ["#ece0c8", "#e0d2b4", "#f0e6d0", "#d8c8a8", "#e6d8bc"], roof: ["#b89a52", "#a88c48", "#c4a860", "#9a7e40", "#6a4a30"], timber: "#4a3420", stone: "#9a9484", wall: "#b0a890", shutter: ["#2f5a3a", "#8a6a2e", "#6a4a2a"], pitch: 1.1, framed: true, floors: 1, grass: "#74a04a", grass2: "#80aa52", dirt: "#a89268", pave: "#a09478", lit: 0.4, conifer: 0.4, tower: "#7a5a3a" },
  grove: { plaster: ["#8a6a3a", "#7a5a30", "#9a7a44", "#6a4a2c", "#8a7a50"], roof: ["#4f7a34", "#5a8a3a", "#3f6a2e", "#6a9a3e", "#5a7a3a"], timber: "#6a4a2c", stone: "#8a7a5a", wall: "#7a5a3a", shutter: ["#7a8a3a", "#a86a3a", "#8a6a3a"], pitch: 1.4, framed: false, floors: 1, grass: "#4f7a34", grass2: "#5f8a3e", dirt: "#6a5a3a", pave: "#8a7a56", lit: 0.5, conifer: 0.35, tower: "#6a4a2c" },
  elf: { plaster: ["#eef0e4", "#e4ead8", "#f3f0e2", "#dfe6d4", "#e9ecdc"], roof: ["#5a8068", "#4a7470", "#6a8a5a", "#7a9a86", "#8aa0a0"], timber: "#b59a6a", stone: "#c8c6b8", wall: "#d6d4c6", shutter: ["#5d7f5a", "#4a6a70", "#b59a6a"], pitch: 1.4, framed: false, floors: 1, grass: "#6e9a52", grass2: "#7aa65a", dirt: "#a09272", pave: "#cfcbbc", lit: 0.42, conifer: 0.25, tower: "#5a8a7a" },
  alpine: { plaster: ["#efe9dc", "#e6dccb", "#f3eee4", "#d9cfbd", "#e9e1d0"], roof: ["#4a3426", "#5a3e2c", "#3f2c20", "#6a4a34", "#46434a"], timber: "#3a2416", stone: "#8a877e", wall: "#a8a49a", shutter: ["#2f5a3a", "#8a2a22", "#2a4a6a"], pitch: 0.82, framed: true, floors: 1, grass: "#6f8f4e", grass2: "#7a9a56", dirt: "#9a8a6a", pave: "#9a958a", lit: 0.4, conifer: 1, tower: "#3f4a5a" },
  peak: { plaster: ["#f4f0e8", "#ebe5d8", "#f7f4ee", "#e2dacb", "#efe8da"], roof: ["#4a3426", "#5a3e2c", "#3f2c20", "#3a3a42", "#46434a"], timber: "#3a2416", stone: "#8c877c", wall: "#b8b2a4", shutter: ["#2f5a3a", "#8a2a22", "#2a4a6a"], pitch: 0.85, framed: true, floors: 1, grass: "#6c7656", grass2: "#7a8460", dirt: "#857f72", pave: "#726d64", lit: 0.45, conifer: 1, tower: "#2a3a5a" },
  steppe: { plaster: ["#e6dcc4", "#d8cdb0", "#ece3cf", "#cfc4a8"], roof: ["#4a3a2e", "#3f3228", "#55453a", "#394048", "#4a4f54"], timber: "#3a2a1e", stone: "#7e7a72", wall: "#9c978a", shutter: ["#2f4a6a", "#6a2a22", "#3a5a3a"], pitch: 1.1, framed: true, floors: 0, grass: "#6a8348", grass2: "#748d50", dirt: "#a8997a", pave: "#a09886", lit: 0.36, conifer: 0.7, tower: "#3a3f58" },
  shore: { plaster: ["#efe9d8", "#e4ddc8", "#f3eee0", "#d9d2bc", "#e9e3d0"], roof: ["#2f4a78", "#3a5a8a", "#27405f", "#4a6a96", "#5a4a3a"], timber: "#3a2a1e", stone: "#9a968a", wall: "#b5b0a2", shutter: ["#1f3a6a", "#2f6a7a", "#6a2a22"], pitch: 0.9, framed: false, floors: 1, grass: "#7a9a56", grass2: "#86a45e", dirt: "#b8a888", pave: "#bdb7a6", lit: 0.4, conifer: 0.3, tower: "#2f4a78" },
  deep: { plaster: ["#7d766c", "#8a8276", "#70695f", "#958c7e"], roof: ["#4f4a45", "#5b5149", "#463f3a"], timber: "#3a2e24", stone: "#5e5850", wall: "#6a645a", shutter: ["#3b3633"], pitch: 0.5, framed: false, floors: 0, grass: "#4a4a3c", grass2: "#525040", dirt: "#5a5246", pave: "#6a645a", lit: 0.75, conifer: 0, tower: "#3a3532" },
  gnome: { plaster: ["#d9c27a", "#c97a5a", "#7aa3a0", "#e0d0b0", "#b8c9a0", "#d99a6a", "#c9b0d0"], roof: ["#4f8a78", "#5a9a86", "#a8552f", "#3f6a8a", "#8a3a3a", "#b8783a"], timber: "#4a3222", stone: "#8f8a7e", wall: "#a9a394", shutter: ["#2f5a6a", "#8a3a2a", "#d8b040"], pitch: 1.4, framed: false, floors: 1, grass: "#7a9a4c", grass2: "#86a654", dirt: "#b0a07a", pave: "#a89c80", lit: 0.5, conifer: 0.7, tower: "#4f8a78" },
  empire: { plaster: ["#e9dcc0", "#dccca8", "#efe5cf", "#d8c9a6"], roof: ["#a8452f", "#9c3f2c", "#b4553a", "#8f3a2a", "#a04a30", "#6d7d3c"], timber: "#4a3222", stone: "#8f8a7e", wall: "#a9a394", shutter: ["#3f6a4a", "#2f5570", "#7a3b2e"], pitch: 0.95, framed: true, floors: 0, grass: "#6f9b46", grass2: "#7fa84f", dirt: "#b9a57c", pave: "#b1a384", lit: 0.4, conifer: 0.3, tower: "#5c5a78" },
  stone: { plaster: ["#c9c2b0", "#bdb6a4", "#d3ccba", "#b2ab99"], roof: ["#7c3b2e", "#6d3a30", "#874536", "#5d4a3e"], timber: "#33261d", stone: "#7a766c", wall: "#8c867a", shutter: ["#3a3a3a", "#4a3226"], pitch: 0.9, framed: false, floors: 0, grass: "#6a8d47", grass2: "#789a50", dirt: "#a8976f", pave: "#9c9078", lit: 0.3, conifer: 0.35, tower: "#4b4b58" },
  gloom: { plaster: ["#8a858f", "#7b7682", "#96919b", "#6f6b76"], roof: ["#3f3d44", "#4a4650", "#38363e", "#524d55", "#45424a"], timber: "#1e1a20", stone: "#3b3840", wall: "#4a4750", shutter: ["#221d22", "#2d2528"], pitch: 1.35, framed: true, floors: 1, grass: "#55683f", grass2: "#4d5e3c", dirt: "#6f675a", pave: "#5b5650", lit: 0.24, conifer: 0.85, tower: "#26222c" },
  church: { plaster: ["#efe9dc", "#e6dfd0", "#f4efe5", "#dcd4c2"], roof: ["#56677f", "#4d5e78", "#64768c", "#d9d3c5"], timber: "#6a6258", stone: "#c9c4b8", wall: "#ddd6c6", shutter: ["#3f5f86", "#2f4a70"], pitch: 0.5, framed: false, floors: 0, grass: "#7aa552", grass2: "#88b05a", dirt: "#d3c8ac", pave: "#ddd4c0", lit: 0.4, conifer: 0.15, tower: "#465a7d" },
  south: { plaster: ["#e8cfa0", "#e6bd8c", "#efdcb8", "#d9a878"], roof: ["#c4683c", "#b85c34", "#cf7446", "#ad5530"], timber: "#6b4a30", stone: "#b7a888", wall: "#c9b48c", shutter: ["#2f6f6a", "#3f7a4a", "#8a4a2a"], pitch: 0.42, framed: false, floors: 0, grass: "#8fa055", grass2: "#a0a95f", dirt: "#cdb488", pave: "#d8c4a0", lit: 0.45, conifer: 0.5, tower: "#a8552f" },
  moor: { plaster: ["#9a9790", "#aea7a0", "#c4bcb0", "#a8a096"], roof: ["#53565e", "#696873", "#86766d"], timber: "#493b34", stone: "#8b8680", wall: "#9b968f", shutter: ["#576770", "#55483e"], pitch: 0.88, framed: false, floors: 0, grass: "#8d906d", grass2: "#737851", dirt: "#9b8a73", pave: "#aaa39b", lit: 0.32, conifer: 0.68, tower: "#656570" },
  sand: { plaster: ["#e0c49f", "#d2ae89", "#ebd4b0", "#cdb18d"], roof: ["#694c3b", "#855e45", "#756052"], timber: "#694833", stone: "#ab9071", wall: "#c1a989", shutter: ["#365863", "#996947"], pitch: 0.58, framed: false, floors: 0, grass: "#939765", grass2: "#727b51", dirt: "#a48c6a", pave: "#c1aa89", lit: 0.48, conifer: 0.83, tower: "#766154" },
  windtower: { plaster: ["#f1e7d2", "#e9d8bb", "#f4e3c9"], roof: ["#dfc99d", "#cbac7d", "#dabb8d"], timber: "#6f4930", stone: "#b59a74", wall: "#d3b88a", shutter: ["#357979"], pitch: 0.3, framed: false, floors: 0, grass: "#c4aa7a", grass2: "#ab925e", dirt: "#b09363", pave: "#d9c6a0", lit: 0.28, conifer: 0, tower: "#59867c" },
  cave: { plaster: ["#62586a", "#544d60", "#6f6470"], roof: ["#514b58", "#594f5a", "#49424e"], timber: "#392f3d", stone: "#5d5460", wall: "#514853", shutter: ["#342c39"], pitch: 0.2, framed: false, floors: 0, grass: "#655b63", grass2: "#5a505a", dirt: "#554958", pave: "#807681", lit: 0.95, conifer: 0, tower: "#3e3541" },
  "cave-surface": { plaster: ["#b2aaaf", "#a69da5", "#c4bcc2"], roof: ["#494653", "#605665", "#514753"], timber: "#3e3745", stone: "#7d747e", wall: "#79717d", shutter: ["#51455c"], pitch: 0.85, framed: false, floors: 0, grass: "#74715f", grass2: "#8a866d", dirt: "#797062", pave: "#a29aa2", lit: 0.65, conifer: 0.7, tower: "#4f4658" },
  hacienda: { plaster: ["#d3b68d", "#dfcba9", "#c4aa85", "#ead8b9", "#d8ae86"], roof: ["#b65536", "#b16844", "#c97950", "#a34832"], timber: "#604936", stone: "#a59174", wall: "#bca78a", shutter: ["#3b5f51", "#3b5760", "#774d38"], pitch: 0.36, framed: false, floors: 1, grass: "#8b9861", grass2: "#a7a972", dirt: "#b4a07c", pave: "#c3b397", lit: 0.45, conifer: 0.15, tower: "#ad5b3e" },
  turf: { plaster: ["#a3a184", "#8f8d72", "#b0ae90", "#8a8a6c"], roof: ["#5d6b3a", "#6b7344", "#54603a", "#7a6a42"], timber: "#3e3524", stone: "#7d7b68", wall: "#7d7b68", shutter: ["#3e3524", "#4a4a30"], pitch: 0.3, framed: false, floors: 0, grass: "#7b8a4a", grass2: "#8a9452", dirt: "#b3a177", pave: "#a39878", lit: 0.3, conifer: 0.4, tower: "#46503a" },
  dusk: { plaster: ["#a87a52", "#8e6442", "#9a6e4a", "#7d5638", "#b2865e"], roof: ["#6e4c34", "#5c3e2a", "#7a563c", "#4d3524", "#2e2932"], timber: "#3a2618", stone: "#484148", wall: "#8a5e3c", shutter: ["#241c20", "#3a241a"], pitch: 0.24, framed: false, floors: 0, grass: "#9a8c58", grass2: "#8e804c", dirt: "#98825a", pave: "#6e5e4d", lit: 0.03, conifer: 0.1, tower: "#28222a" },
  azure: { plaster: ["#ebe5d8", "#e0d9c8", "#f2ede2", "#d4ccb8", "#eae2cf"], roof: ["#4a7060", "#9a6e32", "#3e5e50", "#b0803a", "#344e44"], timber: "#5a4228", stone: "#ded8c8", wall: "#e4decb", shutter: ["#386454", "#9c7234", "#284458"], pitch: 0.72, framed: false, floors: 1, grass: "#58823c", grass2: "#649042", dirt: "#968a68", pave: "#cec6b4", lit: 0.56, conifer: 0.25, tower: "#b0803a" },
  night: { plaster: ["#241f28", "#2e2632", "#1d1922", "#382e3c", "#28222c"], roof: ["#1c1824", "#2a2234", "#36283e", "#16141e", "#422436"], timber: "#2a1e1c", stone: "#2e2834", wall: "#221e28", shutter: ["#7a1e28", "#58285a"], pitch: 1.25, framed: false, floors: 1, grass: "#2e4c2a", grass2: "#385830", dirt: "#4c4448", pave: "#38323c", lit: 0.42, conifer: 0.55, tower: "#5a2444" },
  harbor: { plaster: ["#ece8dc", "#e2dccb", "#f4f0e6", "#d4ccb8", "#d8c8a8"], roof: ["#9e543a", "#6e4830", "#4e5a68", "#b06a44", "#3a4a58"], timber: "#3b2a1c", stone: "#a8a090", wall: "#d8d0bc", shutter: ["#3c6878", "#8e382e", "#2a4838"], pitch: 0.78, framed: false, floors: 1, grass: "#748c44", grass2: "#849a4c", dirt: "#c2ae84", pave: "#b8aa8e", lit: 0.58, conifer: 0.15, tower: "#8e382e" },
  adobe: { plaster: ["#c8ae82", "#b89c70", "#d4bc92", "#a88c62", "#7a6c64"], roof: ["#9e865c", "#88724c", "#b49a6c", "#746042", "#38343c"], timber: "#5a442a", stone: "#b8a47c", wall: "#b29870", shutter: ["#5c4630", "#2a2428"], pitch: 0.16, framed: false, floors: 0, grass: "#cbb278", grass2: "#bea268", dirt: "#c2a672", pave: "#9c8862", lit: 0.06, conifer: 0.05, tower: "#343038" },
  ochre: { plaster: ["#ede2cc", "#e4d5b8", "#f2e9d6", "#d8c6a6"], roof: ["#a8442a", "#943822", "#b85838", "#8c321e"], timber: "#5c3c24", stone: "#c8b490", wall: "#c4ad86", shutter: ["#8c2a22", "#3a5442", "#7a5228"], pitch: 0.44, framed: false, floors: 0, grass: "#8ca052", grass2: "#9ba85c", dirt: "#cbb488", pave: "#d4c09c", lit: 0.44, conifer: 0.45, tower: "#9c2824" },
  coral: { plaster: ["#eef0ea", "#e2e6dc", "#f4f6f0", "#d6dcd0"], roof: ["#3c6478", "#a4543e", "#4a7888", "#8a4632"], timber: "#4c463a", stone: "#b6b8ae", wall: "#c2c4b8", shutter: ["#2f5a6c", "#7a4a38", "#4a6e54"], pitch: 0.48, framed: false, floors: 0, grass: "#7c9a54", grass2: "#8ca65e", dirt: "#c2b698", pave: "#c6c4b8", lit: 0.48, conifer: 0.35, tower: "#3c6478" },
  tuscan: { plaster: ["#f6efe0", "#efe6d0", "#fcf7ec", "#e8d8ba"], roof: ["#c25a34", "#b04a26", "#cf6e42", "#d49a42"], timber: "#5a3820", stone: "#cfc4ae", wall: "#ded2b8", shutter: ["#3c6a4a", "#2e546e", "#9a462a"], pitch: 0.42, framed: false, floors: 1, grass: "#869e50", grass2: "#96ac58", dirt: "#d0bc92", pave: "#dcd0b4", lit: 0.54, conifer: 0.4, tower: "#d4aa48" },
  forge: { plaster: ["#c8c4bc", "#bab5ac", "#d6d0c6", "#ada89e"], roof: ["#24242a", "#2e2c34", "#1e1e24", "#34323a"], timber: "#3a3430", stone: "#787678", wall: "#626066", shutter: ["#2a2a30", "#5a2a24"], pitch: 0.58, framed: false, floors: 0, grass: "#728c4e", grass2: "#7e9656", dirt: "#9e9688", pave: "#828084", lit: 0.5, conifer: 0.25, tower: "#222228" },
  ash: { plaster: ["#cfc8be", "#bfb8ae", "#dcd6cc", "#b4ada2"], roof: ["#4e2624", "#3a2020", "#5c2c28", "#302428"], timber: "#3a2e2a", stone: "#867e78", wall: "#78706a", shutter: ["#4e2220", "#2a262c"], pitch: 0.54, framed: false, floors: 0, grass: "#748e4e", grass2: "#809858", dirt: "#b2a696", pave: "#989088", lit: 0.38, conifer: 0.2, tower: "#4e2624" },
  silver: { plaster: ["#efeae0", "#f5f0e6", "#e4ded2", "#ece6da"], roof: ["#3a664c", "#4a785c", "#2f543e", "#626a62"], timber: "#5a5244", stone: "#c4beb2", wall: "#d6d0c2", shutter: ["#3a664c", "#58685c"], pitch: 0.5, framed: false, floors: 0, grass: "#7aa552", grass2: "#88b05a", dirt: "#cfc6ac", pave: "#dad2be", lit: 0.42, conifer: 0.15, tower: "#3a664c" },
  chalk: { plaster: ["#eae8e2", "#dedcd6", "#f2f0ea", "#c6c4be"], roof: ["#2c303a", "#3a404c", "#523a32", "#262a32"], timber: "#4a443e", stone: "#9a9894", wall: "#b8b4ac", shutter: ["#2c3a50", "#1e2026"], pitch: 0.52, framed: false, floors: 0, grass: "#769a50", grass2: "#84a65a", dirt: "#c6beac", pave: "#c4c0b6", lit: 0.38, conifer: 0.2, tower: "#2c303a" },
  desert: { plaster: ["#e2caa0", "#d8bc8c", "#c9aa76", "#e8d6b4", "#bfa170"], roof: ["#8c5b3a", "#70442a", "#2c262e", "#a06a42", "#3a2c24"], timber: "#4a321e", stone: "#322b32", wall: "#c9a66b", shutter: ["#2a5864", "#9a6828", "#3a241a"], pitch: 0.2, framed: false, floors: 1, grass: "#a69862", grass2: "#b2a46c", dirt: "#b89a6a", pave: "#b6a27c", lit: 0.52, conifer: 0.08, tower: "#c99848" },
  islands: { plaster: ["#ede6da", "#e0d6c6", "#cfc4b0", "#f3ede2", "#bfb4a0"], roof: ["#342230", "#4d1b36", "#252630", "#5b1e3f", "#1c1d24"], timber: "#3c251d", stone: "#3a3c42", wall: "#504e56", shutter: ["#4d1b36", "#3c251d", "#d8b468"], pitch: 0.85, framed: true, floors: 1, grass: "#6e8c54", grass2: "#7a985c", dirt: "#988c74", pave: "#908e92", lit: 0.58, conifer: 0.72, tower: "#4d1b36" },
  copper: { plaster: ["#e8e2d2", "#ded6c2", "#f0ebdc", "#d2c9b4", "#e4dcc8"], roof: ["#3c6e5c", "#4a7e68", "#2e584a", "#568872", "#46505a"], timber: "#4a3624", stone: "#aca492", wall: "#c2baa6", shutter: ["#3c6e5c", "#2a4a5e", "#b89642"], pitch: 0.92, framed: true, floors: 1, grass: "#6d964e", grass2: "#7ba458", dirt: "#a89b7c", pave: "#b4ad9a", lit: 0.62, conifer: 0.45, tower: "#3c6e5c" },
  redclay: { plaster: ["#b8684c", "#a4523b", "#c47a58", "#8e4c36", "#cc8c66"], roof: ["#944e38", "#7d402e", "#a85e44", "#6b3626", "#563226"], timber: "#4a3020", stone: "#6e4234", wall: "#9a503a", shutter: ["#3a241a", "#b8684c", "#cf7954"], pitch: 0.16, framed: false, floors: 0, grass: "#9c7848", grass2: "#ab8450", dirt: "#a46b4c", pave: "#9e7054", lit: 0.36, conifer: 0.04, tower: "#a4523b" },
  paper: { plaster: ["#d5c6aa", "#dfd2b8", "#c8b89a", "#e4dac2", "#bfb090"], roof: ["#434e52", "#3a4448", "#4e595e", "#353e42", "#565048"], timber: "#493a2e", stone: "#545a5e", wall: "#5e6468", shutter: ["#493a2e", "#a77541", "#434e52"], pitch: 0.72, framed: true, floors: 1, grass: "#6b8856", grass2: "#789460", dirt: "#9e9278", pave: "#8f9290", lit: 0.56, conifer: 0.55, tower: "#a77541" },
  cloud: { plaster: ["#eee1c5", "#e5d6b6", "#f3ead4", "#d8c7a4", "#ebe0c6"], roof: ["#752f33", "#465b6a", "#624039", "#374d49", "#5a4a42"], timber: "#614426", stone: "#7a7e82", wall: "#dfd2b6", shutter: ["#752f33", "#374d49", "#614426"], pitch: 0.42, framed: true, floors: 1, grass: "#768c52", grass2: "#82965c", dirt: "#9e927a", pave: "#9e9a90", lit: 0.46, conifer: 0.82, tower: "#752f33" },
  dragon: { plaster: ["#d9c08e", "#cfb27c", "#e2cca0", "#c4a46c", "#d5ba88"], roof: ["#3f464c", "#4a3536", "#335356", "#353a3e", "#563938"], timber: "#34261c", stone: "#7a7872", wall: "#b8a27c", shutter: ["#6d2d34", "#2e7278", "#34261c"], pitch: 0.62, framed: true, floors: 1, grass: "#708d50", grass2: "#7c9858", dirt: "#a08c68", pave: "#9c9282", lit: 0.5, conifer: 0.62, tower: "#6d2d34" }
};
var colors = /* @__PURE__ */ new Map();
var C = (hex) => {
  let c = colors.get(hex);
  if (!c) colors.set(hex, c = new THREE12.Color(hex));
  return c;
};
{
  const from = "shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );";
  const chunk = THREE12.ShaderChunk.shadowmap_vertex;
  if (chunk.includes(from)) THREE12.ShaderChunk.shadowmap_vertex = chunk.replace(from, "shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * ( ( directionalShadowMatrix[ i ] * vec4( shadowWorldNormal, 0.0 ) ).z > 0.0 ? - 1.0 : 1.0 ) * directionalLightShadows[ i ].shadowNormalBias, 0 );");
}
var Bucket = class {
  p = [];
  c = [];
  uv = [];
  f = [];
  t = [];
  triF(a, b, d, col, ks, fac, tint) {
    const need = this.p.length / 3;
    while (this.f.length < need * 4) this.f.push(0, 0, 0, 1);
    while (this.t.length < need * 3) this.t.push(0, 0, 0);
    this.tri(a, b, d, col);
    const q = C(col), from = this.c.length - 9;
    for (let i = 0; i < 3; i++) {
      this.c[from + i * 3] = q.r * ks[i];
      this.c[from + i * 3 + 1] = q.g * ks[i];
      this.c[from + i * 3 + 2] = q.b * ks[i];
    }
    this.f.push(...fac);
    this.t.push(...tint, ...tint, ...tint);
  }
  tri(a, b, d, col, k = 1, uva) {
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    const q = C(col);
    for (let i = 0; i < 3; i++) this.c.push(q.r * k, q.g * k, q.b * k);
    if (uva) {
      const need = (this.p.length / 3 - 3) * 2;
      while (this.uv.length < need) this.uv.push(0, 0);
      this.uv.push(...uva);
    } else if (this.uv.length) this.uv.push(a[0] / 2.4, a[2] / 2.4, b[0] / 2.4, b[2] / 2.4, d[0] / 2.4, d[2] / 2.4);
  }
  quad(a, b, d, e, col, k = 1) {
    this.tri(a, b, d, col, k);
    this.tri(a, d, e, col, k);
  }
  box(x, y, z, sx, sy, sz, col, rot = 0) {
    const co = Math.cos(rot) / 2, si = Math.sin(rot) / 2;
    const P = (u, v2, h2) => [x + u * sx * co - v2 * sz * si, y + h2 * sy, z + u * sx * si + v2 * sz * co];
    const a = P(-1, -1, 0), b = P(1, -1, 0), d = P(1, 1, 0), e = P(-1, 1, 0), f = P(-1, -1, 1), g = P(1, -1, 1), h = P(1, 1, 1), i = P(-1, 1, 1);
    this.quad(a, b, g, f, col, 0.92);
    this.quad(b, d, h, g, col, 1);
    this.quad(d, e, i, h, col, 0.92);
    this.quad(e, a, f, i, col, 1);
    this.quad(f, g, h, i, col, 1.05);
  }
  cyl(x, y, z, r, h, n, col, r2 = r, cap = true, rot = 0) {
    for (let i = 0; i < n; i++) {
      const a0 = rot + i / n * Math.PI * 2, a1 = rot + (i + 1) / n * Math.PI * 2;
      const A = [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], B = [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r];
      const D = [x + Math.cos(a1) * r2, y + h, z + Math.sin(a1) * r2], E = [x + Math.cos(a0) * r2, y + h, z + Math.sin(a0) * r2];
      if (r2 > 0) this.quad(A, B, D, E, col);
      else this.tri(A, B, D, col);
      if (cap && r2 > 0) this.tri([x, y + h, z], E, D, col, 1.05);
    }
  }
  geometry() {
    if (!this.p.length) return null;
    const g = new THREE12.BufferGeometry();
    g.setAttribute("position", new THREE12.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE12.Float32BufferAttribute(this.c, 3));
    while (this.uv.length && this.uv.length < this.p.length / 3 * 2) this.uv.push(0, 0);
    if (this.uv.length) g.setAttribute("uv", new THREE12.Float32BufferAttribute(this.uv, 2));
    if (this.f.length) {
      while (this.f.length < this.p.length / 3 * 4) this.f.push(0, 0, 0, 1);
      while (this.t.length < this.p.length / 3 * 3) this.t.push(0, 0, 0);
      g.setAttribute("aFac", new THREE12.Float32BufferAttribute(this.f, 4));
      g.setAttribute("aTint", new THREE12.Float32BufferAttribute(this.t, 3));
    }
    g.computeVertexNormals();
    return g;
  }
};
var hashOf = (s) => [...s].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) >>> 0, 7);
var rng = (seed) => () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
var smooth2 = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var mixHex = (a, b, t) => "#" + new THREE12.Color(a).lerp(new THREE12.Color(b), t).getHexString();
function noise2(seed) {
  const P = new Uint8Array(512), R = rng(seed), V = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    P[i] = i;
    V[i] = R();
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    const t = P[i];
    P[i] = P[j];
    P[j] = t;
  }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const at = (x, y) => V[P[P[x & 255] + y & 255]];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v2 = fy * fy * (3 - 2 * fy);
    return at(xi, yi) * (1 - u) * (1 - v2) + at(xi + 1, yi) * u * (1 - v2) + at(xi, yi + 1) * (1 - u) * v2 + at(xi + 1, yi + 1) * u * v2;
  };
}
var ringOf = (flat, k, from = 0) => {
  const out = [];
  for (let i = from; i + 1 < flat.length; i += 2) out.push([flat[i] / k, flat[i + 1] / k]);
  return out;
};
var areaOf = (r) => r.reduce((s, [x, y], i) => {
  const [u, v2] = r[(i + 1) % r.length];
  return s + x * v2 - u * y;
}, 0) / 2;
var centerOf = (r) => {
  let x = 0, y = 0;
  for (const p of r) {
    x += p[0];
    y += p[1];
  }
  return [x / r.length, y / r.length];
};
function grow(r, d) {
  const o = areaOf(r) > 0 ? 1 : -1;
  return r.map((p, i) => {
    const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const n1 = [(p[1] - a[1]) / l1 * o, -(p[0] - a[0]) / l1 * o], n2 = [(b[1] - p[1]) / l2 * o, -(b[0] - p[0]) / l2 * o];
    const m = [n1[0] + n2[0], n1[1] + n2[1]];
    const ml = Math.hypot(m[0], m[1]) || 1;
    const k = Math.min(1.6, 1 / Math.max(0.35, (m[0] * n1[0] + m[1] * n1[1]) / ml));
    return [p[0] + m[0] / ml * d * k, p[1] + m[1] / ml * d * k];
  });
}
function softDot() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, "rgba(255,255,255,1)");
  d.addColorStop(0.35, "rgba(255,255,255,.45)");
  d.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  return new THREE12.CanvasTexture(c);
}
function pixelsPerMeter(plan) {
  const scene = plan.scene;
  if (scene?.ppm) return scene.ppm;
  if (scene?.metric && Number.isFinite(scene.s) && scene.s > 0) return scene.s;
  const areas = plan.buildings.map((b) => Math.abs(areaOf(ringOf(b, 1, 2)))).sort((a, b) => a - b);
  const med = areas[areas.length >> 1] || 300;
  return Math.max(0.6, Math.min(Math.sqrt(med / 62), 12));
}
var compactStyles = /* @__PURE__ */ new Set([
  "empire",
  "stone",
  "oak",
  "highland",
  "river",
  "plain",
  "flint",
  "league",
  "violet",
  "iron",
  "south",
  "marble",
  "rose",
  "olive",
  "amber",
  "ochre",
  "tuscan",
  "copper",
  "turf",
  "hacienda",
  "windtower",
  "desert",
  "islands",
  "dusk",
  "adobe",
  "azure",
  "gnome",
  "brick",
  "mist"
]);
var openStyles = /* @__PURE__ */ new Set(["redclay", "elf", "grove", "timber", "terem", "thatch", "yew", ...Object.keys(campStyles), ...Object.keys(uglukStyles)]);
function buildCity(plan, seedName, opts) {
  const S = plan.scene ?? { s: 1, style: "empire", forest: 0.1, tower: 7.6, droof: [], citadel: -1, dist: [], water: [], fields: [], greens: [], squares: [], walls: [], roads: [], rivers: [], planks: [] };
  const forestCover = S.style === "grove" ? Math.max(S.forest, 0.45) : S.forest;
  const style0 = STYLES[S.style] ?? STYLES.empire;
  const st = S.pattern && !S.world && S.style === "desert" ? { ...style0, stone: "#a38a66" } : style0;
  const R = rng(hashOf(seedName) + 1);
  const type = opts.settlement ?? (plan.buildings.length < 60 ? "village" : "town");
  const rural = S.scale ? S.scale === "village" : type === "village" || type === "fishing";
  const port = type === "port";
  const enclosed = type === "castle" || type === "temple" || type === "tower";
  const insetLimit = S.metric || !rural && compactStyles.has(S.style) ? 0.18 : rural || openStyles.has(S.style) ? 0.4 : 0.25;
  const mainWidth = rural ? type === "fishing" ? 4 : 5 : enclosed ? 5 : port ? 8 : 6;
  const laneWidth = rural || enclosed || compactStyles.has(S.style) ? 2.4 : port ? 3.8 : 3;
  const k = pixelsPerMeter(plan);
  const W = plan.w / k, H = plan.h / k;
  const allPts = plan.buildings.flatMap((b) => ringOf(b, k, 2));
  const center = allPts.length ? centerOf(allPts) : [W / 2, H / 2];
  const radius = Math.max(30, Math.sqrt(allPts.reduce((m, p) => Math.max(m, (p[0] - center[0]) ** 2 + (p[1] - center[1]) ** 2), 0)));
  const kranz = S.style === "peak";
  const coreR = (() => {
    const d = plan.buildings.map((b) => {
      const c = centerOf(ringOf(b, k, 2));
      return Math.hypot(c[0] - center[0], c[1] - center[1]);
    }).sort((a, b) => a - b);
    return d.length ? d[Math.floor(d.length * 0.82)] : radius;
  })();
  const RP = Math.min(radius, coreR) + 12;
  const DROP = Math.min(330, Math.max(180, RP * 1.1));
  const R0 = Math.max(16, RP * 0.24);
  const PEAK = Math.max(60, RP * 0.75);
  const inset = (r) => {
    const a = areaOf(r);
    if (Math.abs(a) < 18) return r;
    const q = grow(r, -insetLimit);
    return Math.abs(areaOf(q)) > Math.abs(a) * 0.8 && areaOf(q) * a > 0 ? q : r;
  };
  const blds = plan.buildings.map((b) => {
    const r = ringOf(b, k, 2);
    return { d: b[0], special: b[1] === 1, r: b[1] === 1 ? r : inset(r) };
  });
  const dists = S.dist.map((f) => ringOf(f, k));
  const waters = S.water.map((f) => ringOf(f, k));
  const fields = kranz ? [] : S.fields.map((f) => ringOf(f, k));
  const greens = S.greens.map((f) => ringOf(f, k));
  const squares = S.squares.map((f) => ringOf(f, k)).filter((r) => {
    if (!kranz) return true;
    const c = centerOf(r);
    return Math.hypot(c[0] - center[0], c[1] - center[1]) > R0 * 1.35;
  });
  const lines = (l) => l.map((q) => ({ r: ringOf(q.r, k), w: q.w / k }));
  const roads = joinRoads(lines(S.roads)), rivers = lines(S.rivers), planks = lines(S.planks), bridges = lines(S.bridges ?? []), wallLines = lines(S.walls);
  const noronado = S.style === "hacienda";
  const orcCamp = Object.hasOwn(campStyles, S.style);
  const ugluk = Object.hasOwn(uglukStyles, S.style);
  const abandoned = !!S.ruins && (orcCamp || ugluk || S.style === "sand");
  const bowlMark = ugluk ? plan.landmarks?.find(({ name }) => name === uglukNames.bowl) : void 0;
  const bowlFootprint = bowlMark ? blds[bowlMark.b]?.r : void 0;
  const bowlCenter = bowlFootprint ? centerOf(bowlFootprint.slice(0, -1)) : null;
  const bowlRadius2 = bowlFootprint ? bowlRadius(bowlFootprint) : 1;
  const bowlDepth = (x, z) => bowlCenter ? 5 * (1 - smooth2(0.52, 0.96, Math.hypot(x - bowlCenter[0], z - bowlCenter[1]) / bowlRadius2)) : 0;
  const ofir = S.style === "windtower";
  const grotta = S.style === "cave";
  const deep = S.style === "deep" || grotta;
  const stoneHarbor = noronado || ofir;
  const harborShore = stoneHarbor && planks.some((q) => q.w >= 8) ? waters[0] : null;
  const squareCenter = harborShore && squares.length ? centerOf(squares[0]) : null;
  const citadelWall = harborShore ? wallLines[S.citadel] : null;
  const fort = citadelWall ? centerOf(citadelWall.r) : null;
  const trace = (g2, r, close = true) => {
    g2.beginPath();
    r.forEach(([x, y], i) => i ? g2.lineTo(x, y) : g2.moveTo(x, y));
    if (close) g2.closePath();
  };
  const MS = 512;
  const canvasMask = (paint3, passes, rad) => {
    const c = document.createElement("canvas");
    c.width = c.height = MS;
    const g2 = c.getContext("2d", { willReadFrequently: true });
    g2.scale(MS / W, MS / H);
    g2.fillStyle = g2.strokeStyle = "#fff";
    g2.lineCap = g2.lineJoin = "round";
    paint3(g2);
    const d = g2.getImageData(0, 0, MS, MS).data;
    let a = new Float32Array(MS * MS);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
    let b = new Float32Array(MS * MS);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < MS; y++) {
        let s = a[y * MS] * (2 * rad + 1);
        for (let x = -rad; x < MS; x++) {
          if (x + rad < MS) s += a[y * MS + x + rad];
          else s += a[y * MS + MS - 1];
          if (x - rad - 1 >= 0) s -= a[y * MS + x - rad - 1];
          else s -= a[y * MS];
          if (x >= 0) b[y * MS + x] = s / (2 * rad + 1) + 0;
        }
      }
      ;
      [a, b] = [b, a];
      for (let x = 0; x < MS; x++) {
        let s = a[x] * (2 * rad + 1);
        for (let y = -rad; y < MS; y++) {
          if (y + rad < MS) s += a[(y + rad) * MS + x];
          else s += a[(MS - 1) * MS + x];
          if (y - rad - 1 >= 0) s -= a[(y - rad - 1) * MS + x];
          else s -= a[x];
          if (y >= 0) b[y * MS + x] = s / (2 * rad + 1);
        }
      }
      ;
      [a, b] = [b, a];
    }
    return a;
  };
  const sampler = (m) => (x, z) => {
    const u = Math.max(0, Math.min(MS - 1.001, x / W * MS)), v2 = Math.max(0, Math.min(MS - 1.001, z / H * MS));
    const i = Math.floor(u), j = Math.floor(v2), fu = u - i, fv = v2 - j;
    return (m[j * MS + i] * (1 - fu) + m[j * MS + i + 1] * fu) * (1 - fv) + (m[(j + 1) * MS + i] * (1 - fu) + m[(j + 1) * MS + i + 1] * fu) * fv;
  };
  const earth = S.earth && S.earth.length >= 6 ? ringOf(S.earth, k) : null;
  const earthCoversFrame = earth ? [[0, 0], [W, 0], [0, H], [W, H], [W / 2, 0], [W / 2, H], [0, H / 2], [W, H / 2]].every((p) => pointIn(p, earth)) : true;
  const hasWater = waters.length > 0 || rivers.length > 0 || !!earth && !earthCoversFrame && !kranz;
  const waterIn = hasWater ? sampler(canvasMask((g2) => {
    if (earth) {
      g2.fillRect(0, 0, W, H);
      g2.fillStyle = "#000";
      trace(g2, earth);
      g2.fill();
      g2.fillStyle = "#fff";
    }
    waters.forEach((r) => {
      trace(g2, r);
      g2.fill();
    });
    rivers.forEach((q) => {
      trace(g2, q.r, false);
      g2.lineWidth = q.w;
      g2.stroke();
    });
  }, rivers.length ? 1 : 2, rivers.length ? 1 : 2)) : () => 0;
  const townAt = sampler(canvasMask((g2) => {
    blds.forEach((b) => {
      trace(g2, b.r);
      g2.fill();
    });
    dists.forEach((r) => {
      trace(g2, r);
      g2.fill();
    });
    wallLines.forEach((q) => {
      trace(g2, q.r);
      g2.fill();
    });
    fields.forEach((r) => {
      trace(g2, r);
      g2.fill();
    });
    roads.forEach((q) => {
      trace(g2, q.r, false);
      g2.lineWidth = Math.max(8, q.w * 2);
      g2.stroke();
    });
  }, 3, 14));
  const margin = Math.max(350, Math.max(W, H) * 0.6, kranz ? DROP * 3.2 : 0);
  const x0 = -margin, z0 = -margin, EW = W + margin * 2, EH = H + margin * 2;
  const hillAmp = S.rocky ? 46 : S.hills ? 20 : 7;
  const env = S.env && !kranz && !deep ? S.env : null;
  const envAt = (line, x, z) => {
    const q = env, u = Math.max(0, Math.min(q.n - 1.001, (x - q.c[0] / k) / q.k + (q.n - 1) / 2)), v2 = Math.max(0, Math.min(q.n - 1.001, (z - q.c[1] / k) / q.k + (q.n - 1) / 2));
    const i = Math.floor(u), j = Math.floor(v2), a = u - i, b = v2 - j, o = j * q.n + i, d = (n) => (line.charCodeAt(n) - 48) / 9;
    return (d(o) * (1 - a) + d(o + 1) * a) * (1 - b) + (d(o + q.n) * (1 - a) + d(o + q.n + 1) * a) * b;
  };
  const woodAt = (x, z) => env ? envAt(env.f, x, z) : 0;
  const peakAt = (x, z) => env ? envAt(env.m, x, z) : 0;
  const peakMax = env ? Math.max(...[...env.m].map(Number)) / 9 : 0;
  const n1 = noise2(hashOf(seedName) + 3);
  const T10 = S.terrain;
  const worldH = (x, z) => {
    if (!T10 || !T10.h?.length) return 0;
    const dxW = (x - (S.middle ? S.middle[0] / k : center[0])) / T10.mPerWorld;
    const dzW = (z - (S.middle ? S.middle[1] / k : center[1])) / T10.mPerWorld;
    const u = dxW / T10.stepW + (T10.gridN - 1) / 2;
    const v2 = dzW / T10.stepW + (T10.gridN - 1) / 2;
    const i = Math.max(0, Math.min(T10.gridN - 2, Math.floor(u)));
    const j = Math.max(0, Math.min(T10.gridN - 2, Math.floor(v2)));
    const fu = Math.max(0, Math.min(1, u - i)), fv = Math.max(0, Math.min(1, v2 - j));
    const h00 = T10.h[j * T10.gridN + i], h10 = T10.h[j * T10.gridN + i + 1];
    const h01 = T10.h[(j + 1) * T10.gridN + i], h11 = T10.h[(j + 1) * T10.gridN + i + 1];
    const val = (h00 * (1 - fu) + h10 * fu) * (1 - fv) + (h01 * (1 - fu) + h11 * fu) * fv;
    const hScale = T10.cls >= 4 ? 2.5 : S.hills ? 2 : 1.5;
    return (val - T10.h0) * hScale;
  };
  const kz = S.kranz;
  const kzPeak = kz ? { cx: kz.peak.cx / k, cy: kz.peak.cy / k, r: kz.peak.r / k, h: kz.peak.h, poly: ringOf(kz.peak.poly, k) } : null;
  const kzTerraces = kz ? kz.terraces.map((t) => ({ name: t.name, h: t.h, r: ringOf(t.r, k) })) : [];
  const kzLifts = kz ? kz.lifts.map((l) => ({ name: l.name, main: !!l.main, top: [l.top[0] / k, l.top[1] / k], bot: [l.bot[0] / k, l.bot[1] / k] })) : [];
  const kzStairs = kz ? { pts: ringOf(kz.stairs.pts, k), gates: kz.stairs.gates.map(([x, y, a]) => [x / k, y / k, a]) } : null;
  const polyDist2 = (p, poly, closed = true) => {
    let m = 1e9;
    const n = closed ? poly.length : poly.length - 1;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
      m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
    }
    return m;
  };
  const quays = hasWater && rivers.length && !deep && !kranz && !rural && blds.length >= (S.pattern ? 90 : 170) ? (() => {
    const rings = wallLines.map((q) => q.r).filter((r) => r.length > 4 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 8);
    return quayRuns(rivers, (x, z) => x > 3 && z > 3 && x < W - 3 && z < H - 3 && (rings.length ? rings.some((r) => pointIn([x, z], r)) && wallLines.every((q) => polyDist2([x, z], q.r, false) > q.w / 2 + 2.4) : townAt(x, z) > 0.22));
  })() : [];
  const quayGap = quays.length ? Math.max(1.2, Math.max(W, H) / 470 + 0.3) : 0;
  const quayCells = /* @__PURE__ */ new Map();
  for (const { edge, land } of quays) edge.forEach((p, i) => {
    const key = Math.floor(p[0] / 12) * 4099 + Math.floor(p[1] / 12), c = quayCells.get(key);
    c ? c.push([p, land[i]]) : quayCells.set(key, [[p, land[i]]]);
  });
  const quayAt = (x, z) => {
    if (!quays.length) return 1e9;
    let best = 1e9, out = 1e9;
    const i = Math.floor(x / 12), j = Math.floor(z / 12);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [p, n] of quayCells.get((i + a) * 4099 + j + b) ?? []) {
      const dx = x - p[0], dz = z - p[1], d = dx * dx + dz * dz;
      if (d < best && Math.abs(dx * -n[1] + dz * n[0]) < 2.6) {
        best = d;
        out = dx * n[0] + dz * n[1];
      }
    }
    return out;
  };
  const waterAt = (x, z) => {
    const d = Math.max(0, -x, x - W, -z, z - H);
    if (d <= 0 || !hasWater) return waterIn(x, z);
    const k2 = Math.min(d, margin * 1.2);
    const ox = (n1(x * 35e-4 + 13, z * 35e-4 + 7) - 0.5) * k2 * 1.7 + (n1(x * 0.012 + 3, z * 0.012 + 51) - 0.5) * k2 * 0.5;
    const oz = (n1(x * 35e-4 + 91, z * 35e-4 + 37) - 0.5) * k2 * 1.7 + (n1(x * 0.012 + 77, z * 0.012 + 19) - 0.5) * k2 * 0.5;
    return waterIn(Math.max(0, Math.min(W, x)) + ox, Math.max(0, Math.min(H, z)) + oz);
  };
  const mtnOn = !kranz && !deep;
  const mAmp = mtnOn ? margin * (env ? peakMax > 0.45 ? 0.42 : peakMax > 0.2 ? 0.26 : 0.1 : S.rocky ? 0.42 : S.hills ? 0.24 : 0.1) : 0;
  const SKIRT = mtnOn ? Math.max(EW, EH) * 0.45 : 0;
  const mtnW = (x, z) => {
    const d = Math.max(0, -x, x - W, -z, z - H);
    return env ? smooth2(margin * 0.08, margin * 1.3, d) * (peakMax > 0.2 ? 0.1 + 0.9 * smooth2(0.08, 0.6, peakAt(x, z)) : 1) : smooth2(margin * 0.45, margin * 1.6, d);
  };
  const mtn = (x, z) => {
    const w = mtnW(x, z);
    if (w <= 0) return 0;
    const f0 = 1 / Math.max(170, margin * 0.6);
    let a = 0, amp = 1, fr = f0, prev = 1;
    for (let o = 0; o < 4; o++) {
      let r = 1 - Math.abs(2 * n1(x * fr + 300 + o * 17, z * fr + 500 - o * 13) - 1);
      r *= r;
      a += r * amp * prev;
      prev = Math.min(1, r * 1.5 + 0.15);
      amp *= 0.5;
      fr *= 2.1;
    }
    const gap = 0.4 + 0.6 * smooth2(0.3, 0.62, n1(x * f0 * 0.4 + 70, z * f0 * 0.4 + 90));
    let wb = 0;
    if (hasWater) {
      const d = margin * 0.28, e = d * 0.4;
      wb = (waterAt(x - d, z) + waterAt(x + d, z) + waterAt(x, z - d) + waterAt(x, z + d) + waterAt(x - e, z - e) + waterAt(x + e, z + e) + waterAt(x - e, z + e) + waterAt(x + e, z - e)) / 8;
    }
    return mAmp * w * gap * (0.16 + 1.25 * a) * (1 - smooth2(0, 0.55, wb));
  };
  const harborRise = (distance) => 46 * smooth2(9, Math.max(125, coreR), distance);
  const squareHeight = harborShore && squareCenter ? harborRise(polyDist2(squareCenter, harborShore, true)) : 0;
  const keep = !kranz && !deep && !harborShore && !orcCamp && !ugluk ? wallLines[S.citadel]?.r : void 0;
  const summit = keep?.length ? centerOf(keep) : null;
  const hillRadius = summit && keep ? Math.max(12, ...keep.map(([x, z]) => Math.hypot(x - summit[0], z - summit[1]))) : 0;
  const slope = Math.max(62, Math.min(155, hillRadius * 2.8));
  const outward = roads.flatMap(({ r }) => {
    const off = ([x, z]) => x < 0 || z < 0 || x > W || z > H;
    const tail = r.length > 1 ? [[...r].reverse(), r] : [];
    return tail.flatMap((q) => {
      const end = q[q.length - 1], gap = Math.min(end[0], W - end[0], end[1], H - end[1]);
      if (gap > 0.16 * Math.min(W, H)) return [];
      const own = q.filter(off), a = own.length > 3 ? Math.atan2(end[1] - own[own.length - 4][1], end[0] - own[own.length - 4][0]) : Math.atan2(end[1] - center[1], end[0] - center[0]);
      const far = [...own.filter((_, i) => i % 3 === 0), end];
      for (let d = 60; d < margin * 3.2; d += 60) far.push([end[0] + Math.cos(a) * d, end[1] + Math.sin(a) * d]);
      return [far];
    });
  });
  const PN = 144, pX = x0 - SKIRT, pZ = z0 - SKIRT, pW = EW + SKIRT * 2, pH = EH + SKIRT * 2;
  const passGrid = mtnOn && outward.length ? new Float32Array(PN * PN) : null;
  if (passGrid) for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) {
    const x = pX + i / (PN - 1) * pW, z = pZ + j / (PN - 1) * pH;
    const d = Math.min(...outward.map((q) => polyDist2([x, z], q, false))) + (n1(x * 0.011 + 5, z * 0.011) - 0.5) * 34;
    passGrid[j * PN + i] = 1 - smooth2(24, 95 + margin * 0.24, d);
  }
  const passAt = (x, z) => {
    if (!passGrid) return 0;
    const u = Math.max(0, Math.min(PN - 1.001, (x - pX) / pW * (PN - 1))), v2 = Math.max(0, Math.min(PN - 1.001, (z - pZ) / pH * (PN - 1)));
    const i = Math.floor(u), j = Math.floor(v2), a = u - i, b = v2 - j, q = j * PN + i;
    return (passGrid[q] * (1 - a) + passGrid[q + 1] * a) * (1 - b) + (passGrid[q + PN] * (1 - a) + passGrid[q + PN + 1] * a) * b;
  };
  const rawHeight = (x, z) => {
    const valley = 1 - 0.94 * passAt(x, z);
    const f = 1 / Math.max(90, radius * 0.5);
    const hill = n1(x * f, z * f) * 0.65 + n1(x * f * 2.3 + 40, z * f * 2.3) * 0.28 + n1(x * f * 6 + 90, z * f * 6) * 0.07;
    const out = 1 - smooth2(0.02, 0.5, townAt(x, z));
    const edge = Math.min(1.5, Math.max(0, Math.max(-x, x - W, -z, z - H)) / margin);
    const wh = T10 ? worldH(x, z) * (0.28 + 0.72 * out) : 0;
    const mtnFactor = T10 ? env || T10.cls >= 4 ? 0.95 : smooth2(-25, 15, worldH(x, z)) * 0.75 + 0.25 : 1;
    const swell = S.pattern && !kranz ? ((n1(x * 0.011 + 3, z * 0.011 + 9) - 0.42) * 5.2 + (n1(x * 0.034 + 60, z * 0.034) - 0.5) * 1.5) * smooth2(0.25, 0.9, townAt(x, z)) : 0;
    let baseLand = 1.1 + Math.max(-0.2, swell) + wh + (n1(x * 0.02, z * 0.02) - 0.5) * 0.6 + Math.max(0, hill - 0.3) * 1.7 * hillAmp * (env ? 0.3 + 1.25 * peakAt(x, z) : 1) * out * (0.45 + edge) * (0.35 + 0.65 * valley) + mtn(x, z) * mtnFactor * valley + (opts.battle?.rise?.(x, z) ?? 0);
    if (summit) {
      const d = Math.hypot(x - summit[0], z - summit[1]) - hillRadius * 0.85;
      const lift = (2 - smooth2(0, slope * 0.46, d) - smooth2(slope * 0.51, slope, d)) * slope * 0.065;
      baseLand = Math.max(0.85, baseLand) + lift;
    }
    const harborMix = harborShore ? 1 - smooth2(
      radius,
      radius + margin * 0.62,
      Math.hypot(x - center[0], z - center[1]) + margin * 0.12 * (hill - 0.6)
    ) : 0;
    if (harborShore && harborMix > 0) {
      const depth = polyDist2([x, z], harborShore, true);
      const squareGrade = squareCenter ? smooth2(20, 53, Math.hypot(x - squareCenter[0], z - squareCenter[1])) : 1;
      const bluff = fort ? 13 * (1 - smooth2(8, 39, Math.hypot(x - fort[0], z - fort[1]))) * smooth2(4, 18, depth) : 0;
      const coastLand = 1.1 + (baseLand - 1.1) * 0.23 + squareHeight * (1 - squareGrade) + harborRise(depth) * squareGrade + bluff;
      baseLand += (coastLand - baseLand) * harborMix;
    }
    let land = kranz ? baseLand : Math.max(0.65, baseLand);
    const w = waterAt(x, z);
    if (!kranz && !harborShore && land > 1.6 && hasWater) {
      let near2 = w;
      for (const [d, k2] of [[9, 0.8], [20, 0.5]]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) near2 = Math.max(near2, k2 * waterAt(x + a * d, z + b * d));
      land = 1.6 + (land - 1.6) * (1 - 0.92 * smooth2(0.02, 0.7, near2));
    }
    const h = land * (1 - smooth2(0.12, 0.5, w)) - 3 * smooth2(0.3, 0.75, w);
    const q = quayAt(x, z);
    if (q < 12) return q < quayGap ? -3 : 1.5 + (Math.max(1.1, land) - 1.5) * smooth2(5, 12, q);
    if (!kranz) return h;
    if (kz && kzPeak && kzTerraces.length) {
      if (pointIn([x, z], kzPeak.poly)) {
        const d = Math.hypot(x - kzPeak.cx, z - kzPeak.cy);
        const u2 = Math.max(0, 1 - d / Math.max(10, kzPeak.r));
        return kzTerraces[0].h + (kzPeak.h - kzTerraces[0].h) * Math.pow(u2, 0.65) + (n1(x * 0.06, z * 0.06) - 0.5) * 2.5;
      }
      for (const tr of kzTerraces) {
        if (pointIn([x, z], tr.r)) return tr.h + (n1(x * 0.04, z * 0.04) - 0.5) * 0.4;
      }
      const outer = kzTerraces[kzTerraces.length - 1];
      const distOut = polyDist2([x, z], outer.r, true);
      const baseWorld = T10 ? worldH(x, z) * 1.55 : -140;
      const valleySector = z > center[1] - 20 ? smooth2(-20, 180, z - center[1]) * (1 - smooth2(320, 720, Math.abs(x - center[0]))) : 0;
      const fm2 = 1 / 280;
      const rg2 = 1 - Math.abs(2 * n1(x * fm2 + 200, z * fm2 + 300) - 1);
      const rg22 = 1 - Math.abs(2 * n1(x * fm2 * 2.4 + 70, z * fm2 * 2.4 + 110) - 1);
      const rg3 = 1 - Math.abs(2 * n1(x * fm2 * 5.2 + 13, z * fm2 * 5.2 + 41) - 1);
      const mtnMask = smooth2(-120, 10, baseWorld) * smooth2(70, 380, distOut) * (1 - valleySector * 0.96);
      const peaks2 = (Math.pow(Math.max(0, rg2 - 0.15) / 0.85, 1.3) * 290 + rg22 * 110 + rg3 * 42) * mtnMask;
      const ridge2 = (n1(x * 6e-3 + 30, z * 6e-3) * 0.5 + n1(x * 0.022, z * 0.022 + 50) * 0.5 - 0.5) * 38;
      const blend = smooth2(0, 95, distOut);
      let hOut = outer.h * (1 - blend) + (baseWorld + ridge2 + peaks2) * blend;
      if (distOut > 70 && valleySector > 0.01) {
        hOut = hOut * (1 - valleySector * 0.82) + -170 * (valleySector * 0.82);
      }
      if (kzStairs && kzStairs.pts.length > 1) {
        const sd = polyDist2([x, z], kzStairs.pts, false);
        if (sd < 46) {
          const wSt = 1 - smooth2(12, 46, sd);
          const stU = Math.max(0, Math.min(1, (z - kzStairs.pts[0][1]) / Math.max(1, kzStairs.pts[kzStairs.pts.length - 1][1] - kzStairs.pts[0][1])));
          const stY = -170 * stU;
          hOut = hOut * (1 - wSt) + stY * wSt;
        }
      }
      return hOut;
    }
    const r = Math.hypot(x - center[0], z - center[1]);
    if (r < R0) return h + PEAK * Math.pow(1 - r / R0, 1.25) * (0.86 + 0.28 * n1(x * 0.08 + 11, z * 0.08));
    if (r <= RP) return h;
    const t = r - RP;
    const ridge = n1(x * 6e-3 + 30, z * 6e-3) * 0.6 + n1(x * 0.02, z * 0.02 + 50) * 0.4;
    const u = Math.min(1, t / (DROP * 1.5));
    const fm = 1 / (DROP * 1.15);
    const rg = 1 - Math.abs(2 * n1(x * fm + 200, z * fm + 300) - 1);
    const peaks = Math.pow(Math.max(0, rg - 0.3) / 0.7, 1.5) * DROP * 1.5 * smooth2(DROP * 0.3, DROP * 1.7, t);
    return -24 - (DROP - 24) * (1 - Math.pow(1 - u, 2.6)) * (0.72 + ridge * 0.5) + peaks + (n1(x * 0.05, z * 0.05) - 0.5) * 12 * smooth2(0, 40, t);
  };
  const channel = Math.min(...rivers.filter((q) => q.w > 0).map((q) => q.w));
  const baseN = opts.mobile ? 150 : EW > 2500 ? 384 : 256;
  const fine = channel < EW / baseN * 2 || quays.length > 0;
  const PAD = opts.mobile ? 28 : 60, EASE = 1.7;
  const samples = (size) => Math.min(opts.mobile ? 300 : 580, Math.max(baseN, Math.ceil(size * 1.8 / channel) + PAD * 2, quays.length ? Math.ceil(size / 1.6) + PAD * 2 : 0));
  const GN = fine ? samples(W) : baseN;
  const GM = fine ? samples(H) : Math.max(2, Math.round(GN * EH / EW));
  const coordinate = (i, size, n) => !fine ? -margin + i / n * (size + margin * 2) : i < PAD ? -margin * Math.pow(1 - i / PAD, EASE) : i > n - PAD ? size + margin * Math.pow((i - n + PAD) / PAD, EASE) : size * (i - PAD) / (n - PAD * 2);
  const indexAt = (x, size, n) => !fine ? (x + margin) / (size + 2 * margin) * n : x < 0 ? PAD * (1 - Math.pow(-x / margin, 1 / EASE)) : x > size ? n - PAD + PAD * Math.pow((x - size) / margin, 1 / EASE) : PAD + x / size * (n - PAD * 2);
  const hgrid = new Float32Array((GN + 1) * (GM + 1));
  for (let j = 0; j <= GM; j++) for (let i = 0; i <= GN; i++) {
    const x = coordinate(i, W, GN), z = coordinate(j, H, GM);
    hgrid[j * (GN + 1) + i] = rawHeight(x, z) - bowlDepth(x, z);
  }
  const relief = !kranz && !deep && !harborShore && !bowlCenter && !!(S.rocky || S.hills);
  if (relief) {
    const occupied = sampler(canvasMask((g2) => {
      g2.scale(W / EW, H / EH);
      g2.translate(margin, margin);
      for (const { r } of blds) {
        trace(g2, r);
        g2.fill();
        g2.lineWidth = 5;
        g2.stroke();
      }
      for (const r of [...squares, ...fields]) {
        trace(g2, r);
        g2.fill();
      }
      for (const { r, w } of [...roads, ...planks, ...bridges]) {
        trace(g2, r, false);
        g2.lineWidth = w + 6;
        g2.stroke();
      }
      for (const { r, w } of wallLines) {
        trace(g2, r);
        g2.lineWidth = w + 10;
        g2.stroke();
      }
    }, 0, 0));
    shapeSlope({
      xs: Array.from({ length: GN + 1 }, (_, i) => coordinate(i, W, GN)),
      zs: Array.from({ length: GM + 1 }, (_, j) => coordinate(j, H, GM)),
      heights: hgrid,
      center,
      radius,
      margin,
      rocky: !!S.rocky,
      noise: n1,
      world: worldH,
      occupied: (x, z) => occupied((x + margin) * W / EW, (z + margin) * H / EH),
      water: hasWater ? waterAt : void 0
    });
  }
  const heightAt = (x, z) => {
    const u = Math.max(0, Math.min(GN - 1e-3, indexAt(x, W, GN))), v2 = Math.max(0, Math.min(GM - 1e-3, indexAt(z, H, GM)));
    const i = Math.floor(u), j = Math.floor(v2), fu = u - i, fv = v2 - j, L2 = GN + 1;
    const a = j * L2 + i, b = a + 1, c = a + L2, d = c + 1;
    return fu + fv <= 1 ? hgrid[a] * (1 - fu - fv) + hgrid[b] * fu + hgrid[c] * fv : hgrid[d] * (fu + fv - 1) + hgrid[b] * (1 - fv) + hgrid[c] * (1 - fu);
  };
  const cell = Math.max(0.75, Math.max(W, H) / 1800);
  const gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
  const grid = new Int32Array(gw * gh);
  const fillPoly = (r, v2) => {
    let a = 1e9, b = -1e9;
    for (const p of r) {
      a = Math.min(a, p[1]);
      b = Math.max(b, p[1]);
    }
    const y0 = Math.max(0, Math.floor(a / cell)), y1 = Math.min(gh - 1, Math.ceil(b / cell));
    for (let j = y0; j <= y1; j++) {
      const y = (j + 0.5) * cell, xs = [];
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length];
        if (p[1] > y !== q[1] > y) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
      }
      xs.sort((m, n) => m - n);
      for (let n = 0; n + 1 < xs.length; n += 2) for (let i = Math.max(0, Math.floor(xs[n] / cell)); i <= Math.min(gw - 1, Math.floor(xs[n + 1] / cell)); i++) grid[j * gw + i] = v2;
    }
  };
  const fillLine = (r, w, v2) => {
    for (let s = 1; s < r.length; s++) {
      const [ax, ay] = r[s - 1], [bx, by] = r[s];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / (cell / 2)), rr = Math.ceil(w / 2 / cell);
      for (let t = 0; t <= n; t++) {
        const cx = Math.floor((ax + (bx - ax) * t / n) / cell), cy = Math.floor((ay + (by - ay) * t / n) / cell);
        for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
          const gx = cx + dx, gy = cy + dy;
          if (gx >= 0 && gy >= 0 && gx < gw && gy < gh && dx * dx + dy * dy <= rr * rr) grid[gy * gw + gx] = v2;
        }
      }
    }
  };
  const blockProp = (x, z, rad) => {
    const rr = Math.max(0, Math.ceil(rad / cell) - 1), cx = Math.floor(x / cell), cy = Math.floor(z / cell);
    for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
      const gx = cx + dx, gy = cy + dy;
      if (gx >= 0 && gy >= 0 && gx < gw && gy < gh && dx * dx + dy * dy <= rr * rr + 0.5 && grid[gy * gw + gx] === 0) grid[gy * gw + gx] = -1;
    }
  };
  if (hasWater) {
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (heightAt((i + 0.5) * cell, (j + 0.5) * cell) < -0.2) grid[j * gw + i] = -2;
  }
  const bridgeList = [];
  const deckY = (B, d) => {
    const t = Math.max(0, Math.min(1, d / B.L));
    return B.ya + (B.yb - B.ya) * t + B.hump * Math.sin(Math.PI * t);
  };
  for (const q of bridges) for (let s = 1; s < q.r.length; s++) {
    const start = q.r[s - 1], end = q.r[s], length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    if (length < 4) continue;
    const ux = (end[0] - start[0]) / length, uz = (end[1] - start[1]) / length;
    const bank = (p, dir) => {
      if (heightAt(...p) >= 0.2) return p;
      for (let d = 1; d <= 45; d += 1) {
        const shore = [p[0] + ux * dir * d, p[1] + uz * dir * d];
        if (shore[0] < 0 || shore[1] < 0 || shore[0] > W || shore[1] > H) break;
        if (heightAt(...shore) >= 0.2) return [shore[0] + ux * dir * 0.8, shore[1] + uz * dir * 0.8];
      }
      return p;
    };
    const a = s === 1 ? bank(start, -1) : start, b = s === q.r.length - 1 ? bank(end, 1) : end;
    const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d0 = -1, d1 = -1;
    for (let d = 0; d <= L2; d += 0.5) if (heightAt(a[0] + ux * d, a[1] + uz * d) < -0.2) {
      if (d0 < 0) d0 = d;
      d1 = d;
    }
    if (d0 < 0) continue;
    if (s === 1 && heightAt(...a) < -0.2 || s === q.r.length - 1 && heightAt(...b) < -0.2) continue;
    const ya = Math.max(heightAt(a[0], a[1]), 0.2), yb = Math.max(heightAt(b[0], b[1]), 0.2);
    const clear = L2 < 14 ? 1.1 : 1.8;
    let hump = Math.min(0.8, L2 * 0.05);
    for (let d = d0; d <= d1; d += 0.5) {
      const t = d / L2, sn = Math.sin(Math.PI * t);
      if (sn > 0.05) hump = Math.max(hump, (clear - (ya + (yb - ya) * t)) / sn);
    }
    bridgeList.push({ a, ux, uz, L: L2, w: Math.max(q.w, 4.5), ya, yb, hump: Math.min(hump, 4, Math.max(0.7, L2 * 0.11)), d0, d1 });
  }
  const bridgeAt = (x, z) => {
    let best = null;
    for (const B of bridgeList) {
      const px = x - B.a[0], pz = z - B.a[1], d = px * B.ux + pz * B.uz;
      if (d < -1e-6 || d > B.L + 1e-6 || Math.abs(-px * B.uz + pz * B.ux) > B.w / 2 - 0.45) continue;
      const h = deckY(B, d);
      if (best === null || h > best) best = h;
    }
    return best;
  };
  bridgeList.forEach((B) => fillLine([B.a, [B.a[0] + B.ux * B.L, B.a[1] + B.uz * B.L]], B.w - 1.2, -4));
  planks.forEach((q) => fillLine(q.r, Math.max(q.w, 3), -3));
  const gridAt = (x, z) => {
    const i = Math.floor(x / cell), j = Math.floor(z / cell);
    if (i < 0 || j < 0 || i >= gw || j >= gh) return 0;
    const v2 = grid[j * gw + i];
    if (v2 !== -4) return v2;
    if (bridgeAt(x, z) !== null) return -3;
    return heightAt(x, z) < -0.2 ? -2 : 0;
  };
  const profile = cityProfile(S.style, S.country || opts.state);
  const rank = Math.min(4, Math.max(S.grand ?? 0, blds.length >= 3e3 ? 4 : blds.length >= 1e3 ? 3 : blds.length >= 450 ? 2 : blds.length >= 170 || type === "castle" ? 1 : 0, type === "capital" ? 2 : 0));
  const walls = planWalls({ rank, wallLines, roads: [...bridges, ...roads, ...planks], heightAt, fillLine, fillPoly, hasWater, bridgeList, S, k, orcCamp, type, material: profile.городская_стена });
  const { gatePts, towerSpots } = walls;
  const N = blds.length;
  const marks = new Map((plan.landmarks ?? []).map((l) => [l.b, l.name]));
  const hasPlanMarks = (plan.landmarks?.length ?? 0) > 0;
  for (const q of opts.places) {
    if (q.building == null || marks.has(q.building)) continue;
    if (hasPlanMarks && q.id.startsWith("city-")) continue;
    marks.set(q.building, q.name);
  }
  function pointIn([x, y], r) {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  }
  const kindOf = (i) => {
    const n = marks.get(i) ?? "";
    if (/храм|церк|часовн|капелл|сан-|санта-/i.test(n)) return "temple";
    if (/замок|кастра|цитадел|гнездо|крепост|кастелян/i.test(n)) return "keep";
    if (/ратуш|палат|совет|дворец|губернатор|подест|магистрат/i.test(n)) return "civic";
    if (/мельниц/i.test(n)) return "mill";
    if (blds[i].special) return S.citadel >= 0 && pointIn(centerOf(blds[i].r), wallLines[S.citadel].r) ? "keep" : "temple";
    return "";
  };
  const obbOf = (r) => {
    let best = 1e18, out = { ux: 1, uz: 0, cx: 0, cz: 0, L: 1, W: 1 };
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.01) continue;
      const ax = (q[0] - p[0]) / l, az = (q[1] - p[1]) / l;
      let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9;
      for (const w of r) {
        const u = w[0] * ax + w[1] * az, v2 = -w[0] * az + w[1] * ax;
        a0 = Math.min(a0, u);
        a1 = Math.max(a1, u);
        c0 = Math.min(c0, v2);
        c1 = Math.max(c1, v2);
      }
      const sq = (a1 - a0) * (c1 - c0);
      if (sq < best) {
        best = sq;
        const mu = (a0 + a1) / 2, mv = (c0 + c1) / 2, cx = mu * ax - mv * az, cz = mu * az + mv * ax;
        out = a1 - a0 >= c1 - c0 ? { ux: ax, uz: az, cx, cz, L: a1 - a0, W: c1 - c0 } : { ux: -az, uz: ax, cx, cz, L: c1 - c0, W: a1 - a0 };
      }
    }
    return out;
  };
  const at0 = (r, a) => [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r];
  const hubAim = bowlCenter ?? (squares[0] ? centerOf(squares[0]) : kranz ? at0(R0 * 1.7, 0.6) : center);
  const townScale = N < 60 ? 0.42 : N < 150 ? 0.62 : N < 500 ? 0.84 : 1;
  const mons = planLandmarks(S, k, marks, N);
  const removed = new Uint8Array(N);
  const inRect = (m, x, z, pad = 0) => {
    const c = Math.cos(m.rot), n = Math.sin(m.rot), dx = x - m.x, dz = z - m.z;
    return Math.abs(dx * c + dz * n) <= m.L / 2 + pad && Math.abs(-dx * n + dz * c) <= m.W / 2 + pad;
  };
  const rectBlocked = (m) => {
    const c = Math.cos(m.rot), n = Math.sin(m.rot);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const u = a / 3 * (m.L / 2), v2 = b / 3 * (m.W / 2), x = m.x + u * c - v2 * n, z = m.z + u * n + v2 * c;
      if (x < 0 || z < 0 || x > W || z > H) return true;
      const g2 = gridAt(x, z);
      if (g2 === -1 || g2 === -2 || g2 === -3) return true;
    }
    return false;
  };
  const townMod = orcCamp ? stub_exports : CUSTOM_MODULES[S.style];
  for (const [i, name] of marks) {
    if (mons.some((m) => m.i === i)) continue;
    const cSz = townMod?.customMonSize?.(name, N, S.style) ?? null;
    const kind = monumentKind(name, N) ?? namedLandmark(name, !rural && !enclosed) ?? (cSz ? "hall" : null);
    if (!kind || !blds[i]) continue;
    const o = obbOf(blds[i].r);
    const want = cSz ?? (kind === "market" ? [24, 13] : MON_SIZE[kind]);
    let L2 = Math.max(o.L, want[0] * townScale), Wd = Math.max(o.W, want[1] * townScale);
    let rot = Math.atan2(o.uz, o.ux);
    const front = -Math.sin(rot) * (hubAim[0] - o.cx) + Math.cos(rot) * (hubAim[1] - o.cz);
    if (front < 0) rot += Math.PI;
    let placed = null;
    for (let t = 0; t < 5 && !placed; t++) {
      const m = { i, kind, x: o.cx, z: o.cz, rot, L: L2, W: Wd };
      if (!rectBlocked(m)) placed = m;
      L2 = Math.max(o.L, L2 * 0.84);
      Wd = Math.max(o.W, Wd * 0.84);
    }
    if (!placed) placed = { i, kind, x: o.cx, z: o.cz, rot, L: o.L, W: o.W };
    mons.push(placed);
  }
  blds.forEach((b, i) => {
    if (marks.has(i)) return;
    const c = centerOf(b.r);
    const pts = [c, ...b.r, ...b.r.map((p, j) => {
      const q = b.r[(j + 1) % b.r.length];
      return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    })];
    const monCorners = (m) => {
      const co = Math.cos(m.rot), n = Math.sin(m.rot);
      return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([u, v2]) => [m.x + u * m.L / 2 * co - v2 * m.W / 2 * n, m.z + u * m.L / 2 * n + v2 * m.W / 2 * co]);
    };
    if (mons.some((m) => pts.some((p) => inRect(m, p[0], p[1], 1.5)) || monCorners(m).some((p) => pointIn(p, b.r)))) removed[i] = 1;
    if (towerSpots.some((t) => pointIn([t.x, t.z], b.r) || pts.some((p) => Math.hypot(p[0] - t.x, p[1] - t.z) < t.r))) removed[i] = 1;
    if (kranz && !kz && Math.hypot(c[0] - center[0], c[1] - center[1]) < R0 * 1.08) removed[i] = 1;
    if (kranz && !kz && Math.hypot(c[0] - center[0], c[1] - center[1]) > RP - 5) removed[i] = 1;
  });
  blds.forEach((b, i) => {
    if (!removed[i]) fillPoly(b.r, i + 1);
  });
  if (kranz && !kz) {
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const r = Math.hypot((i + 0.5) * cell - center[0], (j + 0.5) * cell - center[1]);
      if ((r < R0 * 1.12 || r > RP - 2) && grid[j * gw + i] === 0) grid[j * gw + i] = -1;
    }
  }
  if (relief) for (const m of mons) {
    const y = heightAt(m.x, m.z), r = Math.hypot(m.L, m.W) / 2 + 6;
    const toX = Math.min(GN, Math.ceil(indexAt(m.x + r, W, GN)));
    const toZ = Math.min(GM, Math.ceil(indexAt(m.z + r, H, GM)));
    for (let j = Math.max(0, Math.floor(indexAt(m.z - r, H, GM))); j <= toZ; j++)
      for (let i = Math.max(0, Math.floor(indexAt(m.x - r, W, GN))); i <= toX; i++) {
        const q = j * (GN + 1) + i, x = coordinate(i, W, GN), z = coordinate(j, H, GM);
        if (hgrid[q] < 0.5 || y < 0.5 || !inRect(m, x, z, 5)) continue;
        hgrid[q] += (y - hgrid[q]) * (inRect(m, x, z, 2) ? 1 : 0.45);
      }
  }
  const monAt = new Map(mons.map((m) => [m.i, m]));
  for (const m of mons) {
    const c = Math.cos(m.rot), n = Math.sin(m.rot);
    fillPoly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => {
      const u = a * m.L / 2, v2 = d * m.W / 2;
      return [m.x + u * c - v2 * n, m.z + u * n + v2 * c];
    }), m.i + 1);
  }
  const doorEdges = /* @__PURE__ */ new Map();
  const doors = [];
  const pois = [];
  blds.forEach((b, i) => {
    if (removed[i]) return;
    const m = monAt.get(i);
    if (m) {
      const d = m.W / 2 + 2;
      const pt2 = [m.x - Math.sin(m.rot) * d, m.z + Math.cos(m.rot) * d];
      pois.push(pt2);
      doors.push(pt2);
      return;
    }
    const o = areaOf(b.r) > 0 ? 1 : -1;
    let best = -1, bl = 1.6;
    let pt = null;
    b.r.forEach((a, e) => {
      const c = b.r[(e + 1) % b.r.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l <= bl) return;
      const nx = (c[1] - a[1]) / l * o, nz = -(c[0] - a[0]) / l * o;
      const mx = (a[0] + c[0]) / 2 + nx * 1.1, mz = (a[1] + c[1]) / 2 + nz * 1.1;
      const g2 = gridAt(mx, mz);
      if (g2 > 0) return;
      bl = l;
      best = e;
      pt = [(a[0] + c[0]) / 2 + nx * 1.4, (a[1] + c[1]) / 2 + nz * 1.4];
    });
    if (pt) {
      doorEdges.set(i, best);
      doors.push(pt);
      if (marks.has(i)) pois.push(pt);
    }
  });
  squares.forEach((r) => {
    const c = centerOf(r);
    fillLine([c, [c[0] + 0.1, c[1]]], 3.4, N + 2);
    pois.push([c[0] + 5, c[1] + 2], [c[0] - 4, c[1] - 5]);
  });
  const planRoads = [...roads, ...bridges];
  const roadInk = roadSurface(planRoads);
  const roadAt = sampler(canvasMask((c) => c.fill(roadInk), 0, 0));
  const farInk = sampler(canvasMask((c) => {
    c.scale(W / EW, H / EH);
    c.translate(margin, margin);
    c.fill(roadInk);
  }, 1, 0)), farRoad = (x, z) => farInk((x + margin) * W / EW, (z + margin) * H / EH);
  if (S.pattern && hasWater && !harborShore && !kranz && !deep) {
    const L2 = GN + 1, ends = bridgeList.flatMap((q) => [q.a, [q.a[0] + q.ux * q.L, q.a[1] + q.uz * q.L]]), soft2 = [];
    for (let j = 3; j <= GM - 3; j++) for (let i = 3; i <= GN - 3; i++) {
      const q = j * L2 + i, wet = hgrid[q] < 0;
      let edge = false;
      for (let b = -3; b <= 3 && !edge; b++) for (let a = -3; a <= 3; a++) if (hgrid[q + b * L2 + a] < 0 !== wet) {
        edge = true;
        break;
      }
      if (!edge) continue;
      const x = coordinate(i, W, GN), z = coordinate(j, H, GM);
      if (Math.abs(quayAt(x, z)) < 16 || gridAt(x, z) > 0 || gridAt(x, z) === -4 || ends.some((e) => Math.abs(e[0] - x) < 10 && Math.abs(e[1] - z) < 10)) continue;
      soft2.push(q);
    }
    const next = new Float32Array(soft2.length);
    for (let pass = 0; pass < 4; pass++) {
      soft2.forEach((q, n) => {
        next[n] = (hgrid[q] * 2 + hgrid[q - 1] + hgrid[q + 1] + hgrid[q - L2] + hgrid[q + L2] + (hgrid[q - L2 - 1] + hgrid[q - L2 + 1] + hgrid[q + L2 - 1] + hgrid[q + L2 + 1]) * 0.5) / 8;
      });
      soft2.forEach((q, n) => {
        hgrid[q] = next[n];
      });
    }
  }
  if (!kranz && !deep) {
    const rut = sampler(canvasMask((c) => c.fill(roadInk), 1, 1)), ends = bridgeList.flatMap((q) => [q.a, [q.a[0] + q.ux * q.L, q.a[1] + q.uz * q.L]]);
    for (let j = 0; j <= GM; j++) for (let i = 0; i <= GN; i++) {
      const x = coordinate(i, W, GN), z = coordinate(j, H, GM), q = j * (GN + 1) + i;
      if (x < 0 || z < 0 || x > W || z > H || hgrid[q] < 0.7 || quays.length && Math.abs(quayAt(x, z)) < quayGap * 2 + 3) continue;
      const v2 = rut(x, z);
      if (v2 < 0.03 || ends.some((e) => Math.abs(e[0] - x) < 9 && Math.abs(e[1] - z) < 9)) continue;
      hgrid[q] += townAt(x, z) > 0.4 ? -0.1 * smooth2(0.5, 0.95, v2) : 0.14 * smooth2(0.03, 0.25, v2) - 0.4 * smooth2(0.35, 0.95, v2);
    }
  }
  const plaza = plazaFeature(profile, squares, S.style, (!rural || mons.some((m) => m.kind === "cathedral")) && !S.ruins && !enclosed && !kranz && !orcCamp && !ugluk, mons, gridAt, roadAt, heightAt, pointIn, fillPoly);
  const ringWall = wallLines.find((w, i) => i !== S.citadel && w.r.length > 2);
  const edgeGap = Math.max(W, H) * 0.06;
  const roadEnds = roads.flatMap((q) => q.r.length ? [q.r[0], q.r[q.r.length - 1]] : []).filter((p) => p[0] > 0 && p[1] > 0 && p[0] < W && p[1] < H).filter((p) => !ringWall || pointIn(p, ringWall.r) || Math.min(p[0], p[1], W - p[0], H - p[1]) < edgeGap);
  let streets = null;
  if (doors.length > 1) {
    streets = buildStreets({
      W,
      H,
      cell: Math.max(1.4, Math.max(W, H) / (opts.mobile ? 420 : 640)),
      free: (x, z) => {
        const g2 = gridAt(x, z);
        if (g2 === -1 && gatePts.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 10)) return true;
        return (g2 === 0 || g2 === -3) && (heightAt(x, z) > 0.05 || bridgeAt(x, z) !== null);
      },
      roadAt,
      hub: hubAim,
      mains: [...gatePts, ...pois, ...roadEnds],
      doors
    });
  }
  const texMax = Math.min(opts.maxTexture, opts.mobile ? 2048 : 4096);
  const tc = document.createElement("canvas");
  tc.width = texMax;
  tc.height = Math.round(texMax * EH / EW);
  const g = tc.getContext("2d");
  const pxPerM = tc.width / EW;
  const soil = S.tint && S.world ? mixHex(st.grass, S.tint, 0.62) : st.grass;
  const groundFill = S.snow ? "#dfe5e8" : env ? S.rocky ? mixHex(soil, "#8d8a78", 0.25) : soil : S.rocky ? mixHex(st.grass, "#8d8a78", 0.45) : st.grass;
  g.fillStyle = groundFill;
  g.fillRect(0, 0, tc.width, tc.height);
  const RT = rng(hashOf(seedName) + 5);
  for (let i = 0; i < 2600; i++) {
    const x = RT() * tc.width, y = RT() * tc.height, r = (6 + RT() * 60) * (tc.width / 2048);
    g.fillStyle = S.snow ? RT() < 0.7 ? "#eef2f4" : "#bcc5c6" : RT() < 0.5 ? st.grass2 : mixHex(groundFill, "#39482a", 0.35);
    g.globalAlpha = 0.09 + RT() * 0.14;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.5 + RT() * 0.5), RT() * 3, 0, 7);
    g.fill();
  }
  if (!deep && !kranz && !abandoned) for (let i = 0; i < 420; i++) {
    const x = RT() * tc.width, y = RT() * tc.height, r = (30 + RT() * 130) * (tc.width / 2048), tone = RT();
    const col = tone < 0.4 ? mixHex(st.grass, "#d3bb62", 0.7) : tone < 0.72 ? mixHex(st.grass2, "#a8c257", 0.6) : mixHex(st.grass, "#4c7a45", 0.65);
    const soft2 = g.createRadialGradient(x, y, 0, x, y, r);
    soft2.addColorStop(0, col + "70");
    soft2.addColorStop(0.6, col + "38");
    soft2.addColorStop(1, col + "00");
    g.fillStyle = soft2;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  g.save();
  g.translate(margin * pxPerM, margin * pxPerM);
  g.scale(pxPerM, pxPerM);
  g.lineCap = g.lineJoin = "round";
  const FIELD_BASE = S.style === "deep" ? ["#4a3f4a", "#3f4a3a", "#5a4a3a", "#46403a"] : S.style === "gloom" || S.style === "night" ? ["#5f5d42", "#52543a", "#665d44", "#4a5236"] : S.style === "dusk" || S.style === "adobe" || S.style === "desert" || S.style === "redclay" ? ["#a6925c", "#988450", "#b09a64", "#8c7a48"] : S.style === "south" || S.style === "ochre" || S.style === "coral" || S.style === "tuscan" || S.style === "islands" || S.style === "copper" ? ["#9a8b52", "#828648", "#a08e5a", "#707b40"] : ["#8e844a", "#7c8244", "#6d7c3e", "#887846", "#667a3c"];
  const country = !deep && !kranz && !abandoned && !orcCamp && !ugluk ? countryside(roads, center, W, H, margin, heightAt, gridAt) : { paths: [], sites: [] };
  const FIELD = FIELD_BASE.map((col) => mixHex(st.grass, col, 0.84));
  fields.forEach((r, i) => {
    const col = FIELD[i % FIELD.length];
    g.save();
    trace(g, r);
    g.fillStyle = col;
    g.fill();
    g.clip();
    let best = 0, ang = 0;
    r.forEach((p, n) => {
      const q = r[(n + 1) % r.length];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l > best) {
        best = l;
        ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      }
    });
    const [cx, cy] = centerOf(r);
    g.translate(cx, cy);
    g.rotate(ang);
    g.strokeStyle = mixHex(col, "#3f3a20", 0.32);
    g.lineWidth = 0.55;
    g.beginPath();
    const span = Math.max(best * 1.4, 40);
    for (let strip = 0, y = -span; y < span; y += 8, strip++) {
      g.fillStyle = mixHex(col, strip % 3 === 0 ? "#eec576" : strip % 3 === 1 ? "#576836" : "#be9250", 0.32);
      g.fillRect(-span, y, 2 * span, 7.7);
    }
    for (let y = -span; y < span; y += 1.7) {
      g.moveTo(-span, y);
      g.lineTo(span, y);
    }
    g.stroke();
    g.restore();
    trace(g, r);
    g.strokeStyle = mixHex(col, "#3f3a20", 0.45);
    g.lineWidth = 0.8;
    g.stroke();
  });
  const packed = rural || kranz || deep || blds.length < 170 ? [] : wallLines.map((q) => q.r).filter((r) => r.length > 4 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 8);
  packed.forEach((r) => {
    trace(g, r);
    g.fillStyle = mixHex(st.dirt, st.pave, 0.35);
    g.globalAlpha = 0.93;
    g.fill();
    g.globalAlpha = 1;
  });
  greens.forEach((r) => {
    trace(g, r);
    g.fillStyle = mixHex(st.grass, "#2f4a22", 0.35);
    g.fill();
  });
  const sand = S.style === "gloom" || S.style === "night" ? "#585258" : S.style === "dusk" || S.style === "adobe" || S.style === "desert" || S.style === "redclay" ? "#ceb884" : "#d6c79a";
  waters.forEach((r) => {
    trace(g, r);
    g.strokeStyle = sand;
    g.lineWidth = 7;
    g.stroke();
  });
  if (rivers.length) {
    g.save();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    rivers.forEach((q) => {
      trace(g, q.r, false);
      g.strokeStyle = sand;
      g.lineWidth = q.w + 5;
      g.stroke();
    });
    g.restore();
  }
  const built = new Float32Array(dists.length);
  blds.forEach((b, i) => {
    if (b.d >= 0 && !removed[i]) built[b.d] += Math.abs(areaOf(b.r));
  });
  const dense = dists.map((r, i) => built[i] / Math.max(1, Math.abs(areaOf(r))));
  dists.forEach((r, i) => {
    trace(g, r);
    g.fillStyle = st.dirt;
    g.globalAlpha = dense[i] > 0.34 ? 0.9 : dense[i] > 0.2 ? 0.45 : 0.14;
    g.fill();
    g.globalAlpha = 1;
  });
  const yards = packed.length > 0 && !orcCamp && S.style !== "gloom" && S.style !== "night" && ((q) => q.g > q.r * 1.08)(new THREE12.Color(st.grass));
  const nearRoad = (x, z, d) => roadAt(x, z) > 0.1 || [0, 1, 2, 3, 4, 5].some((i) => roadAt(x + Math.cos(i * 1.047) * d, z + Math.sin(i * 1.047) * d) > 0.1);
  const isYard = (x, z) => yards && gridAt(x, z) === 0 && packed.some((r) => pointIn([x, z], r)) && !squares.some((r) => pointIn([x, z], r)) && !nearRoad(x, z, 3.5);
  if (yards) {
    const tile = document.createElement("canvas"), q = tile.getContext("2d"), YR = rng(hashOf(seedName) + 77);
    tile.width = Math.min(2048, g.canvas.width);
    tile.height = Math.round(tile.width * H / W);
    q.scale(tile.width / W, tile.height / H);
    q.lineJoin = q.lineCap = "round";
    packed.forEach((r) => {
      trace(q, r);
      q.fillStyle = mixHex(st.grass, st.grass2, 0.4);
      q.fill();
    });
    q.globalCompositeOperation = "destination-out";
    q.strokeStyle = q.fillStyle = "#000";
    packed.forEach((r) => {
      trace(q, r);
      q.lineWidth = 9;
      q.stroke();
    });
    roads.forEach((v2) => {
      trace(q, v2.r, false);
      q.lineWidth = v2.w + 5;
      q.stroke();
    });
    squares.forEach((r) => {
      trace(q, r);
      q.lineWidth = 9;
      q.fill();
      q.stroke();
    });
    q.globalAlpha = 0.3;
    for (let i = 0; i < W * H / 130; i++) {
      q.beginPath();
      q.ellipse(YR() * W, YR() * H, 1 + YR() * 4, 1 + YR() * 3, YR() * 3, 0, 7);
      q.fill();
    }
    g.save();
    g.filter = `blur(${Math.max(1, Math.round(g.canvas.width / W * 1.1))}px)`;
    g.globalAlpha = 0.8;
    g.drawImage(tile, 0, 0, W, H);
    g.restore();
  }
  const speck = (r, n, col, alpha, size) => {
    g.save();
    trace(g, r);
    g.clip();
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of r) {
      a = Math.min(a, p[0]);
      b = Math.max(b, p[0]);
      c = Math.min(c, p[1]);
      d = Math.max(d, p[1]);
    }
    g.fillStyle = col;
    g.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const s = size * (0.5 + RT());
      g.fillRect(a + RT() * (b - a), c + RT() * (d - c), s, s * 0.7);
    }
    g.restore();
  };
  dists.forEach((r, i) => {
    if (dense[i] > 0.2) speck(r, Math.min(5e3, Math.abs(areaOf(r)) / 6), mixHex(st.dirt, "#3a3020", 0.4), 0.22, 0.9);
  });
  const links = [];
  if (streets) {
    const T11 = streets, mainMin = Math.max(5, Math.round(N * 0.035));
    for (let q = 0; q < T11.traffic.length; q++) {
      const parent = T11.parent[q];
      if (!T11.traffic[q] || parent < 0 || !T11.traffic[parent]) continue;
      const a = [T11.sp[q * 2], T11.sp[q * 2 + 1]];
      const b = [T11.sp[parent * 2], T11.sp[parent * 2 + 1]];
      const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      if (roadAt(a[0], a[1]) > 0.4 && roadAt(b[0], b[1]) > 0.4 && roadAt(x, z) > 0.4) continue;
      const main = T11.traffic[q] >= mainMin || T11.main[q] && T11.traffic[q] >= 6;
      const width = roads.length === 0 && main ? mainWidth : T11.traffic[q] >= 3 ? laneWidth : 1.15;
      const w = Math.min(width, 2 * T11.clearance[q], 2 * T11.clearance[parent]);
      if (w >= 0.7 && gridAt(x, z) <= 0) links.push({ r: [a, b], w });
    }
  }
  for (const { r, w } of country.paths) {
    trace(g, r, false);
    g.lineWidth = w;
    g.strokeStyle = st.dirt;
    g.stroke();
    g.lineWidth = 1.3;
    g.strokeStyle = mixHex(st.dirt, st.grass, 0.53);
    g.stroke();
  }
  const embankment = quays.map((q) => ({ r: q.edge.map((p, i) => [p[0] + q.land[i][0] * 3.6, p[1] + q.land[i][1] * 3.6]), w: 7.4 }));
  const paving = paintRoads(g, [...planRoads, ...links], squares, S.style, rural && !mons.length || orcCamp, st, mixHex, profile.мощение, { size: [W, H], quays: embankment, wards: packed, mobile: !!opts.mobile });
  g.strokeStyle = "rgba(25,18,10,.3)";
  g.lineWidth = 1.5;
  blds.forEach((b, i) => {
    if (!removed[i]) {
      trace(g, b.r);
      g.stroke();
    }
  });
  g.restore();
  const contact = document.createElement("canvas");
  contact.width = contact.height = opts.mobile ? 512 : 1024;
  const ink2 = contact.getContext("2d");
  ink2.fillStyle = "#fff";
  ink2.fillRect(0, 0, contact.width, contact.height);
  ink2.scale(contact.width / W, contact.height / H);
  ink2.lineJoin = "round";
  const hollow = new Set(mons.filter((m) => isOutskirt(m.kind) || m.kind === "castle").map((m) => m.i));
  for (const width of [6, 3.2, 1.6]) {
    ink2.lineWidth = width;
    ink2.strokeStyle = "rgba(0,0,0,.15)";
    blds.forEach((b, i) => {
      if (!removed[i] && !hollow.has(i)) {
        trace(ink2, b.r);
        ink2.stroke();
      }
    });
  }
  const ao = { value: new THREE12.CanvasTexture(contact) };
  const effectsOn = { value: !opts.mobile };
  const groundTex = new THREE12.CanvasTexture(tc);
  groundTex.colorSpace = THREE12.SRGBColorSpace;
  groundTex.anisotropy = 8;
  const scene = new THREE12.Scene();
  const disposable = [groundTex, ao.value];
  const landRock = new THREE12.Color("#8b8878"), landShore = new THREE12.Color(sand), landSnow = new THREE12.Color(1.5, 1.52, 1.6), landWood = new THREE12.Color(0.5, 0.66, 0.46);
  const snowLine = Math.max(95, mAmp * 0.66);
  const mountain = relief && !!S.rocky;
  const cliff = S.snow ? new THREE12.Color(0.5, 0.5, 0.53) : new THREE12.Color(0.58, 0.48, 0.98), snow = S.snow ? new THREE12.Color(1.12, 1.14, 1.18) : new THREE12.Color(3.2, 2.85, 5.3);
  const paintLand = (tmp, x, z, y, sl) => {
    tmp.setRGB(1, 1, 1);
    const mw = mtnOn ? mtnW(x, z) : 0;
    const lo = 12 + mw * mAmp * 0.4;
    if (mw > 0 && forestCover > 0.02) {
      const wood = env ? (S.snow ? 0.35 : 1) * smooth2(0.2, 0.7, woodAt(x, z)) * (1 - smooth2(lo * 1.3, lo * 2, y)) : smooth2(0.42, 0.6, n1(x * 0.011 + 21, z * 0.011 + 8) * 0.7 + n1(x * 0.04, z * 0.04 + 33) * 0.3) * mw * Math.min(1, forestCover * 3) * (1 - smooth2(lo * 0.7, lo * 1.1, y));
      if (env) tmp.lerp(landWood, wood * 0.45).multiplyScalar(1 - (S.snow ? 0.12 : 0.42) * wood * smooth2(margin * 0.1, margin * 0.7, Math.max(0, -x, x - W, -z, z - H)));
      else tmp.lerp(landWood, wood * 0.8);
    }
    const rockHeight = harborShore ? y * 0.44 + (n1(x * 9e-3, z * 9e-3) - 0.5) * 16 : y;
    const rk = Math.max(smooth2(lo, lo + 18 + mw * mAmp * 0.3, rockHeight) * 0.85, mw * smooth2(0.55, 1.05, sl) * 0.9);
    if (rk > 0) tmp.lerp(landRock, relief ? rk * 0.32 : rk);
    if (mw > 0 && y > snowLine * 0.7) tmp.lerp(landSnow, smooth2(snowLine * 0.8, snowLine * 1.1, y + (n1(x * 0.03 + 5, z * 0.03) - 0.5) * snowLine * 0.25) * (1 - smooth2(1.1, 2.2, sl) * 0.7) * 0.92);
    if (mountain && y > 1) {
      const grain2 = n1(x * 0.046, z * 0.046);
      const exposure2 = Math.max(smooth2(S.snow ? 0.5 : 0.28, S.snow ? 1.15 : 0.8, sl), S.snow ? 0 : smooth2(62, 108, y));
      tmp.lerp(cliff, exposure2).multiplyScalar(1 + (grain2 - 0.5) * 0.58 * exposure2);
      const cap2 = smooth2(99, 132, y + 29 * (grain2 - 0.5)) * (1 - 0.9 * smooth2(0.67, 1.65, sl));
      tmp.lerp(snow, cap2);
    }
    if (y < 0.55 && hasWater) tmp.lerp(landShore, 0.75 * smooth2(0.55, 0.1, y));
    if (y < -0.3) tmp.multiplyScalar(0.55);
  };
  const groundGeo = new THREE12.BufferGeometry();
  {
    const n = (GN + 1) * (GM + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
    const rock = C("#8b8878"), white = new THREE12.Color(1, 1, 1), tmp = new THREE12.Color();
    for (let j = 0; j <= GM; j++)
      for (let i = 0; i <= GN; i++) {
        const q = j * (GN + 1) + i, x = coordinate(i, W, GN), z = coordinate(j, H, GM), y = hgrid[q];
        pos[q * 3] = x;
        pos[q * 3 + 1] = y;
        pos[q * 3 + 2] = z;
        uv[q * 2] = (x - x0) / EW;
        uv[q * 2 + 1] = 1 - (z - z0) / EH;
        tmp.copy(white);
        if (kranz) {
          if (kz && kzPeak && kzTerraces.length) {
            const darkRock = C("#5d5a52");
            if (pointIn([x, z], kzPeak.poly)) {
              tmp.lerp(darkRock, 0.8);
              if (y > kzPeak.h - 12) tmp.setRGB(1.48, 1.52, 1.6);
            } else if (!pointIn([x, z], kzTerraces[kzTerraces.length - 1].r)) {
              const sl = Math.abs((hgrid[q + 1] ?? y) - y) + Math.abs((hgrid[q + GN + 1] ?? y) - y);
              const meadow2 = smooth2(-95, -175, y) * (1 - Math.min(1, sl / (EW / GN) * 0.65));
              tmp.setRGB(0.42, 0.68, 0.36).lerp(darkRock, 1 - meadow2);
              const snow2 = smooth2(8, 72, y + (n1(x * 0.03 + 5, z * 0.03) - 0.5) * 40) * (1 - Math.min(1, sl / (EW / GN) * 0.28));
              tmp.lerp(new THREE12.Color(1.52, 1.55, 1.64), snow2 * 0.94);
            }
            col[q * 3] = tmp.r;
            col[q * 3 + 1] = tmp.g;
            col[q * 3 + 2] = tmp.b;
            continue;
          }
          const r = Math.hypot(x - center[0], z - center[1]);
          if (r < R0) {
            tmp.lerp(rock, 0.9);
            if (y > PEAK * 0.55) tmp.setRGB(1.55, 1.58, 1.65);
          } else if (r > RP) {
            const sl = Math.abs((hgrid[q + 1] ?? y) - y) + Math.abs((hgrid[q + GN + 1] ?? y) - y);
            const meadow2 = smooth2(-DROP * 0.62, -DROP * 0.92, y) * (1 - Math.min(1, sl / (EW / GN) * 0.8));
            tmp.setRGB(0.74, 1.06, 0.62).lerp(rock, 1 - meadow2);
            const snow2 = smooth2(-DROP * 0.55, DROP * 0.02, y + (n1(x * 0.03 + 5, z * 0.03) - 0.5) * DROP * 0.3) * (1 - Math.min(1, sl / (EW / GN) * 0.35));
            tmp.lerp(new THREE12.Color(1.5, 1.52, 1.6), snow2 * 0.9);
          }
          col[q * 3] = tmp.r;
          col[q * 3 + 1] = tmp.g;
          col[q * 3 + 2] = tmp.b;
          continue;
        }
        const di = i < GN ? 1 : -1, dj = j < GM ? 1 : -1;
        paintLand(tmp, x, z, y, Math.hypot(
          (hgrid[q + di] - y) / (coordinate(i + di, W, GN) - x),
          (hgrid[q + dj * (GN + 1)] - y) / (coordinate(j + dj, H, GM) - z)
        ));
        if (bowlCenter) tmp.multiplyScalar(1 - 0.12 * bowlDepth(x, z));
        col[q * 3] = tmp.r;
        col[q * 3 + 1] = tmp.g;
        col[q * 3 + 2] = tmp.b;
      }
    const idx = new Uint32Array(GN * GM * 6);
    let e = 0;
    for (let j = 0; j < GM; j++)
      for (let i = 0; i < GN; i++) {
        const a = j * (GN + 1) + i, b = a + 1, c = a + GN + 1, d = c + 1;
        idx[e++] = a;
        idx[e++] = c;
        idx[e++] = b;
        idx[e++] = b;
        idx[e++] = c;
        idx[e++] = d;
      }
    groundGeo.setAttribute("position", new THREE12.BufferAttribute(pos, 3));
    groundGeo.setAttribute("uv", new THREE12.BufferAttribute(uv, 2));
    groundGeo.setAttribute("color", new THREE12.BufferAttribute(col, 3));
    groundGeo.setIndex(new THREE12.BufferAttribute(idx, 1));
    groundGeo.computeVertexNormals();
  }
  const grain = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const q = c.getContext("2d");
    q.fillStyle = "#808080";
    q.fillRect(0, 0, 512, 512);
    const RG = rng(31);
    for (let i = 0; i < 6500; i++) {
      const v2 = 70 + Math.floor(RG() * 120);
      q.fillStyle = `rgba(${v2},${v2},${v2},${0.28 + RG() * 0.45})`;
      const x = RG() * 512, y = RG() * 512, w = 1.2 + RG() * 6.5;
      for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) {
        q.beginPath();
        q.ellipse(x + ox, y + oy, w, w * (0.4 + RG() * 0.6), RG() * 3, 0, 7);
        q.fill();
      }
    }
    const t = new THREE12.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE12.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  })();
  const turf = turfTexture();
  disposable.push(turf);
  const groundMat = new THREE12.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 0.92, metalness: 0.02, bumpMap: grain, bumpScale: 0.65 });
  groundMat.defines = { ...groundMat.defines, GROUND_PLAN: 1 };
  disposable.push(grain);
  const hazeUni = { value: new THREE12.Vector2(mtnOn ? Math.max(14, mAmp * 0.15) : 1e6, mtnOn ? Math.max(40, mAmp * 0.7) : 2e6) };
  const landShader = (sh) => {
    sh.uniforms.uGrain = { value: grain };
    sh.uniforms.uHz = hazeUni;
    sh.uniforms.uTurf = { value: turf };
    sh.uniforms.uRock = { value: new THREE12.Color("#8f8a7c") };
    sh.uniforms.uRocky = { value: mtnOn && !mountain ? 1 : 0 };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGr; varying float vGy; varying vec3 vWn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGr = position.xz; vGy = position.y; vWn = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vGr; varying float vGy; varying vec3 vWn; uniform sampler2D uGrain; uniform vec2 uHz; uniform vec3 uRock; uniform float uRocky;\nuniform sampler2D uTurf;\n#define LAID 0.0\n#define STONE(p) 0.0").replace("#include <map_fragment>", "#include <map_fragment>\nfloat steep = smoothstep(0.16, 0.52, 1.0 - abs(vWn.y));\nfloat g1 = texture2D(uGrain, vGr * 0.08).r;\nfloat g2 = texture2D(uGrain, vGr * 0.28 + 0.37).r;\nfloat crag = abs(sin(vGr.x * 0.09 + vGy * 0.12) * cos(vGr.y * 0.08 - vGy * 0.09));\nfloat rockStrata = texture2D(uGrain, vec2((vGr.x + vGr.y) * 0.04, vGy * 0.18)).r * (0.65 + 0.45 * crag);\ndiffuseColor.rgb *= mix(0.62 + 0.34 * g1 + 0.28 * g2, 0.44 + 0.78 * rockStrata, steep);\n#ifdef GROUND_PLAN\nfloat grassy = smoothstep(0.0, 0.05, diffuseColor.g - diffuseColor.r);\ndiffuseColor.rgb *= mix(vec3(dot(vColor.rgb, vec3(0.3, 0.5, 0.2))) / max(vColor.rgb, vec3(0.02)), vec3(1.0), grassy);\n#endif\nfloat lawn = smoothstep(0.02, 0.09, diffuseColor.g - diffuseColor.r) * smoothstep(0.02, 0.1, diffuseColor.g - diffuseColor.b) * (1.0 - steep);\n#ifdef GROUND_PLAN\nfloat bare = steep * grassy * smoothstep(3.0, 9.0, vGy) * uRocky;\nif (bare > 0.0) { float s1 = texture2D(uGrain, vec2((vGr.x - vGr.y) * 0.022, vGy * 0.075)).r, s2 = texture2D(uGrain, vec2(vGr.x + vGr.y * 0.6, vGy * 2.4) * 0.11).r, s3 = texture2D(uGrain, vGr * 0.45).r, capped = smoothstep(1.15, 1.45, max(vColor.r, vColor.b)); vec3 cliffs = mix(uRock * (0.25 + 0.75 * s1 + 0.9 * s2 * s2 + 0.3 * s3), vec3(0.78, 0.8, 0.84) * (0.8 + 0.3 * s2), capped); diffuseColor.rgb = mix(diffuseColor.rgb, cliffs / max(vColor.rgb, vec3(0.02)), bare * 0.85); }\n#endif\nif (lawn > 0.0) { float m1 = texture2D(uGrain, vGr * 0.0021 + 0.13).r * 0.6 + texture2D(uGrain, vGr * 0.0063).r * 0.4, m2 = texture2D(uGrain, vGr * 0.017 + 0.4).r; float dry = smoothstep(0.44, 0.6, m1 * 0.75 + m2 * 0.25); vec3 tone = mix(vec3(0.88, 0.92, 0.96), vec3(1.36, 1.02, 0.9), dry); diffuseColor.rgb *= mix(vec3(1.0), tone * (0.86 + 0.3 * m2), lawn); }" + turfColor).replace("#include <normal_fragment_maps>", "#ifdef GROUND_PLAN\n" + turfNormal + "\n#else\n#include <normal_fragment_maps>\n#endif").replace("#include <fog_fragment>", "#ifdef USE_FOG\nfloat fogK = smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - 0.6 * smoothstep(uHz.x, uHz.y, vGy));\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogK);\n#endif");
  };
  groundMat.onBeforeCompile = paving(THREE12, disposable, (sh) => {
    landShader(sh);
    sh.uniforms.uContact = ao;
    sh.uniforms.uSize = { value: new THREE12.Vector2(W, H) };
    sh.uniforms.uEffects = effectsOn;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uContact; uniform vec2 uSize; uniform bool uEffects;").replace("#include <color_fragment>", `#include <color_fragment>
        vec2 planUV = vGr / uSize;
        if (uEffects && all(greaterThan(planUV,vec2(0.))) && all(lessThan(planUV,vec2(1.))))
          diffuseColor.rgb *= texture2D(uContact, vec2(planUV.x, 1.-planUV.y)).r;`);
  });
  const ground = new THREE12.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);
  if (mtnOn) {
    const nxi = Math.round(GN / 3), nzi = Math.max(4, Math.round(GM / 3)), csx = EW / nxi, csz = EH / nzi;
    const kx = Math.ceil(SKIRT / csx), kz2 = Math.ceil(SKIRT / csz), NX = nxi + kx * 2, NZ = nzi + kz2 * 2, L2 = NX + 1;
    const n = L2 * (NZ + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), hs2 = new Float32Array(n);
    for (let j = 0; j <= NZ; j++)
      for (let i = 0; i <= NX; i++) {
        const q = j * L2 + i, ii = i - kx, jj = j - kz2, x = x0 + ii * csx, z = z0 + jj * csz;
        const inside = ii >= 0 && ii <= nxi && jj >= 0 && jj <= nzi;
        const inner = ii > 0 && ii < nxi && jj > 0 && jj < nzi;
        hs2[q] = inner ? heightAt(x, z) - 6 : inside ? heightAt(x, z) : rawHeight(x, z);
        pos[q * 3] = x;
        pos[q * 3 + 1] = hs2[q];
        pos[q * 3 + 2] = z;
      }
    const tmp = new THREE12.Color();
    for (let j = 0; j <= NZ; j++)
      for (let i = 0; i <= NX; i++) {
        const q = j * L2 + i, y = hs2[q];
        paintLand(tmp, pos[q * 3], pos[q * 3 + 2], y, Math.hypot((hs2[i < NX ? q + 1 : q - 1] - y) / csx, (hs2[j < NZ ? q + L2 : q - L2] - y) / csz));
        col[q * 3] = tmp.r;
        col[q * 3 + 1] = tmp.g;
        col[q * 3 + 2] = tmp.b;
      }
    const idx = [];
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const ii = i - kx, jj = j - kz2;
        if (ii >= 1 && ii < nxi - 1 && jj >= 1 && jj < nzi - 1) continue;
        const a = j * L2 + i, b = a + 1, c = a + L2, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const geo = new THREE12.BufferGeometry();
    geo.setAttribute("position", new THREE12.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE12.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE12.MeshLambertMaterial({ color: groundFill, vertexColors: true });
    mat.onBeforeCompile = landShader;
    scene.add(new THREE12.Mesh(geo, mat));
    disposable.push(geo, mat);
  }
  disposable.push(groundGeo, groundMat);
  const solidMat = new THREE12.MeshStandardMaterial({ vertexColors: true, side: THREE12.DoubleSide, roughness: 0.9 });
  const roofMat = new THREE12.MeshStandardMaterial({ name: "city-roof", vertexColors: true, side: THREE12.DoubleSide, roughness: 0.74 });
  const glowMat = new THREE12.MeshBasicMaterial({ color: "#39464f", toneMapped: false, side: THREE12.DoubleSide, fog: true });
  const facade = { uFac: { value: facadeTexture(opts.mobile ? 128 : 256) }, uNight: { value: 0 }, uLit: { value: st.lit } };
  useFacadeAtlas(solidMat, facade);
  useFacadeAtlas(roofMat, facade);
  disposable.push(solidMat, roofMat, glowMat, facade.uFac.value);
  const CHUNK = Math.max(90, radius / (opts.mobile ? 2 : 3));
  const chunks = /* @__PURE__ */ new Map();
  const chunkAt = (x, z) => {
    const key = `${Math.floor(x / CHUNK)}:${Math.floor(z / CHUNK)}`;
    let c = chunks.get(key);
    if (!c) chunks.set(key, c = { solid: new Bucket(), roof: new Bucket(), glow: new Bucket() });
    return c;
  };
  const detail = opts.mobile ? N > 900 ? 0 : N > 250 ? 1 : 2 : N > 5e3 ? 0 : N > 1800 ? 1 : 2;
  const tops = new Float32Array(N);
  const crenel = (ch, a, b, y, col, t, step2 = 2.1) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const n = Math.max(1, Math.floor(len / step2));
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      ch.solid.box(a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f, len / n * 0.55, 1.1, t, col, rot);
    }
  };
  const faithSign = (b, x, y, z, rot, moon) => {
    const col = moon ? "#16141a" : "#d8c070", cy = y + 1.75, cs = Math.cos(rot), sn = Math.sin(rot);
    const p = (a, r, up = 0) => [x + Math.cos(a) * r * cs, cy + up + Math.sin(a) * r, z + Math.cos(a) * r * sn];
    b.box(x, y - 0.2, z, 0.15, moon ? 1.4 : 1.2, 0.15, col, rot);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, c = (i + 1) / n * 6.283;
      if (moon) {
        if (i < n / 2 + 1 && i > 0) continue;
        const w = (q) => 0.62 - 0.4 * Math.max(0, -Math.sin(q));
        b.quad(p(a, 0.72), p(c, 0.72), p(c, w(c)), p(a, w(a)), col);
      } else b.quad(p(a, 0.62), p(c, 0.62), p(c, 0.4), p(a, 0.4), col);
    }
    if (!moon) for (let i = 0; i < 7; i++) {
      const a = 1.571 + i / 7 * 6.283;
      b.tri(p(a - 0.17, 0.62), p(a + 0.17, 0.62), p(a, 1.08), col);
    }
  };
  const monStyle = {
    wall: S.style === "norse" || S.style === "fjord" ? mixHex(mixHex(st.wall, st.plaster[0], 0.35), "#b8946a", 0.42) : mixHex(st.wall, st.plaster[0], 0.35),
    stone: st.stone,
    roof: S.style === "gloom" || S.style === "night" ? "#241f2c" : S.style === "forge" ? "#24242a" : st.roof[0],
    dark: S.style === "gloom" ? "#1f1c24" : st.tower,
    pillar: mixHex(st.plaster[2], "#ffffff", 0.3),
    banner: S.style === "gloom" ? "#2a1a2a" : S.style === "dusk" || S.style === "adobe" ? "#2a2228" : S.style === "desert" ? "#c99848" : S.style === "islands" ? "#66123f" : S.style === "copper" ? "#3c6e5c" : S.style === "redclay" ? "#a4523b" : S.style === "night" ? "#8e1e2c" : S.style === "silver" ? "#3a664c" : S.style === "chalk" ? "#f0eee8" : S.style === "ash" ? "#7a2220" : S.style === "church" ? "#d8c070" : "#8f2f2f",
    timber: st.timber
  };
  const wonderOut = { giants: [], trees: [], bushes: [] };
  const citadelOut = { beats: [], flags: [] };
  const monOut = { smoke: [], beacon: [], spin: [], herd: [] };
  const extraSmoke = [];
  const signs = [], laundry = [], barrels = [], lamps = [];
  const glows = [];
  const sunGlints = [];
  const extraClimbs = [];
  const chimneys = [];
  const tavern = (q) => {
    const c = Math.cos(q.rot), n = Math.sin(q.rot), b = q.ch.solid;
    if (S.style !== "dusk" && S.style !== "adobe") {
      const foot = Math.min(q.y, heightAt(q.x + c * 2, q.z + n * 2)) - 0.2;
      b.box(q.x + c * 2, foot, q.z + n * 2, 0.14, q.y + 3.1 - foot, 0.14, st.timber);
      b.box(q.x + c * 2.3, q.y + 2.98, q.z + n * 2.3, 0.9, 0.1, 0.1, st.timber, q.rot);
      b.box(q.x + c * 2.3, q.y + 2.2, q.z + n * 2.3, 0.75, 0.75, 0.06, S.style === "gloom" ? "#3a2c3a" : "#a8862e", q.rot);
    }
    for (const sd of [-1.1, 0.5]) {
      const tx = q.x + c * sd, tz = q.z + n * sd, y = Math.max(...[-0.5, 0.5].map((d) => heightAt(tx + c * d, tz + n * d)));
      const bench = (off, top, wide, col) => {
        const x = tx - n * off, z = tz + c * off;
        b.box(x, y + top - 0.08, z, 1.3, 0.08, wide, col, q.rot);
        for (const d of [-0.5, 0.5]) {
          const px = x + c * d, pz = z + n * d, g2 = heightAt(px, pz) - 0.12;
          b.box(px, g2, pz, 0.09, y + top - 0.08 - g2, wide * 0.8, "#5a4028", q.rot);
        }
      };
      bench(0, 0.8, 0.7, "#7a5a38");
      bench(-0.68, 0.44, 0.27, "#6a4a2c");
      bench(0.68, 0.44, 0.27, "#6a4a2c");
      for (const [d, o] of [[-0.35, 0.15], [0.3, -0.18]]) b.cyl(tx + c * d - n * o, y + 0.8, tz + n * d + c * o, 0.07, 0.15, 7, "#b99a62");
    }
  };
  const customCtx = {
    seedName,
    style: S.style,
    st,
    W,
    H,
    k,
    center,
    radius,
    detail,
    mobile: opts.mobile,
    hasWater,
    DECK: 1.5,
    N,
    blds,
    squares,
    dists,
    waters,
    rivers,
    roads,
    bridges: bridgeList,
    walls: wallLines,
    marks,
    heightAt,
    gridAt,
    fillPoly,
    fillLine,
    blockProp,
    chunkAt,
    smokeSrc: extraSmoke,
    glows,
    sunGlints,
    addClimb: (ax, az, bx, bz, w, ya, yb) => extraClimbs.push({ ax, az, bx, bz, w, ya, yb }),
    rng,
    hashOf,
    mixHex,
    centerOf,
    areaOf,
    pointIn,
    obbOf
  };
  const landmarks = { style: S.style, palette: monStyle, scene, solidMat, roofMat, mobile: opts.mobile, heightAt, newBucket: () => new Bucket(), disposable };
  if (plaza) buildLandmark(plaza, landmarks);
  const hueOf = (h) => {
    const q = new THREE12.Color(h), m = Math.max(q.r, q.g, q.b) || 1;
    return [q.r / m, q.g / m, q.b / m];
  };
  const masonry2 = [st.stone, st.wall, monStyle.stone, monStyle.wall].map(hueOf);
  const plankHue = ["#a97e4f", "#9b7145", "#b58a59", "#8f683f"].map(hueOf);
  const clad = (b, from, yard = false) => {
    const gap = (h, q) => Math.abs(h[0] - q[0]) + Math.abs(h[1] - q[1]) + Math.abs(h[2] - q[2]);
    const { p, c, f, t } = b;
    while (f.length < from / 3 * 4) f.push(0, 0, 0, 1);
    while (t.length < from) t.push(0, 0, 0);
    for (let i = from; i < p.length; i += 9) {
      const m = Math.max(c[i], c[i + 1], c[i + 2]) || 1, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, nz), big = Math.hypot(l, ny) > 2.4;
      const wall = big && Math.abs(ny) < l * 0.4 && m > 0.12 && masonry2.some((q) => Math.abs(q[0] - c[i] / m) + Math.abs(q[1] - c[i + 1] / m) + Math.abs(q[2] - c[i + 2] / m) < 0.035);
      const h = [c[i] / m, c[i + 1] / m, c[i + 2] / m], wood = yard && big && !wall && Math.abs(ny) < l * 0.4 && plankHue.some((q) => gap(h, q) < 0.03);
      const skin = wood ? WALL.planks : yard && gap(h, hueOf(monStyle.wall)) < gap(h, hueOf(monStyle.stone)) ? WALL.plaster : WALL.ashlar;
      for (let j = 0; j < 9; j += 3) {
        if (wall || wood) f.push((p[i + j] * nz - p[i + j + 2] * nx) / l / 3, p[i + j + 1] / 3, skin, 1);
        else f.push(0, 0, 0, 1);
        t.push(0, 0, 0);
      }
    }
  };
  const lookHere = resolveHouseStyle(S.style, st, S.country || opts.state || "", rural ? Math.min(59, N) : N);
  const roofSkin = ROOF[lookHere.roofMat === "thatch" || lookHere.roofMat === "turf" ? "shingle" : lookHere.roofMat];
  monStyle.flat = lookHere.wall === "adobe";
  const cladRoof = (b, from) => {
    const { p, f, t } = b;
    while (f.length < from / 3 * 4) f.push(0, 0, 0, 1);
    while (t.length < from) t.push(0, 0, 0);
    for (let i = from; i < p.length; i += 9) {
      if (f.length > i / 3 * 4) continue;
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, nz), n = Math.hypot(l, ny);
      const slope2 = l > n * 0.12 && Math.abs(ny) > n * 0.08 && n > 0.6;
      for (let j = 0; j < 9; j += 3) {
        if (slope2) f.push((p[i + j] * nz - p[i + j + 2] * nx) / l / 1.6, p[i + j + 1] * n / l / 1.6, roofSkin, 1);
        else f.push(0, 0, 0, 1);
        t.push(0, 0, 0);
      }
    }
  };
  const mod = townMod;
  for (const m of mons) {
    const info = { ...m, name: marks.get(m.i) ?? "", y: heightAt(m.x, m.z) };
    if (m.kind === "whitecitadel") {
      tops[m.i] = buildCitadel(chunkAt(m.x, m.z), m.x, m.z, Math.min(m.L, m.W) / 2, Math.PI / 2, heightAt(m.x, m.z), !!opts.mobile, citadelOut);
      continue;
    }
    const customTop = isWonder(m.kind) ? null : mod?.buildCustomLandmark?.(customCtx, info) ?? null;
    const body2 = chunkAt(m.x, m.z).solid, from = body2.p.length, cover2 = chunkAt(m.x, m.z).roof, fromRoof = cover2.p.length;
    tops[m.i] = customTop ?? (isOutskirt(m.kind) ? buildOutskirt(m.kind, chunkAt(m.x, m.z), m.x, m.z, m.rot, m.L, m.W, heightAt(m.x, m.z), monStyle, monOut, heightAt) : null) ?? (isWonder(m.kind) ? buildWonder(m.kind, chunkAt(m.x, m.z), m.x, m.z, m.rot, m.L, m.W, heightAt(m.x, m.z), monStyle, monOut, wonderOut) : null) ?? (isWorkyard(m.kind) ? buildYard(m.kind, chunkAt(m.x, m.z), m.x, m.z, m.rot, m.L, m.W, heightAt(m.x, m.z), monStyle, monOut, heightAt) : null) ?? buildLandmark(m, landmarks) ?? buildMonument(m.kind === "market" ? "hall" : m.kind, chunkAt(m.x, m.z), m.x, m.z, m.rot, m.L, m.W, heightAt(m.x, m.z), monStyle, monOut);
    if (!customTop && !orcCamp && S.style !== "fjord") {
      clad(body2, from, isWorkyard(m.kind) || m.kind === "meadhall" || m.kind === "clockwork");
      cladRoof(cover2, fromRoof);
    }
  }
  const population = populationFor({ population: opts.population, state: opts.state, culture: opts.culture, style: S.style, forest: forestCover, hills: !!S.hills, rocky: !!S.rocky, water: hasWater, buildings: N });
  const popTotal = population.reduce((s, q) => s + q.weight, 0) || 1;
  const shareOf = (ids) => population.filter((q) => ids.includes(q.race.id)).reduce((s, q) => s + q.weight, 0) / popTotal;
  const CULT_SHARE = { dwarf: shareOf(["dwarves", "gnomes"]), elf: shareOf(["high-elves", "wood-elves", "sylva", "eleons", "eluins"]), orc: shareOf(["orcs", "ogres", "goliaths", "tsions"]) };
  const dwStyle = S.style === "dwarf" || S.style === "deep";
  const gnStyle = S.style === "gnome";
  const elStyle = S.style === "elf" || S.style === "grove";
  const pickCult = (u, k2) => {
    let acc = 0;
    for (const [c, s] of Object.entries(CULT_SHARE)) {
      acc += s * k2;
      if (u < acc) return c;
    }
    return "human";
  };
  const distRnd = rng(hashOf(seedName) + 4049);
  const distCult = S.dist.map(() => pickCult(distRnd(), 1.6));
  const houseCult = (idx, u) => {
    if (dwStyle) return "dwarf";
    if (ofir || grotta || S.style === "cave-surface") return "human";
    if (gnStyle) return "gnome";
    if (elStyle) return u < 0.85 ? "elf" : "human";
    if (S.style === "timber" || S.style === "night" || S.style === "azure") return "human";
    const dc = distCult[blds[idx].d] ?? "human";
    if (dc !== "human") return u < 0.75 ? dc : "human";
    return pickCult(u, 0.35);
  };
  const CULT_LOOK = {
    dwarf: { wall: ["#8d8579", "#7d766c", "#9a9184", "#867c6e"], roof: ["#4f4a45", "#5b5149", "#463f3a", "#5e5048"], shutter: "#3b3633", pitch: 0.55, eave: -0.3 },
    elf: { wall: ["#eef0e4", "#e2e9dc", "#f2eee0", "#dfe6d6"], roof: ["#4f7a5a", "#3f6b66", "#5c7f4a", "#6a8a6a"], shutter: "#5d7f5a", pitch: 1.75, eave: 0.9 },
    orc: { wall: ["#6b5136", "#5c4630", "#74583a", "#4f3c2a"], roof: ["#7d6a4a", "#6a5a3c", "#857150", "#5f5238"], shutter: "", pitch: 0.85, eave: -0.2 },
    gnome: { wall: ["#d9c27a", "#c97a5a", "#7aa3a0", "#e0d0b0", "#b8c9a0", "#d99a6a", "#c9b0d0"], roof: ["#4f8a78", "#5a9a86", "#a8552f", "#3f6a8a", "#8a3a3a", "#b8783a"], shutter: "#2f5a6a", pitch: 1.45, eave: 0.4 }
  };
  const FLOWERS = ["#c0504d", "#d9a441", "#8e5ea2", "#e07a9a", "#f0d36a"];
  const TR = rng(hashOf(seedName) + 77);
  const town = {
    tint: ["#ffffff", "#f3e3c4", "#e6eee6", "#f6e8dc", "#ece0d4", "#f0efe0"][Math.floor(TR() * 6)],
    tintK: 0.1 + TR() * 0.22,
    roofTone: ["#7a3a2a", "#5d4a3e", "#8a5a30", "#4a5a6a", "#6a6a3a", "#9a4a2a"][Math.floor(TR() * 6)],
    roofK: TR() * 0.3,
    pitchK: 0.85 + TR() * 0.35,
    shutters: [["#3f6a4a", "#2f4f6a"], ["#8a3a2a", "#3a3a3a"], ["#4a6a8a", "#d8c9a0"], ["#5a7a3a", "#8a6a3a"], ["#2a4a6a", "#6a2a2a"]][Math.floor(TR() * 5)],
    flowers: 0.5 + TR() * 1,
    yard: N < 80 ? 0.85 : N < 300 ? 0.45 : 0.12
  };
  const AWNINGS = S.style === "gloom" ? ["#2a2230", "#3a2c3a", "#40303a"] : S.style === "fjord" ? ["#6a5440", "#7a6650", "#5a4634", "#8a7a62"] : ["#b03a2e", "#d9b44a", "#3f6a8a", "#5d8a4a", "#c97a3a", "#e8e0c8"];
  const hs = resolveHouseStyle(S.style, st, S.country || opts.state || "", rural ? Math.min(59, N) : N);
  const hub0 = squares[0] ? centerOf(squares[0]) : center;
  const coreSpan = Math.max(45, Math.min(radius, coreR) * 0.85);
  const pickForm = (u) => {
    let sum = hs.roofs.reduce((n, q) => n + q[1], 0) * u;
    for (const [form, w] of hs.roofs) if ((sum -= w) < 0) return form;
    return hs.roofs[0][0];
  };
  const buildHouse = (idx, ch, detail2, first) => {
    const b = blds[idx];
    let r = b.r.filter((p, i) => {
      const q = b.r[(i + 1) % b.r.length];
      return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.25;
    });
    if (r.length < 3) {
      r = b.r;
      if (r.length < 3) return;
    }
    const ctr = centerOf(r);
    const ground0 = heightAt(ctr[0], ctr[1]);
    let highest = ground0;
    for (let i = 0; i < r.length; i++) {
      const [x, z] = r[i], [u, v2] = r[(i + 1) % r.length];
      const n = relief ? Math.ceil(Math.hypot(u - x, v2 - z) / 1.5) : 1;
      for (let j = 0; j < n; j++) highest = Math.max(highest, heightAt(x + (u - x) * j / n, z + (v2 - z) * j / n));
    }
    const base = S.style === "grove" ? ground0 : (relief ? highest : Math.min(ground0 + 2.2, highest)) + 0.04;
    if (abandoned) {
      const ruinsTop = ugluk ? ruinedCurtain(customCtx, ch, r, idx) : null;
      if (ruinsTop !== null) {
        tops[idx] = ruinsTop;
        return;
      }
      let top = base;
      r.forEach(([x, z], i) => {
        if ((i + idx) % 4 === 0) return;
        const [nx, nz] = r[(i + 1) % r.length];
        const foot = Math.min(heightAt(x, z), heightAt(nx, nz)) - 0.2;
        const cap2 = Math.max(heightAt(x, z), heightAt(nx, nz)) + 0.5 + (i + idx) % 3 * 0.34;
        ch.solid.box((x + nx) / 2, foot, (z + nz) / 2, Math.hypot(nx - x, nz - z), cap2 - foot, 0.42, st.stone, Math.atan2(nz - z, nx - x));
        top = Math.max(top, cap2);
      });
      tops[idx] = top;
      return;
    }
    if (ugluk) {
      tops[idx] = shelter(customCtx, ch, r, idx);
      return;
    }
    const area = Math.abs(areaOf(r));
    const kind0 = kindOf(idx);
    const vik = S.style === "fjord";
    const hall = (vik || orcCamp) && (kind0 === "keep" || kind0 === "civic");
    const kind = hall ? "" : kind0;
    const rv = rng(hashOf(seedName) + idx * 7919 + 13);
    const rx = rng(hashOf(seedName) + idx * 104729 + 77);
    const orient = areaOf(r) > 0 ? 1 : -1;
    let best = 1e18, ux = 1, uz = 0, u0 = 0, u1 = 0, v0 = 0, v1 = 0;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const ax = (q[0] - p[0]) / l, az = (q[1] - p[1]) / l;
      let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9;
      for (const w of r) {
        const u = w[0] * ax + w[1] * az, v2 = -w[0] * az + w[1] * ax;
        a0 = Math.min(a0, u);
        a1 = Math.max(a1, u);
        c0 = Math.min(c0, v2);
        c1 = Math.max(c1, v2);
      }
      const s = (a1 - a0) * (c1 - c0);
      if (s < best) {
        best = s;
        if (a1 - a0 >= c1 - c0) {
          ux = ax;
          uz = az;
          u0 = a0;
          u1 = a1;
          v0 = c0;
          v1 = c1;
        } else {
          ux = -az;
          uz = ax;
          u0 = c0;
          u1 = c1;
          v0 = -a1;
          v1 = -a0;
        }
      }
    }
    const vc = (v0 + v1) / 2, hw = Math.max(0.8, (v1 - v0) / 2);
    const toUV = (p) => [p[0] * ux + p[1] * uz, -p[0] * uz + p[1] * ux - vc];
    const fromUV = (u, v2) => [u * ux - (v2 + vc) * uz, u * uz + (v2 + vc) * ux];
    const far = smooth2(0.3, 1.15, Math.hypot(ctr[0] - hub0[0], ctr[1] - hub0[1]) / coreSpan);
    let floors = Math.max(1, Math.floor(hs.floorsCenter + (hs.floorsEdge - hs.floorsCenter) * far + rv() * 0.9 - 0.2));
    if (area < 24) floors = 1;
    else if (area < 45) floors = Math.min(floors, 2);
    const cult = kind ? "human" : houseCult(idx, rng(hashOf(seedName) + idx * 104729)());
    const look = cult === "human" || orcCamp ? null : CULT_LOOK[cult];
    if (cult === "dwarf" || cult === "orc") floors = Math.max(1, floors - 1);
    if (cult === "gnome" && area < 140) floors += 1;
    if (vik || orcCamp || grotta) floors = 1;
    if (rural && !kind) floors = Math.min(2, floors);
    if (S.floors?.[idx] && !kind && !vik && !orcCamp && !grotta) floors = Math.max(1, Math.min(9, Math.round(S.floors[idx])));
    if (kind === "civic") floors = Math.max(floors, 3);
    const walls2 = hs.wallColors ?? st.plaster;
    const plaster0 = look ? look.wall[Math.floor(rv() * look.wall.length)] : mixHex(walls2[Math.floor(rv() * walls2.length)], town.tint, town.tintK);
    const plaster = mixHex(mixHex(plaster0, rx() < 0.5 ? "#e8dcc0" : "#b9a98c", rx() * (look ? 0.1 : 0.22)), "#cfc2a4", look ? 0.04 : 0.12);
    const quoin = rx() < 0.4;
    const tiles = look ? look.roof : hs.roofColors ?? S.droof[b.d] ?? S.roof ?? st.roof;
    const pal = S.style !== "empire" || look ? tiles : rx() < 0.1 ? ["#6f6478", "#5f6672"] : rx() < 0.12 ? ["#a98a55", "#9c7f50"] : tiles.map((q) => mixHex(q, "#a0674c", 0.42));
    const roofCol = kind === "temple" ? vik ? mixHex(st.tower, "#8a6a48", 0.4) : st.tower : kind === "keep" ? mixHex(st.stone, "#000", 0.2) : look ? pal[Math.floor(rv() * pal.length)] : mixHex(pal[Math.floor(rv() * pal.length)], town.roofTone, town.roofK * rv());
    const stoneBody = !vik && (kind === "temple" || kind === "keep" || kind === "civic");
    const wallCol = stoneBody ? mixHex(st.wall, st.plaster[0], 0.3) : vik && kind === "temple" ? mixHex(plaster, "#9a7a52", 0.35) : plaster;
    const fh = kind === "keep" ? 4 : 2.7 + rx() * 0.5;
    let h0 = fh + 0.35 + (look?.eave ?? 0);
    let eave = h0 + (floors - 1) * fh;
    if (orcCamp) h0 = eave = hall || kind ? 4.1 : 2.8;
    else if (kind === "temple") {
      floors = 1;
      h0 = eave = vik ? Math.min(7, 4.5 + Math.sqrt(area) * 0.1) : Math.min(16, 8 + Math.sqrt(area) * 0.2);
    } else if (kind === "keep") {
      eave = Math.min(22, 11 + Math.sqrt(area) * 0.3);
      floors = Math.floor(eave / fh);
      h0 = eave - (floors - 1) * fh;
    } else if (vik) h0 = eave = hall ? 4.4 : 2.7;
    let form = pickForm(rx());
    if (kind === "keep" || dwStyle && !kind && !hall) form = "flat";
    else if (vik) form = "steep";
    else if (cult === "gnome" || cult === "elf" && !elStyle) form = "steep";
    else if (cult === "orc" || cult === "dwarf") form = "gable";
    else if (kind) form = hs.roofs[0][0] === "curved" ? "curved" : "steep";
    if ((grotta || ofir) && !kind) form = "flat";
    let flat = form === "flat";
    const pf0 = st.pitch * (look?.pitch ?? 1) * (kind ? 1 : town.pitchK);
    const pf = form === "steep" ? Math.max(pf0 * 1.08, 1.05) : form === "gable" && !look ? Math.max(0.42, Math.min(1.05, pf0)) : form === "hip" ? Math.max(0.42, Math.min(0.85, pf0)) : form === "curved" ? Math.max(0.55, Math.min(0.85, pf0)) : form === "pyramid" ? Math.max(0.95, pf0) : pf0;
    const rise = flat ? 0 : Math.min(hw * pf, hw > 8 ? cult === "elf" ? 11 : hall ? 12 : vik ? 9 : 7 : 99);
    let pitch = flat ? 0 : rise / hw;
    tops[idx] = base + eave + rise + (flat ? 0.6 : 0);
    if (S.style === "grove") {
      const big = kind === "keep" || kind === "civic" || kind === "temple";
      const R2 = Math.min(3.8, (0.8 + Math.sqrt(area) * 0.13) * (big ? 1.45 : 1));
      const sp = big ? kind === "temple" ? 1 : 0 : Math.floor(rv() * 6);
      const H2 = 4.8 + floors * 2.9 + (big ? 4.5 : 0) + (sp === 4 ? 3 : 0);
      const BARK2 = ["#6a4a2c", "#e2ded0", "#7a6a50", "#8a8478", "#5a4030", "#6a5a3e"][sp];
      const LEAF2 = [["#4f7a34", "#5a8a3a", "#3f6a2e"], ["#8aae48", "#9ab852", "#7a9e42"], ["#6a9a3e", "#76a846", "#5a8a38"], ["#5a7a3a", "#8a7a2e", "#6a8a3a"], ["#2f5a3a", "#3a6a42", "#27503a"], ["#8aa050", "#9ab060", "#7a9444"]][sp];
      const lc = () => LEAF2[Math.floor(rv() * LEAF2.length)];
      const rT = (y) => R2 * (1 - 0.28 * ((y - base) / H2));
      let bi = 0, bl = 0;
      for (let i = 0; i < r.length; i++) {
        const l = Math.hypot(r[(i + 1) % r.length][0] - r[i][0], r[(i + 1) % r.length][1] - r[i][1]);
        if (l > bl) {
          bl = l;
          bi = i;
        }
      }
      const mx0 = (r[bi][0] + r[(bi + 1) % r.length][0]) / 2 - ctr[0], mz0 = (r[bi][1] + r[(bi + 1) % r.length][1]) / 2 - ctr[1];
      const a0 = Math.atan2(mz0, mx0) + (rv() - 0.5) * 0.5;
      const cx0 = ctr[0], cz0 = ctr[1];
      const polar = (a, d) => [cx0 + Math.cos(a) * d, cz0 + Math.sin(a) * d];
      ch.solid.cyl(cx0, base - 0.5, cz0, R2 * 1.18, 1.3, 12, BARK2, R2, false);
      ch.solid.cyl(cx0, base + 0.8, cz0, R2, H2 - 0.8, 12, BARK2, R2 * 0.72, true);
      if (detail2 >= 1) {
        for (let k2 = 0; k2 < 5; k2++) {
          const a = a0 + 0.6 + k2 / 5 * Math.PI * 2 + (rx() - 0.5) * 0.4, [rx1, rz1] = polar(a, R2 * 0.8), [rx2, rz2] = polar(a, R2 + 1.5 + rx() * 1.2);
          const px = -Math.sin(a) * 0.45, pz = Math.cos(a) * 0.45;
          ch.solid.tri([rx1, base + 1.5, rz1], [rx2 + px, base - 0.1, rz2 + pz], [rx2 - px, base - 0.1, rz2 - pz], BARK2);
          ch.solid.tri([rx1, base + 1.5, rz1], [rx2 - px, base - 0.1, rz2 - pz], [rx2 + px, base - 0.1, rz2 + pz], BARK2);
        }
        if (sp === 1) for (let k2 = 0; k2 < 7; k2++) {
          const a = rx() * 6.28, y = base + 0.8 + rx() * (H2 - 1.5), [qx, qz] = polar(a, rT(y) * 0.97);
          ch.solid.box(qx, y, qz, 0.1, 0.12, 0.5, "#2f2c28", a);
        }
      }
      const [dx0, dz0] = polar(a0, R2 * 0.95);
      ch.solid.box(dx0, base, dz0, 0.26, 2.15, 1.25, mixHex(BARK2, "#000", 0.4), a0);
      ch.solid.box(dx0, base + 0.05, dz0, 0.34, 2.3, 1.45, mixHex(BARK2, "#000", 0.2), a0);
      ch.solid.box(dx0, base, dz0, 0.3, 2.1, 1.2, "#241a10", a0);
      ch.glow.box(dx0, base + 0.6, dz0, 0.34, 0.7, 0.5, "#ffffff", a0);
      for (let s = 0; s < 3; s++) {
        const [sx1, sz1] = polar(a0, R2 + 0.5 + s * 0.7);
        ch.solid.box(sx1, base - 0.15, sz1, 0.9, 0.3 + (2 - s) * 0.14, 1.5 - s * 0.2, mixHex(BARK2, "#3a2a18", 0.3), a0);
      }
      if (detail2 >= 1) {
        const nW = Math.min(3, floors + (big ? 1 : 0));
        for (let k2 = 0; k2 < nW; k2++) {
          const y = base + 2.7 + k2 * 2.7;
          if (y > base + H2 - 1.4) break;
          for (const sg of [-1, 1]) {
            const a = a0 + sg * (0.8 + k2 * 0.12), [qx, qz] = polar(a, rT(y) * 0.96);
            ch.solid.box(qx, y, qz, 0.24, 0.95, 0.62, mixHex(BARK2, "#000", 0.45), a);
            ch.solid.box(qx, y + 0.06, qz, 0.28, 0.8, 0.5, "#1f1810", a);
            if (rx() < 0.65) ch.glow.box(qx, y + 0.12, qz, 0.31, 0.62, 0.38, "#ffffff", a);
          }
        }
      }
      const cr = Math.min(8.5, R2 * 2.5 + 2.3 + (big ? 1.5 : 0));
      const yb = base + H2 - 1;
      if (sp === 4) {
        for (let t = 0; t < 4; t++) {
          const rr = cr * (0.95 - t * 0.2), y = base + H2 * 0.3 + t * H2 * 0.24;
          ch.solid.cyl(cx0, y, cz0, rr, H2 * 0.3, 9, lc(), 0.05, true);
        }
      } else if (sp === 1) {
        ch.solid.cyl(cx0, yb - 0.5, cz0, cr * 0.5, cr * 0.5, 8, lc(), cr * 0.8);
        ch.solid.cyl(cx0, yb, cz0, cr * 0.8, cr * 0.7, 8, lc(), cr * 0.9);
        ch.solid.cyl(cx0, yb + cr * 0.7, cz0, cr * 0.9, cr * 0.6, 8, lc(), cr * 0.25);
      } else {
        ch.solid.cyl(cx0, yb - 0.8, cz0, cr * 0.45, cr * 0.5, 9, lc(), cr * 0.95);
        ch.solid.cyl(cx0, yb - 0.3, cz0, cr * 0.95, cr * 0.7, 9, lc(), cr);
        ch.solid.cyl(cx0, yb + cr * 0.4, cz0, cr, cr * 0.6, 9, lc(), cr * 0.45);
        if (detail2 >= 1) for (let k2 = 0; k2 < 3; k2++) {
          const a = rx() * 6.28, [bx, bz] = polar(a, cr * 0.7);
          ch.solid.cyl(bx, yb - 0.2 + rx() * 1.2, bz, cr * 0.42, cr * 0.45, 7, lc(), cr * 0.2);
        }
      }
      if (sp === 5 && detail2 >= 1) for (let k2 = 0; k2 < 10; k2++) {
        const a = k2 / 10 * 6.28, [qx, qz] = polar(a, cr * 0.97), px = -Math.sin(a) * 0.3, pz = Math.cos(a) * 0.3;
        ch.solid.quad([qx - px, yb - 0.2, qz - pz], [qx + px, yb - 0.2, qz + pz], [qx + px, yb - 3.2, qz + pz], [qx - px, yb - 3.2, qz - pz], LEAF2[1]);
      }
      if (detail2 >= 1) {
        for (let k2 = 0; k2 < (big ? 4 : 2); k2++) {
          const a = a0 + 0.5 + k2 * 1.6, [lx, lz] = polar(a, cr * 0.55);
          ch.solid.box(lx, yb + 0.2, lz, 0.05, 1.2, 0.05, "#4a5a2a");
          ch.glow.box(lx, yb - 0.4, lz, 0.34, 0.5, 0.34, "#ffffff", a);
        }
        if (H2 > 8 && rx() < 0.55) {
          const a = a0 + 2.4, [lx, lz] = polar(a, R2 + 0.35);
          ch.solid.box(lx, base, lz, 0.06, H2 - 1, 0.06, "#5a6a2e");
          ch.solid.box(lx, base + 0.6 + rx() * (H2 * 0.5), lz, 0.9, 0.12, 0.9, "#8a6a3a", a);
        }
        if (first && rv() < 0.4 && chimneys.length < 400) chimneys.push([cx0, base + H2 * 0.6, cz0]);
      }
      if (detail2 >= 1) {
        for (let k2 = 0; k2 < 4; k2++) {
          const a = a0 + k2 * Math.PI / 2 + 0.7;
          for (let dd = 4; dd <= 15; dd += 1.5) {
            const [qx, qz] = polar(a, dd), v2 = gridAt(qx, qz);
            if (v2 > 0 && v2 !== idx + 1) {
              if (v2 - 1 < idx) break;
              const oc = centerOf(blds[v2 - 1].r), L2 = Math.hypot(oc[0] - cx0, oc[1] - cz0), an = Math.atan2(oc[1] - cz0, oc[0] - cx0);
              const y = Math.max(base, heightAt(oc[0], oc[1])) + 4.6;
              const ln = L2 - R2 - 1.4;
              if (ln > 1.5 && ln < 16) {
                const [px, pz] = polar(an, R2 + 0.7 + ln / 2);
                ch.solid.box(px, y, pz, ln, 0.14, 1, "#7a5a30", an);
                for (const sg of [-1, 1]) ch.solid.box(px - Math.sin(an) * sg * 0.5, y + 0.8, pz + Math.cos(an) * sg * 0.5, ln, 0.05, 0.05, "#5a6a2e", an);
              }
              break;
            }
          }
        }
      }
      tops[idx] = base + H2 + cr * 0.6;
      return;
    }
    const edges = r.map((a, i) => {
      const c = r[(i + 1) % r.length];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const nx = (c[1] - a[1]) / l * orient, nz = -(c[0] - a[0]) / l * orient;
      const other = gridAt((a[0] + c[0]) / 2 + nx * 1.1, (a[1] + c[1]) / 2 + nz * 1.1);
      return { a, b: c, n: [nx, nz], len: l, hidden: other > 0 && other !== idx + 1 };
    });
    const visible = edges.filter((e) => !e.hidden && e.len > 1.6);
    let door = visible.length ? visible.reduce((a, e) => e.len > a.len ? e : a, visible[0]) : null;
    const planDoor = doorEdges.get(idx);
    if (planDoor !== void 0) {
      const mx = (b.r[planDoor][0] + b.r[(planDoor + 1) % b.r.length][0]) / 2, mz = (b.r[planDoor][1] + b.r[(planDoor + 1) % b.r.length][1]) / 2;
      const near2 = (e) => Math.hypot((e.a[0] + e.b[0]) / 2 - mx, (e.a[1] + e.b[1]) / 2 - mz);
      if (visible.length) door = visible.reduce((a, e) => near2(e) < near2(a) ? e : a, visible[0]);
    }
    const shop = !kind && !!door && N > 40 && door.len > 2.6 && roadAt((door.a[0] + door.b[0]) / 2 + door.n[0] * 3, (door.a[1] + door.b[1]) / 2 + door.n[1] * 3) > 0.5 && rx() < 0.3;
    if (first && door && !kind && !stoneBody && !orcCamp) {
      const [nx, nz] = door.n, a = Math.atan2(nx, nz);
      const x = (door.a[0] + door.b[0]) / 2, z = (door.a[1] + door.b[1]) / 2;
      if (gridAt(x + nx * 1.35, z + nz * 1.35) === 0) {
        if ((shop || idx % 13 === 4 && door.len > 3) && !["dusk", "adobe"].includes(S.style)) signs.push({ x, z, y: base + 2.64, a });
        else if (floors > 1 && door.len > 5 && idx % (opts.mobile ? 9 : 5) === 0)
          laundry.push({ x, z, y: base + 4.61, a });
        if (door.len > 4 && idx % (opts.mobile ? 7 : 5) === 2 && houseDetail < 2) {
          const bx = x + nx * 0.65 + nz * 1.43, bz = z + nz * 0.65 - nx * 1.43;
          if (gridAt(bx, bz) === 0 && heightAt(bx, bz) > 0.2) {
            barrels.push({ x: bx, z: bz, y: heightAt(bx, bz), a });
            blockProp(bx, bz, 0.38);
          }
        }
      }
    }
    const shutter = vik ? st.timber : look ? look.shutter || st.timber : rv() < 0.5 ? town.shutters[Math.floor(rv() * 2)] : st.shutter[Math.floor(rv() * st.shutter.length)];
    const flowers = !vik && !kind && cult !== "dwarf" && cult !== "orc" && S.style !== "gloom" && S.style !== "desert" && S.style !== "redclay" && rv() < (cult === "elf" ? 0.7 : 0.35) * town.flowers;
    const wallMat = stoneBody ? "ashlar" : cult === "dwarf" ? "ashlar" : cult === "orc" ? "planks" : vik ? "logs" : hs.wall;
    const groundMat2 = stoneBody || cult === "dwarf" ? "ashlar" : cult === "orc" || vik ? wallMat : hs.framed && floors === 1 && rx() < 0.7 ? wallMat : hs.ground;
    const groundCol = groundMat2 === wallMat ? wallCol : groundMat2 === "brick" ? mixHex("#9a6250", wallCol, 0.25) : mixHex(st.stone, wallCol, 0.45);
    const framed = hs.framed && !kind && cult === "human";
    const res = buildHouseShell({
      ch,
      r,
      edges,
      axis: { u0, u1, hw, toUV, fromUV },
      base,
      detail: detail2,
      floors,
      h0,
      fh,
      jetty: framed ? hs.jetty : 0,
      ground: WALL[groundMat2],
      wall: WALL[wallMat],
      groundCol,
      wallCol,
      stone: cult === "dwarf" ? mixHex(st.stone, "#000", 0.25) : st.stone,
      trim: cult === "elf" ? "#b59a6a" : cult === "dwarf" ? "#7a5a2a" : st.timber,
      shutter,
      framed,
      frontage: kind ? void 0 : hs,
      windows: vik && !kind ? null : kind === "temple" || cult === "elf" ? "arched" : kind === "keep" || cult === "dwarf" || cult === "orc" ? "small" : kind === "civic" ? "window" : hs.windows,
      shutters: !kind && cult === "human" && rx() < hs.shutters,
      arched: kind === "temple" || kind === "civic" || cult === "elf" || !framed && hs.arched,
      door: door ? edges.indexOf(door) : -1,
      shop,
      form,
      rise,
      over: vik ? 0.8 : kind ? 0.55 : look ? 0.4 : hs.over * (0.85 + rx() * 0.3),
      roofMat: ROOF[kind === "temple" || kind === "civic" ? hs.roofMat === "pantile" ? "pantile" : "slate" : cult === "orc" ? "thatch" : cult === "dwarf" ? "slab" : vik ? "shingle" : hs.roofMat],
      roofCol,
      roofK: S.style === "gloom" ? 1.5 : 1,
      seed: idx * 31 + 7,
      heightAt,
      flowers: flowers ? () => FLOWERS[Math.floor(rv() * FLOWERS.length)] : null
    });
    form = res.form;
    flat = form === "flat";
    pitch = res.pitch;
    const gabled = form === "gable" || form === "steep";
    if (flat && kind !== "keep" && detail2 >= 2 && rv() < 0.4) ch.solid.box(ctr[0], base + eave, ctr[1], 1.2, 0.4, 0.9, rv() < 0.5 ? "#6a4a3a" : "#8a7a5a", rv() * 3);
    if (kind === "keep") {
      for (const e of edges) crenel(ch, e.a, e.b, base + eave, wallCol, 0.7, 2.2);
      for (const p of r) if (r.length <= 10) ch.solid.cyl(p[0], base, p[1], 2.2, eave + 2.2, 8, wallCol);
      if (area > 90) {
        const s = Math.sqrt(area) * 0.42;
        ch.solid.cyl(ctr[0], base + eave - 1, ctr[1], s * 0.6, 7, 10, mixHex(wallCol, "#000", 0.06));
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * 6.283;
          ch.solid.box(ctr[0] + Math.cos(a) * s * 0.6, base + eave + 6, ctr[1] + Math.sin(a) * s * 0.6, 0.9, 1, 0.6, wallCol, a + 1.57);
        }
        ch.solid.box(ctr[0], base + eave + 6, ctr[1], 0.1, 5, 0.1, "#2a2420");
        ch.solid.box(ctr[0] + 0.8, base + eave + 9.8, ctr[1], 1.6, 1, 0.05, S.style === "gloom" ? "#2a1a2a" : "#8f2f2f");
      }
    }
    if (vik && detail2 >= 1 && kind !== "keep") {
      const top = base + eave + rise;
      const ov = 0.8;
      const strip = (u, v02, y0, v12, y1, w, col) => {
        const dv = v12 - v02, dy = y1 - y0, l = Math.hypot(dv, dy) || 1;
        const nv = -dy / l * (w / 2), ny = dv / l * (w / 2);
        const P = (v2, y) => {
          const p = fromUV(u, v2);
          return [p[0], y, p[1]];
        };
        const A = P(v02 + nv, y0 + ny), B = P(v12 + nv, y1 + ny), Cq = P(v12 - nv, y1 - ny), Dq = P(v02 - nv, y0 - ny);
        ch.solid.quad(A, B, Cq, Dq, col);
        ch.solid.quad(Dq, Cq, B, A, col);
      };
      const board = mixHex(st.timber, "#7a5a3a", 0.45);
      const head = hall ? "#6a2a1a" : mixHex(st.timber, "#5a3a22", 0.4);
      const big = hall ? 1.5 : 1;
      for (const [u, out] of [[u0 - ov - 0.05, -1], [u1 + ov + 0.05, 1]]) {
        for (const s of [1, -1]) {
          const vE = s * (hw + ov), yE = top - (hw + ov) * pitch;
          const vT = -s * 0.55 * big, yT = top + 0.55 * big * pitch;
          strip(u, vE, yE, vT, yT, 0.22, board);
          const vH = vT - s * 0.32 * big, yH = yT + 0.22 * big;
          strip(u, vT, yT, vH, yH, 0.22 * big, head);
          strip(u + out * 0.01, vH, yH, vH - s * 0.22 * big, yH - 0.1 * big, 0.17 * big, head);
        }
      }
    }
    const wq = (e, t0, t1, y0, y1, off) => {
      const ax = e.a[0] + (e.b[0] - e.a[0]) * t0 + e.n[0] * off, az = e.a[1] + (e.b[1] - e.a[1]) * t0 + e.n[1] * off;
      const bx = e.a[0] + (e.b[0] - e.a[0]) * t1 + e.n[0] * off, bz = e.a[1] + (e.b[1] - e.a[1]) * t1 + e.n[1] * off;
      return [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]];
    };
    if (door && !kind && detail2 >= 2 && N > 30 && rv() < 0.07) {
      const cx = (door.a[0] + door.b[0]) / 2 + door.n[0] * 2.4, cz = (door.a[1] + door.b[1]) / 2 + door.n[1] * 2.4;
      if (gridAt(cx, cz) === 0) tavern({ x: cx, z: cz, y: heightAt(cx, cz), rot: Math.atan2(door.b[1] - door.a[1], door.b[0] - door.a[0]), ch });
    }
    if (detail2 >= 2 && !kind) for (const e of visible) {
      if (dwStyle) {
        ch.solid.quad(...wq(e, 0, 1, base + eave - 0.75, base + eave - 0.45, 0.05), mixHex(wallCol, "#000", 0.3));
        for (const t0 of [0, 1 - 0.3 / e.len]) ch.solid.quad(...wq(e, t0, t0 + 0.3 / e.len, base + 0.5, base + eave - 0.75, 0.07), mixHex(wallCol, "#fff", 0.12));
      }
      if (!vik && !flat && quoin && !hs.framed && cult === "human" && wallMat === "plaster") {
        const qc = mixHex(wallCol, st.stone, 0.72);
        for (let k2 = 0, y = base + 0.55; y + 0.42 < base + eave - 0.3; k2++, y += 0.62) {
          const w = (k2 % 2 ? 0.24 : 0.42) / e.len;
          ch.solid.quad(...wq(e, 0, w, y, y + 0.42, 0.06), qc);
          ch.solid.quad(...wq(e, 1 - w, 1, y, y + 0.42, 0.06), qc);
        }
      }
    }
    if (door && !stoneBody && detail2 >= 1) {
      const cx = (door.a[0] + door.b[0]) / 2, cz = (door.a[1] + door.b[1]) / 2;
      const rot = Math.atan2(door.b[1] - door.a[1], door.b[0] - door.a[0]);
      const entry = { ch, x: cx, z: cz, n: door.n, rot, base, len: door.len, heightAt, free: (x, z) => {
        const v2 = gridAt(x, z);
        return (v2 === 0 || v2 === idx + 1) && roadAt(x, z) < 0.5 && heightAt(x, z) > 0.2;
      }, stone: mixHex(st.stone, "#ffffff", 0.12), dark: mixHex(st.stone, "#2a251e", 0.18), timber: st.timber, roof: mixHex(roofCol, st.timber, 0.2) };
      const stairs = steps(entry);
      const porched = !vik && !kind && !flat && !shop && !dwStyle && door.len > 4 && eave > 3.4 && rx() < 0.18 && gridAt(cx + door.n[0] * 1.9, cz + door.n[1] * 1.9) === 0 && roadAt(cx + door.n[0] * 2.1, cz + door.n[1] * 2.1) < 0.4;
      if (porched) porch(entry);
      if (!vik && idx % 4 === 1) {
        const lx = cx + Math.cos(rot) * 0.85 + door.n[0] * 0.2, lz = cz + Math.sin(rot) * 0.85 + door.n[1] * 0.2;
        ch.solid.box(lx, base + 2.42, lz, 0.26, 0.07, 0.26, "#2a2420", rot);
        ch.glow.box(lx, base + 2.1, lz, 0.18, 0.3, 0.18, "#ffffff", rot);
        if (first && glows.length < 540) glows.push(lx, base + 2.25, lz);
      }
      if (detail2 >= 2 && !shop && !dwStyle) {
        if (rv() < 0.55 && !porched && eave > 3.1) canopy(entry);
        if (gridAt(cx + door.n[0] * 2.1, cz + door.n[1] * 2.1) === 0 && rv() < 0.5 && stairs !== 1) {
          const sx = cx + Math.cos(rot) * 1.5 + door.n[0] * 0.55, sz = cz + Math.sin(rot) * 1.5 + door.n[1] * 0.55;
          if (rv() < 0.5) ch.solid.cyl(sx, heightAt(sx, sz), sz, 0.36, 0.95, 7, "#6e4a2c");
          else ch.solid.box(sx, heightAt(sx, sz), sz, 0.8, 0.7, 0.8, "#8a6a42", rot);
          blockProp(sx, sz, 0.5);
        }
      }
    }
    if ((vik || orcCamp) && !kind && first && rv() < 0.6 && chimneys.length < 400) {
      const [cx, cz] = fromUV((u0 + u1) / 2, 0);
      chimneys.push([cx, base + eave + rise + 0.3, cz]);
    } else if (!vik && !orcCamp && !kind && (detail2 >= 1 || idx % 6 === 0) && cult !== "elf" && (cult === "dwarf" || rv() < hs.chimneys) && hw < 7 && hw > 1.6) {
      const cw = cult === "dwarf" ? 1.15 : 0.6 + rx() * 0.3;
      let cx = 0, cz = 0, v2 = 0, cu = 0, ok = false;
      for (let t = 0; t < 6 && !ok; t++) {
        const u = u0 + (u1 - u0) * (0.2 + rv() * 0.6);
        v2 = (rv() - 0.5) * Math.max(0, hw - cw) * 0.8;
        cu = u;
        [cx, cz] = fromUV(u, v2);
        const h = cw * 0.5 + 0.25;
        ok = [[-h, -h], [h, -h], [h, h], [-h, h]].every(([a, b2]) => pointIn(fromUV(u + a, v2 + b2), r));
      }
      const y = base + eave + Math.max(-0.5, res.roofY(cu, Math.abs(v2) + cw * 0.5)) - 0.25;
      if (ok) {
        const chH = 1.5 + rx() * 1.2;
        const chCol = cult === "human" && rx() < 0.45 ? mixHex("#9a6a55", st.stone, 0.3) : st.stone;
        ch.solid.box(cx, y, cz, cw, chH, cw, chCol, Math.atan2(uz, ux));
        ch.solid.box(cx, y + chH, cz, cw + 0.2, 0.16, cw + 0.2, mixHex(chCol, "#000", 0.3), Math.atan2(uz, ux));
        if (!dwStyle && detail2 >= 2 && rx() < 0.6) ch.solid.cyl(cx, y + chH + 0.16, cz, 0.15, 0.38, 6, "#8a5a48", 0.12);
        if (dwStyle) ch.glow.box(cx, y + chH + 0.14, cz, cw * 0.6, 0.04, cw * 0.6, "#ffffff", Math.atan2(uz, ux));
        if (first && chimneys.length < 400) chimneys.push([cx, y + chH + 0.2, cz]);
      }
    }
    if (!vik && !kind && gabled && detail2 >= 1 && r.length === 4 && hw > 2.5 && hw < 7 && u1 - u0 > 6 && pitch > 0.35 && rx() < 0.4) {
      const nd = u1 - u0 > 11 && rx() < 0.5 ? 2 : 1, sgn = rx() < 0.5 ? 1 : -1, rot = Math.atan2(uz, ux);
      for (let k2 = 0; k2 < nd; k2++) {
        const u = u0 + (u1 - u0) * (nd === 1 ? 0.3 + rx() * 0.4 : k2 ? 0.7 : 0.3);
        const vm = hw * 0.5, yTop = base + eave + rise - vm * pitch + 0.85, yLow = base + eave + rise - (vm + 0.75) * pitch;
        const [dx, dz] = fromUV(u, sgn * vm), [fx, fz] = fromUV(u, sgn * (vm + 0.72));
        ch.solid.box(dx, yLow, dz, 1.25, yTop - yLow, 1.4, wallCol, rot);
        ch.roof.box(dx, yTop, dz, 1.6, 0.16, 1.75, roofCol, rot);
        ch.solid.box(fx, yTop - 0.85, fz, 0.7, 0.62, 0.1, "#2b3138", rot);
      }
    }
    if (!vik && !kind && !flat && detail2 >= 2 && floors >= 2 && door && rx() < 0.35) {
      const dx = (door.a[0] + door.b[0]) / 2, dz = (door.a[1] + door.b[1]) / 2, [nx, nz] = door.n;
      const rot = Math.atan2(door.b[1] - door.a[1], door.b[0] - door.a[0]);
      const bw = Math.min(3.4, door.len * 0.52), by = base + eave * 0.5;
      const bx = dx + nx * 0.65, bz = dz + nz * 0.65;
      ch.solid.box(bx, by, bz, bw, 0.16, 1.25, st.timber, rot);
      ch.solid.box(bx + nx * 0.55, by + 0.86, bz + nz * 0.55, bw, 0.1, 0.1, st.timber, rot);
      for (let k2 = 0; k2 <= 5; k2++) {
        const t = (k2 / 5 - 0.5) * (bw - 0.1);
        ch.solid.box(bx + nx * 0.55 + Math.cos(rot) * t, by + 0.16, bz + nz * 0.55 + Math.sin(rot) * t, 0.07, 0.7, 0.07, st.timber, rot);
      }
    }
    if (!kind && !flat && detail2 >= 1 && r.length === 4 && rx() < 0.45) {
      const rot = Math.atan2(uz, ux);
      if (cult === "dwarf" || dwStyle) {
        for (const p of r) {
          const foot = Math.min(base, heightAt(p[0], p[1])) - 0.6;
          ch.solid.box(p[0], foot, p[1], 0.85, base + 0.7 - foot, 0.85, mixHex(st.stone, "#000", 0.26), rot);
          ch.solid.box(p[0], base + 0.7, p[1], 0.62, eave * 0.85 - 1, 0.62, mixHex(st.stone, "#000", 0.16), rot);
        }
      } else if (cult === "elf" || S.style === "elf" || S.style === "grove") {
        const p = r[0];
        ch.solid.cyl(p[0], base + eave * 0.5, p[1], 1, eave * 0.85, 6, wallCol);
        ch.roof.cyl(p[0], base + eave * 1.35, p[1], 1.25, 2.8, 6, st.tower);
      } else if (cult === "gnome" || S.style === "gnome") {
        const [gx, gz] = fromUV((u0 + u1) / 2, 0);
        ch.solid.cyl(gx, base + eave + rise * 0.5, gz, 0.9, 1.8, 6, st.timber);
        ch.roof.cyl(gx, base + eave + rise * 0.5 + 1.8, gz, 1.15, 2, 6, mixHex("#4f8a74", roofCol, 0.4));
      } else if (["south", "marble", "rose", "turf"].includes(S.style) && door) {
        const dx = (door.a[0] + door.b[0]) / 2, dz = (door.a[1] + door.b[1]) / 2, [nx, nz] = door.n;
        const rotD = Math.atan2(door.b[1] - door.a[1], door.b[0] - door.a[0]);
        ch.solid.box(dx + nx * 1.1, base + 2.4, dz + nz * 1.1, Math.min(3.2, door.len * 0.6), 0.14, 1.8, st.timber, rotD);
      }
    }
    if (!kind && detail2 >= 1 && door) {
      const dx = (door.a[0] + door.b[0]) / 2, dz = (door.a[1] + door.b[1]) / 2, [nx, nz] = door.n;
      const rot = Math.atan2(door.b[1] - door.a[1], door.b[0] - door.a[0]), co = Math.cos(rot), si = Math.sin(rot);
      const free = (x, z) => gridAt(x, z) === 0 && waterAt(x, z) < 0.2 && roadAt(x, z) < 0.3;
      const at = (along, out) => [dx + co * along + nx * out, dz + si * along + nz * out];
      const ground2 = (p) => heightAt(p[0], p[1]);
      const water = hasWater && [4, 7, 10].some((d) => waterAt(dx + nx * d, dz + nz * d) > 0.4);
      const kindRoll = rv();
      if (water) {
        const p = at(2.4, 2.2);
        if (free(...p)) {
          const y = ground2(p);
          for (const s of [-1.2, 1.2]) ch.solid.box(p[0] + co * s, y, p[1] + si * s, 0.1, 1.9, 0.1, st.timber);
          ch.solid.box(p[0], y + 1.75, p[1], 2.6, 0.06, 0.06, st.timber, rot);
          blockProp(p[0], p[1], 1.3);
          ch.solid.quad([p[0] - co * 1.2, y + 1.75, p[1] - si * 1.2], [p[0] + co * 1.2, y + 1.75, p[1] + si * 1.2], [p[0] + co * 1.2 + nx * 0.05, y + 0.5, p[1] + si * 1.2 + nz * 0.05], [p[0] - co * 1.2 + nx * 0.05, y + 0.5, p[1] - si * 1.2 + nz * 0.05], "#8a7a58");
        }
        const q = at(-2.2, 2.6);
        if (free(...q)) {
          const y = ground2(q);
          blockProp(q[0], q[1], 1.6);
          ch.solid.box(q[0], y + 0.05, q[1], 3.2, 0.42, 1.05, "#5a4026", rot);
          ch.solid.box(q[0], y + 0.47, q[1], 2.6, 0.12, 0.8, "#6e4e30", rot);
          ch.solid.cyl(...[q[0] + nx * 1.2, y, q[1] + nz * 1.2], 0.32, 0.8, 7, "#6e4a2c");
        }
      } else if (shop) {
        const awn = AWNINGS[Math.floor(rv() * AWNINGS.length)], wdt = Math.min(3.6, door.len * 0.8);
        const a0 = [dx - co * wdt / 2 + nx * 0.1, base + 2.7, dz - si * wdt / 2 + nz * 0.1], a1 = [dx + co * wdt / 2 + nx * 0.1, base + 2.7, dz + si * wdt / 2 + nz * 0.1];
        const b1 = [a1[0] + nx * 1.7, base + 2.05, a1[2] + nz * 1.7], b0 = [a0[0] + nx * 1.7, base + 2.05, a0[2] + nz * 1.7];
        const stripes = 5;
        for (let i = 0; i < stripes; i++) {
          const f0 = i / stripes, f1 = (i + 1) / stripes, L2 = (A, B, f) => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
          ch.solid.quad(L2(a0, a1, f0), L2(a0, a1, f1), L2(b0, b1, f1), L2(b0, b1, f0), i % 2 ? awn : "#efe8d6");
        }
        for (const s of [-1, 1]) {
          const px = dx + co * s * (wdt / 2 - 0.1) + nx * 1.66, pz = dz + si * s * (wdt / 2 - 0.1) + nz * 1.66, y = Math.min(base, heightAt(px, pz)) - 0.1;
          ch.solid.box(px, y, pz, 0.08, base + 2.08 - y, 0.08, st.timber);
        }
        for (let i = 0; i < 3; i++) {
          const p = at(-wdt / 2 + 0.5 + i * 0.9, 1);
          const y = heightAt(p[0], p[1]) - 0.03;
          if (i === 1 && wdt < 3.4) continue;
          ch.solid.box(p[0], y, p[1], 0.7, 0.45, 0.6, "#8a6a42", rot);
          blockProp(p[0], p[1], 0.45);
          ch.solid.box(p[0], y + 0.45, p[1], 0.6, 0.14, 0.5, ["#c9843a", "#8fa04a", "#c94a3a", "#d8c070", "#7a4a8a"][Math.floor(rv() * 5)], rot);
        }
      } else if (kindRoll > 0.93 && N > 20) {
        const p = at(door.len * 0.35, 0.7);
        if (free(...p)) {
          const y = ground2(p);
          blockProp(p[0], p[1], 1.1);
          for (let row = 0; row < 3; row++) ch.solid.box(p[0], y + row * 0.3, p[1], 2.2, 0.3, 0.6, row % 2 ? "#7a5a38" : "#8a6a42", rot);
        }
        const q = at(-1.6, 1.8);
        if (free(...q)) {
          const y = ground2(q);
          blockProp(q[0], q[1], 0.4);
          ch.solid.cyl(q[0], y, q[1], 0.35, 0.6, 8, "#6e4a2c");
          ch.solid.box(q[0], y + 0.6, q[1], 0.6, 0.26, 0.26, "#3a3a40", rot);
        }
      }
      if (rv() < town.yard && !grotta) {
        const bx = ctr[0] - nx * (hw + 4.2), bz = ctr[1] - nz * (hw + 4.2);
        if (free(bx, bz) && free(bx + co * 3, bz + si * 3) && free(bx - co * 3, bz - si * 3) && free(bx - nx * 2.4, bz - nz * 2.4) && Math.max(...[[3.2, 2.1], [-3.2, 2.1], [3.2, -2.1], [-3.2, -2.1]].map(([u, v2]) => Math.abs(heightAt(bx + co * u - nx * v2, bz + si * u - nz * v2) - heightAt(bx, bz)))) < 0.22) {
          const y = heightAt(bx, bz), fw = 6.4, fd = 4.2;
          const corner = (u, v2) => [bx + co * u - nx * v2, bz + si * u - nz * v2];
          for (let u = -fw / 2; u <= fw / 2; u += 0.7) for (let v2 = -fd / 2; v2 <= fd / 2; v2 += 0.7) {
            const c = corner(u, v2);
            blockProp(c[0], c[1], 0.4);
          }
          const posts = [corner(-fw / 2, -fd / 2), corner(fw / 2, -fd / 2), corner(fw / 2, fd / 2), corner(-fw / 2, fd / 2)];
          for (let s = 0; s < 4; s++) {
            const A = posts[s], B = posts[(s + 1) % 4], len = Math.hypot(B[0] - A[0], B[1] - A[1]), rr = Math.atan2(B[1] - A[1], B[0] - A[0]);
            const n = Math.max(2, Math.round(len / 0.9));
            for (let i = 0; i < n; i++) {
              const f = i / n;
              ch.solid.box(A[0] + (B[0] - A[0]) * f, y, A[1] + (B[1] - A[1]) * f, 0.07, 0.95, 0.07, "#7a5e3c");
            }
            for (const h of [0.35, 0.75]) ch.solid.box((A[0] + B[0]) / 2, y + h, (A[1] + B[1]) / 2, len, 0.06, 0.05, "#6a4e30", rr);
          }
          for (let i = 0; i < 4; i++) {
            const v2 = -fd / 2 + 0.7 + i * 0.95, p = corner(0, v2);
            ch.solid.box(p[0], y, p[1], fw - 1, 0.14, 0.55, "#5a4430", rot);
            ch.solid.box(p[0], y + 0.14, p[1], fw - 1.4, 0.16, 0.32, ["#5f8a3a", "#6f9a40", "#8aa04a", "#4f7a34"][Math.floor(rv() * 4)], rot);
          }
          const hp = corner(fw / 2 + 1.4, 0);
          if (free(...hp)) {
            blockProp(hp[0], hp[1], 1.1);
            if (rv() < 0.5) haystack(ch.solid, hp[0], hp[1], heightAt, 0.9 + rv() * 0.2, idx);
            else for (let row = 0; row < 3; row++) ch.solid.box(hp[0], y + row * 0.28, hp[1], 1.8, 0.28, 0.55, row % 2 ? "#7a5a38" : "#8a6a42", rot + 1.57);
          }
        }
      }
    }
    if (cult === "gnome" && !kind && detail2 >= 1) {
      if (rv() < 0.5 && r.length >= 4) {
        const k2 = Math.floor(rv() * r.length), [tx, tz] = r[k2];
        const tr0 = Math.min(1.3, Math.max(0.8, hw * 0.35)), th = eave + rise * 0.7 + 1.6;
        ch.solid.cyl(tx, base - 0.5, tz, tr0, th + 0.5, 10, mixHex(wallCol, "#fff", 0.12));
        ch.solid.cyl(tx, base + th, tz, tr0 + 0.35, 2.4 + tr0, 10, roofCol, 0);
        ch.solid.cyl(tx, base + th + 2.4 + tr0, tz, 0.05, 0.9, 4, "#b8903a", 0.02);
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + 0.4;
          ch.glow.box(tx + Math.cos(a) * (tr0 + 0.02), base + th - 1.3, tz + Math.sin(a) * (tr0 + 0.02), 0.32, 0.42, 0.06, "#ffffff", a + Math.PI / 2);
        }
        tops[idx] = Math.max(tops[idx], base + th + 3.3 + tr0);
      }
      if (rv() < 0.65) {
        const [cx, cz] = fromUV(u0 + (u1 - u0) * (0.25 + rv() * 0.5), hw * 0.3);
        const y = base + eave + rise - hw * 0.3 * pitch - 0.3;
        ch.solid.cyl(cx, y, cz, 0.24, 2.1, 7, "#b0703a");
        ch.solid.cyl(cx, y + 2.1, cz, 0.36, 0.25, 7, "#7a8a5a");
        if (first && chimneys.length < 400) chimneys.push([cx, y + 2.4, cz]);
      }
      if (detail2 >= 2 && rise > 1.2) {
        const gr = Math.min(hw * 0.42, 1.25), gy = base + eave + rise * 0.38;
        for (const [u, out] of [[u0 - 0.05, -1], [u1 + 0.05, 1]]) {
          const pts = [];
          for (let i = 0; i < 20; i++) {
            const a = i / 20 * Math.PI * 2, rr = i % 2 ? gr : gr * 0.78;
            const w = fromUV(u + out * 0.02, Math.cos(a) * rr);
            pts.push([w[0], gy + Math.sin(a) * rr, w[1]]);
          }
          const c0 = fromUV(u + out * 0.02, 0), cc = [c0[0], gy, c0[1]];
          for (let i = 0; i < 20; i++) {
            ch.solid.tri(cc, pts[i], pts[(i + 1) % 20], "#c9963a");
            ch.solid.tri(cc, pts[(i + 1) % 20], pts[i], "#c9963a");
          }
          const h02 = fromUV(u + out * 0.04, 0);
          ch.solid.box(h02[0], gy - 0.18, h02[1], 0.36, 0.36, 0.36, "#5a4a2a");
        }
      }
    }
    if (cult === "elf" && detail2 >= 2) {
      for (const u of [u0 - 0.2, u1 + 0.2]) {
        const [px, pz] = fromUV(u, 0);
        ch.solid.cyl(px, base + eave + rise - 0.1, pz, 0.12, 1.6, 6, "#b59a6a", 0.02);
      }
    }
    if (cult === "orc" && detail2 >= 2) {
      for (const u of [u0 - 0.25, u1 + 0.25]) {
        const [px, pz] = fromUV(u, 0);
        ch.solid.cyl(px, base + eave + rise - 0.6, pz, 0.16, 1.9, 5, "#d8cfb4", 0.02);
      }
    }
    if (kind === "temple" && vik) {
      const s = Math.max(2.4, Math.min(5, hw * 0.7)), rot = Math.atan2(uz, ux) + Math.PI / 4, y0 = base + eave + rise * 0.55;
      ch.solid.box(ctr[0], y0, ctr[1], s, rise * 0.45 + 2.4, s, wallCol, rot - Math.PI / 4);
      const y1 = base + eave + rise + 2.4;
      ch.solid.cyl(ctr[0], y1, ctr[1], s * 0.95, 1.6, 4, roofCol, s * 0.45, true, rot);
      ch.solid.box(ctr[0], y1 + 1.6, ctr[1], s * 0.55, 1.6, s * 0.55, wallCol, rot - Math.PI / 4);
      ch.solid.cyl(ctr[0], y1 + 3.2, ctr[1], s * 0.6, s * 1.1, 4, roofCol, 0, false, rot);
      ch.solid.box(ctr[0], y1 + 3.2 + s * 1.1, ctr[1], 0.14, 1.4, 0.14, "#d8c070");
      tops[idx] = Math.max(tops[idx], y1 + 3.2 + s * 1.1 + 1.4);
    } else if (kind === "temple") {
      const [tx, tz] = fromUV(u0 + Math.min(hw, (u1 - u0) / 4), 0);
      const s = Math.max(3.4, Math.min(9, hw * 1.25)), th = eave + rise + 8 + Math.sqrt(area) * 0.3, rot = Math.atan2(uz, ux);
      ch.solid.box(tx, base, tz, s, th, s, wallCol, rot);
      ch.solid.cyl(tx, base + th, tz, s * 0.72, s * 2, 4, st.tower, 0, false, rot + Math.PI / 4);
      faithSign(ch.solid, tx, base + th + s * 2, tz, rot, S.style === "gloom" || S.style === "night");
      for (let i = 0; i < 4; i++) {
        const a = rot + i * Math.PI / 2;
        const wx = tx + Math.cos(a) * s / 2, wz = tz + Math.sin(a) * s / 2;
        const perp = a + Math.PI / 2;
        const P = (d, y) => [wx + Math.cos(perp) * d + Math.cos(a) * 0.06, y, wz + Math.sin(perp) * d + Math.sin(a) * 0.06];
        ch.glow.quad(P(-0.5, base + th - 3.4), P(0.5, base + th - 3.4), P(0.5, base + th - 1), P(-0.5, base + th - 1), "#ffffff");
      }
      tops[idx] = Math.max(tops[idx], base + th + s * 2);
    }
    if (kind === "civic") {
      const s = Math.min(5, hw), rot = Math.atan2(uz, ux);
      ch.solid.box(ctr[0], base + eave, ctr[1], s, rise + 6, s, wallCol, rot);
      ch.solid.cyl(ctr[0], base + eave + rise + 6, ctr[1], s * 0.72, s * 1.2, 4, roofCol, 0, false, rot + Math.PI / 4);
      tops[idx] = base + eave + rise + 6 + s * 1.2;
    }
    if (kind === "mill") {
      ch.solid.cyl(ctr[0], base + eave, ctr[1], 2.2, 4, 8, wallCol, 1.6);
      ch.solid.cyl(ctr[0], base + eave + 4, ctr[1], 1.9, 2, 8, roofCol, 0, false);
      const rot = Math.atan2(uz, ux);
      const hx = ctr[0] + Math.cos(rot) * 2.1, hz = ctr[1] + Math.sin(rot) * 2.1, hy = base + eave + 4.5;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4, dx = -Math.sin(rot) * Math.cos(a), dz = Math.cos(rot) * Math.cos(a), dy = Math.sin(a);
        ch.solid.quad([hx, hy, hz], [hx + dx * 7, hy + dy * 7, hz + dz * 7], [hx + dx * 7 + Math.sin(a) * 0, hy + dy * 7 + 1, hz + dz * 7], [hx, hy + 1, hz], "#d9cfb4");
      }
    }
  };
  const houseDetail = opts.mobile && N >= 150 ? 0 : detail;
  const nearDetail = opts.mobile && houseDetail === 0 ? 1 : 2;
  const HCELL = opts.mobile ? 180 : 120;
  const cells = /* @__PURE__ */ new Map();
  blds.forEach((b, i) => {
    if (removed[i] || monAt.has(i)) return;
    const c = centerOf(b.r), key = `${Math.floor(c[0] / HCELL)}:${Math.floor(c[1] / HCELL)}`;
    let h = cells.get(key);
    if (!h) cells.set(key, h = { idxs: [], lvl: houseDetail, meshes: [], x: (Math.floor(c[0] / HCELL) + 0.5) * HCELL, z: (Math.floor(c[1] / HCELL) + 0.5) * HCELL });
    h.idxs.push(i);
  });
  const makeMeshes = (ch) => {
    const out = [];
    const add = (b, m, shadow) => {
      const geo = b.geometry();
      if (!geo) return;
      geo.computeBoundingSphere();
      const mesh = new THREE12.Mesh(geo, m);
      mesh.castShadow = shadow;
      mesh.receiveShadow = shadow;
      scene.add(mesh);
      out.push(mesh);
    };
    add(ch.solid, solidMat, true);
    add(ch.roof, roofMat, true);
    add(ch.glow, glowMat, false);
    return out;
  };
  const fillCell = (h, lvl, first) => {
    const ch = { solid: new Bucket(), roof: new Bucket(), glow: new Bucket() };
    for (const i of h.idxs) buildHouse(i, ch, lvl, first);
    for (const m of h.meshes) {
      scene.remove(m);
      m.geometry.dispose();
    }
    h.meshes = makeMeshes(ch);
    h.lvl = lvl;
  };
  for (const h of cells.values()) fillCell(h, houseDetail, true);
  let dirty = false;
  let upgradeWait = 0;
  const upgradeNear = (cam, dt) => {
    upgradeWait -= dt;
    if (upgradeWait > 0) return;
    const low = cam.position.y - heightAt(cam.position.x, cam.position.z) < (opts.mobile ? 45 : 110);
    if (!low && !opts.mobile) return;
    const reach = (opts.mobile ? 0.95 : 1.8) * HCELL;
    let best = null, bd = reach;
    let far = null;
    for (const h of cells.values()) {
      const d = Math.hypot(h.x - cam.position.x, h.z - cam.position.z);
      if (opts.mobile && h.lvl > houseDetail && (!low || d > reach * 1.5)) far = h;
      if (low && h.lvl < nearDetail && d < bd) {
        bd = d;
        best = h;
      }
    }
    if (far || best) {
      if (far) fillCell(far, houseDetail, false);
      else if (best) fillCell(best, nearDetail, false);
      dirty = true;
      upgradeWait = 0.12;
    }
  };
  const climbs = [];
  const surfH = (s, x, z) => {
    const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return null;
    const px = x - s.ax, pz = z - s.az, t = (px * dx + pz * dz) / l2;
    if (t < 0 || t > 1) return null;
    if (Math.abs(px * dz - pz * dx) / Math.sqrt(l2) > s.w / 2) return null;
    return s.ya + (s.yb - s.ya) * t;
  };
  const addStair = (sx, sz, ex, ez, w, hEnd, c1, c2, tail, chk, okWall = false) => {
    const L2 = Math.hypot(ex - sx, ez - sz);
    if (L2 < 2) return false;
    const ux = (ex - sx) / L2, uz = (ez - sz) / L2, px = -uz, pz = ux;
    const y0 = heightAt(sx, sz);
    if ((hEnd - y0) / L2 > 0.7 || hEnd < y0 + 1) return false;
    for (let d = 0; d <= L2 - tail; d += 0.75) {
      const lin = y0 + (hEnd - y0) * d / L2;
      for (const o of chk ?? [-w / 2, 0, w / 2]) {
        const x = sx + ux * d + px * o, z = sz + uz * d + pz * o;
        if (gridAt(x, z) !== 0 && !(okWall && gridAt(x, z) === -1) || heightAt(x, z) < -0.2 || heightAt(x, z) > lin + 0.5) return false;
      }
    }
    const n = Math.max(2, Math.ceil(L2 / 0.7), S.pattern ? Math.round((hEnd - y0) / 0.24) : 0), riser = (hEnd - y0) / n, rot = Math.atan2(uz, ux);
    if (S.pattern) {
      const g2 = Math.min(heightAt(sx - px * w / 2, sz - pz * w / 2), heightAt(sx + px * w / 2, sz + pz * w / 2), heightAt(sx + ux * 1.2, sz + uz * 1.2), y0) - 0.3;
      chunkAt(sx, sz).solid.box(sx + ux * 0.35, g2, sz + uz * 0.35, 1.1, y0 + riser * 0.9 - g2, w + 0.36, st.stone, rot);
    }
    const line = (d) => y0 + riser * 0.5 + (hEnd - y0) * d / L2;
    const q2 = (ch, a, b, d2, e, col) => {
      ch.solid.quad(a, b, d2, e, col);
      ch.solid.quad(e, d2, b, a, col);
    };
    const beam = (off, dA, dB, yA, yB, t, hg, col) => {
      const mx = sx + ux * (dA + dB) / 2, mz = sz + uz * (dA + dB) / 2, ch = chunkAt(mx, mz);
      const P = (d, l, y) => [sx + ux * d + px * (off + l), y, sz + uz * d + pz * (off + l)];
      for (const l of [-t / 2, t / 2]) q2(ch, P(dA, l, yA - hg), P(dB, l, yB - hg), P(dB, l, yB), P(dA, l, yA), col);
      q2(ch, P(dA, -t / 2, yA), P(dB, -t / 2, yB), P(dB, t / 2, yB), P(dA, t / 2, yA), col);
    };
    for (let k2 = 0; k2 < n; k2++) {
      const d = (k2 + 0.5) * L2 / n, x = sx + ux * d, z = sz + uz * d;
      const top = y0 + riser * (k2 + 1);
      chunkAt(x, z).solid.box(x, top - 0.14, z, L2 / n + 0.04, 0.14, w, k2 % 2 ? c1 : c2, rot);
      if (detail >= 1) chunkAt(x, z).solid.box(x - ux * (L2 / n) * 0.4, top - 0.02, z - uz * (L2 / n) * 0.4, 0.08, 0.04, w + 0.04, mixHex(c2, "#000", 0.25), rot);
    }
    chunkAt(ex, ez).solid.box(ex + ux * 0.6, hEnd - 0.28, ez + uz * 0.6, 1.4, 0.28, w + 0.3, mixHex(c1, "#000", 0.12), rot);
    const timb = mixHex(c1, "#000", 0.15);
    for (const sg of [-1, 1]) {
      const off = sg * (w / 2 - 0.1);
      beam(off, 0, L2, line(0) - 0.1, line(L2) - 0.1, 0.2, 0.55, timb);
      const posts = [];
      for (let d = 0; d < L2 - 0.2; d += 2.1) posts.push(d);
      posts.push(L2 - 0.1);
      for (const d of posts) {
        const x = sx + ux * d + px * off, z = sz + uz * d + pz * off;
        chunkAt(x, z).solid.box(x, line(d) - 0.1, z, 0.12, 1.05, 0.12, timb, rot);
      }
      beam(off, 0, L2 - 0.1, line(0) + 0.95, line(L2 - 0.1) + 0.95, 0.1, 0.1, c2);
      beam(off, 0, L2 - 0.1, line(0) + 0.5, line(L2 - 0.1) + 0.5, 0.06, 0.06, c2);
      for (let d = 1.5; d < L2 - 0.3; d += 3) {
        const x = sx + ux * d + px * off, z = sz + uz * d + pz * off, g2 = heightAt(x, z);
        if (line(d) - g2 > 1) chunkAt(x, z).solid.box(x, g2 - 0.8, z, 0.22, line(d) - 0.65 - g2 + 0.8, 0.22, timb, rot);
      }
    }
    climbs.push({ ax: sx, az: sz, bx: ex, bz: ez, w, ya: y0 + riser / 2, yb: hEnd + riser / 2 });
    const lead = Math.min(L2 - 1, 1.6 + cell);
    fillLine([[sx + ux * lead, sz + uz * lead], [ex, ez]], w + 0.4, -1);
    return true;
  };
  const { gateShut, updateGates, toggleGate, flagSites, beats } = buildWalls({ ...walls, rank, wallLines, heightAt, bridgeAt, S, st, type, orcCamp, abandoned, detail, chunkAt, centerOf, mixHex, crenel, addStair, climbs, scene, solidMat, disposable, newBucket: () => new Bucket() });
  flagSites.push(...citadelOut.flags);
  const solidAt = (x, z) => chunkAt(x, z).solid;
  if (mountain) retainingWalls(roads, heightAt, gridAt, roadAt, solidAt, st.stone);
  const quayside = buildQuays(quays, { ground: heightAt, grid: gridAt, solid: solidAt, bridges: [...bridges, ...bridgeList.map((q) => ({ r: [q.a, [q.a[0] + q.ux * q.L, q.a[1] + q.uz * q.L]], w: q.w }))], slab: quayGap * 2 + 0.8, stone: st.stone, pave: st.pave, mix: mixHex });
  quayside.boats.forEach((q, i) => boat(solidAt(q.x, q.z), q.x, q.z, q.a, i % 3 === 0));
  farms(country.sites, heightAt, solidAt, st.roof[0], st.stone);
  const DECK = 1.5;
  planks.forEach((q) => {
    if (S.pattern && quays.length && q.r.some((e) => Math.abs(quayAt(e[0], e[1])) < 6)) return;
    const w = Math.max(q.w, 3.2);
    const stoneMole = stoneHarbor && w >= 8;
    for (let s = 1; s < q.r.length; s++) {
      const a = q.r[s - 1], b = q.r[s], ch = chunkAt(a[0], a[1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      if (stoneMole) {
        ch.solid.box(cx, -3.2, cz, len + 0.35, DECK + 3.2, w, st.stone, rot);
        ch.solid.box(cx, DECK - 0.25, cz, len + 0.35, 0.25, w, st.pave, rot);
        const offset = w / 2 - 0.32;
        ch.solid.box(cx - Math.sin(rot) * offset, DECK, cz + Math.cos(rot) * offset, len, 0.84, 0.64, st.wall, rot);
        continue;
      }
      ch.solid.box(cx, DECK - 0.2, cz, len + 0.2, 0.2, w, "#6b4f33", rot);
      const n = Math.max(1, Math.floor(len / 4));
      for (let i = 0; i <= n; i++) {
        const f = i / n, px = a[0] + (b[0] - a[0]) * f, pz = a[1] + (b[1] - a[1]) * f;
        for (const sd of [-1, 1]) {
          const ox = -Math.sin(rot) * (w / 2) * sd, oz = Math.cos(rot) * (w / 2) * sd;
          ch.solid.box(px + ox, -3, pz + oz, 0.28, DECK + 3.8, 0.28, "#4a3522");
        }
      }
      for (const sd of [-1, 1]) ch.solid.box(cx - Math.sin(rot) * (w / 2) * sd, DECK + 0.7, cz + Math.cos(rot) * (w / 2) * sd, len, 0.1, 0.1, "#4a3522", rot);
    }
  });
  const woodBridge = ["fjord", "norse", "alpine", "steppe", "gnome", "elf"].includes(S.style);
  bridgeList.forEach((B) => {
    const { a, ux, uz, L: L2, w } = B, px = -uz, pz = ux, rot = Math.atan2(uz, ux);
    const P = (d, o, y) => [a[0] + ux * d + px * o, y, a[1] + uz * d + pz * o];
    const q2 = (ch, p1, p2, p3, p4, col) => {
      ch.solid.quad(p1, p2, p3, p4, col);
    };
    const wallQ = (ch, dA, dB, o, y0, y1, y2, y3, col) => {
      const uv = (d, y) => [d / 3, y / 3, WALL.ashlar, 1];
      ch.solid.triF(P(dA, o, y0), P(dB, o, y1), P(dB, o, y2), col, [0.8, 0.8, 1], [...uv(dA, y0), ...uv(dB, y1), ...uv(dB, y2)], [0, 0, 0]);
      ch.solid.triF(P(dA, o, y0), P(dB, o, y2), P(dA, o, y3), col, [0.8, 1, 1], [...uv(dA, y0), ...uv(dB, y2), ...uv(dA, y3)], [0, 0, 0]);
    };
    const n = Math.max(4, Math.ceil(L2 / 0.8)), ds = L2 / n, hw = w / 2;
    const m = Math.max(4, Math.ceil(L2 / 2.5));
    for (let i = 0; i < m; i++) {
      const dA = L2 * i / m, dB = L2 * (i + 1) / m;
      climbs.push({ ax: a[0] + ux * dA, az: a[1] + uz * dA, bx: a[0] + ux * dB, bz: a[1] + uz * dB, w: w - 0.9, ya: deckY(B, dA), yb: deckY(B, dB) });
    }
    if (!woodBridge) {
      const stone = st.stone, dark = mixHex(st.stone, "#000", 0.25), pave = st.pave, par = 0.45, parH = 0.85;
      const A = Math.max(0, B.d0 - 0.6), Z = Math.min(L2, B.d1 + 0.6), pt = 1.7;
      let na = Math.max(1, Math.round((Z - A) / 11));
      if (na % 2 === 0) na += (Z - A) / (na + 1) > 7 ? 1 : -1;
      const mids = (na - 1) / 2, part2 = Array.from({ length: na }, (_, k2) => 1 + 0.28 * (1 - Math.abs(k2 - mids) / Math.max(1, mids))), unit = (Z - A - pt * (na - 1)) / part2.reduce((q, v2) => q + v2, 0);
      const arches = [];
      for (let k2 = 0, from = A; k2 < na; k2++) {
        const s0 = from, s1 = k2 === na - 1 ? Z : from + part2[k2] * unit, half = (s1 - s0) / 2, mid = (s0 + s1) / 2;
        const foot = Math.min(0.35, deckY(B, s0) - 0.9, deckY(B, s1) - 0.9);
        let up = half * 0.95;
        for (let f = -0.96; f <= 0.961; f += 0.06) up = Math.min(up, (deckY(B, mid + f * half) - 0.55 - foot) / Math.sqrt(1 - f * f));
        arches.push({ s0, s1, foot, crown: Math.max(0.25, up) });
        from = s1 + pt;
      }
      const cuts = [];
      const solidPart = (from, to, low) => {
        const c = Math.max(1, Math.ceil((to - from) / 0.85));
        if (to - from > 0.02) for (let i = 0; i < c; i++) {
          const d = from + (to - from) * i / c, e = from + (to - from) * (i + 1) / c;
          cuts.push({ d, e, b0: low(d), b1: low(e), arch: false });
        }
      };
      const land = (d) => Math.min(heightAt(a[0] + ux * d, a[1] + uz * d) - 0.8, deckY(B, d) - 0.4);
      solidPart(0, A, land);
      arches.forEach((q, k2) => {
        const half = (q.s1 - q.s0) / 2, mid = (q.s0 + q.s1) / 2, c = Math.max(8, Math.ceil(half * 2 / 0.8)), y = (t) => q.foot + q.crown * Math.sin(Math.PI * t), at = (t) => mid - Math.cos(Math.PI * t) * half;
        for (let i = 0; i < c; i++) cuts.push({ d: at(i / c), e: at((i + 1) / c), b0: y(i / c), b1: y((i + 1) / c), arch: true });
        if (k2 < na - 1) solidPart(q.s1, q.s1 + pt, () => Math.min(q.foot, arches[k2 + 1].foot));
      });
      solidPart(Z, L2, land);
      for (let i = 0; i < cuts.length; i++) {
        const { d: dA, e: dB, b0: bA, b1: bB, arch } = cuts[i], ch = chunkAt(a[0] + ux * dA, a[1] + uz * dA);
        const yA = deckY(B, dA), yB = deckY(B, dB);
        q2(ch, P(dA, -hw + par, yA), P(dA, hw - par, yA), P(dB, hw - par, yB), P(dB, -hw + par, yB), mixHex(pave, "#3a342b", 0.5));
        const row = Math.max(3, Math.round((w - par * 2) / 0.62)), wide = (w - par * 2) / row, shift = i % 2 ? wide / 2 : 0;
        for (let j = 0; j <= row; j++) {
          const o0 = Math.max(-hw + par, -hw + par + j * wide - shift + 0.03), o1 = Math.min(hw - par, -hw + par + (j + 1) * wide - shift - 0.03);
          if (o1 - o0 < 0.12) continue;
          const v2 = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1;
          q2(ch, P(dA + 0.03, o0, yA + 0.025), P(dA + 0.03, o1, yA + 0.025), P(dB - 0.03, o1, yB + 0.025), P(dB - 0.03, o0, yB + 0.025), mixHex(pave, v2 < 0.5 ? "#77705f" : "#e2d7be", v2 < 0.5 ? 0.35 - v2 * 0.6 : (v2 - 0.5) * 0.6));
        }
        q2(ch, P(dA, -hw, bA), P(dA, hw, bA), P(dB, hw, bB), P(dB, -hw, bB), dark);
        for (const sg of [-1, 1]) {
          wallQ(ch, dA, dB, sg * hw, bA, bB, yB + parH, yA + parH, stone);
          if (arch) {
            const offset = sg * (hw + 0.045);
            const q = arches.find((v2) => dA >= v2.s0 - 0.01 && dB <= v2.s1 + 0.01), mid = (q.s0 + q.s1) / 2, half = (q.s1 - q.s0) / 2, key = Math.abs((dA + dB) / 2 - mid) < half * 0.09;
            const lift = (d, y) => {
              const nx = (d - mid) / (half * half), ny = (y - q.foot) / (q.crown * q.crown), l = Math.hypot(nx, ny) || 1, t = key ? 0.62 : 0.46;
              return P(d + nx / l * t, offset, Math.min(deckY(B, d) + 0.1, y + ny / l * t));
            };
            q2(ch, P(dA, offset, bA), P(dB, offset, bB), lift(dB, bB), lift(dA, bA), mixHex(stone, "#39281b", i % 2 ? 0.18 : 0.28));
          }
          wallQ(ch, dA, dB, sg * (hw - par), yA, yB, yB + parH, yA + parH, stone);
          q2(ch, P(dA, sg * (hw - par), yA + parH), P(dB, sg * (hw - par), yB + parH), P(dB, sg * hw, yB + parH + 0.06), P(dA, sg * hw, yA + parH + 0.06), mixHex(stone, "#fff", 0.12));
        }
      }
      for (const d of [0.35, L2 - 0.35]) for (const sg of [-1, 1]) {
        const [x, , z] = P(d, sg * (hw - par / 2), 0);
        chunkAt(x, z).solid.box(x, deckY(B, d), z, 0.7, parH + 0.35, 0.7, stone, rot);
      }
      for (let k2 = 1; k2 < na; k2++) {
        const d = arches[k2].s0 - pt / 2, [x, , z] = P(d, 0, 0), foot = Math.min(arches[k2 - 1].foot, arches[k2].foot), ch = chunkAt(x, z), deck = deckY(B, d);
        ch.solid.box(x, -3, z, pt, foot + 3.02, w - 0.04, stone, rot);
        for (const sg of [-1, 1]) {
          const [cx, , cz] = P(d, sg * hw, 0), top = Math.min(deck - 0.5, foot + 1.1);
          ch.solid.box(cx, -3, cz, pt * 0.72, top + 3, pt * 0.72, stone, rot + Math.PI / 4);
          ch.solid.cyl(cx, top, cz, pt * 0.51, 0.5, 4, dark, 0.02, false, rot);
          ch.solid.box(cx, top, cz, pt * 0.66, Math.max(0.1, deck + parH - top), 0.34, stone, rot);
          ch.solid.box(cx, deck + parH, cz, pt * 0.8, 0.2, 0.62, mixHex(stone, "#fff", 0.12), rot);
        }
      }
    } else {
      const plank = "#6b4f33", dark = "#4a3522";
      for (let i = 0; i < n; i++) {
        const dA = i * ds, dB = (i + 1) * ds, ch = chunkAt(a[0] + ux * dA, a[1] + uz * dA), yA = deckY(B, dA), yB = deckY(B, dB);
        q2(ch, P(dA, -hw, yA), P(dA, hw, yA), P(dB, hw, yB), P(dB, -hw, yB), i % 2 ? plank : mixHex(plank, "#000", 0.1));
        for (const sg of [-1, 1]) {
          q2(ch, P(dA, sg * hw, yA - 0.35), P(dB, sg * hw, yB - 0.35), P(dB, sg * hw, yB), P(dA, sg * hw, yA), dark);
          q2(ch, P(dA, sg * (hw - 0.1), yA + 0.95), P(dB, sg * (hw - 0.1), yB + 0.95), P(dB, sg * (hw - 0.1), yB + 1.05), P(dA, sg * (hw - 0.1), yA + 1.05), dark);
        }
      }
      for (let d = 0.2; d < L2; d += 2) for (const sg of [-1, 1]) {
        const [x, , z] = P(d, sg * (hw - 0.1), 0), y = deckY(B, d);
        chunkAt(x, z).solid.box(x, y, z, 0.14, 1.05, 0.14, dark, rot);
      }
      for (let d = B.d0; d <= B.d1; d += 4) for (const o of [-hw + 0.3, 0, hw - 0.3]) {
        const [x, , z] = P(d, o, 0);
        chunkAt(x, z).solid.box(x, -3, z, 0.34, deckY(B, d) + 2.7, 0.34, dark, rot);
      }
    }
  });
  const vendors = [];
  const stalls3d = [], stock = marketStock(opts.good, opts.economy);
  const AWN = orcCamp ? [st.tower, "#7a6650", "#5a4634", "#8a7a62"] : S.style === "gloom" ? ["#2a2230", "#3a2c3a", "#40303a"] : S.style === "fjord" ? ["#6a5440", "#7a6650", "#5a4634", "#8a7a62"] : ["#b03a2e", "#d9b44a", "#3f6a8a", "#5d8a4a"];
  const garefSq = (S.style === "highland" || S.style === "river" || S.style === "olive" || S.style === "thatch" || S.style === "brick" || S.style === "elf" || S.style === "grove" || S.style === "oak" || S.style === "amber" || S.style === "plain" || S.style === "tent" || S.style === "yew" || S.style === "mist" || S.style === "timber" || S.style === "flint" || S.style === "league" || S.style === "frost" || S.style === "abyss" || S.style === "slate" || S.style === "violet" || S.style === "terem" || S.style === "iron" || S.style === "pale" || S.style === "marble" || S.style === "rose") && squares.length ? squares.reduce((bi, r, i) => Math.abs(areaOf(r)) > Math.abs(areaOf(squares[bi])) ? i : bi, 0) : -1;
  squares.forEach((r, si) => {
    if (abandoned) return;
    const [cx, cz] = centerOf(r), area = Math.abs(areaOf(r)), y = heightAt(cx, cz), ch = chunkAt(cx, cz);
    if (si === 0 && S.style === "moor" && /^(?:map-city-)?riflerder$/.test(seedName)) {
      buildOathSquare(customCtx, cx, cz);
      return;
    }
    if (!orcCamp && (area > 500 || si === garefSq)) {
      if (S.style === "fjord") {
        ch.solid.box(cx, y, cz, 2.4, 1.2, 1.6, st.stone, si);
        ch.solid.cyl(cx + 3.2, y, cz + 0.6, 1.2, 0.25, 9, "#3a3430");
        ch.solid.cyl(cx + 3.2, y + 0.25, cz + 0.6, 0.7, 0.5, 6, "#c8642a", 0.1);
        for (let i = 0; i < 3; i++) {
          const a = si + i / 3 * 6.283, px = cx + Math.cos(a) * 5.2, pz = cz + Math.sin(a) * 5.2;
          ch.solid.cyl(px, y, pz, 0.38, 4.2, 6, st.timber);
          ch.solid.box(px, y + 3.3, pz, 0.9, 0.8, 0.9, "#6a2a1a", a);
        }
      } else if (si === garefSq && S.style === "grove") {
        ch.solid.cyl(cx, y, cz, 9.8, 0.3, 32, st.stone);
        ch.solid.cyl(cx, y + 0.3, cz, 8.2, 0.1, 32, "#7a9a4a");
        ch.solid.cyl(cx, y + 0.4, cz, 3.4, 0.7, 14, "#6a4a2a");
        for (let k2 = 0; k2 < 8; k2++) {
          const a = si + k2 / 8 * 6.283;
          ch.solid.box(cx + Math.cos(a) * 3, y + 0.4, cz + Math.sin(a) * 3, 3, 0.9, 0.7, "#5a3e22", a);
        }
        ch.solid.cyl(cx, y + 1, cz, 2.1, 6.4, 12, "#6a4a2a", 0.9);
        ch.solid.cyl(cx, y + 7.2, cz, 1.5, 2.2, 10, "#5a3e22", 0.7);
        ch.solid.cyl(cx, y + 7, cz, 7.6, 2, 20, "#4f8a3a", 5.4);
        ch.solid.cyl(cx, y + 8.8, cz, 6.2, 2.2, 18, "#5c9a3e", 3.6);
        ch.solid.cyl(cx, y + 10.8, cz, 3.8, 1.8, 14, "#6aa846", 0.6);
        for (let k2 = 0; k2 < 16; k2++) {
          const a = si * 0.4 + k2 / 16 * 6.283, rr = 3.6 + k2 % 3 * 1.6, bx = cx + Math.cos(a) * rr, bz = cz + Math.sin(a) * rr;
          ch.glow.box(bx, y + 7 + k2 % 4 * 0.9, bz, 0.34, 0.34, 0.34, "#d84a3a", a);
        }
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + 0.4 + k2 / 4 * 6.283;
          ch.solid.box(cx + Math.cos(a) * 9.2, y + 0.3, cz + Math.sin(a) * 9.2, 3.2, 0.45, 0.7, "#8a6a3a", a + Math.PI / 2);
        }
        {
          const px = cx + Math.cos(si + 2.2) * 8.4, pz = cz + Math.sin(si + 2.2) * 8.4;
          ch.solid.cyl(px, y, pz, 0.45, 7.4, 8, "#e4e0d0");
          ch.solid.box(px, y + 7, pz, 5.2, 0.3, 0.3, "#d8d4c4", si + 2.2 + Math.PI / 2);
          const cords = ["#2f6b3a", "#e8d9a0", "#c0392b", "#d9c9a0", "#9fb28a"], knots = [7, 10, 4, 5, 8];
          for (let k2 = 0; k2 < 5; k2++) {
            const off = (k2 - 2) * 1.1, qx = px + Math.cos(si + 2.2 + Math.PI / 2) * off, qz = pz + Math.sin(si + 2.2 + Math.PI / 2) * off;
            ch.solid.box(qx, y + 2.6, qz, 0.06, 4.4, 0.06, cords[k2]);
            for (let j = 0; j < (opts.mobile ? Math.min(knots[k2], 4) : knots[k2]); j++) ch.glow.box(qx, y + 6.7 - j * 0.42, qz, 0.2, 0.2, 0.2, cords[k2], si);
          }
        }
        fillLine([[cx - 9, cz], [cx + 9, cz]], 10, N + 2 + si);
      } else if (si === garefSq && S.style === "elf") {
        ch.solid.cyl(cx, y, cz, 9.6, 0.3, 32, st.stone);
        ch.solid.cyl(cx, y + 0.3, cz, 8.4, 0.1, 32, "#4a7a78");
        ch.solid.cyl(cx, y + 0.3, cz, 3.2, 0.5, 16, "#8a9a7a");
        for (let k2 = 0; k2 < 6; k2++) {
          const a = si + k2 / 6 * 6.283;
          ch.solid.box(cx + Math.cos(a) * 2.2, y + 0.3, cz + Math.sin(a) * 2.2, 2.6, 0.7, 0.6, "#a9ada4", a);
        }
        ch.solid.cyl(cx, y + 0.8, cz, 1.35, 4.6, 12, "#c4c8c0", 0.95);
        ch.solid.cyl(cx, y + 5.4, cz, 0.95, 1.4, 10, "#b8bcb4", 0.6);
        ch.solid.cyl(cx, y + 5.2, cz, 6.4, 1.6, 20, "#9fb8a4", 5.6);
        ch.solid.cyl(cx, y + 6.8, cz, 5.6, 1.8, 18, "#b4c8b8", 3.4);
        ch.solid.cyl(cx, y + 8.6, cz, 3.4, 1.4, 14, "#c8d8cc", 0.6);
        for (let k2 = 0; k2 < 12; k2++) {
          const a = si * 0.3 + k2 / 12 * 6.283, ca = Math.cos(a), sa = Math.sin(a);
          for (const [rr, hh] of [[5.6, 3.6], [4.4, 2.6]]) {
            const bx = cx + ca * rr, bz = cz + sa * rr;
            ch.solid.box(bx, y + 5.4 - hh, bz, 0.22, hh, 0.22, "#d4e2d6", a);
            if (rr > 5) ch.glow.box(bx, y + 5.2 - hh, bz, 0.34, 0.34, 0.34, "#ffffff", a);
          }
        }
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + 0.4 + k2 / 4 * 6.283;
          ch.solid.box(cx + Math.cos(a) * 9, y + 0.3, cz + Math.sin(a) * 9, 3.2, 0.45, 0.7, "#b59a6a", a + Math.PI / 2);
        }
        fillLine([[cx - 9, cz], [cx + 9, cz]], 10, N + 2 + si);
      } else if (si === garefSq && S.style === "brick") {
        ch.solid.cyl(cx, y, cz, 9.5, 0.35, 28, st.stone);
        ch.solid.cyl(cx, y + 0.35, cz, 7.6, 0.15, 28, "#3a5a6a");
        const hc = ["#c9a24a", "#6a9ac8", "#c8584a", "#7ab070", "#a878c0", "#d89a4a", "#8ab0b0"];
        for (let k2 = 0; k2 < 7; k2++) {
          const a = k2 / 7 * 6.283, bx = cx + Math.cos(a) * 7.6, bz = cz + Math.sin(a) * 7.6, ra = a + Math.PI / 2;
          for (const sd of [-1.6, 1.6]) ch.solid.box(bx + Math.cos(ra) * sd, y + 0.35, bz + Math.sin(ra) * sd, 0.9, 5.2, 0.9, st.stone, a);
          ch.solid.box(bx, y + 5.55, bz, 4.4, 0.8, 1, st.stone, ra);
          ch.solid.box(bx, y + 6.35, bz, 3, 0.5, 0.8, hc[k2], ra);
          ch.glow.box(bx, y + 4.2, bz, 0.7, 0.7, 0.7, "#ffffff", ra);
        }
        ch.solid.cyl(cx, y + 0.35, cz, 1.6, 1.4, 10, st.stone);
        ch.glow.box(cx, y + 1.75, cz, 1.1, 1.1, 1.1, "#ffffff", si);
        fillLine([[cx - 9, cz], [cx + 9, cz]], 8, N + 2 + si);
      } else if (si === garefSq && S.style === "thatch") {
        ch.solid.cyl(cx, y, cz, 1.7, 0.9, 12, st.stone);
        ch.solid.box(cx, y + 0.9, cz, 0.55, 8, 0.55, st.timber, si);
        for (let k2 = 0; k2 < 11; k2++) ch.solid.box(cx + (k2 % 2 ? 0.3 : -0.3), y + 1.5 + k2 * 0.6, cz, 0.28, 0.12, 0.7, "#e8dcc0", si);
        ch.glow.box(cx, y + 8.9, cz, 0.7, 0.7, 0.7, "#ffffff", si);
        for (let k2 = 0; k2 < 12; k2++) {
          const a = k2 / 12 * 6.283, bx = cx + Math.cos(a) * 6, bz = cz + Math.sin(a) * 6;
          ch.solid.box(bx, y, bz, 3.2, 0.55, 0.8, st.timber, a + Math.PI / 2);
        }
        const hx = cx + Math.min(14, Math.sqrt(area) * 0.38), hz = cz;
        ch.solid.box(hx, y, hz, 19, 0.5, 8, st.stone, si);
        for (let k2 = 0; k2 <= 6; k2++) for (const sz of [-3.6, 3.6]) ch.solid.box(hx - 8.4 + k2 * 2.8, y + 0.5, hz + sz, 0.5, 4.2, 0.5, st.timber, si);
        ch.solid.box(hx, y + 4.7, hz, 19.4, 0.4, 8.4, st.timber, si);
        ch.roof.cyl(hx, y + 5.1, hz, 11.4, 4, 4, st.roof[0], 0, false, si + Math.PI / 4);
        ch.glow.box(hx, y + 0.5, hz, 1.2, 1.4, 1.2, "#ffffff", si);
        const wx = cx - 11, wz = cz + 4;
        ch.solid.box(wx, y + 0.6, wz, 4.2, 0.45, 2.2, "#6a4a2a", si);
        for (const sx2 of [-1.4, 1.4]) ch.solid.box(wx + sx2, y, wz - 1.2, 0.3, 1.9, 1.9, "#3a2a14", si);
        for (const sx2 of [-1.4, 1.4]) ch.solid.box(wx + sx2, y, wz + 1.2, 0.3, 1.9, 1.9, "#3a2a14", si);
        fillLine([[cx - 8, cz], [cx + 8, cz]], 9, N + 2 + si);
        fillLine([[hx - 9, hz], [hx + 9, hz]], 8, N + 2 + si);
      } else if (si === garefSq && S.style === "mist") {
        const cols = ["#5a8ac8", "#6a6a8a", "#5a9a5a", "#d8884a", "#a8b868", "#7a9a8a", "#9a6a4a", "#e0e0d0", "#4a6ac8"];
        const w = 22, h = 7;
        ch.solid.box(cx, y, cz, w + 2, 0.7, 5, mixHex(st.stone, "#000", 0.15), si);
        ch.solid.box(cx, y + 0.7, cz - 0.6, w, h, 2.6, st.stone, si);
        ch.solid.box(cx, y + 0.7 + h, cz - 0.6, w + 1, 0.5, 3.2, st.wall, si);
        for (let k2 = 0; k2 < 9; k2++) {
          const x = cx - w / 2 + 1.2 + k2 * ((w - 2.4) / 8);
          ch.solid.box(x, y + 1.6, cz + 0.8, 1.7, 4.4, 0.5, mixHex(st.stone, "#000", 0.4), si);
          if (k2 !== 6 && k2 !== 8) {
            ch.solid.cyl(x, y + 1.6, cz + 1, 0.55, 3.8, 8, cols[k2], 0.4);
            ch.glow.box(x, y + 4.8, cz + 1, 0.2, 0.3, 0.2, "#ffffff", k2);
          }
        }
        ch.solid.cyl(cx, y + 8.6, cz - 0.6, 1.6, 0.4, 14, "#e0ecf4", 1.6);
        ch.solid.box(cx, y + 9, cz - 0.6, 2.4, 0.9, 0.6, "#e0ecf4", si);
        ch.glow.box(cx + 1.4, y + 9.1, cz - 0.6, 0.35, 0.35, 0.35, "#ffffff", si);
        for (let k2 = 0; k2 < 8; k2++) {
          const lx = cx - 9 + k2 * 2.6;
          ch.solid.cyl(lx, y, cz + 3.6, 0.12, 2.8, 5, st.timber);
          ch.glow.box(lx, y + 2.4, cz + 3.6, 0.5, 0.5, 0.5, "#ffffff", k2);
        }
        for (let k2 = 0; k2 < 4; k2++) ch.solid.box(cx, y + k2 * 0.18, cz + 4.4 + k2 * 0.7, 8 - k2 * 0.4, 0.2, 0.7, st.stone, si);
        fillLine([[cx - w / 2, cz], [cx + w / 2, cz]], 7, N + 2 + si);
      } else if (si === garefSq && S.style === "yew") {
        ch.solid.cyl(cx, y, cz, 8.6, 0.3, 24, mixHex(st.stone, "#000", 0.2));
        ch.solid.cyl(cx, y + 0.3, cz, 2.4, 9.5, 12, "#5a3a1e", 1.7);
        ch.solid.cyl(cx, y + 6.8, cz, 7, 2.6, 18, "#2e5a2a", 4.6);
        ch.solid.cyl(cx, y + 9, cz, 5.4, 2.4, 16, "#3a6a32", 2.8);
        ch.solid.cyl(cx, y + 11, cz, 3.2, 2, 12, "#4a7a3c", 0.5);
        const pc = ["#d8e8c0", "#d8a84a", "#c8786a", "#5a8ad0"];
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + k2 / 4 * 6.283 + 0.4, px = cx + Math.cos(a) * 6.4, pz = cz + Math.sin(a) * 6.4;
          ch.solid.cyl(px, y + 0.3, pz, 0.38, 3.6, 8, st.timber);
          ch.solid.box(px, y + 2.6, pz, 0.9, 0.5, 0.9, pc[k2], a);
          ch.solid.box(px, y + 3.4, pz, 0.7, 0.35, 0.7, pc[k2], a);
          ch.glow.box(px, y + 3.9, pz, 0.3, 0.4, 0.3, "#ffffff", a);
        }
        for (let k2 = 0; k2 < 10; k2++) {
          const a = si * 0.3 + k2 / 10 * 6.283;
          ch.glow.box(cx + Math.cos(a) * 3.4, y + 5 + k2 % 3 * 0.9, cz + Math.sin(a) * 3.4, 0.24, 0.24, 0.24, "#ffffff", a);
        }
        for (let k2 = 0; k2 < 6; k2++) {
          const a = si + k2 / 6 * 6.283;
          ch.solid.box(cx + Math.cos(a) * 4.2, y + 0.3, cz + Math.sin(a) * 4.2, 2.4, 0.3, 0.9, st.timber, a + Math.PI / 2);
        }
        fillLine([[cx - 8, cz], [cx + 8, cz]], 9, N + 2 + si);
      } else if (si === garefSq && S.style === "tent") {
        const hw = 11, hd = 7;
        ch.solid.box(cx, y, cz, hw + 1.6, 0.6, hd + 1.6, mixHex(st.stone, "#000", 0.15), si);
        ch.solid.box(cx, y + 0.6, cz, hw, 4.2, hd, st.stone, si);
        ch.solid.box(cx, y + 4.8, cz, hw + 0.8, 0.4, hd + 0.8, st.wall, si);
        ch.roof.cyl(cx, y + 5.2, cz, 8.4, 2.4, 4, st.roof[0], 0, false, si + Math.PI / 4);
        ch.solid.box(cx + hw / 2 + 0.05, y + 0.6, cz, 0.2, 3, 1.9, st.timber, si);
        ch.solid.cyl(cx + hw / 2 + 0.2, y + 2.6, cz - 0.55, 0.28, 0.12, 10, "#e0b84a");
        ch.solid.cyl(cx + hw / 2 + 0.2, y + 2.6, cz + 0.55, 0.28, 0.12, 10, "#a8b0c0");
        for (let k2 = 0; k2 < 7; k2++) {
          const wx = cx - 4.5 + k2 * 1.5;
          ch.solid.box(wx, y + 7.6, cz - 1.1, 0.7, 1.6, 0.7, st.timber, si);
          ch.glow.box(wx, y + 7.8, cz - 1.1, 0.46, 1.2, 0.46, "#ffffff", si);
          ch.glow.box(cx + hw / 2 + 1, y + 0.6, cz - 3 + k2, 0.16, 0.5, 0.16, "#ffffff", si);
        }
        const bx = cx - hw / 2 - 5.5, bz = cz + 1;
        ch.solid.cyl(bx, y, bz, 2.4, 0.3, 10, st.stone);
        for (let k2 = 0; k2 < 6; k2++) {
          const a = k2 / 6 * 6.283;
          ch.solid.box(bx + Math.cos(a) * 2, y + 0.3, bz + Math.sin(a) * 2, 0.18, 2.6, 0.18, st.timber, a);
        }
        ch.roof.cyl(bx, y + 2.9, bz, 2.8, 1.5, 6, st.tower, 0, false, si);
        fillLine([[cx - hw / 2, cz], [cx + hw / 2, cz]], hd + 1, N + 2 + si);
        fillLine([[bx - 2.4, bz], [bx + 2.4, bz]], 5, N + 2 + si);
      } else if (si === garefSq && S.style === "plain") {
        const tw = 4.6, th = 13;
        ch.solid.box(cx, y, cz, tw + 1.6, 0.8, tw + 1.6, mixHex(st.stone, "#000", 0.15), si);
        ch.solid.box(cx, y + 0.8, cz, tw, th, tw, st.stone, si);
        for (let k2 = 0; k2 < 4; k2++) ch.glow.box(cx + tw / 2 + 0.02, y + 3 + k2 * 2.6, cz, 0.06, 1.1, 0.6, "#ffffff", si);
        ch.solid.box(cx, y + 0.8 + th, cz, tw + 1.2, 0.45, tw + 1.2, st.wall, si);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ch.solid.box(cx + dx * (tw / 2), y + 1.25 + th, cz + dz * (tw / 2), 0.45, 3, 0.45, st.stone, si);
        ch.roof.cyl(cx, y + 4.25 + th, cz, 3.9, 2.6, 4, st.tower, 0, false, si + Math.PI / 4);
        const sy = y + 2.7 + th;
        ch.solid.cyl(cx, sy - 0.2, cz, 0.12, 0.4, 6, "#b8733a");
        ch.solid.cyl(cx, sy, cz, 1.15, 0.12, 18, "#c8863a", 1.15);
        ch.solid.cyl(cx, sy - 0.55, cz, 0.85, 1.1, 14, "#b8733a", 0.85);
        ch.glow.box(cx, sy - 0.1, cz, 0.5, 0.5, 0.5, "#ffffff", si);
        for (let k2 = 0; k2 < 7; k2++) {
          const a = si + k2 / 7 * 6.283;
          ch.glow.box(cx + Math.cos(a) * 1.2, sy - 0.35 + k2 % 3 * 0.3, cz + Math.sin(a) * 1.2, 0.16, 0.16, 0.16, "#ffffff", a);
        }
        for (let k2 = 0; k2 < 5; k2++) {
          const a = si * 0.7 + k2 / 5 * 6.283, px = cx + Math.cos(a) * (tw / 2 + 3.4), pz = cz + Math.sin(a) * (tw / 2 + 3.4);
          ch.solid.box(px, y, pz, 0.3, 2.6, 0.3, st.timber, a);
          ch.solid.box(px, y + 2.6, pz, 1.1, 0.2, 0.3, st.timber, a);
          ch.solid.cyl(px, y + 1.9, pz, 0.32, 0.6, 8, "#b8733a", 0.18);
        }
        fillLine([[cx - tw / 2 - 1, cz], [cx + tw / 2 + 1, cz]], tw + 2, N + 2 + si);
      } else if (si === garefSq && S.style === "amber") {
        const gw2 = 13, gd = 4.2, gh2 = 9.5, pw = 3.2, gold2 = "#d8b04a", crim = "#8e1e24";
        ch.solid.box(cx, y, cz, gw2 + 3, 0.6, gd + 3, mixHex(st.stone, "#000", 0.12), si);
        for (const sx2 of [-1, 1]) {
          const px = cx + sx2 * (gw2 / 2 - pw / 2);
          ch.solid.box(px, y + 0.6, cz, pw + 0.4, 0.7, gd + 0.4, mixHex(st.stone, "#000", 0.22), si);
          ch.solid.box(px, y + 0.6, cz, pw, gh2, gd, st.stone, si);
          for (const fz of [-1, 1]) ch.solid.box(px, y + 3, cz + fz * (gd / 2 + 0.04), 1.5, 4.6, 0.08, crim, si);
          ch.solid.box(cx + sx2 * (gw2 / 2 - pw - 0.55), y + gh2 - 2.9, cz, 1.1, 1.1, gd, st.stone, si);
          const a = 0.75, hx = cx + sx2 * (gw2 / 2 - pw), lw = (gw2 - 2 * pw) / 2;
          ch.solid.box(hx - sx2 * Math.cos(a) * lw / 2, y + 0.6, cz - Math.sin(a) * lw / 2, lw, gh2 - 3.6, 0.32, "#6a2418", -sx2 * a);
        }
        ch.solid.box(cx, y + gh2 - 1.8, cz, gw2 - 2 * pw, 2.4, gd, st.stone, si);
        ch.solid.box(cx, y + 0.6 + gh2, cz, gw2 + 0.7, 0.5, gd + 0.7, st.wall, si);
        ch.solid.box(cx, y + 1.1 + gh2, cz, gw2 - 1, 2.6, gd - 0.6, st.plaster[0], si);
        ch.solid.box(cx, y + 3.7 + gh2, cz, gw2 - 0.6, 0.35, gd - 0.2, st.wall, si);
        for (let k2 = 0; k2 < 7; k2++) ch.solid.box(cx - 4.5 + k2 * 1.5, y + gh2 + 1.95, cz + gd / 2 - 0.27, 0.9, 0.9, 0.1, k2 < 6 ? gold2 : "#5a3a26", si);
        ch.solid.box(cx, y + gh2 - 1.85, cz + gd / 2 + 0.7, 4.4, 0.3, 1.4, st.timber, si);
        ch.solid.box(cx, y + gh2 - 1.55, cz + gd / 2 + 1.35, 4.4, 0.8, 0.1, st.timber, si);
        ch.solid.cyl(cx, y + gh2 + 4.05, cz, 1.35, 0.8, 12, gold2, 1.5);
        for (let k2 = 0; k2 < 5; k2++) {
          const a = si + k2 / 5 * 6.283;
          ch.solid.cyl(cx + Math.cos(a) * 1.3, y + gh2 + 4.85, cz + Math.sin(a) * 1.3, 0.24, 0.7, 5, gold2, 0);
        }
        ch.glow.box(cx, y + gh2 + 4.4, cz, 0.6, 0.6, 0.6, "#ffffff", si);
        ch.solid.box(cx + gw2 / 2 + 2.4, y, cz + gd / 2 + 1.2, 0.3, 2.6, 0.3, st.timber, si);
        ch.solid.box(cx + gw2 / 2 + 2.4, y + 2.1, cz + gd / 2 + 1.2, 1.7, 1.1, 0.14, "#b8733a", si);
        for (const sx2 of [-1, 1]) ch.glow.box(cx + sx2 * (gw2 / 2 + 0.6), y + 2.6, cz + gd / 2 + 0.4, 0.35, 0.5, 0.35, "#ffffff", si);
        fillLine([[cx - gw2 / 2, cz], [cx - gw2 / 2 + pw, cz]], gd + 1, N + 2 + si);
        fillLine([[cx + gw2 / 2 - pw, cz], [cx + gw2 / 2, cz]], gd + 1, N + 2 + si);
      } else if (si === garefSq && S.style === "olive") {
        const hasWall3k = [...marks.values()].some((nm) => false);
        if (!hasWall3k) {
          ch.solid.cyl(cx, y, cz, 2.4, 0.55, 8, mixHex(st.stone, "#000", 0.12));
          ch.solid.box(cx, y + 0.55, cz, 1.4, 4.6, 1.4, "#f0eadb", si);
          ch.solid.box(cx, y + 5.15, cz, 1.7, 0.4, 1.7, "#d8d0bc", si);
          ch.glow.box(cx, y + 2.8, cz, 1.46, 1.8, 0.9, "#ffffff", si);
          fillLine([[cx - 2.4, cz], [cx + 2.4, cz]], 4.8, N + 2 + si);
        } else {
          const ob = obbOf(r), rotW = Math.atan2(ob.uz, ob.ux);
          const len = Math.max(10, Math.min(ob.L * 0.65, 24)), cols = Math.floor(len / 0.95);
          const ca = Math.cos(rotW), sa = Math.sin(rotW);
          const pt = (u, v2) => [cx + u * ca - v2 * sa, cz + u * sa + v2 * ca];
          ch.solid.box(cx, y, cz, len + 2, 0.5, 4.4, mixHex(st.stone, "#000", 0.12), rotW);
          ch.solid.box(cx, y + 0.5, cz, len, 5.2, 1.5, "#f0eadb", rotW);
          ch.solid.box(cx, y + 5.7, cz, len + 0.6, 0.5, 2.1, "#d8d0bc", rotW);
          {
            const [bx, bz] = pt(0, -1.05);
            ch.solid.box(bx, y + 0.5, bz, len, 4.6, 0.5, "#8a4a38", rotW);
          }
          for (let k2 = 0; k2 <= cols; k2++) {
            const [px, pz] = pt(-len / 2 + k2 / cols * len, 0.78);
            ch.solid.box(px, y + 0.5, pz, 0.18, 5.2, 0.14, "#cfc6b4", rotW);
          }
          const rr = rng(hashOf(seedName) + si + 7);
          for (let row = 0; row < 3; row++) for (let k2 = 0; k2 < cols; k2++) {
            const [tx, tz] = pt(-len / 2 + (k2 + 0.5) * (len / cols), 0.8), ty = y + 1.2 + row * 1.5;
            if (rr() < 0.17) ch.solid.box(tx, ty, tz, 0.5, 0.7, 0.08, "#4a4234", rotW);
            else ch.glow.box(tx, ty, tz, 0.5, 0.7, 0.08, "#ffffff", rotW);
          }
          for (const sx2 of [-1, 1]) {
            const [bx, bz] = pt(sx2 * (len / 2 + 1.3), 1.4);
            ch.solid.cyl(bx, y, bz, 0.55, 1.1, 8, st.stone);
            ch.glow.box(bx, y + 1.1, bz, 0.7, 0.5, 0.7, "#ffffff", rotW);
          }
          fillLine([pt(-len / 2, 0), pt(len / 2, 0)], 5, N + 2 + si);
        }
      } else if (si === garefSq && S.style === "river") {
        ch.solid.box(cx, y, cz, 13, 1, 13, mixHex(st.stone, "#000", 0.1), si);
        ch.solid.box(cx, y + 1, cz, 12, 5.2, 12, st.plaster[0], si);
        ch.solid.box(cx, y + 4.1, cz, 12.3, 0.45, 12.3, st.timber, si);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ch.solid.box(cx + dx * 6, y + 1, cz + dz * 6, 0.55, 5.2, 0.55, st.timber, si);
        for (let k2 = -1; k2 <= 1; k2++) {
          ch.solid.box(cx + k2 * 3.2, y + 1, cz - 6.02, 0.3, 5.2, 0.12, st.timber, si);
          ch.solid.box(cx - 6.02, y + 1, cz + k2 * 3.2, 0.12, 5.2, 0.3, st.timber, si);
        }
        ch.roof.cyl(cx, y + 6.2, cz, 9.4, 5.6, 4, st.roof[0], 0, false, si + Math.PI / 4);
        ch.glow.box(cx + 6.03, y + 1, cz, 0.12, 3.6, 3, "#ffffff", si);
        ch.solid.box(cx + 6.05, y + 4.6, cz, 0.5, 0.5, 4.4, st.timber, si);
        for (const sz of [-1, 1]) ch.solid.box(cx + 6.05, y + 1, cz + sz * 2, 0.5, 3.6, 0.5, st.timber, si);
        ch.solid.box(cx + 6.7, y + 3.6, cz, 0.4, 0.7, 0.4, "#2a2a30", si);
        ch.glow.box(cx + 6.75, y + 3.75, cz, 0.28, 0.4, 0.28, "#ffffff", si);
        ch.solid.box(cx - 4.6, y + 1, cz - 4.6, 3, 14, 3, st.stone, si);
        ch.solid.box(cx - 4.6, y + 14.6, cz - 4.6, 3.7, 0.6, 3.7, mixHex(st.stone, "#fff", 0.15), si);
        ch.glow.box(cx - 4.6, y + 15.2, cz - 4.6, 1.6, 1.3, 1.6, "#ffffff", si);
        for (let k2 = 0; k2 < 6; k2++) {
          const a = si + k2 / 6 * 6.283, bx = cx + Math.cos(a) * 11, bz = cz + Math.sin(a) * 11;
          ch.solid.box(bx, y, bz, 3, 0.55, 0.8, st.timber, a + Math.PI / 2);
        }
        fillLine([[cx, cz], [cx + 0.1, cz]], 9, N + 2 + si);
      } else if (si === garefSq && S.style === "abyss") {
        ch.solid.cyl(cx, y, cz, 8.4, 0.7, 20, mixHex(st.stone, "#000", 0.25));
        ch.solid.cyl(cx, y + 0.7, cz, 5.4, 0.2, 20, "#07070c");
        for (let k2 = 0; k2 < 6; k2++) {
          const a = si + k2 / 6 * 6.283, rr = 6.4 + k2 * 0.25;
          ch.solid.box(cx + Math.cos(a) * rr, y + 0.7, cz + Math.sin(a) * rr, 2.4, 0.3 + k2 * 0.28, 1.6, ["#8a8a96", "#c8785a", "#c8a85a", "#7aa87a", "#6a98c8", "#a878c8"][k2], a + Math.PI / 2);
        }
        for (const sd of [-3.6, 3.6]) ch.solid.box(cx + sd, y + 0.7, cz, 0.6, 7, 0.6, st.timber, si);
        ch.solid.box(cx, y + 7.7, cz, 8.2, 0.5, 0.7, st.timber, si);
        ch.solid.cyl(cx, y + 7, cz, 0.6, 1.2, 8, "#2a2a30");
        ch.solid.box(cx, y + 3.2, cz, 0.12, 4, 0.12, "#1a1a1e");
        ch.glow.box(cx, y + 2.6, cz, 0.7, 0.7, 0.7, "#ffffff", si);
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + k2 * Math.PI / 2 + 0.4;
          ch.glow.box(cx + Math.cos(a) * 8.9, y + 0.7, cz + Math.sin(a) * 8.9, 0.35, 0.9, 0.35, "#ffffff", a);
        }
        fillLine([[cx - 8.4, cz], [cx + 8.4, cz]], 16.8, N + 2 + si);
      } else if (si === garefSq && S.style === "frost") {
        const tiers = 12, th = 5.2;
        ch.solid.cyl(cx, y, cz, 11.5, 1.4, 20, mixHex(st.stone, "#000", 0.12));
        for (let k2 = 0; k2 < tiers; k2++) {
          const r0 = 10 - k2 * 0.55, y0 = y + 1.4 + k2 * th;
          ch.solid.cyl(cx, y0, cz, r0, th, 20, k2 % 2 ? st.wall : st.plaster[0], r0 - 0.5);
          ch.solid.cyl(cx, y0 + th - 0.35, cz, r0 + 0.2, 0.35, 20, st.stone);
          const wn = opts.mobile ? 8 : 14;
          for (let w = 0; w < wn; w++) {
            const a = si + w / wn * 6.283 + k2 * 0.2;
            ch.glow.box(cx + Math.cos(a) * (r0 - 0.2), y0 + 1.5, cz + Math.sin(a) * (r0 - 0.2), 0.7, 1.5, 0.35, "#ffffff", a + Math.PI / 2);
          }
        }
        const ty = y + 1.4 + tiers * th;
        ch.roof.cyl(cx, ty, cz, 4.4, 3.6, 16, st.roof[0], 0.6);
        ch.solid.cyl(cx, ty + 3.4, cz, 0.18, 6.2, 6, "#c8c8d0");
        ch.glow.box(cx, ty + 9.4, cz, 0.9, 0.9, 0.9, "#ffffff", si);
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + k2 * Math.PI / 2;
          ch.solid.box(cx + Math.cos(a) * 11.8, y, cz + Math.sin(a) * 11.8, 1.8, 6, 1.8, st.stone, a);
        }
        fillLine([[cx - 11.5, cz], [cx + 11.5, cz]], 23, N + 2 + si);
      } else if (si === garefSq && S.style === "league" && seedName === "map-city-drogenmau") {
        const th = 22;
        ch.solid.cyl(cx, y, cz, 4.2, 1.2, 16, mixHex(st.stone, "#000", 0.12));
        for (let k2 = 0; k2 < 4; k2++) ch.solid.cyl(cx, y + 1.2 + k2 * (th / 4), cz, 3 - k2 * 0.3, th / 4, 14, k2 % 2 ? "#c83a3a" : "#f0ece4", 2.7 - k2 * 0.3);
        ch.solid.cyl(cx, y + 1.2 + th, cz, 2.8, 0.4, 14, st.timber);
        ch.glow.box(cx, y + 1.6 + th, cz, 2, 2.2, 2, "#ffffff", si);
        ch.roof.cyl(cx, y + 3.8 + th, cz, 2, 2, 10, "#4a6a7a", 0);
        ch.solid.cyl(cx, y + 5.8 + th, cz, 0.12, 2.4, 6, "#b08a3a");
        ch.solid.box(cx, y + 7.6 + th, cz, 1.4, 0.18, 0.14, "#b08a3a", si);
        for (const sd of [-0.65, 0, 0.65]) ch.solid.box(cx + sd * Math.cos(si), y + 7.6 + th, cz + sd * Math.sin(si), 0.12, 0.8, 0.12, "#b08a3a", si);
        ch.solid.cyl(cx + 6, y, cz + 2, 0.12, 7, 6, st.timber);
        ch.solid.box(cx + 6.9, y + 5.6, cz + 2, 1.8, 1.1, 0.06, "#e8c860", si);
        fillLine([[cx - 4.2, cz], [cx + 4.2, cz]], 8.4, N + 2 + si);
      } else if (si === garefSq && S.style === "league") {
        ch.solid.box(cx, y, cz, 3.6, 0.3, 2.2, st.stone, si);
        for (const sd of [-1.4, 1.4]) ch.solid.box(cx + sd * Math.cos(si), y + 0.3, cz + sd * Math.sin(si), 0.35, 4.2, 0.35, st.timber, si);
        ch.solid.box(cx, y + 4.5, cz, 3.4, 0.35, 0.45, st.timber, si);
        ch.solid.cyl(cx, y + 3, cz, 0.75, 1.4, 12, "#a8803a", 0.35);
        ch.solid.cyl(cx + 3, y, cz + 1.6, 0.1, 6, 6, st.timber);
        ch.solid.box(cx + 3.7, y + 4.9, cz + 1.6, 1.4, 0.9, 0.05, "#e8c860", si);
        fillLine([[cx - 1.8, cz], [cx + 1.8, cz]], 3.6, N + 2 + si);
      } else if (si === garefSq && S.style === "flint" && seedName === "map-city-avel") {
        const len = Math.max(14, Math.min(24, Math.sqrt(area) * 0.7));
        ch.solid.box(cx, y, cz, len + 2, 0.4, 5, mixHex(st.stone, "#000", 0.12), si);
        for (const sd of [-1, 1]) ch.solid.box(cx + sd * (len / 4 + 1.6), y + 0.4, cz - 1.2, len / 2 - 3.2, 4.4, 1.2, st.wall, si);
        for (const sd of [-1, 1]) ch.solid.box(cx + sd * 1.8, y + 0.4, cz - 1.2, 0.9, 6.2, 1.4, st.stone, si);
        ch.solid.box(cx, y + 6.2, cz - 1.2, 4.6, 1, 1.6, st.stone, si);
        ch.solid.box(cx, y + 7.2, cz - 1.2, 2.6, 0.6, 1, st.tower, si);
        const rk = rng(hashOf(seedName) + si + 31), keys = opts.mobile ? 40 : 110;
        for (let k2 = 0; k2 < keys; k2++) {
          const kx = cx + (rk() - 0.5) * (len - 1), ky = y + 1.2 + rk() * 3;
          if (Math.abs(kx - cx) < 2.6) continue;
          if (rk() < 0.35) ch.glow.box(kx, ky, cz - 0.55, 0.12, 0.34, 0.06, "#ffffff", si);
          else ch.solid.box(kx, ky, cz - 0.55, 0.12, 0.34, 0.06, "#c9a24a", si);
        }
        for (let k2 = 0; k2 < 6; k2++) {
          const hx = cx - len / 2 + 1.6 + k2 * (len - 3.2) / 5, hz = cz + 2.6;
          ch.solid.cyl(hx, y + 0.4, hz, 0.75, 0.9, 10, st.stone, 0.95);
          ch.glow.box(hx, y + 1.25, hz, 0.8, 0.15, 0.8, "#ffffff", si);
          if (!opts.mobile) for (let j = 0; j < 3; j++) ch.solid.cyl(hx + Math.sin(j + k2) * 0.25, y + 2 + j * 1.1, hz, 0.45 + j * 0.12, 0.7, 7, "#d8d4cc", 0.3 + j * 0.1);
        }
        ch.solid.box(cx, y + 0.4, cz + 4.4, 2.2, 1, 1.2, st.timber, si);
        ch.solid.box(cx, y + 1.4, cz + 4.4, 1.6, 0.25, 1, "#e8dcc0", si);
        fillLine([[cx - len / 2, cz], [cx + len / 2, cz]], 6, N + 2 + si);
      } else if (si === garefSq && S.style === "flint") {
        ch.solid.box(cx, y, cz, 4.4, 0.35, 4.4, st.stone, si);
        ch.solid.cyl(cx, y + 0.35, cz, 1, 1.1, 10, mixHex(st.stone, "#000", 0.15), 0.9);
        ch.glow.box(cx, y + 1.45, cz, 1, 0.18, 1, "#ffffff", si);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ch.solid.box(cx + dx * 1.9, y + 0.35, cz + dz * 1.9, 0.3, 3.4, 0.3, st.timber, si);
        ch.roof.cyl(cx, y + 3.75, cz, 3, 1.6, 4, st.roof[0], 0, false, si + Math.PI / 4);
        fillLine([[cx - 2.2, cz], [cx + 2.2, cz]], 4.4, N + 2 + si);
      } else if (si === garefSq && S.style === "timber" && seedName === "map-city-antsla") {
        const R2 = Math.max(8, Math.min(12, Math.sqrt(area) * 0.36)), segs = opts.mobile ? 18 : 28;
        ch.solid.cyl(cx, y, cz, R2 + 1.4, 0.25, 32, st.stone);
        ch.solid.cyl(cx, y + 0.25, cz, R2 - 3.2, 0.08, 32, "#d8c8a0");
        for (let t = 0; t < 4; t++) {
          const rr = R2 - 2.6 + t * 1, hh = 0.6 + t * 0.7;
          for (let k2 = 0; k2 < segs; k2++) {
            const a = si + k2 / segs * 6.283;
            if (k2 % Math.floor(segs / 3) === 0 && t < 3) continue;
            ch.solid.box(cx + Math.cos(a) * rr, y + 0.25, cz + Math.sin(a) * rr, 6.283 * rr / segs + 0.15, hh, 1, t % 2 ? st.timber : mixHex(st.timber, "#fff", 0.18), a + Math.PI / 2);
          }
        }
        for (let k2 = 0; k2 < segs; k2 += 2) {
          const a = si + k2 / segs * 6.283;
          ch.solid.box(cx + Math.cos(a) * (R2 + 0.9), y + 0.25, cz + Math.sin(a) * (R2 + 0.9), 0.3, 4.2, 0.3, st.timber, a);
        }
        const TENT = ["#f0ece0", "#d8883a", "#8a50b8"];
        for (let k2 = 0; k2 < 3; k2++) {
          const a = si + 0.5 + k2 / 3 * 6.283, tx = cx + Math.cos(a) * (R2 + 2.4), tz = cz + Math.sin(a) * (R2 + 2.4);
          ch.solid.cyl(tx, y, tz, 1.9, 1.5, 10, TENT[k2]);
          ch.roof.cyl(tx, y + 1.5, tz, 2.2, 2.4, 10, TENT[k2], 0);
          ch.solid.cyl(tx, y + 4.2, tz, 0.06, 1.2, 4, st.timber);
          ch.solid.box(tx, y + 4.9, tz, 0.05, 0.5, 0.8, TENT[k2], a);
        }
        ch.solid.cyl(cx, y + 0.3, cz, 0.55, 3.6, 8, "#3a2418", 0.4);
        ch.solid.cyl(cx, y + 3.4, cz, 3, 1.6, 12, "#b8202c", 2.2);
        ch.solid.cyl(cx, y + 5, cz, 2.2, 1.4, 10, "#c8303a", 0.9);
        ch.solid.cyl(cx, y + 6.4, cz, 0.9, 0.8, 8, "#d84048", 0.1);
        for (let k2 = 0; k2 < 6; k2++) {
          const a = si + k2 / 6 * 6.283;
          ch.solid.cyl(cx + Math.cos(a) * (R2 - 3.6), y + 0.25, cz + Math.sin(a) * (R2 - 3.6), 0.35, 0.9, 6, "#2a2a30");
          ch.glow.box(cx + Math.cos(a) * (R2 - 3.6), y + 1.15, cz + Math.sin(a) * (R2 - 3.6), 0.45, 0.35, 0.45, "#ffffff", a);
        }
        fillLine([[cx - R2, cz], [cx + R2, cz]], R2 * 2, N + 2 + si);
      } else if (si === garefSq && S.style === "timber") {
        ch.solid.cyl(cx, y, cz, 3.6, 0.5, 18, st.stone);
        ch.solid.cyl(cx, y + 0.5, cz, 2.9, 0.08, 18, "#5a6a3a");
        ch.solid.cyl(cx, y + 0.5, cz, 0.4, 2.8, 8, "#3a2418", 0.3);
        ch.solid.cyl(cx, y + 2.8, cz, 2.4, 1.3, 10, "#b8202c", 1.6);
        ch.solid.cyl(cx, y + 4.1, cz, 1.5, 1.1, 8, "#c8303a", 0.2);
        fillLine([[cx - 3.6, cz], [cx + 3.6, cz]], 7.2, N + 2 + si);
      } else if (si === garefSq && S.style === "pale") {
        ch.solid.cyl(cx, y, cz, 4.2, 1, 16, mixHex(st.stone, "#000", 0.1), 4.2);
        ch.solid.cyl(cx, y + 1, cz, 3.4, 15, 16, st.plaster[0], 3.1);
        for (const hy of [5, 10]) ch.solid.cyl(cx, y + 1 + hy, cz, 3.45, 0.3, 16, st.stone, 3.4);
        ch.roof.cyl(cx, y + 16, cz, 3.3, 2.6, 16, st.roof[0], 1.2, false);
        ch.solid.box(cx, y + 17.2, cz, 0.9, 1.6, 3.2, st.roof[0], si);
        ch.solid.cyl(cx + 0.3, y + 18.6, cz, 0.12, 2.4, 6, "#c8c8e8");
        ch.glow.box(cx + 0.3, y + 21.2, cz, 0.9, 0.9, 0.15, "#ffffff", si + Math.PI / 4);
        for (let k2 = 0; k2 < 6; k2++) {
          const a = si + k2 * 1.05;
          ch.glow.box(cx + Math.cos(a) * 3.15, y + 12.5, cz + Math.sin(a) * 3.15, 0.08, 0.9, 0.5, "#ffffff", a);
        }
        const bx = cx + 7 * Math.cos(si), bz = cz + 7 * Math.sin(si);
        for (const sd of [-1, 1]) ch.solid.box(bx + sd * 1.2 * Math.sin(si), y, bz - sd * 1.2 * Math.cos(si), 0.4, 4.4, 0.4, st.stone, si);
        ch.solid.box(bx, y + 4.4, bz, 0.6, 0.4, 3, st.stone, si);
        ch.solid.cyl(bx, y + 2.8, bz, 0.7, 1.4, 10, "#8a6a3a", 0.4);
        const ring = opts.mobile ? 6 : 12;
        for (let k2 = 0; k2 < ring; k2++) {
          const a = si + k2 / ring * 6.283 + 0.3, px = cx + Math.cos(a) * 10.5, pz = cz + Math.sin(a) * 10.5;
          ch.solid.box(px, y, pz, 0.9, 1.2, 0.25, mixHex(st.stone, "#fff", 0.2), a + Math.PI / 2);
        }
        fillLine([[cx, cz], [cx + 0.1, cz]], 12, N + 2 + si);
      } else if (si === garefSq && S.style === "marble") {
        const w = 22, d = 16, h = 8;
        ch.solid.box(cx, y, cz, w + 4, 0.5, d + 4, mixHex(st.stone, "#fff", 0.15), si);
        ch.solid.box(cx, y + 0.5, cz, w + 2, 0.5, d + 2, mixHex(st.stone, "#fff", 0.1), si);
        ch.solid.box(cx, y + 1, cz, w, h, d, st.plaster[0], si);
        ch.solid.box(cx, y + 1 + h, cz, w + 0.8, 0.8, d + 0.8, st.stone, si);
        const nx = Math.cos(si), nz = Math.sin(si);
        for (let k2 = -4; k2 <= 4; k2++) ch.solid.cyl(cx + nx * (d / 2 + 1.2) - nz * k2 * 2.4, y + 1, cz + nz * (d / 2 + 1.2) + nx * k2 * 2.4, 0.45, h, 10, "#f6f0e4");
        ch.solid.box(cx + nx * (d / 2 + 1.2), y + 1 + h, cz + nz * (d / 2 + 1.2), 2.2, 0.8, w + 0.6, st.stone, si + Math.PI / 2);
        ch.solid.cyl(cx, y + 1.8 + h, cz, 6, 3.2, 20, st.plaster[1]);
        for (let k2 = 0; k2 < 10; k2++) {
          const a = si + k2 / 10 * 6.283;
          ch.glow.box(cx + Math.cos(a) * 6.02, y + 2.8 + h, cz + Math.sin(a) * 6.02, 0.06, 1.5, 0.9, "#ffffff", a + Math.PI / 2);
        }
        ch.solid.cyl(cx, y + 5 + h, cz, 6.2, 5.8, 20, "#d8b050", 0.8);
        ch.glow.cyl(cx, y + 10.6 + h, cz, 0.9, 1.4, 8, "#ffffff", 0.9);
        ch.solid.cyl(cx, y + 12 + h, cz, 0.3, 1.2, 6, "#d8b050", 0.05);
        fillLine([[cx - nz * w / 2, cz + nx * w / 2], [cx + nz * w / 2, cz - nx * w / 2]], d + 4, N + 2 + si);
      } else if (si === garefSq && S.style === "rose") {
        ch.solid.box(cx, y, cz, 6, 4.6, 9, "#f4efe4", si);
        ch.roof.cyl(cx, y + 4.6, cz, 5.6, 1.6, 4, st.roof[0], 0, false, si + Math.PI / 4);
        const nx = Math.cos(si), nz = Math.sin(si);
        const bx = cx - nz * 4.8, bz = cz + nx * 4.8;
        for (const sd of [-1, 1]) ch.solid.box(bx + nx * sd * 1.2, y + 4.6, bz + nz * sd * 1.2, 0.5, 3.2, 0.5, "#f4efe4", si);
        ch.solid.box(bx, y + 7.8, bz, 3, 0.5, 0.8, "#f4efe4", si);
        ch.solid.cyl(bx, y + 6.4, bz, 0.5, 1, 8, "#8a6a3a", 0.3);
        ch.glow.box(cx + nx * 3.02, y + 1.2, cz + nz * 3.02, 0.06, 2.2, 1.4, "#ffffff", si);
        const pg = opts.mobile ? 3 : 5;
        for (let k2 = 0; k2 < pg; k2++) {
          const off = (k2 - (pg - 1) / 2) * 2.6, px = cx + nx * 7, pz = cz + nz * 7;
          for (const sd of [-1, 1]) ch.solid.box(px + nx * sd * 1.6 - nz * off, y, pz + nz * sd * 1.6 + nx * off, 0.25, 2.8, 0.25, st.timber, si);
          ch.solid.box(px - nz * off, y + 2.8, pz + nx * off, 3.6, 0.35, 2.4, "#5a8a3a", si);
          ch.solid.box(px - nz * off + nx * 1.4, y + 2.3, pz + nx * off + nz * 1.4, 0.4, 0.6, 0.4, "#6a2a5a", si);
        }
        for (const sd of [-1, 1]) {
          const kx = cx - nz * sd * 6.5 + nx * 3, kz2 = cz + nx * sd * 6.5 + nz * 3;
          ch.solid.box(kx, y, kz2, 1.2, 1.2, 1.2, mixHex(st.stone, "#000", 0.1), si);
          ch.solid.cyl(kx, y + 1.2, kz2, 0.15, 2.2, 6, sd < 0 ? "#c8503a" : "#c9a45c");
          ch.solid.cyl(kx, y + 3.8, kz2, 0.6, 0.25, 10, sd < 0 ? "#c8503a" : "#c9a45c", 0.6);
        }
        fillLine([[cx, cz], [cx + nx * 7, cz + nz * 7]], 10, N + 2 + si);
      } else if (si === garefSq && S.style === "iron") {
        ch.solid.box(cx, y, cz, 9, 0.6, 9, mixHex(st.stone, "#000", 0.2), si);
        ch.solid.box(cx, y + 0.6, cz, 6.5, 0.6, 6.5, mixHex(st.stone, "#000", 0.1), si);
        ch.solid.box(cx, y + 1.2, cz, 3.2, 1.2, 2.6, st.stone, si);
        ch.solid.box(cx - 1.2 * Math.sin(si), y + 2.4, cz + 1.2 * Math.cos(si), 3.2, 4.2, 0.7, st.stone, si);
        for (const sd of [-1, 1]) ch.solid.box(cx + sd * 1.5 * Math.cos(si), y + 2.4, cz + sd * 1.5 * Math.sin(si), 0.5, 1.4, 2.6, st.stone, si);
        ch.solid.box(cx, y + 2.4, cz, 1.2, 0.5, 0.9, "#6a3a24", si);
        const pot = [cx + 6 * Math.cos(si + 1.2), cz + 6 * Math.sin(si + 1.2)];
        ch.solid.cyl(pot[0], y + 0.4, pot[1], 1.5, 1.3, 10, "#2a2420", 1.2);
        ch.glow.cyl(pot[0], y, pot[1], 0.9, 0.4, 6, "#ffffff", 0.2);
        for (let k2 = 0; k2 < 3; k2++) {
          const a = si + k2 * 2.09;
          ch.solid.box(pot[0] + Math.cos(a) * 1.4, y, pot[1] + Math.sin(a) * 1.4, 0.15, 2.8, 0.15, "#2a2018", a);
        }
        const ring = opts.mobile ? 6 : 12;
        for (let k2 = 0; k2 < ring; k2++) {
          const a = si + k2 / ring * 6.283, px = cx + Math.cos(a) * 10, pz = cz + Math.sin(a) * 10;
          ch.solid.cyl(px, y, pz, 0.14, 3.2, 5, "#3a2a1e", 0.08);
          ch.solid.box(px, y + 3.2, pz, 0.5, 0.45, 0.5, "#d8ccb0", a);
          if (k2 % 3 === 0) ch.solid.box(px + 0.3, y + 1.6, pz, 0.05, 1.2, 0.9, "#7a5a3a", a);
        }
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + 0.6 + k2 * 0.4;
          ch.solid.box(cx - Math.cos(a) * 7, y, cz - Math.sin(a) * 7, 2.2, 0.8 + k2 % 2 * 1.4, 0.7, mixHex(st.stone, "#000", 0.35), a);
        }
        fillLine([[cx, cz], [cx + 0.1, cz]], 12, N + 2 + si);
      } else if (si === garefSq && S.style === "terem") {
        const lv = 5;
        for (let k2 = 0; k2 < lv; k2++) {
          const w = 11 - k2 * 1.7, h = 3.4, by = y + k2 * h;
          ch.solid.box(cx, by, cz, w, h - 0.3, w, k2 % 2 ? st.plaster[1] : st.plaster[0], si);
          ch.solid.box(cx, by + h - 0.4, cz, w + 1.6, 0.25, w + 1.6, st.timber, si);
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ch.solid.box(cx + dx * (w / 2 + 0.6), by, cz + dz * (w / 2 + 0.6), 0.22, h - 0.4, 0.22, st.timber, si);
          ch.solid.box(cx, by + h - 1.2, cz, w + 0.06, 0.35, w + 0.06, "#c8302a", si);
          if (k2 === lv - 1 || !opts.mobile) ch.glow.box(cx + w / 2 + 0.03, by + 1.2, cz, 0.06, 1, 1.4, "#ffffff", si);
        }
        const topY = y + lv * 3.4;
        ch.roof.cyl(cx, topY, cz, 2.6, 5.2, 4, st.roof[1], 0, false, si + Math.PI / 4);
        ch.solid.cyl(cx, topY + 5, cz, 0.5, 0.9, 8, "#d8a040", 0.1);
        fillLine([[cx, cz], [cx + 0.1, cz]], 10, N + 2 + si);
      } else if (si === garefSq && S.style === "violet") {
        ch.solid.cyl(cx, y, cz, 6.2, 0.6, 12, mixHex(st.stone, "#fff", 0.2), 6.2, true, si);
        ch.solid.cyl(cx, y + 0.6, cz, 5, 0.6, 12, mixHex(st.stone, "#fff", 0.1), 5, true, si);
        const tiers = 9;
        for (let k2 = 0; k2 < tiers; k2++) {
          const r0 = 2.6 * (1 - k2 / (tiers + 1)), h = 2.6;
          ch.solid.cyl(cx, y + 1.2 + k2 * h, cz, r0, h, 4, "#1a1420", r0 * 0.82, true, si + k2 * 0.35);
        }
        const topY = y + 1.2 + tiers * 2.6;
        ch.solid.cyl(cx, topY, cz, 0.5, 3.4, 6, "#1a1420", 0.05);
        ch.glow.cyl(cx, topY + 0.6, cz, 0.9, 1.4, 8, "#ffffff", 0.2);
        ch.solid.cyl(cx + 3.6 * Math.cos(si), y + 1.2, cz + 3.6 * Math.sin(si), 1.1, 0.9, 10, "#120e18", 1.4);
        ch.glow.cyl(cx + 3.6 * Math.cos(si), y + 2.05, cz + 3.6 * Math.sin(si), 1.25, 0.06, 10, "#ffffff", 1.25);
        const ring = opts.mobile ? 4 : 8;
        for (let k2 = 0; k2 < ring; k2++) {
          const a = si + k2 / ring * 6.283, tx = cx + Math.cos(a) * 9.5, tz = cz + Math.sin(a) * 9.5;
          ch.solid.cyl(tx, y, tz, 0.25, 2.4, 5, "#4a3a30");
          ch.solid.cyl(tx, y + 2.2, tz, 1.5, 1.6, 7, k2 % 2 ? "#f0e4ee" : "#e0b8d8", 0.6);
        }
        fillLine([[cx, cz], [cx + 0.1, cz]], 12, N + 2 + si);
      } else if (si === garefSq && S.style === "slate") {
        const th = 27;
        ch.solid.cyl(cx, y, cz, 5.6, 1.4, 8, mixHex(st.stone, "#000", 0.15), 5.6, true, si);
        ch.solid.cyl(cx, y + 1.2, cz, 3.8, th - 1.2, 8, st.stone, 3, true, si);
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + k2 * Math.PI / 2 + Math.PI / 8, ox = Math.cos(a), oz = Math.sin(a);
          ch.solid.box(cx + ox * 3.2, y + 1.2, cz + oz * 3.2, 1.1, th * 0.55, 1.1, mixHex(st.stone, "#000", 0.08), a);
          ch.solid.box(cx + ox * 3, y + 1.2 + th * 0.55, cz + oz * 3, 0.8, 2.2, 0.8, mixHex(st.stone, "#000", 0.08), a);
          ch.glow.box(cx + ox * 2.62, y + th * 0.62, cz + oz * 2.62, 0.08, 2.4, 0.7, "#ffffff", a);
        }
        for (const hy of [8, 15, 21]) ch.solid.cyl(cx, y + hy, cz, 2.95, 0.35, 8, mixHex(st.stone, "#fff", 0.12), 2.95, true, si);
        ch.solid.cyl(cx, y + th, cz, 3.4, 0.5, 8, mixHex(st.stone, "#fff", 0.1), 3.4, true, si);
        ch.solid.cyl(cx, y + th + 0.5, cz, 2, 1.8, 12, "#8a5a24", 4);
        ch.glow.cyl(cx, y + th + 1.8, cz, 3.2, 2.6, 10, "#ffffff", 0.6);
        ch.glow.cyl(cx, y + th + 4.2, cz, 1.4, 2.8, 8, "#ffffff", 0);
        const ring = opts.mobile ? 2 : 4;
        for (let k2 = 0; k2 < ring; k2++) {
          const a = si + k2 / ring * 6.283 + 0.4, bx = cx + Math.cos(a) * 9, bz = cz + Math.sin(a) * 9;
          ch.solid.cyl(bx, y, bz, 0.22, 3.2, 6, "#2a2420");
          ch.solid.cyl(bx, y + 3.2, bz, 0.35, 0.4, 8, "#8a5a24", 0.8);
          ch.glow.cyl(bx, y + 3.6, bz, 0.5, 0.6, 6, "#ffffff", 0);
        }
        for (let k2 = 0; k2 < 8; k2++) {
          const a = si + k2 / 8 * 6.283, px = cx + Math.cos(a) * 6.2, pz = cz + Math.sin(a) * 6.2;
          ch.solid.box(px, y, pz, 1.6, 0.35, 0.9, mixHex(st.stone, "#fff", 0.2), a + Math.PI / 2);
        }
        fillLine([[cx, cz], [cx + 0.1, cz]], 12, N + 2 + si);
      } else if (si === garefSq && S.style === "oak") {
        const cols = ["#c03538", "#2a4a7a", "#5a3a2a", "#2f5a3a", "#4a4a52", "#1f5f6e"];
        const len = 16, dep = 8, wallH = 5.2;
        const ca = Math.cos(si), sa = Math.sin(si);
        const at = (lx, lz) => [cx + lx * ca - lz * sa, cz + lx * sa + lz * ca];
        ch.solid.box(cx, y, cz, len + 1, 0.9, dep + 1, mixHex(st.stone, "#000", 0.1), si);
        ch.solid.box(cx, y + 0.9, cz, len, wallH, dep, st.stone, si);
        for (const k2 of [-5, 0, 5]) {
          const [rx, rz] = at(k2, 0);
          ch.roof.cyl(rx, y + 0.9 + wallH, rz, dep * 0.6, 3.6, 4, st.roof[0], 0, false, si + Math.PI / 4);
        }
        for (const s of [-1, 1]) for (let k2 = 0; k2 < 4; k2++) {
          const [gx, gz] = at(s * (len / 2 + 0.15), 0);
          const w = dep - k2 * 2;
          ch.solid.box(gx, y + 0.9 + wallH + k2 * 1, gz, 0.5, 1, w, mixHex(st.stone, "#fff", 0.08), si);
        }
        for (let k2 = -2; k2 <= 2; k2++) {
          const [wx, wz] = at(k2 * 3, dep / 2 + 0.05);
          if (!opts.mobile || k2 === 0) ch.glow.box(wx, y + 3.2, wz, 0.9, 1.5, 0.08, "#ffffff", si);
        }
        {
          const [dx, dz] = at(0, dep / 2 + 1.2);
          ch.solid.box(dx, y, dz, 4, 0.5, 2.2, mixHex(st.stone, "#000", 0.15), si);
          const [gx, gz] = at(0, dep / 2 + 0.06);
          ch.glow.box(gx, y + 0.9, gz, 2.2, 3, 0.1, "#ffffff", si);
        }
        for (let k2 = 0; k2 < 6; k2++) {
          const [fx, fz] = at(-7.5 + k2 * 3, dep / 2 + 4.2);
          const hh = 9.5 - k2 * 1.1;
          ch.solid.cyl(fx, y, fz, 0.16, hh, 6, st.timber);
          ch.solid.cyl(fx, y + hh, fz, 0.3, 0.3, 6, "#c9a24a");
          const [bx, bz] = at(-7.5 + k2 * 3 + 0.75, dep / 2 + 4.2);
          ch.solid.box(bx, y + hh - 1.9, bz, 1.4, 1.6, 0.08, cols[k2], si);
        }
        fillLine([[cx - len / 2, cz + dep / 2 + 6], [cx + len / 2, cz + dep / 2 + 6]], 5, N + 2 + si);
      } else if (si === garefSq) {
        const tw = 4.6, th = 20;
        ch.solid.box(cx, y, cz, 6.2, 1.1, 6.2, mixHex(st.stone, "#000", 0.12), si);
        ch.solid.box(cx, y + 1.1, cz, tw, th - 1.1, tw, st.stone, si);
        for (const hy of [4.6, 9.2, 14.2]) ch.solid.box(cx, y + hy, cz, tw + 0.35, 0.3, tw + 0.35, mixHex(st.stone, "#fff", 0.15), si);
        for (let k2 = 0; k2 < 4; k2++) {
          const a = si + k2 * Math.PI / 2, ox = Math.cos(a) * (tw / 2 + 0.03), oz = Math.sin(a) * (tw / 2 + 0.03);
          for (const hy of [3, 7.4, 11.8, 16.4]) ch.glow.box(cx + ox, y + hy, cz + oz, 0.7, 1.3, 0.06, "#ffffff", a + Math.PI / 2);
        }
        ch.solid.box(cx, y + th, cz, tw + 1.8, 0.35, tw + 1.8, st.timber, si);
        for (let k2 = 0; k2 < 4; k2++) for (let j = -2; j <= 2; j++) {
          const a = si + k2 * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a), off = (tw + 1.6) / 2;
          ch.solid.box(cx + nx * off - nz * j * 1.2, y + th + 0.35, cz + nz * off + nx * j * 1.2, 0.14, 1, 0.14, st.timber);
        }
        ch.glow.box(cx, y + th + 0.4, cz, 2.5, 2.9, 2.5, "#ffffff", si);
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ch.solid.box(cx + dx * 1.32 * Math.cos(si) - dz * 1.32 * Math.sin(si), y + th + 0.35, cz + dx * 1.32 * Math.sin(si) + dz * 1.32 * Math.cos(si), 0.22, 3, 0.22, "#2a2a30");
        ch.solid.box(cx, y + th + 3.3, cz, 3.3, 0.3, 3.3, "#2a2a30", si);
        ch.roof.cyl(cx, y + th + 3.6, cz, 2.6, 6.2, 4, st.tower, 0, false, si + Math.PI / 4);
        ch.solid.cyl(cx, y + th + 9.7, cz, 0.12, 1.4, 6, "#c9a24a");
        ch.solid.cyl(cx, y + th + 11.1, cz, 0.34, 0.5, 8, "#c9a24a", 0.1);
        fillLine([[cx, cz], [cx + 0.1, cz]], 8.4, N + 2 + si);
      } else if (si % 2 === 0) {
        ch.solid.cyl(cx, y, cz, 3.4, 0.8, 16, st.stone);
        ch.solid.cyl(cx, y + 0.8, cz, 3, 0.02, 16, "#3f7f96");
        ch.solid.cyl(cx, y, cz, 0.7, 2.8, 8, st.stone);
        ch.solid.cyl(cx, y + 2.8, cz, 1.5, 0.3, 10, st.stone, 1.2);
      } else {
        ch.solid.box(cx, y, cz, 3, 2.6, 3, st.stone);
        ch.solid.box(cx, y + 2.6, cz, 1, 2.4, 0.7, "#6d7a70");
        ch.solid.cyl(cx, y + 5, cz, 0.42, 0.75, 8, "#6d7a70", 0.3);
      }
      fillLine([[cx, cz], [cx + 0.1, cz]], 8.4, N + 2 + si);
    } else if (S.style === "fjord" || orcCamp) {
      ch.solid.box(cx, y, cz, 2.2, 0.9, 2.2, mixHex(st.plaster[0], "#000", 0.15));
      fillLine([[cx, cz], [cx + 0.1, cz]], 3.4, N + 2 + si);
      for (const s of [-1, 1]) ch.solid.box(cx + s * 1, y + 0.8, cz, 0.18, 2.1, 0.18, st.timber);
      ch.solid.box(cx, y + 2.85, cz, 2.4, 0.18, 0.18, st.timber);
    } else {
      ch.solid.cyl(cx, y, cz, 1.3, 0.9, 10, st.stone);
      fillLine([[cx, cz], [cx + 0.1, cz]], 3.4, N + 2 + si);
      ch.solid.cyl(cx, y + 0.9, cz, 0.95, 0.02, 10, "#26404d");
      for (const s of [-1, 1]) ch.solid.box(cx + s * 1.1, y + 0.8, cz, 0.15, 2.1, 0.15, st.timber);
      ch.solid.cyl(cx, y + 2.9, cz, 1.8, 1, 4, mixHex(st.roof[0], "#000", 0.1), 0, false, Math.PI / 4);
    }
    const stalls = opts.battle ? 0 : Math.min(opts.mobile ? 9 : 14, Math.floor(Math.sqrt(area) / 3.2));
    if (area > 500 && detail >= 1) {
      for (let i = 0; i < 4; i++) {
        const a = si + i * Math.PI * 0.5 + 0.35, bx = cx + Math.cos(a) * 5.8, bz = cz + Math.sin(a) * 5.8;
        if (pointIn([bx, bz], r) && gridAt(bx, bz) === 0) {
          const ux = -Math.sin(a), uz = Math.cos(a);
          ch.solid.box(bx, y + 0.42, bz, 2.2, 0.07, 0.42, mixHex(st.timber, "#b98a58", 0.5), a + Math.PI / 2);
          for (const e of [-0.85, 0.85]) ch.solid.box(bx + ux * e, y, bz + uz * e, 0.12, 0.42, 0.36, st.timber, a + Math.PI / 2);
          for (const e of [-0.8, 0, 0.8]) blockProp(bx + ux * e, bz + uz * e, 1.1);
        }
      }
    }
    const start = stalls3d.length;
    for (const [sx, sz, dx, dz] of stallRows(r, areaOf(r))) {
      if (stalls3d.length - start >= stalls) break;
      if (!pointIn([sx, sz], r) || !pointIn([sx - dx * 2.35, sz - dz * 2.35], r)) continue;
      const ground2 = heightAt(sx, sz);
      if (ground2 < 0.2 || stalls3d.some((s) => (s.x - sx) ** 2 + (s.z - sz) ** 2 < 11)) continue;
      const clear = [-1.32, 0, 1.32].every((u) => [-0.65, 0.65, 1.27].every((v2) => {
        const x = sx - dz * u + dx * v2, z = sz + dx * u + dz * v2;
        return gridAt(x, z) === 0 && Math.abs(heightAt(x, z) - ground2) < 0.36;
      }));
      if (!clear || gridAt(sx - dx * 2.35, sz - dz * 2.35) !== 0) continue;
      const facing = Math.atan2(-dx, -dz);
      stalls3d.push({ x: sx, z: sz, a: facing, y: ground2, color: AWN[vendors.length % AWN.length], stock: stock[vendors.length % stock.length] });
      for (let u = -1.3; u <= 1.31; u += 0.26) for (const v2 of [-0.42, 0, 0.42])
        blockProp(sx - dz * u + dx * v2, sz + dx * u + dz * v2, 0.2);
      vendors.push({ x: sx + dx * 1.15, z: sz + dz * 1.15, a: facing });
    }
  });
  const lush = !deep && !kranz && !abandoned && !orcCamp && !ugluk;
  const footTufts = lush ? plots(blds.flatMap((b, i) => removed[i] || monAt.has(i) || b.r.length < 4 ? [] : [{ r: b.r, door: doorEdges.get(i) ?? -1 }]), {
    heightAt,
    road: roadAt,
    free: (x, z) => gridAt(x, z) === 0 && roadAt(x, z) < 0.05 && heightAt(x, z) > 0.6 && !squares.some((r) => pointIn([x, z], r)),
    block: blockProp,
    solid: (x, z) => chunkAt(x, z).solid,
    mix: mixHex,
    dirt: mixHex(st.dirt, st.grass, 0.5),
    stone: st.pave,
    seed: hashOf(seedName),
    plain: !!opts.mobile
  }) : [];
  const groundEnv = { scene, disposable, heightAt, seed: hashOf(seedName), mobile: !!opts.mobile };
  if (lush && S.style !== "gloom" && S.style !== "night") crops(fields, groundEnv, (x, z) => gridAt(x, z) === 0 && roadAt(x, z) < 0.05 && heightAt(x, z) > 0.6);
  const treeSpots = [];
  const cap = opts.mobile ? 600 : 2800;
  const forest = env ? 0 : Math.min(1, forestCover * 2.6), orchard = Math.min(1, forestCover * 2.6);
  const paved = sampler(canvasMask((c) => {
    dists.forEach((r) => {
      trace(c, r);
      c.fill();
    });
    packed.forEach((r) => {
      trace(c, r);
      c.fill();
    });
    fields.forEach((r) => {
      trace(c, r);
      c.fill();
    });
    squares.forEach((r) => {
      trace(c, r);
      c.fill();
    });
    roads.forEach((q) => {
      trace(c, q.r, false);
      c.lineWidth = q.w + 4;
      c.stroke();
    });
    rivers.forEach((q) => {
      trace(c, q.r, false);
      c.lineWidth = q.w + 6;
      c.stroke();
    });
  }, 1, 0));
  for (const q of quayside.trees) {
    treeSpots.push({ x: q.x, z: q.z, y: q.y, h: 5.2 + Math.abs(q.x * 7.3 + q.z) % 1.8, t: 0 });
    blockProp(q.x, q.z, 0.5);
  }
  const byRoad = (x, z) => country.paths.some((q) => polyDist2([x, z], q.r, false) < 4) || country.sites.some((q) => Math.hypot(x - q.x, z - q.z) < 7);
  const coniferP = S.rocky ? 0.72 : st.conifer;
  if (!deep && !kranz && (orchard > 0.04 || ofir || S.style === "desert")) for (let i = 0; i < fields.length && treeSpots.length < cap * 0.18; i += 4) {
    const field = fields[i];
    if (field.length < 3) continue;
    const [x, z] = centerOf(field), a = Math.atan2(field[1][1] - field[0][1], field[1][0] - field[0][0]);
    for (let u = -16; u <= 16; u += 8) for (let v2 = -8; v2 <= 8; v2 += 8) {
      const px = x + u * Math.cos(a) - v2 * Math.sin(a), pz = z + u * Math.sin(a) + v2 * Math.cos(a);
      if (!pointIn([px, pz], field) || gridAt(px, pz) !== 0 || byRoad(px, pz) || roadAt(px, pz) > 0.1) continue;
      const y = heightAt(px, pz);
      if (y > 0.4) treeSpots.push({ x: px, z: pz, y, h: 4.5 + n1(px, pz) * 2, t: 0 });
    }
  }
  const treeR = R;
  for (let i = 0; i < cap * 8 && treeSpots.length < cap; i++) {
    const R2 = S.pattern ? rng(hashOf(seedName) + i * 7919 >>> 0) : treeR;
    const far = R2() < 0.7;
    const x = far ? center[0] + (R2() - 0.5) * Math.min(EW, radius * 7) : R2() * W;
    const z = far ? center[1] + (R2() - 0.5) * Math.min(EH, radius * 7) : R2() * H;
    if (x < x0 || z < z0 || x > x0 + EW || z > z0 + EH) continue;
    const y = heightAt(x, z);
    if (kranz && kz ? y > 42 || gridAt(x, z) !== 0 || y > -55 && R2() > 0.28 : kranz ? Math.hypot(x - center[0], z - center[1]) < RP + 8 || y > -DROP * 0.5 || y < -DROP * 1.1 : y < 0.5 || y > (mountain ? 79 : 34) || gridAt(x, z) !== 0) continue;
    const inPlan = x >= 0 && z >= 0 && x <= W && z <= H;
    if (inPlan && paved(x, z) > 0.25) continue;
    const d = Math.hypot(x - center[0], z - center[1]) / radius;
    const clump = n1(x * 9e-3 + 7, z * 9e-3 + 3);
    if (!kranz && (clump < 0.43 || byRoad(x, z))) continue;
    if (R2() > forest * (0.25 + clump * 1.6) * Math.min(1.4, 0.35 + d * 0.5)) continue;
    const fringe = smooth2(0.43, 0.69, clump);
    treeSpots.push({ x, z, y, h: 3 + R2() * 5 + 6 * fringe, t: R2() < coniferP * (0.55 + 0.55 * fringe) ? 1 : 0 });
    if (!mtnOn || fringe < 0.24 || d < 0.85 || forest < 0.14) continue;
    for (let j = 0; j < 9 && treeSpots.length < cap; j++) {
      const a = j * 2.4 + clump * 7, offset = 6 + 1.65 * j;
      const u = x + Math.sin(a) * offset, v2 = z + Math.cos(a) * offset;
      if (u < x0 || v2 < z0 || u > W + margin || v2 > H + margin || gridAt(u, v2) !== 0 || byRoad(u, v2)) continue;
      if (u >= 0 && u <= W && v2 >= 0 && v2 <= H && paved(u, v2) > 0.15) continue;
      const g2 = heightAt(u, v2);
      if (g2 > 0.55 && g2 < 34) treeSpots.push({ x: u, z: v2, y: g2, h: 6 + R2() * 8 - j * 0.36, t: R2() < coniferP ? 1 : 0 });
    }
  }
  if (mtnOn && forest > 0.02) {
    let sd = (hashOf(seedName) ^ 5369127) >>> 0;
    const R2 = () => (sd = Math.imul(sd, 1664525) + 1013904223 >>> 0) / 4294967296;
    const reach = SKIRT * 0.75, capS = Math.round(cap * 0.7);
    for (let i = 0, n = 0; i < capS * 10 && n < capS; i++) {
      const x = x0 - reach + R2() * (EW + reach * 2), z = z0 - reach + R2() * (EH + reach * 2);
      const dOut = Math.max(x0 - x, x - x0 - EW, z0 - z, z - z0 - EH);
      if (dOut <= 0) continue;
      const clump = n1(x * 9e-3 + 7, z * 9e-3 + 3);
      if (R2() > forest * (0.3 + clump * 1.7) * (1 - smooth2(reach * 0.15, reach, dOut))) continue;
      const y = rawHeight(x, z);
      if (y < 0.6 || y > 14 + mtnW(x, z) * mAmp * 0.45) continue;
      treeSpots.push({ x, z, y: y - 0.5, h: 7 + R2() * 8, t: R2() < Math.max(coniferP, mtnW(x, z) * 0.8) ? 1 : 0 });
      n++;
    }
  }
  if (env) {
    const seed = hashOf(seedName) ^ 3108395, reach = SKIRT * 0.8, need = [];
    const rock = (x, z) => 1 - 0.75 * smooth2(0.35, 0.95, peakAt(x, z));
    const dens = (x, z) => {
      const f = woodAt(x, z), clump = n1(x * 0.012 + 7, z * 0.012 + 3);
      return (f > 0.75 ? f : Math.max(0.018, f * smooth2(0.62 - f * 0.62, 0.8 - f * 0.55, clump) * 1.15)) * rock(x, z);
    };
    const fade2 = (x, z) => {
      const d = Math.max(0, -x, x - W, -z, z - H) / (margin + reach);
      return Math.max(0.3, 1 - 1.1 * d);
    };
    const sow = (ax, az, bx, bz, most, out) => {
      let sum = 0;
      for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
        const x = ax + (i + 0.5) / 40 * (bx - ax), z = az + (j + 0.5) / 40 * (bz - az);
        if (out ? x < 0 || z < 0 || x > W || z > H : paved(x, z) < 0.25 && townAt(x, z) < 0.5) {
          if (waterAt(x, z) < 0.3) sum += dens(x, z) * (out ? fade2(x, z) : 1);
        }
      }
      const step2 = Math.max(5.6, Math.sqrt(sum / 1600 * (bx - ax) * (bz - az) / most)), tall = Math.min(1.25, Math.max(1, step2 / 9));
      for (let j = 0, v0 = az; v0 < bz; v0 += step2, j++) for (let i = 0, u0 = ax; u0 < bx; u0 += step2, i++) {
        const R2 = rng(Math.imul((Math.imul(i + 911, 374761393) ^ Math.imul(j + 577, 668265263) ^ seed ^ (out ? 77 : 0)) >>> 0, 2246822519) >>> 0);
        R2();
        R2();
        const x = u0 + (R2() * 1.5 - 0.25) * step2, z = v0 + (R2() * 1.5 - 0.25) * step2, inPlan = x >= 0 && z >= 0 && x <= W && z <= H;
        if (inPlan === out || R2() > dens(x, z) * (out ? fade2(x, z) : 1)) continue;
        if (inPlan && (gridAt(x, z) !== 0 || paved(x, z) > 0.2 || roadAt(x, z) > 0.04)) continue;
        if (byRoad(x, z) || out && passAt(x, z) > 0.9) continue;
        const y = x > x0 && z > z0 && x < x0 + EW && z < z0 + EH ? heightAt(x, z) : rawHeight(x, z) - 0.5;
        if (y < 0.55 || y > 26 + mAmp * 0.5) continue;
        const deepWood = woodAt(x, z);
        need.push({ x, z, y, h: (5.5 + R2() * 5 + deepWood * 3) * tall, t: R2() < Math.max(S.snow ? 0.92 : coniferP, S.rocky ? 0.3 + 0.6 * peakAt(x, z) : 0) ? 1 : 0, d: Math.hypot(x - center[0], z - center[1]), wide: step2 > 8.5 ? step2 * 1.2 : 0 });
      }
    };
    sow(0, 0, W, H, opts.mobile ? 900 : 4200, false);
    sow(x0 - reach, z0 - reach, x0 + EW + reach, z0 + EH + reach, opts.mobile ? 1500 : 8500, true);
    need.sort((a, b) => a.d - b.d);
    need.forEach(({ d: _, wide, ...q }, i) => {
      if (i < cap * 0.75) treeSpots.push(q);
      if (wide ? woodAt(q.x, q.z) > 0.3 || i >= cap * 0.75 : i >= cap * 0.75) treeSpots.push({ ...q, far: 1, wide: wide && woodAt(q.x, q.z) > 0.3 ? wide : 0 });
    });
  }
  greens.forEach((r) => {
    const [cx, cz] = centerOf(r);
    const n = Math.min(14, Math.floor(Math.abs(areaOf(r)) / 90));
    for (let i = 0; i < n; i++) {
      const x = cx + (R() - 0.5) * Math.sqrt(Math.abs(areaOf(r))), z = cz + (R() - 0.5) * Math.sqrt(Math.abs(areaOf(r)));
      if (pointIn([x, z], r) && gridAt(x, z) === 0) treeSpots.push({ x, z, y: heightAt(x, z), h: 3.5 + R() * 3, t: 0 });
    }
  });
  if (ofir || S.style === "desert") for (const q of rivers) {
    for (let i = 1; i < q.r.length && treeSpots.length < cap; i += 2) {
      const [x, z] = q.r[i], [u, v2] = q.r[i - 1];
      const a = Math.atan2(z - v2, x - u);
      const off = (i % 4 === 1 ? 1 : -1) * (q.w / 2 + 5);
      const px = x - Math.sin(a) * off, pz = z + Math.cos(a) * off;
      if (px < 0 || pz < 0 || px > W || pz > H || gridAt(px, pz) !== 0 || paved(px, pz) > 0.12) continue;
      const y = heightAt(px, pz);
      if (y > 0.5) treeSpots.push({ x: px, z: pz, y, h: 6 + 3 * n1(px, pz), t: 0 });
    }
  }
  if (opts.battle) {
    const { path, clear } = opts.battle;
    for (let i = treeSpots.length - 1; i >= 0; i--) if (path.some(([x, z]) => Math.hypot(treeSpots[i].x - x, treeSpots[i].z - z) < clear)) treeSpots.splice(i, 1);
  }
  const instanced = [];
  const addTrees = (t) => {
    const list = treeSpots.filter((q) => q.t === t && !q.far);
    if (!list.length) return;
    const b = new Bucket();
    if (t === 0 && (ofir || S.style === "desert")) {
      const bend = (y) => 0.05 * y * y, rings = opts.mobile ? 5 : 10;
      for (let i = 0; i < rings; i++) {
        const y = 0.83 * i / rings, r = 0.034 - 0.012 * (i / rings) + (i ? 0 : 0.012);
        b.cyl(bend(y), y, 0, r * 0.86, 0.83 / rings, 7, i % 2 ? "#8d7253" : "#7c6246", r * 1.14, false);
      }
      const leaf = (a, len, rise, drop, col2, tip) => {
        const dx = Math.cos(a), dz = Math.sin(a), n = opts.mobile ? 5 : 9, bx = bend(0.83);
        const P = (k2) => [bx + dx * len * k2 * (1 - 0.18 * k2), 0.83 + rise * Math.sin(k2 * 1.9) - drop * k2 * k2, dz * len * k2 * (1 - 0.18 * k2)];
        for (let i = 0; i < n; i++) {
          const k0 = i / n, k1 = (i + 1) / n, A = P(k0), B = P(k1), w = 6e-3 * (1 - k0) + 15e-4;
          b.quad([A[0] - dz * w, A[1], A[2] + dx * w], [A[0] + dz * w, A[1], A[2] - dx * w], [B[0] + dz * w * 0.8, B[1], B[2] - dx * w * 0.8], [B[0] - dz * w * 0.8, B[1], B[2] + dx * w * 0.8], "#a8a160");
          if (!i) continue;
          const s = 0.135 * Math.sin(Math.min(1, k0 * 1.5 + 0.18) * 1.571) * (1 - 0.62 * k0 * k0), m2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
          for (const q of [-1, 1]) for (const [o, t2] of [[A, m2], [m2, B]]) b.tri(o, t2, [t2[0] + dx * s * 0.62 - dz * q * s, t2[1] - s * 0.42, t2[2] + dz * s * 0.62 + dx * q * s], k0 > 0.55 ? tip : col2);
        }
      };
      const crown2 = opts.mobile ? 9 : 17;
      for (let i = 0; i < crown2; i++) {
        const u = i / crown2, a = i * 2.39996;
        leaf(a, 0.4 + 0.06 * Math.sin(i * 3.1), 0.27 * (1 - u) + 0.05, 0.12 + 0.3 * u, i % 3 ? "#6c8a3c" : "#7c9a46", i % 2 ? "#93a856" : "#86a04c");
      }
      for (let i = 0; i < 5; i++) leaf(i * 1.31 + 0.4, 0.22, 0.01, 0.34, "#a58a55", "#b89c64");
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.7;
        b.cyl(bend(0.8) + Math.cos(a) * 0.055, 0.72, Math.sin(a) * 0.055, 8e-3, 0.07, 6, "#b8742c", 0.022);
      }
    }
    const geo = b.geometry();
    const mat = new THREE12.MeshLambertMaterial({ vertexColors: true, side: THREE12.DoubleSide });
    const m = new THREE12.InstancedMesh(geo, mat, list.length);
    const M2 = new THREE12.Matrix4(), Q = new THREE12.Quaternion(), UP = new THREE12.Vector3(0, 1, 0), col = new THREE12.Color();
    const greensOf = S.style === "gloom" || S.style === "night" ? ["#30442a", "#3d5232", "#263a24"] : S.style === "dusk" || S.style === "adobe" || S.style === "redclay" ? ["#7a7a42", "#6e7238", "#8a8648"] : S.style === "azure" || S.style === "harbor" || S.style === "copper" ? ["#427e38", "#528e40", "#366c32"] : S.style === "south" || S.style === "ochre" || S.style === "coral" || S.style === "tuscan" || S.style === "desert" ? ["#6a8440", "#7c8f45", "#5d7a3a"] : ["#4f8038", "#5f9040", "#3f7234", "#6f9a44"];
    list.forEach((q, i) => {
      const w = q.h * (t ? 0.8 + R() * 0.3 : 0.85 + R() * 0.45);
      Q.setFromAxisAngle(UP, R() * 6.28);
      M2.compose(new THREE12.Vector3(q.x, q.y - 0.1, q.z), Q, new THREE12.Vector3(w, q.h, w));
      m.setMatrixAt(i, M2);
      m.setColorAt(i, col.set(t ? mixHex(greensOf[i % greensOf.length], "#1f3a2a", 0.4) : mixHex(["#ffffff", "#f3edd2", "#e6f0d8"][i % 3], greensOf[i % greensOf.length], 0.12)));
    });
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    instanced.push(m);
    disposable.push(geo, mat);
  };
  const palms = ofir || S.style === "desert";
  if (palms && !S.pattern) addTrees(0);
  const leafy = S.style === "gloom" || S.style === "night" ? ["#4a6238", "#3d5232", "#52663a"] : S.style === "dusk" || S.style === "adobe" || S.style === "redclay" ? ["#96964c", "#8a8c42", "#a39c50"] : S.style === "south" || S.style === "ochre" || S.style === "coral" || S.style === "tuscan" ? ["#7f9a48", "#93a64e", "#6f8c42"] : ["#6d9c40", "#82aa48", "#588c42", "#95b04c"];
  const reeds = [], tufts = [], bushes = [];
  if (!deep && !kranz && !abandoned) {
    const RB = rng(hashOf(seedName) + 909), open = (x, z) => x > 0 && z > 0 && x < W && z < H && gridAt(x, z) === 0 && paved(x, z) < 0.12 && !byRoad(x, z) ? heightAt(x, z) : -1;
    for (let i = 0; i < (opts.mobile ? 0 : 6e4) && tufts.length < 15e3; i++) {
      const near2 = i % 2 && roads.length, q = near2 ? roads[Math.floor(RB() * roads.length)] : null;
      let x = RB() * W, z = RB() * H;
      if (q) {
        const p = q.r[Math.floor(RB() * q.r.length)], a = RB() * 6.283, d = q.w / 2 + 2 + RB() * RB() * 34;
        x = p[0] + Math.cos(a) * d;
        z = p[1] + Math.sin(a) * d;
      }
      const y = open(x, z);
      if (y > 0.6 && y < 60 && n1(x * 0.03 + 11, z * 0.03) > 0.36) tufts.push({ x, z, y });
    }
    for (let i = 0; i < 5e3 && bushes.length < (S.snow ? 0 : opts.mobile ? 120 : 620); i++) {
      const x = RB() * W, z = RB() * H, s = 0.9 + RB() * 1.7, y = open(x, z);
      if (y > 0.6 && y < 70 && n1(x * 9e-3 + 7, z * 9e-3 + 3) > 0.4) bushes.push({ x, z, y, s });
    }
    for (let i = 0; i < (yards ? opts.mobile ? 1500 : 9e3 : 0); i++) {
      const x = RB() * W, z = RB() * H, size = RB();
      if (!isYard(x, z)) continue;
      const y = heightAt(x, z);
      if (i % 9 === 0 && [-3, 3].every((e) => gridAt(x + e, z) === 0 && gridAt(x, z + e) === 0)) {
        treeSpots.push({ x, z, y, h: 3.8 + size * 3.4, t: 0 });
        blockProp(x, z, 0.5);
      } else if (i % 5 === 0) bushes.push({ x, z, y, s: 0.6 + size * 0.8 });
      else tufts.push({ x, z, y });
    }
    for (const q of footTufts) if (tufts.length < 26e3) tufts.push(q);
    const stones = [], far = Math.min(margin * 0.5, 260);
    const shore = (x, z) => {
      if (x < -far || z < -far || x > W + far || z > H + far) return;
      const y = heightAt(x, z);
      if (y > 0.75 || y < -0.75 || Math.abs(quayAt(x, z)) < 14 || farRoad(x, z) > 0.04) return;
      const g2 = gridAt(x, z), c = n1(x * 0.045 + 4, z * 0.045 + 8);
      if (g2 !== 0 && g2 !== -3) return;
      if (c > 0.44) {
        if (stones.length < (opts.mobile ? 500 : 2600) && RB() < (c - 0.36) * 2.6) stones.push({ x, y, z, s: 0.13 + RB() * RB() * RB() * (c > 0.53 ? 2.2 : 0.9), wet: y < 0.12 });
      } else if (c < 0.4 && y > -0.5 && y < 0.4 && reeds.length < (opts.mobile ? 500 : 3600)) reeds.push({ x, z, y });
    };
    if (hasWater) for (const [line, half, closed] of [...rivers.map((q) => [q.r, q.w / 2, false]), ...waters.map((r) => [r, 0, true])]) for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
      const p = line[i], q = line[(i + 1) % line.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      for (let d = 0; d < l; d += opts.mobile ? 1.5 : 0.55) for (const side of closed ? [1] : [-1, 1]) for (let t = 0; t < 2; t++) {
        const o = side * half + (RB() - 0.5) * 7, a = d + RB();
        shore(p[0] + u[0] * a - u[1] * o, p[1] + u[1] * a + u[0] * o);
      }
    }
    for (let i = 0; i < (opts.mobile ? 300 : 2200) && roads.length; i++) {
      const q = roads[Math.floor(RB() * roads.length)], p = q.r[Math.floor(RB() * q.r.length)], a = RB() * 6.283, d = q.w / 2 + RB() * 5, x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d, y = open(x, z);
      if (y > 0.65 && roadAt(x, z) < 0.05) stones.push({ x, y, z, s: 0.07 + RB() * RB() * 0.42, wet: false });
    }
    boulders(stones, groundEnv, st.stone);
    greens.forEach((r) => {
      const [cx, cz] = centerOf(r);
      for (let i = 0; i < 3; i++) {
        const x = cx + (RB() - 0.5) * 7, z = cz + (RB() - 0.5) * 7;
        if (pointIn([x, z], r) && gridAt(x, z) === 0) bushes.push({ x, z, y: heightAt(x, z), s: 0.7 + RB() * 0.7 });
      }
    });
  }
  const fieldAt = sampler(canvasMask((c) => fields.forEach((r) => {
    trace(c, r);
    c.fill();
  }), 0, 0));
  treeSpots.push(...wonderOut.trees);
  if (palms && S.pattern) addTrees(0);
  bushes.push(...wonderOut.bushes);
  const plants = greenery({ scene, giants: wonderOut.giants, trees: treeSpots.filter((q) => !q.far && (!palms || q.t)), far: treeSpots.filter((q) => q.far), greens: leafy, mobile: !!opts.mobile, seed: hashOf(seedName) + 4, disposable, tufts: lush ? [] : tufts, bushes, reeds, grass: st.grass });
  const turfAt = (x, z) => {
    const inside = x > 1 && z > 1 && x < W - 1 && z < H - 1;
    if (inside ? gridAt(x, z) !== 0 || fieldAt(x, z) > 0.3 || packed.length > 0 && !isYard(x, z) && packed.some((r) => pointIn([x, z], r)) : farRoad(x, z) > 0.3) return -1;
    const y = heightAt(x, z);
    return y > 0.62 && y < 70 ? y : -1;
  };
  const lawn = lush && !S.snow ? meadow({ scene, disposable, mobile: !!opts.mobile, wind: plants.wind, soil: groundTex, origin: [-margin, -margin], extent: [EW, EH], grain, at: turfAt, height: heightAt }) : null;
  if (S.rocky || S.hills) {
    const b = chunkAt(center[0], center[1]).solid;
    for (let i = 0; i < (S.snow ? 14 : S.rocky ? 160 : 50); i++) {
      const x = R() * W, z = R() * H;
      if (gridAt(x, z) !== 0 || paved(x, z) > 0.2) continue;
      const s = (S.snow ? 1.6 : 0.6) + R() * 2.2;
      b.cyl(x, heightAt(x, z) - 0.2, z, s, s * 1.1, 5, "#8a8678", s * 0.35, true, R() * 3);
    }
  }
  if (mountain) {
    const random4 = rng(hashOf(seedName) + 171);
    for (let i = 0; i < (S.snow ? 24 : opts.mobile ? 110 : 300); i++) {
      const px = random4() * W, pz = random4() * H;
      const drop = Math.hypot(heightAt(px + 4, pz) - heightAt(px - 4, pz), heightAt(px, pz + 4) - heightAt(px, pz - 4));
      if (drop < 3 || drop > 13) continue;
      for (let j = 0; j < 6; j++) {
        const x = px + random4() * 12 - 6, z = pz + random4() * 12 - 6;
        const y = heightAt(x, z), size = 0.32 + random4() ** 2 * 1.8;
        if (y < 1 || y > 105 || gridAt(x, z) || paved(x, z) > 0.05) continue;
        solidAt(x, z).cyl(x, y - size, z, size, size * 1.7, 5, j % 2 ? "#847b6d" : "#686560", size * 0.5, true, random4() * 3);
      }
    }
  }
  const lamp = (x, z, y = heightAt(x, z)) => {
    if (gridAt(x, z) !== 0 || S.pattern && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => gridAt(x + a * 0.9, z + b * 0.9) > 0)) return;
    if (packed.length && !packed.some((r) => pointIn([x, z], r))) return;
    const ch = chunkAt(x, z);
    ch.solid.box(x, y, z, 0.13, 3.1, 0.13, "#2a2420");
    ch.solid.box(x, y + 3.1, z, 0.34, 0.08, 0.34, "#2a2420");
    ch.glow.box(x, y + 2.7, z, 0.26, 0.4, 0.26, "#ffffff");
    lamps.push({ x, y, z, a: 0 });
    glows.push(x, y + 2.9, z);
    blockProp(x, z, 0.4);
  };
  const LAMP_STEP = S.style === "gloom" || orcCamp ? 68 : 34;
  const noStreetLamps = abandoned || S.style === "cloud" && /^(?:map-city-)?(?:holtsshtein|vedenberg)$/.test(seedName);
  if (!noStreetLamps) {
    if (detail >= 1) for (const q of roads) {
      let run = 0;
      for (let s = 1; s < q.r.length; s++) {
        const a = q.r[s - 1], b = q.r[s], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let t = LAMP_STEP - run; t < l; t += LAMP_STEP) {
          const x = a[0] + (b[0] - a[0]) * t / l, z = a[1] + (b[1] - a[1]) * t / l;
          if (Math.hypot(x - center[0], z - center[1]) > radius * 1.25 || glows.length > 540) continue;
          const off = q.w / 2 + 1.2;
          lamp(x - (b[1] - a[1]) / l * off, z + (b[0] - a[0]) / l * off);
        }
        run = (run + l) % LAMP_STEP;
      }
    }
    quayside.lamps.forEach((q, i) => {
      if (detail || i % 2) lamp(q.x, q.z, q.y);
    });
    if (detail >= 1 && streets && N >= 40) {
      const T11 = streets, stepCells = Math.max(6, Math.round(LAMP_STEP / T11.cell));
      let count = 0;
      for (let q = 0; q < T11.traffic.length && glows.length < 900; q++) {
        if (!T11.main[q] || !T11.traffic[q] || T11.parent[q] < 0) continue;
        if ((q % T11.gw + (q / T11.gw | 0)) % stepCells !== 0 || count++ % 2) continue;
        const w = T11.parent[q], dx = T11.sp[w * 2] - T11.sp[q * 2], dz = T11.sp[w * 2 + 1] - T11.sp[q * 2 + 1], l = Math.hypot(dx, dz) || 1;
        const sd = q % 2 ? 1 : -1;
        lamp(T11.sp[q * 2] - dz / l * 3 * sd, T11.sp[q * 2 + 1] + dx / l * 3 * sd);
      }
    }
    squares.forEach((r) => r.forEach((p, i) => {
      if (i % 2 === 0) lamp(p[0] + (centerOf(r)[0] - p[0]) * 0.08, p[1] + (centerOf(r)[1] - p[1]) * 0.08);
    }));
  }
  mod?.buildCountryFeatures(customCtx);
  climbs.push(...extraClimbs);
  const dot = softDot();
  const glowGeo = new THREE12.BufferGeometry();
  glowGeo.setAttribute("position", new THREE12.Float32BufferAttribute(glows, 3));
  const glowPts = new THREE12.PointsMaterial({ map: dot, color: "#ffb864", size: 5.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE12.AdditiveBlending, sizeAttenuation: true, fog: false });
  scene.add(new THREE12.Points(glowGeo, glowPts));
  disposable.push(dot, glowGeo, glowPts);
  let glintMat;
  if (sunGlints.length) {
    const geo = new THREE12.BufferGeometry();
    geo.setAttribute("position", new THREE12.Float32BufferAttribute(sunGlints, 3));
    glintMat = new THREE12.PointsMaterial({
      map: dot,
      color: "#ffac62",
      size: 14,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE12.AdditiveBlending,
      toneMapped: false
    });
    scene.add(new THREE12.Points(geo, glintMat));
    disposable.push(geo, glintMat);
  }
  for (const ch of chunks.values()) {
    for (const m of makeMeshes(ch)) disposable.push(m.geometry);
    ch.solid.p = ch.solid.c = ch.solid.f = ch.solid.t = ch.roof.p = ch.roof.c = ch.roof.uv = ch.roof.f = ch.roof.t = ch.glow.p = ch.glow.c = [];
  }
  const weather = climate(S.style, S.country || opts.state);
  const weatherRandom = rng(hashOf(seedName) + 744);
  const cloudsTex = cloudMap(weatherRandom);
  disposable.push(cloudsTex);
  const atmosphere = { uClouds: { value: cloudsTex }, uTime: { value: 0 }, uCover: { value: 0 }, uCloudTint: { value: new THREE12.Color() } };
  const rain = precipitation(scene, opts.mobile, weatherRandom, disposable);
  let currentWeather = "clear";
  const waterUni = { ...atmosphere, uT: { value: 0 }, uDeep: { value: new THREE12.Color("#235872") }, uSky: { value: new THREE12.Color("#9fc8d8") }, uFog: { value: new THREE12.Color() }, uNear: { value: 1 }, uFar: { value: 2 }, uDay: { value: 1 }, uSunDir: { value: new THREE12.Vector3(0.4, 0.7, 0.4).normalize() } };
  if (hasWater) {
    const shore = new THREE12.DataTexture(Uint8Array.from(hgrid, (y) => Math.round(Math.max(0, Math.min(255, 96 - 32 * y)))), GN + 1, GM + 1, THREE12.RedFormat);
    shore.minFilter = shore.magFilter = THREE12.LinearFilter;
    shore.needsUpdate = true;
    disposable.push(shore);
    const geo = new THREE12.PlaneGeometry(Math.max(EW * 1.5, EW + SKIRT * 2.1), Math.max(EH * 1.5, EH + SKIRT * 2.1));
    geo.rotateX(-Math.PI / 2);
    geo.translate(W / 2, 0, H / 2);
    const mat = new THREE12.ShaderMaterial({
      uniforms: { ...waterUni, uDepth: { value: shore }, uFine: { value: fine }, uDomain: { value: new THREE12.Vector4(x0, z0, EW, EH) } },
      transparent: true,
      vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uT,uNear,uFar,uDay; uniform vec3 uDeep,uSky,uFog,uSunDir; varying vec3 vW;
        uniform sampler2D uDepth; uniform bool uFine;
        uniform vec4 uDomain;
        ${cloudShader}
        void main(){
          vec3 v = normalize(cameraPosition - vW); float d = length(cameraPosition - vW);
          float w1 = sin(vW.x*0.32+uT*1.05)*cos(vW.z*0.28-uT*0.75);
          float w2 = sin((vW.x+vW.z)*0.75+uT*1.45)+0.55*cos((vW.x*0.9-vW.z*1.2)-uT*1.85);
          float w3 = sin(vW.x*2.4+uT*2.2)*sin(vW.z*2.1-uT*1.9);
          float a = w1*0.9 + w2*0.65 + w3*0.35;
          vec3 n = normalize(vec3(cos(vW.x*0.32+uT*1.05)*0.055 + cos((vW.x+vW.z)*0.75+uT*1.45)*0.035, 1.0, sin(vW.z*0.28-uT*0.75)*0.055 + sin((vW.x*0.9-vW.z*1.2)-uT*1.85)*0.035));
          float fres = pow(1.0-max(dot(v,n),0.0),3.2);
          float near = exp(-d/340.0);
          vec3 shallow = mix(uDeep, vec3(0.24, 0.56, 0.62), 0.32);
          vec3 base = mix(uDeep, shallow, 0.35 + 0.25*sin(vW.x*0.04+vW.z*0.03));
          vec3 ray = reflect(-v,n);
          vec3 skyLight = cloudLayer(ray,mix(uFog,uSky,smoothstep(0.,0.6,ray.y)));
          vec3 c = mix(base, skyLight, clamp(0.12 + fres*0.84 + a*0.04*near, 0.0, 1.0));
          vec2 uv = (vW.xz - uDomain.xy) / uDomain.zw;
          vec2 sz = vec2(textureSize(uDepth,0));
          if (uFine) {
            vec2 size = uDomain.zw + 2. * uDomain.xy;
            vec2 p = clamp(vW.xz,vec2(0.),size);
            vec2 e = (p-vW.xz)/uDomain.xy;
            uv = (${PAD}. + p/size*(sz-${PAD * 2 + 1}.) + ${PAD}.*sign(e)*pow(abs(e),vec2(${(1 / EASE).toFixed(5)})))/(sz-1.);
          }
          float depth = (texture2D(uDepth,(uv*(sz-1.)+.5)/sz).r * 255. - 96.) / 32.;
          float edge = 1. - smoothstep(.02, .86, depth + .19*a);
          float froth = smoothstep(.35, .9, edge + .22*w3 + .11*w2);
          c = mix(c, vec3(.78,.93,.91), froth * (.11+.57*uDay) * (1.-smoothstep(220.,730.,d)));
          vec3 h = normalize(uSunDir + v);
          float spec = pow(max(dot(n, h), 0.0), 72.0) * uDay * 0.85 * near;
          c += vec3(1.0, 0.96, 0.88) * (spec + smoothstep(1.35, 1.85, a)*0.12*uDay*near);
          float fg = clamp((d-uNear)/(uFar-uNear),0.0,1.0);
          gl_FragColor = vec4(mix(c,uFog,fg), mix(0.91,1.0,fg));
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE12.Mesh(geo, mat);
    m.renderOrder = 2;
    scene.add(m);
    disposable.push(geo, mat);
    const b = new Bucket();
    if (!(ofir && port) && S.style !== "shore" && S.lots !== "piles") moorBoats(b, planks, heightAt, gridAt);
    if (ofir && port) for (const { r, w } of planks) {
      if (r.length !== 2 || w > 6) continue;
      const [a, end] = r;
      const dx = end[0] - a[0], dz = end[1] - a[1];
      const length = Math.hypot(dx, dz);
      if (length < 16) continue;
      const ux = dx / length, uz = dz / length;
      const x = end[0] - ux * 6 - uz * (w / 2 + 2.8);
      const z = end[1] - uz * 6 + ux * (w / 2 + 2.8);
      if ([0, -4, 4].some((d) => heightAt(x + ux * d, z + uz * d) >= -0.5)) continue;
      const at = (d, y) => [x + ux * d, y, z + uz * d];
      const rot = Math.atan2(uz, ux);
      b.box(x, 0.03, z, 7.6, 0.8, 2.45, "#62422c", rot);
      b.box(x, 0.79, z, 6.7, 0.15, 2.12, "#a27950", rot);
      b.box(x, 0.82, z, 0.16, 5.2, 0.16, "#64442e");
      const lead = at(-3.2, 2.2), top = at(0.7, 6.25), trail = at(2.85, 1.75);
      b.tri(lead, top, trail, "#f4e3ba");
      b.tri(trail, top, lead, "#ead7ab");
    }
    const bg = b.geometry();
    if (bg) {
      const bm = new THREE12.Mesh(bg, solidMat);
      bm.castShadow = true;
      scene.add(bm);
      disposable.push(bg);
    }
    if (S.style === "shore" || S.lots === "piles") {
      const nr = rng(hashOf(seedName) + 4242);
      const hull = new Bucket(), sails = new Bucket(), pile = new Bucket(), stilt = new Bucket(), roofs = new Bucket(), lit = new Bucket();
      const isW = (x, z) => heightAt(x, z) < -0.9;
      const toLand = (x, z) => {
        let best = null;
        for (let k2 = 0; k2 < 16; k2++) {
          const a = k2 / 16 * Math.PI * 2;
          for (let d = 4; d <= 70; d += 4) if (heightAt(x + Math.cos(a) * d, z + Math.sin(a) * d) > 0.3) {
            if (!best || d < best.d) best = { d, a };
            break;
          }
        }
        return best;
      };
      const spots = [];
      const step2 = opts.mobile ? 12 : 8;
      scan: for (let x = -30; x < W + 30; x += step2) for (let z = -30; z < H + 30; z += step2) {
        if (!isW(x, z)) continue;
        let near2 = false;
        for (let k2 = 0; k2 < 8 && !near2; k2++) for (const dd of [10, 24, 40, 56]) if (heightAt(x + Math.cos(k2 * 0.785) * dd, z + Math.sin(k2 * 0.785) * dd) > 0.3) {
          near2 = true;
          break;
        }
        if (!near2) continue;
        const l = toLand(x + (nr() - 0.5) * step2, z + (nr() - 0.5) * step2);
        if (l) spots.push({ x, z, ...l });
        if (spots.length > 4e3) break scan;
      }
      const mk = (x, z, rot, len) => {
        const wd = len * 0.24, hc = ["#4a3220", "#32281f", "#5a3e28"][Math.floor(nr() * 3)];
        const fx = Math.cos(rot), fz = Math.sin(rot);
        const P = (u) => [x + fx * u, z + fz * u];
        hull.box(x, -0.7, z, len * 0.76, 2.4, wd, hc, rot);
        const [bx, bz] = P(len * 0.4);
        hull.box(bx, -0.4, bz, len * 0.26, 2, wd * 0.55, hc, rot);
        const [sx, sz] = P(-len * 0.36);
        hull.box(sx, 1.6, sz, len * 0.26, 1.8, wd * 0.95, mixHex(hc, "#7a5a38", 0.35), rot);
        hull.box(x, 1.6, z, len * 0.76, 0.18, wd * 1.02, "#c9a24a", rot);
        for (let k2 = -2; k2 <= 2; k2++) {
          const [gx, gz] = P(k2 * len * 0.12);
          hull.box(gx - fz * (wd / 2 + 0.05), 0.4, gz + fx * (wd / 2 + 0.05), 0.9, 0.7, 0.12, "#17120e", rot);
          hull.box(gx + fz * (wd / 2 + 0.05), 0.4, gz - fx * (wd / 2 + 0.05), 0.9, 0.7, 0.12, "#17120e", rot);
        }
        const masts = len > 26 ? 3 : 2;
        for (let m2 = 0; m2 < masts; m2++) {
          const [mx, mz] = P((m2 - (masts - 1) / 2) * len * 0.26);
          const mh = len * (m2 === 1 && masts === 3 ? 0.62 : 0.5);
          pile.box(mx, 1.8, mz, 0.45, mh, 0.45, "#3a2a1e");
          for (let yv = 0; yv < 2; yv++) sails.box(mx, 3.4 + yv * mh * 0.42, mz, 0.16, mh * 0.36, wd * 1.5 - yv * 1.2, "#efe6d0", rot);
          if (m2 === 0) sails.box(mx + fx * 0.2, 1.8 + mh, mz + fz * 0.2, 0.08, 0.9, 1.7, "#2a3f8a", rot);
        }
      };
      const placed = [];
      const nShips = S.style === "shore" ? Math.min(24, 5 + Math.floor(radius / 18)) : 0;
      const shipSpots = spots.filter((p) => p.d >= 16 && p.d <= 56).sort(() => nr() - 0.5);
      for (const p of shipSpots) {
        if (placed.length >= nShips) break;
        if (placed.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 28)) continue;
        placed.push(p);
        mk(p.x, p.z, p.a + Math.PI / 2, 18 + nr() * 14);
      }
      const stiltSpots = spots.filter((p) => p.d >= 5 && p.d <= 14).sort(() => nr() - 0.5);
      const used = [];
      const nStilt = Math.min(48, 8 + Math.floor(radius / 8));
      for (const p of stiltSpots) {
        if (used.length >= nStilt) break;
        if (used.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 11)) continue;
        if (gridAt(p.x, p.z) > 0) continue;
        used.push(p);
        const w = 6 + nr() * 3, d = 5 + nr() * 2.5, rot = p.a;
        stilt.box(p.x, DECK - 0.25, p.z, w + 2, 0.3, d + 2, "#6b4f33", rot);
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const lxp = p.x + Math.cos(rot) * ox * (w / 2 + 0.6) - Math.sin(rot) * oz * (d / 2 + 0.6);
          const lzp = p.z + Math.sin(rot) * ox * (w / 2 + 0.6) + Math.cos(rot) * oz * (d / 2 + 0.6);
          pile.box(lxp, -3, lzp, 0.4, DECK + 3.2, 0.4, "#4a3522");
        }
        stilt.box(p.x, DECK + 0.05, p.z, w, 2.8, d, ["#efe9d8", "#e4ddc8", "#d8d2bc", "#c8d6e0"][Math.floor(nr() * 4)], rot);
        roofs.cyl(p.x, DECK + 2.85, p.z, Math.max(w, d) * 0.72, 2, 4, ["#2f4a78", "#3a5a8a", "#27405f"][Math.floor(nr() * 3)], 0, false, rot + Math.PI / 4);
        lit.box(p.x + Math.cos(rot) * (w / 2 + 0.05), DECK + 1.3, p.z + Math.sin(rot) * (w / 2 + 0.05), 0.12, 0.8, 0.9, "#ffffff", rot);
        stilt.box(p.x + Math.cos(p.a) * p.d * 0.5, DECK - 0.2, p.z + Math.sin(p.a) * p.d * 0.5, p.d + 1.5, 0.2, 1.6, "#6b4f33", p.a);
      }
      const lh = spots.filter((p) => p.d >= 12 && p.d <= 30).sort((a, b2) => Math.hypot(b2.x - center[0], b2.z - center[1]) - Math.hypot(a.x - center[0], a.z - center[1]))[0];
      if (lh && S.style === "shore") {
        stilt.box(lh.x + Math.cos(lh.a) * (lh.d / 2), 0.1, lh.z + Math.sin(lh.a) * (lh.d / 2), lh.d + 4, 1.4, 4.2, "#9a968a", lh.a);
        stilt.box(lh.x, -2, lh.z, 8, 3.4, 8, "#8a867a");
        roofs.cyl(lh.x, 1.3, lh.z, 3.4, 9, 8, "#f0eada", 2.6, true);
        roofs.cyl(lh.x, 10.3, lh.z, 2.7, 4, 8, "#2f4a78", 2.7, true);
        roofs.cyl(lh.x, 14.3, lh.z, 2.9, 0.6, 8, "#3a3a42", 2.9, true);
        lit.cyl(lh.x, 14.9, lh.z, 1.5, 2.4, 8, "#ffffff", 1.5, true);
        roofs.cyl(lh.x, 17.3, lh.z, 2.1, 2.6, 8, "#27405f", 0, false);
      }
      for (const [bk, m2] of [[hull, solidMat], [sails, solidMat], [pile, solidMat], [stilt, solidMat], [roofs, roofMat], [lit, glowMat]]) {
        const g2 = bk.geometry();
        if (!g2) continue;
        const mesh = new THREE12.Mesh(g2, m2);
        mesh.castShadow = m2 !== glowMat;
        mesh.receiveShadow = m2 !== glowMat;
        scene.add(mesh);
        disposable.push(g2);
      }
    }
  }
  const skyUni = { ...atmosphere, uTop: { value: new THREE12.Color() }, uHor: { value: new THREE12.Color() }, uSun: { value: new THREE12.Vector3(0, 1, 0) }, uSunCol: { value: new THREE12.Color() }, uSunK: { value: 1 } };
  const skyGeo = new THREE12.SphereGeometry(1, 24, 16);
  const skyMat = new THREE12.ShaderMaterial({
    uniforms: skyUni,
    side: THREE12.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position*10.0,1.0); gl_Position.z = gl_Position.w; }",
    fragmentShader: `uniform vec3 uTop,uHor,uSun,uSunCol; uniform float uSunK; varying vec3 vD; ${cloudShader}
      void main(){
        vec3 d = normalize(vD);
        vec3 c = mix(uHor, uTop, pow(clamp(d.y*1.35,0.0,1.0),0.62));
        float s = max(dot(d,uSun),0.0);
        c += uSunCol*(pow(s,420.0)*1.4 + pow(s,9.0)*0.2)*uSunK;
        if (uCover >= 0.) c = cloudLayer(d,c);
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE12.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
  disposable.push(skyGeo, skyMat);
  const starPos = [];
  for (let i = 0; i < 700; i++) {
    const a = R() * 6.283, y = 0.05 + R() * 0.95, q = Math.sqrt(1 - y * y);
    starPos.push(Math.cos(a) * q, y, Math.sin(a) * q);
  }
  const starGeo = new THREE12.BufferGeometry();
  starGeo.setAttribute("position", new THREE12.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE12.PointsMaterial({ color: "#dfe8ff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false });
  const stars = new THREE12.Points(starGeo, starMat);
  stars.scale.setScalar(4e3);
  stars.renderOrder = -9;
  stars.frustumCulled = false;
  scene.add(stars);
  disposable.push(starGeo, starMat);
  const clouds = new THREE12.Group();
  if (kranz) scene.add(clouds);
  const market = bazaar(scene, opts.mobile, stalls3d, signs, laundry, barrels);
  const skyLife = skyline(scene, opts.mobile, abandoned ? [] : flagSites, opts.heraldry, center, radius, deep || abandoned);
  const life = createLife({ scene, streets, lamps, hub: hub0, heightAt: (x, z) => bridgeAt(x, z) ?? heightAt(x, z), gridAt, doors, pois, gates: gatePts, beats: [...citadelOut.beats, ...beats], rank, vendors, center, radius, size: [W, H], style: S.style, buildings: N, mobile: opts.mobile, rnd: R, dot, population, state: opts.state, culture: opts.culture, gov: opts.gov, abandoned: abandoned || !!opts.battle, news: opts.news });
  let marksOn = false;
  if (monOut.herd?.length) {
    const geo = pennedMesh(monOut.herd, (f) => {
      const b = new Bucket();
      f(b);
      return b.geometry();
    }, THREE12.BufferGeometry, THREE12.BufferAttribute), mat = new THREE12.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE12.Mesh(geo, mat);
    mesh.name = "Скот";
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    disposable.push(geo, mat);
  }
  const spinners = (monOut.spin ?? []).map((q) => {
    const b = new Bucket(), n = q.wheel ? 10 : 4;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, tip = (d, u, w = 0) => [Math.cos(a) * d - Math.sin(a) * u, Math.sin(a) * d + Math.cos(a) * u, w], R2 = q.r;
      for (const w of q.wheel ? [-0.7, 0.7] : [0]) {
        b.quad(tip(0, -0.16, w), tip(R2, -0.16, w), tip(R2, 0.16, w), tip(0, 0.16, w), "#6b4a2e");
        b.quad(tip(0, 0.16, w), tip(R2, 0.16, w), tip(R2, -0.16, w), tip(0, -0.16, w), "#6b4a2e");
      }
      if (q.wheel) {
        const p = [tip(R2 - 0.5, 0, -0.7), tip(R2 + 0.25, 0, -0.7), tip(R2 + 0.25, 0, 0.7), tip(R2 - 0.5, 0, 0.7)];
        b.quad(p[0], p[1], p[2], p[3], "#8a6340");
        b.quad(p[3], p[2], p[1], p[0], "#8a6340");
        const e = (i + 1) / n * 6.283;
        for (const w of [-0.7, 0.7]) {
          const A = [Math.cos(a) * R2, Math.sin(a) * R2, w], B = [Math.cos(e) * R2, Math.sin(e) * R2, w], D = [Math.cos(e) * (R2 - 0.4), Math.sin(e) * (R2 - 0.4), w], E = [Math.cos(a) * (R2 - 0.4), Math.sin(a) * (R2 - 0.4), w];
          b.quad(A, B, D, E, "#5a3e28");
          b.quad(E, D, B, A, "#5a3e28");
        }
      } else for (const [A, B, D, E] of [[tip(R2 * 0.2, 0.2), tip(R2 * 0.97, 0.2), tip(R2 * 0.97, 1.7), tip(R2 * 0.2, 1.25)], [tip(R2 * 0.2, 1.25), tip(R2 * 0.97, 1.7), tip(R2 * 0.97, 0.2), tip(R2 * 0.2, 0.2)]]) b.quad(A, B, D, E, "#efe2c4");
    }
    const geo = b.geometry(), mat = new THREE12.MeshLambertMaterial({ vertexColors: true }), hub = new THREE12.Group(), mesh = new THREE12.Mesh(geo, mat);
    mesh.castShadow = true;
    hub.position.set(q.x, q.y, q.z);
    hub.rotation.y = -q.rot;
    hub.add(mesh);
    scene.add(hub);
    disposable.push(geo, mat);
    return { mesh, speed: q.wheel ? -0.55 : 0.5 };
  });
  const smokeSrc = [...monOut.smoke, ...monOut.smoke, ...extraSmoke, ...extraSmoke, ...chimneys.filter((_, i) => i % (opts.mobile ? 8 : 3) === 0).slice(0, opts.mobile ? 20 : 70)];
  const PUFFS = 3;
  const smokePos = new Float32Array(smokeSrc.length * PUFFS * 3);
  const smokeGeo = new THREE12.BufferGeometry();
  smokeGeo.setAttribute("position", new THREE12.BufferAttribute(smokePos, 3));
  const smokeMat = new THREE12.PointsMaterial({ map: dot, color: "#cfcfcf", size: 3.6, transparent: true, opacity: 0.34, depthWrite: false });
  const smokePts = new THREE12.Points(smokeGeo, smokeMat);
  smokePts.frustumCulled = false;
  scene.add(smokePts);
  disposable.push(smokeGeo, smokeMat);
  const labels = new THREE12.Group();
  labels.visible = false;
  const labelCache = /* @__PURE__ */ new Map();
  const setPlaces = (list) => {
    const merged = hasPlanMarks ? [
      ...list.filter((q) => !q.id.startsWith("city-") || (plan.landmarks ?? []).some((l) => l.b === q.building && l.name === q.name)),
      ...(plan.landmarks ?? []).filter((l) => !(S.world && monAt.has(l.b) && isOutskirt(monAt.get(l.b).kind))).filter((l) => !list.some((q) => q.id.startsWith("city-") && q.building === l.b && q.name === l.name)).map((l, idx) => {
        const at = monAt.get(l.b);
        const ctr = at ? [at.x, at.z] : blds[l.b] ? centerOf(blds[l.b].r) : center;
        return { id: `plan-lm-${idx}`, name: l.name, x: ctr[0] * k, y: ctr[1] * k, building: l.b };
      })
    ] : list;
    const seen = /* @__PURE__ */ new Set();
    for (const q of merged) {
      seen.add(q.id);
      const old = labelCache.get(q.id);
      if (old && old.name === q.name) continue;
      if (old) {
        labels.remove(old.sp);
        old.tex.dispose();
        old.mat.dispose();
      }
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      const font = "600 30px Georgia, serif";
      ctx.font = font;
      c.width = Math.ceil(ctx.measureText(q.name).width) + 28;
      c.height = 48;
      ctx.font = font;
      ctx.fillStyle = "rgba(20,23,29,.82)";
      ctx.beginPath();
      ctx.roundRect(0, 0, c.width, c.height, 10);
      ctx.fill();
      ctx.fillStyle = "#f3ead6";
      ctx.textBaseline = "middle";
      ctx.fillText(q.name, 14, 25);
      const tex = new THREE12.CanvasTexture(c);
      tex.colorSpace = THREE12.SRGBColorSpace;
      const mat = new THREE12.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false, fog: false });
      const sp = new THREE12.Sprite(mat);
      const b = q.building;
      const at = b != null ? monAt.get(b) : void 0;
      const ctr = at ? [at.x, at.z] : b != null && blds[b] ? centerOf(blds[b].r) : [q.x / k, q.y / k];
      const top = b != null && tops[b] ? tops[b] : heightAt(ctr[0], ctr[1]) + 2;
      sp.position.set(ctr[0], top + 3, ctr[1]);
      sp.scale.set(c.width / c.height * 0.026, 0.026, 1);
      sp.renderOrder = 20;
      labels.add(sp);
      labelCache.set(q.id, { sp, name: q.name, tex, mat });
    }
    for (const [id, v2] of labelCache) if (!seen.has(id)) {
      labels.remove(v2.sp);
      v2.tex.dispose();
      v2.mat.dispose();
      labelCache.delete(id);
    }
  };
  setPlaces(opts.places);
  scene.add(labels);
  let labelCheck = 0;
  const tmpLbl = new THREE12.Vector3();
  const declutter = (cam) => {
    const pc = cam;
    const tf = pc.isPerspectiveCamera ? Math.tan(pc.fov * Math.PI / 360) : 1, asp = pc.isPerspectiveCamera ? pc.aspect : 1;
    const list = [...labelCache.values()].map((v2) => ({ sp: v2.sp, d: v2.sp.position.distanceToSquared(cam.position) })).sort((m, n) => m.d - n.d);
    const shown = [];
    for (const { sp } of list) {
      tmpLbl.copy(sp.position).project(cam);
      if (tmpLbl.z > 1) {
        sp.visible = false;
        continue;
      }
      const hw = 0.5 * sp.scale.x / tf / asp + 0.01, hh = 0.5 * sp.scale.y / tf + 8e-3;
      const box2 = [tmpLbl.x - hw, tmpLbl.y - hh, tmpLbl.x + hw, tmpLbl.y + hh];
      sp.visible = !shown.some((o) => box2[0] < o[2] && box2[2] > o[0] && box2[1] < o[3] && box2[3] > o[1]);
      if (sp.visible) shown.push(box2);
    }
  };
  let nightNow = 0;
  const shellMat = (color, op) => new THREE12.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE12.DoubleSide, depthWrite: false, toneMapped: false, fog: false });
  const hoverMat = shellMat("#fff3c4", 0.32), selMat = shellMat("#ffd76a", 0.5);
  const shell = (mat) => {
    const m = new THREE12.Mesh(new THREE12.BufferGeometry(), mat);
    m.visible = false;
    m.frustumCulled = false;
    m.renderOrder = 6;
    scene.add(m);
    disposable.push(m.geometry, mat);
    return m;
  };
  const hoverShell = shell(hoverMat), selShell = shell(selMat);
  const shellFor = (mesh, i) => {
    if (i === null || !blds[i] && !monAt.has(i) || removed[i]) {
      mesh.visible = false;
      return;
    }
    const m = monAt.get(i);
    let r = blds[i].r;
    if (m) {
      const c = Math.cos(m.rot), n = Math.sin(m.rot);
      r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => {
        const u = a * m.L / 2 + a * 0.6, v2 = d * m.W / 2 + d * 0.6;
        return [m.x + u * c - v2 * n, m.z + u * n + v2 * c];
      });
    } else r = grow(r, 0.25);
    const ce = centerOf(r), y0 = heightAt(ce[0], ce[1]) - 0.2, y1 = Math.max(tops[i], y0 + 3) + 0.4;
    const pos = [];
    r.forEach((a, e) => {
      const b = r[(e + 1) % r.length];
      pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
    });
    mesh.geometry.setAttribute("position", new THREE12.Float32BufferAttribute(pos, 3));
    mesh.visible = true;
  };
  let lastHover = null, lastSel = null;
  const hemi = new THREE12.HemisphereLight("#ffffff", "#7a8a5a", 1);
  scene.add(hemi);
  const sun = new THREE12.DirectionalLight("#ffffff", 3);
  sun.castShadow = !(opts.mobile && N > 500);
  sun.shadow.mapSize.setScalar(opts.mobile ? 1024 : 2048);
  sun.shadow.bias = -6e-4;
  sun.shadow.normalBias = 0.25;
  scene.add(sun, sun.target);
  const lampLights = [];
  for (let i = 0; i < (opts.mobile ? 0 : 6); i++) {
    const l = new THREE12.PointLight(hs.front === "gallery" ? "#ff8e4c" : hs.front === "leaf" ? "#c1f2c0" : "#ffb866", 0, 30, 2);
    scene.add(l);
    lampLights.push(l);
  }
  let lampCheck = 0;
  scene.fog = new THREE12.Fog("#ffffff", 300, 1500);
  const fog = scene.fog;
  [fog.near, fog.far] = hazeRange(radius);
  waterUni.uNear.value = fog.near;
  waterUni.uFar.value = fog.far;
  if (deep) {
    const RX = radius * 1.12 + 40, RY = Math.max(60, Math.min(150, radius * 0.55 + 34));
    const y0 = heightAt(center[0], center[1]) - 4;
    const cr = rng(hashOf(seedName) + 991);
    const geo = new THREE12.SphereGeometry(1, 72, 30, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const pos = geo.attributes.position;
    const cols = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k2 = 1 + Math.sin(x * 9 + z * 5) * 0.035 + Math.sin(z * 13 - y * 7) * 0.03 + Math.sin(x * 23 + y * 17) * 0.015;
      pos.setXYZ(i, center[0] + x * RX * k2, y0 + y * RY * k2, center[1] + z * RX * k2);
      const c = C(mixHex(grotta ? "#554e61" : "#55493e", grotta ? "#302b3b" : "#2c2520", (Math.sin(x * 31 + z * 27) + 1) / 2));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE12.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const caveMat = new THREE12.MeshLambertMaterial({ vertexColors: true, side: THREE12.BackSide });
    const cave = new THREE12.Mesh(geo, caveMat);
    scene.add(cave);
    disposable.push(geo, caveMat);
    const domeY = (x, z) => {
      const d = Math.hypot(x - center[0], z - center[1]) / RX;
      return y0 + RY * Math.sqrt(Math.max(0, 1 - d * d));
    };
    const rock = new Bucket(), crys = new Bucket(), lant = new Bucket();
    const rockCol = () => mixHex("#4a4038", "#6e6252", cr());
    for (let i = 0; i < (grotta ? 72 : 170); i++) {
      const a = cr() * Math.PI * 2, d = Math.sqrt(cr()) * RX * 0.93;
      const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
      const top = domeY(x, z) + 2, len = 5 + cr() * RY * (grotta ? 0.12 : 0.24), rr = 1.2 + cr() * (grotta ? 2 : 3.6);
      rock.cyl(x, top - len, z, 0, len, 6, rockCol(), rr, false);
      if (!grotta && i % 3 === 0) crys.cyl(x, top - len - 1.6, z, 0, 2.2, 5, "#ffffff", 0.7, false);
    }
    for (let i = 0; !grotta && i < 90; i++) {
      const a = cr() * Math.PI * 2, d = RX * (0.75 + cr() * 0.2);
      const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
      if (gridAt(x, z) !== 0) continue;
      const g2 = heightAt(x, z), h = 1.5 + cr() * 4;
      crys.cyl(x, g2 - 0.3, z, 0.6 + cr() * 0.6, h, 5, "#ffffff", 0, false, cr() * 3);
    }
    let made = 0;
    for (let i = 0; i < 160 && made < 10; i++) {
      const a = cr() * Math.PI * 2, d = RX * (0.35 + cr() * 0.5);
      const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d, rr = 4 + cr() * 4;
      let ok = true;
      for (let k2 = 0; k2 < 8 && ok; k2++) {
        const b = k2 / 8 * Math.PI * 2;
        if (gridAt(x + Math.cos(b) * rr * 1.5, z + Math.sin(b) * rr * 1.5) !== 0 || roadAt(x + Math.cos(b) * rr, z + Math.sin(b) * rr) > 0.2) ok = false;
      }
      if (!ok || gridAt(x, z) !== 0) continue;
      const g2 = heightAt(x, z), top = domeY(x, z), col = rockCol();
      rock.cyl(x, g2 - 2, z, rr * 1.5, 6, 9, col, rr, false);
      rock.cyl(x, g2 + 4, z, rr, top - g2 - 12, 9, col, rr * 0.9, false);
      rock.cyl(x, top - 8, z, rr * 0.9, 10, 9, col, rr * 2.2, false);
      for (let k2 = 0; k2 < 4; k2++) lant.box(x + Math.cos(k2 * 1.571) * (rr + 0.05), g2 + 6, z + Math.sin(k2 * 1.571) * (rr + 0.05), 0.8, 1.1, 0.2, "#ffffff", k2 * 1.571 + 1.571);
      made++;
    }
    for (let i = 0; i < 40; i++) {
      const a = cr() * Math.PI * 2, d = Math.sqrt(cr()) * radius * 0.85;
      const x = center[0] + Math.cos(a) * d, z = center[1] + Math.sin(a) * d;
      if (roadAt(x, z) < 0.3) continue;
      const g2 = heightAt(x, z), top = domeY(x, z), low = g2 + 16 + cr() * 10;
      if (top - low < 4) continue;
      rock.box(x, low + 1.2, z, 0.12, top - low - 1.2, 0.12, "#2a2420");
      lant.box(x, low, z, 1.1, 1.3, 1.1, "#ffffff");
      rock.box(x, low + 1.3, z, 1.4, 0.2, 1.4, "#3a3028");
    }
    const crysMat = new THREE12.MeshBasicMaterial({ color: "#6fcfe8", toneMapped: false, fog: true });
    for (const [b, m, sh] of [[rock, solidMat, true], [crys, crysMat, false], [lant, glowMat, false]]) {
      const g2 = b.geometry();
      if (!g2) continue;
      const mesh = new THREE12.Mesh(g2, m);
      mesh.receiveShadow = sh;
      scene.add(mesh);
      disposable.push(g2);
    }
    disposable.push(crysMat);
    fog.near = Math.max(60, radius * 0.45);
    fog.far = RX * 2.4;
    waterUni.uNear.value = fog.near;
    waterUni.uFar.value = fog.far;
  }
  const gondolas = [];
  if (kranz) {
    const kr = rng(hashOf(seedName) + 1337);
    const wallB = new Bucket(), roofB = new Bucket(), lit = new Bucket(), huts = new Bucket(), cableB = new Bucket();
    const stone = mixHex(st.stone, "#7a766c", 0.3), stone2 = mixHex(st.stone, "#ffffff", 0.18);
    const at = (a, r) => [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r];
    if (kz && kzPeak && kzTerraces.length) {
      for (let ti = 0; ti < kzTerraces.length; ti++) {
        const tr = kzTerraces[ti];
        const n = tr.r.length;
        const isOuter = ti === kzTerraces.length - 1;
        for (let i = 0; i < n; i++) {
          const p0 = tr.r[i], p1 = tr.r[(i + 1) % n];
          const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L2 = Math.hypot(dx, dz) || 1;
          const nx = dz / L2, nz = -dx / L2;
          const top = tr.h + (isOuter ? 2.2 : 1.2);
          const bot0 = heightAt(p0[0] + nx * 6, p0[1] + nz * 6) - (isOuter ? 14 : 4);
          const bot1 = heightAt(p1[0] + nx * 6, p1[1] + nz * 6) - (isOuter ? 14 : 4);
          wallB.quad([p0[0], bot0, p0[1]], [p1[0], bot1, p1[1]], [p1[0], top, p1[1]], [p0[0], top, p0[1]], i % 2 ? stone : stone2, 0.9);
          const xi0 = p0[0] - nx * 1.4, zi0 = p0[1] - nz * 1.4;
          const xi1 = p1[0] - nx * 1.4, zi1 = p1[1] - nz * 1.4;
          wallB.quad([p0[0], top, p0[1]], [p1[0], top, p1[1]], [xi1, top, zi1], [xi0, top, zi0], stone2, 1.05);
          if (isOuter && i % 2 === 0) wallB.box((p0[0] + p1[0]) / 2, top + 0.4, (p0[1] + p1[1]) / 2, 1.5, 1, 2.2, stone2, -Math.atan2(dz, dx));
          if (i % 4 === 0) {
            const bx = p0[0] + nx * 2.5, bz = p0[1] + nz * 2.5;
            const bh = Math.max(4, top - bot0 - 1);
            wallB.box(bx, bot0, bz, 3.6, bh, 5.2, stone, -Math.atan2(dz, dx));
          }
        }
      }
      const pkC = [kzPeak.cx, kzPeak.cy];
      for (let i = 0; i < 28; i++) {
        const a = kr() * Math.PI * 2, d = kzPeak.r * (0.2 + kr() * 0.72);
        const x = pkC[0] + Math.cos(a) * d, z = pkC[1] + Math.sin(a) * d, g2 = heightAt(x, z);
        wallB.cyl(x, g2 - 5, z, 3.5 + kr() * 5.5, 8 + kr() * 14, 5, mixHex("#7d7a70", "#9a968a", kr()), 0, false, kr() * 3);
      }
      const topY = heightAt(pkC[0], pkC[1]);
      const keep2 = (x, z, w, h, roofH, col, rot = 0) => {
        wallB.box(x, topY - 8, z, w, h + 8, w, col, rot);
        roofB.cyl(x, topY + h, z, w * 0.78, roofH, 4, st.roof[0], 0, false, rot + Math.PI / 4);
        for (let k2 = 0; k2 < 4; k2++) lit.box(x + Math.cos(rot + k2 * 1.571) * (w / 2 + 0.05), topY + h * 0.62, z + Math.sin(rot + k2 * 1.571) * (w / 2 + 0.05), 0.9, 1.5, 0.15, "#ffffff", rot + k2 * 1.571 + 1.571);
      };
      wallB.box(pkC[0], topY - 2, pkC[1], 32, 7, 32, stone2);
      keep2(pkC[0], pkC[1], 14, 20, 15, "#efeae0");
      for (let k2 = 0; k2 < 4; k2++) {
        const a = Math.PI / 4 + k2 * 1.571;
        keep2(pkC[0] + Math.cos(a) * 12, pkC[1] + Math.sin(a) * 12, 6, 24, 12, "#e8e2d4", a);
      }
      keep2(pkC[0] + 3.5, pkC[1] - 3.5, 5, 38, 14, "#f4f0e8");
      if (kzStairs && kzStairs.pts.length > 1) {
        for (let s = 1; s < kzStairs.pts.length; s++) {
          const a = kzStairs.pts[s - 1], b = kzStairs.pts[s];
          const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const ux = (b[0] - a[0]) / L2, uz = (b[1] - a[1]) / L2, ang = -Math.atan2(uz, ux);
          const steps2 = Math.max(5, Math.floor(L2 / 2.2));
          for (let q = 0; q < steps2; q++) {
            const t = (q + 0.5) / steps2, sx = a[0] + (b[0] - a[0]) * t, sz = a[1] + (b[1] - a[1]) * t;
            const sy = heightAt(sx, sz);
            wallB.box(sx, sy - 1.2, sz, 2.5, 1.6, 6.4, stone, ang);
            wallB.box(sx - uz * 3.1, sy + 0.3, sz + ux * 3.1, 2.4, 1.1, 0.7, stone2, ang);
            wallB.box(sx + uz * 3.1, sy + 0.3, sz - ux * 3.1, 2.4, 1.1, 0.7, stone2, ang);
          }
        }
        for (const [gx, gz, ga] of kzStairs.gates) {
          const gy = heightAt(gx, gz);
          const px = -Math.sin(ga), pz = Math.cos(ga);
          wallB.box(gx + px * 4.2, gy - 1.5, gz + pz * 4.2, 4, 9.5, 3.6, stone2, -ga);
          wallB.box(gx - px * 4.2, gy - 1.5, gz - pz * 4.2, 4, 9.5, 3.6, stone2, -ga);
          roofB.cyl(gx + px * 4.2, gy + 8, gz + pz * 4.2, 2.7, 3.6, 4, st.roof[0], 0, false, -ga + Math.PI / 4);
          roofB.cyl(gx - px * 4.2, gy + 8, gz - pz * 4.2, 2.7, 3.6, 4, st.roof[0], 0, false, -ga + Math.PI / 4);
          wallB.box(gx, gy + 5.2, gz, 3.8, 3, 10.6, stone, -ga);
          lit.box(gx + px * 2.8, gy + 3.2, gz + pz * 2.8, 0.6, 0.9, 0.6, "#ffffff", -ga);
          lit.box(gx - px * 2.8, gy + 3.2, gz - pz * 2.8, 0.6, 0.9, 0.6, "#ffffff", -ga);
        }
      }
      const cableMat = new THREE12.MeshBasicMaterial({ color: "#2a2622", fog: true, side: THREE12.DoubleSide });
      const gondGeo = new THREE12.BoxGeometry(4.2, 3.6, 5.4);
      const gondMat = new THREE12.MeshLambertMaterial({ color: "#6a4a30" });
      disposable.push(cableMat, gondGeo, gondMat);
      for (const lf of kzLifts) {
        const [tx, tz] = lf.top, [bx, bz] = lf.bot;
        const ty = heightAt(tx, tz), by = heightAt(bx, bz);
        const a = Math.atan2(bz - tz, bx - tx);
        for (const [x, z, y, big] of [[tx, tz, ty, true], [bx, bz, by, false]]) {
          huts.box(x, y - 3, z, 10, 8, 8, stone, -a);
          huts.box(x, y + 5, z, 10.4, 4.5, 8.4, st.timber, -a);
          roofB.cyl(x, y + 9.5, z, 8, 4.2, 4, st.roof[1], 0, false, -a + Math.PI / 4);
          huts.cyl(x - Math.sin(a) * 4.2, y + 3.2, z + Math.cos(a) * 4.2, 3.6, 0.6, 14, "#3a2a1e", 3.6, true);
          if (big) lit.box(x, y + 2.2, z, 1.1, 1.5, 8.6, "#ffffff", -a);
        }
        for (const off of [-1.5, 1.5]) {
          const ox = -Math.sin(a) * off, oz = Math.cos(a) * off;
          const A = new THREE12.Vector3(tx + ox, ty + 7.5, tz + oz), B = new THREE12.Vector3(bx + ox, by + 7.5, bz + oz);
          const sag = A.distanceTo(B) * 0.055;
          const STEPS = 32;
          const P = (t) => new THREE12.Vector3().lerpVectors(A, B, t).add(new THREE12.Vector3(0, -sag * 4 * t * (1 - t), 0));
          for (let k2 = 0; k2 < STEPS; k2++) {
            const p = P(k2 / STEPS), q = P((k2 + 1) / STEPS);
            cableB.quad([p.x, p.y, p.z], [q.x, q.y, q.z], [q.x, q.y + 0.6, q.z], [p.x, p.y + 0.6, p.z], "#2a2622");
          }
          for (let k2 = 0; k2 < 4; k2++) {
            const m = new THREE12.Mesh(gondGeo, gondMat);
            m.castShadow = true;
            m.rotation.y = -a;
            scene.add(m);
            gondolas.push({ mesh: m, a: A, b: B, sag, ph: k2 / 4 + (off > 0 ? 0.125 : 0), sp: (off > 0 ? 1 : -1) * 0.012 });
          }
        }
        huts.box(bx + 14, by - 2, bz - 10, 6, 7, 3, "#4a4038", -a);
        huts.box(bx + 14, by - 2, bz - 10, 3.6, 5, 3.4, "#0e0c0a", -a);
        huts.cyl(bx - 16, by - 2, bz + 12, 11, 7, 7, "#6e6a62", 0, false, kr() * 3);
      }
      for (const [b, m, sh] of [[wallB, solidMat, true], [roofB, roofMat, true], [huts, solidMat, true], [lit, glowMat, false], [cableB, cableMat, false]]) {
        const g2 = b.geometry();
        if (!g2) continue;
        const mesh = new THREE12.Mesh(g2, m);
        mesh.castShadow = sh;
        mesh.receiveShadow = sh;
        scene.add(mesh);
        disposable.push(g2);
      }
      const lowMat = new THREE12.SpriteMaterial({ map: dot, color: "#ffffff", transparent: true, opacity: 0.65, depthWrite: false, fog: false });
      disposable.push(lowMat);
      for (let i = 0; i < (opts.mobile ? 20 : 45); i++) {
        const a = kr() * Math.PI * 2, d = 580 + kr() * 520;
        const sp = new THREE12.Sprite(lowMat);
        const [x, z] = at(a, d);
        sp.position.set(x, -95 - kr() * 65, z);
        const w = 80 + kr() * 130;
        sp.scale.set(w, w * 0.3, 1);
        clouds.add(sp);
      }
      fog.near = Math.max(fog.near, 420);
      fog.far = Math.max(fog.far, 1800);
      waterUni.uNear.value = fog.near;
      waterUni.uFar.value = fog.far;
    } else {
      const SEG = 180;
      for (let i = 0; i < SEG; i++) {
        const a0 = i / SEG * Math.PI * 2, a1 = (i + 1) / SEG * Math.PI * 2;
        const [x0w, z0w] = at(a0, RP + 1), [x1w, z1w] = at(a1, RP + 1);
        const [xi0, zi0] = at(a0, RP - 1.4), [xi1, zi1] = at(a1, RP - 1.4);
        const top = Math.max(heightAt(...at(a0, RP - 3)), heightAt(...at(a1, RP - 3))) + 1.5;
        const bot0 = heightAt(...at(a0, RP + 7)) - 4, bot1 = heightAt(...at(a1, RP + 7)) - 4;
        wallB.quad([x0w, bot0, z0w], [x1w, bot1, z1w], [x1w, top, z1w], [x0w, top, z0w], i % 2 ? stone : stone2, 0.9);
        wallB.quad([xi0, top - 1.6, zi0], [xi1, top - 1.6, zi1], [xi1, top, zi1], [xi0, top, zi0], stone, 1);
        wallB.quad([x0w, top, z0w], [x1w, top, z1w], [xi1, top, zi1], [xi0, top, zi0], stone2, 1.05);
        if (i % 3 === 0) {
          const [cx, cz] = at((a0 + a1) / 2, RP);
          wallB.box(cx, top, cz, 1.4, 0.9, 2.4, stone2, -(a0 + a1) / 2);
        }
        if (i % 10 === 0) {
          const [bx, bz] = at(a0, RP + 4), b = heightAt(bx, bz) - 6;
          wallB.box(bx, b, bz, 6, top - b - 2, 3.4, stone, -a0 + Math.PI / 2);
        }
      }
      for (let i = 0; i < 26; i++) {
        const a = kr() * Math.PI * 2, d = R0 * (0.25 + kr() * 0.7);
        const [x, z] = at(a, d), g2 = heightAt(x, z);
        wallB.cyl(x, g2 - 4, z, 3 + kr() * 5, 8 + kr() * PEAK * 0.3, 5, mixHex("#7d7a70", "#9a968a", kr()), 0, false, kr() * 3);
      }
      const topY = heightAt(center[0], center[1]);
      const capital = N > 220;
      const keep2 = (x, z, w, h, roofH, col, rot = 0) => {
        wallB.box(x, topY - 6, z, w, h + 6, w, col, rot);
        roofB.cyl(x, topY + h, z, w * 0.78, roofH, 4, st.roof[0], 0, false, rot + Math.PI / 4);
        for (let k2 = 0; k2 < 4; k2++) lit.box(x + Math.cos(rot + k2 * 1.571) * (w / 2 + 0.05), topY + h * 0.62, z + Math.sin(rot + k2 * 1.571) * (w / 2 + 0.05), 0.9, 1.5, 0.15, "#ffffff", rot + k2 * 1.571 + 1.571);
      };
      if (capital) {
        wallB.box(center[0], topY - 1, center[1], 30, 6, 30, stone2);
        keep2(center[0], center[1], 13, 18, 14, "#efeae0");
        for (let k2 = 0; k2 < 4; k2++) {
          const a = Math.PI / 4 + k2 * 1.571;
          const [x, z] = at(a, 11);
          keep2(x, z, 5.5, 22, 11, "#e8e2d4", a);
        }
        keep2(center[0] + 3, center[1] - 3, 4.5, 34, 13, "#f4f0e8");
      } else {
        keep2(center[0], center[1], 7, 15, 12, "#f4f0e8");
        lit.cyl(center[0], topY + 27, center[1], 0.6, 2.5, 6, "#ffffff", 0.1);
      }
      const LIFTS = capital ? 4 : 2;
      const cableMat = new THREE12.MeshBasicMaterial({ color: "#2a2622", fog: true, side: THREE12.DoubleSide });
      const gondGeo = new THREE12.BoxGeometry(4.2, 3.6, 5.4);
      const gondMat = new THREE12.MeshLambertMaterial({ color: "#6a4a30" });
      disposable.push(cableMat, gondGeo, gondMat);
      for (let l = 0; l < LIFTS; l++) {
        const a = l / LIFTS * Math.PI * 2 + kr() * 0.6 + 0.3;
        const [tx, tz] = at(a, RP - 6), ty = heightAt(tx, tz);
        const far = RP + DROP * (1.15 + kr() * 0.35);
        const [bx, bz] = at(a + (kr() - 0.5) * 0.3, far), by = heightAt(bx, bz);
        for (const [x, z, y, big] of [[tx, tz, ty, true], [bx, bz, by, false]]) {
          huts.box(x, y - 2, z, 9, 7, 7, stone, -a);
          huts.box(x, y + 5, z, 9.4, 4, 7.4, st.timber, -a);
          roofB.cyl(x, y + 9, z, 7.2, 4, 4, st.roof[1], 0, false, -a + Math.PI / 4);
          huts.cyl(x - Math.sin(a) * 3.8, y + 3, z + Math.cos(a) * 3.8, 3.4, 0.5, 14, "#3a2a1e", 3.4, true);
          if (big) lit.box(x, y + 2, z, 1, 1.4, 7.6, "#ffffff", -a);
        }
        for (const off of [-1.4, 1.4]) {
          const ox = -Math.sin(a) * off, oz = Math.cos(a) * off;
          const A = new THREE12.Vector3(tx + ox, ty + 7, tz + oz), B = new THREE12.Vector3(bx + ox, by + 7, bz + oz);
          const sag = A.distanceTo(B) * 0.06;
          const STEPS = 28;
          const P = (t) => new THREE12.Vector3().lerpVectors(A, B, t).add(new THREE12.Vector3(0, -sag * 4 * t * (1 - t), 0));
          for (let k2 = 0; k2 < STEPS; k2++) {
            const p = P(k2 / STEPS), q = P((k2 + 1) / STEPS);
            cableB.quad([p.x, p.y, p.z], [q.x, q.y, q.z], [q.x, q.y + 0.6, q.z], [p.x, p.y + 0.6, p.z], "#2a2622");
          }
          for (let k2 = 0; k2 < 4; k2++) {
            const m = new THREE12.Mesh(gondGeo, gondMat);
            m.castShadow = true;
            m.rotation.y = -a;
            scene.add(m);
            gondolas.push({ mesh: m, a: A, b: B, sag, ph: k2 / 4 + (off > 0 ? 0.125 : 0), sp: (off > 0 ? 1 : -1) * 0.012 });
          }
        }
        const hutN = 7 + Math.floor(kr() * 6);
        for (let k2 = 0; k2 < hutN; k2++) {
          const ha = a + (kr() - 0.5) * 0.5, hr = far + (kr() - 0.3) * 70;
          const [hx, hz] = at(ha, hr), hy = heightAt(hx, hz), w = 4 + kr() * 3, d = 3.5 + kr() * 2.5, rot = kr() * 3;
          huts.box(hx, hy - 1.5, hz, w, 4.5, d, mixHex("#7d766c", "#958c7e", kr()), rot);
          huts.box(hx, hy + 3, hz, w + 0.6, 0.6, d + 0.6, "#5b5550", rot);
          if (kr() < 0.5) lit.box(hx + Math.cos(rot) * (w / 2 + 0.05), hy + 1.2, hz + Math.sin(rot) * (w / 2 + 0.05), 0.8, 1, 0.1, "#ffffff", rot + 1.571);
        }
        for (let k2 = 0; k2 < 3; k2++) {
          const [hx, hz] = at(a + (kr() - 0.5) * 0.4, far + 30 + kr() * 50), hy = heightAt(hx, hz);
          huts.cyl(hx, hy - 2, hz, 9 + kr() * 8, 6 + kr() * 7, 7, "#6e6a62", 0, false, kr() * 3);
        }
        const [mx, mz] = at(a + 0.12, far - 18), my = heightAt(mx, mz);
        huts.box(mx, my - 2, mz, 6, 7, 3, "#4a4038", -a);
        huts.box(mx, my - 2, mz, 3.6, 5, 3.4, "#0e0c0a", -a);
        lit.box(mx + 2.6, my + 2.4, mz, 0.6, 0.9, 0.6, "#ffffff");
      }
      for (const [b, m, sh] of [[wallB, solidMat, true], [roofB, roofMat, true], [huts, solidMat, true], [lit, glowMat, false], [cableB, cableMat, false]]) {
        const g2 = b.geometry();
        if (!g2) continue;
        const mesh = new THREE12.Mesh(g2, m);
        mesh.castShadow = sh;
        mesh.receiveShadow = sh;
        scene.add(mesh);
        disposable.push(g2);
      }
      const lowMat = new THREE12.SpriteMaterial({ map: dot, color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false, fog: false });
      disposable.push(lowMat);
      for (let i = 0; i < (opts.mobile ? 30 : 70); i++) {
        const a = kr() * Math.PI * 2, d = RP + 40 + kr() * DROP * 1.6;
        const sp = new THREE12.Sprite(lowMat);
        const [x, z] = at(a, d);
        sp.position.set(x, -DROP * (0.35 + kr() * 0.25), z);
        const w = 70 + kr() * 120;
        sp.scale.set(w, w * 0.3, 1);
        clouds.add(sp);
      }
      fog.near = Math.max(fog.near, RP * 1.4);
      fog.far = Math.max(fog.far, (RP + DROP * 2) * 2.2);
      waterUni.uNear.value = fog.near;
      waterUni.uFar.value = fog.far;
    }
  }
  let exposure = 1;
  const baseNear = fog.near, baseFar = fog.far;
  const setTime = (hour, focus, requested = "clear", effects = !opts.mobile) => {
    currentWeather = weather.includes(requested) ? requested : "clear";
    effectsOn.value = effects;
    const grey = cover[currentWeather];
    atmosphere.uCover.value = deep ? -1 : grey;
    if (deep) hour = 11.5;
    const { k: k2, elev, nightK, windows, exposure: bright, dir } = skyAt(hour);
    exposure = deep ? 1.22 : bright * (1 + grey * 0.08);
    facade.uNight.value = windows;
    skyUni.uTop.value.set(k2.top);
    skyUni.uHor.value.set(k2.hor);
    skyUni.uSunCol.value.set(k2.sun);
    skyUni.uSunK.value = 1 - nightK * 0.7;
    const overcast = new THREE12.Color("#a5b5c5").multiplyScalar(1 - nightK * 0.9);
    skyUni.uTop.value.lerp(overcast, grey * 0.65);
    skyUni.uHor.value.lerp(overcast, grey * 0.92);
    skyUni.uSunK.value *= 1 - grey;
    atmosphere.uCloudTint.value.copy(skyUni.uHor.value).lerp(new THREE12.Color("#fffbef"), (1 - nightK) * (1 - grey) * 0.68).multiplyScalar(1 - grey * 0.36);
    fog.color.copy(skyUni.uHor.value);
    waterUni.uFog.value.copy(fog.color);
    waterUni.uSky.value.set(mixHex(k2.hor, k2.top, 0.3));
    waterUni.uDeep.value.set(mixHex("#2c6580", k2.top, 0.4 + nightK * 0.4)).multiplyScalar(1 - nightK * 0.6);
    waterUni.uSky.value.lerp(overcast, grey);
    waterUni.uDay.value = (1 - nightK) * (1 - grey * 0.8);
    hemi.color.set(k2.sky);
    hemi.groundColor.set(k2.gnd);
    hemi.intensity = k2.hemiK * (S.style === "gloom" ? 1 + nightK * 0.7 : 1);
    skyUni.uSun.value.copy(dir);
    life.setSun(dir);
    waterUni.uSunDir.value.copy(dir);
    sun.color.set(k2.sun);
    sun.intensity = k2.sunK * (1 - grey * 0.88);
    hemi.intensity *= 1 + 0.21 * grey;
    hemi.color.lerp(overcast, grey * 0.4);
    const span = Math.min(radius * 1.25 + 60, focus.y > 30 ? radius * 1.25 + 60 : 200);
    const cam = sun.shadow.camera;
    cam.left = cam.bottom = -span;
    cam.right = cam.top = span;
    cam.near = 1;
    cam.far = span * 4 + 400;
    cam.updateProjectionMatrix();
    sun.shadow.normalBias = span * 2 / sun.shadow.mapSize.x * 2.2;
    sun.shadow.bias = -4e-4;
    sun.target.position.set(focus.x, 0, focus.z);
    sun.position.copy(sun.target.position).addScaledVector(dir, span * 1.5 + 200);
    sun.target.updateMatrixWorld();
    const glow = hs.front === "leaf" ? new THREE12.Color(0.56, 1, 0.74) : hs.front === "gallery" ? new THREE12.Color(1, 0.43, 0.14) : new THREE12.Color(1, 0.72, 0.36);
    glowMat.color.set("#39464f").lerp(glow.multiplyScalar(1.5), nightK * 0.95 + smooth2(0.3, 0.05, elev) * 0.2);
    glowPts.opacity = nightK * 0.8;
    if (glintMat) glintMat.opacity = smooth2(0, 0.3, elev);
    starMat.opacity = nightK * (1 - grey);
    nightNow = nightK;
    for (const l of lampLights) l.intensity = nightK * 45;
    smokeMat.color.set(nightK > 0.5 ? "#50566a" : "#cfcfcf");
    if (deep) {
      skyUni.uTop.value.set("#0c0907");
      skyUni.uHor.value.set("#1a120c");
      skyUni.uSunK.value = 0;
      fog.color.set(grotta ? "#171322" : "#160f0a");
      waterUni.uFog.value.copy(fog.color);
      waterUni.uSky.value.set("#3a2a1c");
      waterUni.uDeep.value.set("#0e1a20");
      waterUni.uDay.value = 0.3;
      hemi.color.set(grotta ? "#bcb1d7" : "#c8a888");
      hemi.groundColor.set("#4a3626");
      hemi.intensity = 1.2;
      sun.color.set("#ffc890");
      sun.intensity = 1.2;
      glowMat.color.set(new THREE12.Color(1, 0.72, 0.36).multiplyScalar(1.5));
      glowPts.opacity = 0.8;
      facade.uNight.value = 1;
      starMat.opacity = 0;
      nightNow = 1;
      for (const l of lampLights) l.intensity = 45;
      smokeMat.color.set("#50566a");
    }
  };
  const tmpFocus = new THREE12.Vector3(), tmpDir = new THREE12.Vector3();
  const tick = (dt, t, cam) => {
    plants.tick(t);
    lawn?.tick(cam.position);
    for (const q of spinners) q.mesh.rotation.z = t * q.speed;
    waterUni.uT.value = t;
    atmosphere.uTime.value = t;
    rain(currentWeather, t, nightNow);
    if (kranz) clouds.position.x = Math.sin(t * 0.01) * 30;
    const mist = currentWeather === "fog";
    const lift = Math.max(0, cam.position.y - heightAt(cam.position.x, cam.position.z));
    fog.near = mist ? 10 + lift * 0.86 : baseNear;
    fog.far = mist ? 165 + lift * 2.7 : Math.max(baseFar * (1 - 0.34 * cover[currentWeather]), lift * 3);
    waterUni.uNear.value = fog.near;
    waterUni.uFar.value = fog.far;
    for (const g2 of gondolas) {
      const u = ((g2.ph + t * g2.sp) % 1 + 1) % 1;
      g2.mesh.position.lerpVectors(g2.a, g2.b, u);
      g2.mesh.position.y -= g2.sag * 4 * u * (1 - u) + 3.4;
    }
    sky.position.copy(cam.position);
    stars.position.copy(cam.position);
    labelCheck -= dt;
    if (labels.visible && labelCheck <= 0) {
      labelCheck = 0.15;
      declutter(cam);
    }
    const camH = cam.position.y - heightAt(cam.position.x, cam.position.z);
    lampCheck -= dt;
    if (lampLights.length && nightNow > 0.2 && lampCheck <= 0 && glows.length) {
      lampCheck = 0.5;
      const fx = tmpFocus.x || cam.position.x, fz = tmpFocus.z || cam.position.z;
      const near2 = [];
      for (let i = 0; i < glows.length; i += 3) {
        const d = (glows[i] - fx) ** 2 + (glows[i + 2] - fz) ** 2;
        if (near2.length < lampLights.length) near2.push([d, i]);
        else {
          let w = 0;
          for (let k2 = 1; k2 < near2.length; k2++) if (near2[k2][0] > near2[w][0]) w = k2;
          if (d < near2[w][0]) near2[w] = [d, i];
        }
      }
      lampLights.forEach((l, k2) => {
        const n = near2[k2];
        l.visible = !!n && camH < 260;
        if (n) l.position.set(glows[n[1]], glows[n[1] + 1] + 0.2, glows[n[1] + 2]);
      });
    }
    const boost = Math.max(1, Math.min(6, camH / 22));
    tmpFocus.set(cam.position.x, 0, cam.position.z);
    if (camH > 12) {
      cam.getWorldDirection(tmpDir);
      if (tmpDir.y < -0.05) {
        const f = camH / -tmpDir.y;
        tmpFocus.set(cam.position.x + tmpDir.x * f, 0, cam.position.z + tmpDir.z * f);
      }
    }
    if (market.update(cam.position, nightNow)) dirty = true;
    skyLife.tick(t, nightNow, cam.position);
    life.tick(dt, t, nightNow, tmpFocus, boost);
    updateGates(cam.position.x, cam.position.z, camH, nightNow, dt, opts.battle?.gates?.());
    upgradeNear(cam, dt);
    let puff = 0;
    const smokeRange = (opts.mobile ? 235 : 465) + camH;
    for (let i = 0; i < smokeSrc.length; i++) {
      const [sx, sy, sz] = smokeSrc[i];
      if ((sx - tmpFocus.x) ** 2 + (sz - tmpFocus.z) ** 2 > smokeRange ** 2) continue;
      for (let p = 0; p < PUFFS; p++) {
        const f = (t * 0.16 + i * 0.37 + p / PUFFS) % 1;
        const q = puff++ * 3;
        smokePos[q] = sx + f * f * 5 + Math.sin(t * 0.6 + i + f * 4) * 0.6 * f;
        smokePos[q + 1] = sy + f * 8;
        smokePos[q + 2] = sz + f * f * 2.4;
      }
    }
    smokeGeo.setDrawRange(0, puff);
    smokeGeo.attributes.position.needsUpdate = true;
  };
  const pick2 = (o, d) => {
    const step2 = cell * 0.7;
    const maxD = radius * 8;
    for (let s = 1; s < maxD; s += step2) {
      const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s;
      if (y < heightAt(x, z)) return null;
      const v2 = gridAt(x, z);
      if (v2 > 0 && v2 <= N && y <= tops[v2 - 1]) return v2 - 1;
    }
    return null;
  };
  return {
    scene,
    sun,
    center,
    radius,
    size: [W, H],
    k,
    heightAt,
    walkable: (x, z) => {
      if (kranz && !kz) {
        const r = Math.hypot(x - center[0], z - center[1]);
        if (r < R0 * 1.08 || r > RP - 2) return false;
      }
      const v2 = gridAt(x, z);
      return (v2 === 0 || v2 === -3) && !gateShut(x, z);
    },
    deckAt: (x, z) => bridgeAt(x, z) ?? (gridAt(x, z) === -3 ? DECK : null),
    floorAt: (x, z, y) => {
      let best = null;
      for (const s of climbs) {
        const h = surfH(s, x, z);
        if (h !== null && h <= y + 0.8 && (best === null || h > best)) best = h;
      }
      if (best !== null) return best;
      if (kranz && !kz) {
        const r = Math.hypot(x - center[0], z - center[1]);
        if (r < R0 * 1.08 || r > RP - 2) return null;
      }
      const v2 = gridAt(x, z);
      if (v2 !== 0 && v2 !== -3 || gateShut(x, z)) return null;
      return Math.max(heightAt(x, z), v2 === -3 ? bridgeAt(x, z) ?? DECK : -99);
    },
    pick: pick2,
    buildingTop: (i) => {
      const m = monAt.get(i);
      if (m) return [m.x, tops[i], m.z];
      const b = blds[i];
      if (!b) return null;
      const c = centerOf(b.r);
      return [c[0], tops[i], c[1]];
    },
    spawn: () => {
      const s = kz ? squares[0] ? centerOf(squares[0]) : at0(70, 0) : kranz ? at0(R0 * 1.5, 0) : squares[0] ? centerOf(squares[0]) : roads[0]?.r.length ? roads[0].r[Math.floor(roads[0].r.length / 2)] : center;
      const clear = (x, z) => {
        for (let i = 0; i < 8; i++) if (gridAt(x + Math.cos(i * 0.785) * 3, z + Math.sin(i * 0.785) * 3) !== 0) return false;
        return gridAt(x, z) === 0 && heightAt(x, z) > 0.2 && !life.stages.some((q) => Math.hypot(q.x - x, q.z - z) < 7);
      };
      if (rural && N < 30 && !kranz && !deep && squares.length) {
        for (const { r } of roads) for (const p of r) {
          const d = Math.hypot(p[0] - s[0], p[1] - s[1]);
          if (d >= 16 && d <= 24 && p[0] > 3 && p[1] > 3 && p[0] < W - 3 && p[1] < H - 3 && clear(...p)) return p;
        }
      }
      if (kranz && !kz) {
        for (let rad = R0 * 1.4; rad < RP - 8; rad += cell * 2) for (let i = 0; i < 24; i++) {
          const x = center[0] + Math.cos(i / 24 * 6.283) * rad, z = center[1] + Math.sin(i / 24 * 6.283) * rad;
          if (clear(x, z)) return [x, z];
        }
      }
      for (let rad = 5; rad < radius * 2; rad += cell) for (let i = 0; i < 16; i++) {
        const x = s[0] + Math.cos(i / 16 * 6.283) * rad, z = s[1] + Math.sin(i / 16 * 6.283) * rad;
        if (clear(x, z)) return [x, z];
      }
      return s;
    },
    weather,
    opening: (cam, aim) => frameCity(cam, aim, center, radius, planks, bridges, summit, heightAt),
    streetView: (cam) => frameStreet(cam, gridAt, heightAt, squares[0]?.length ? centerOf(squares[0]) : center),
    setTime,
    exposure: () => exposure,
    tick,
    setLabels: (on) => {
      labels.visible = on;
    },
    setPlaces,
    setMarks: (on) => {
      marksOn = on;
      life.setMarks(marksOn);
    },
    setHighlight: (hover, sel) => {
      if (hover !== lastHover) {
        lastHover = hover;
        shellFor(hoverShell, hover === sel ? null : hover);
      }
      if (sel !== lastSel) {
        lastSel = sel;
        shellFor(selShell, sel);
      }
    },
    pickPerson: (o, d) => {
      const step2 = cell * 0.7;
      let tMax = radius * 8;
      for (let q = 1; q < tMax; q += step2) {
        const x = o.x + d.x * q, y = o.y + d.y * q, z = o.z + d.z * q;
        const v2 = gridAt(x, z);
        if (y < heightAt(x, z) - 0.2 || v2 > 0 && v2 <= N && y <= tops[v2 - 1]) {
          tMax = q + 3;
          break;
        }
      }
      return life.pick(o, d, tMax);
    },
    toggleGate,
    speak: life.speak,
    stages: life.stages,
    setNews: life.setNews,
    crying: life.crying,
    census: life.census,
    takeDirty: () => {
      const d = dirty;
      dirty = false;
      return d;
    },
    dispose: () => {
      instanced.forEach((m) => m.dispose());
      market.dispose();
      skyLife.dispose();
      life.dispose();
      for (const h of cells.values()) for (const m of h.meshes) m.geometry.dispose();
      disposable.forEach((d) => d.dispose());
    }
  };
}
export {
  Bucket,
  Cloth,
  __default as LOOKS,
  RACES,
  STYLES,
  buildCity,
  createCitizens,
  pixelsPerMeter,
  placeProps,
  wardrobe,
  weatherNames
};
