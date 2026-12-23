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
    const v = (z - cz) * ux - (x - cx) * uz;
    const bend = noise(x / 113, z / 113) - 0.5;
    const rise = (span * 1.18 + u + bend * 29) * grade;
    const terrace = rise - Math.sin(rise * 2 * Math.PI / step2) * step2 * (rocky ? 0.105 : 0.065);
    const free = ramp(5, rocky ? 88 : 120, clear[q]);
    let land = 1 + Math.max(0, terrace) + Math.min(10, Math.max(0, heights[q] - 1)) * 0.28;
    if (rocky) {
      const seam = v + 48 * bend + 15 * Math.sin(u / 51);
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
import * as THREE2 from "three";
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
  const X = (u, v) => x + u * c - v * s;
  const Z = (u, v) => z + u * s + v * c;
  const box = (u, v, y, su, sy, sv, col) => P.solid.box(X(u, v), base + y, Z(u, v), su, sy, sv, col, rot);
  const glow = (u, v, y, su, sy, sv) => P.glow.box(X(u, v), base + y, Z(u, v), su, sy, sv, "#ffffff", rot);
  const cyl = (u, v, y, r, h, n, col, r2 = r, cap = true) => P.solid.cyl(X(u, v), base + y, Z(u, v), r, h, n, col, r2, cap);
  const gable = (u, v, y, su, sv, rise, col, alongV = false) => {
    const hu = su / 2, hv = sv / 2;
    const V = (a, b, h) => [X(u + a, v + b), base + y + h, Z(u + a, v + b)];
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
  const merlons = (u, v, y, su, sv, col) => {
    const nu = Math.max(2, Math.round(su / 2.2)), nv = Math.max(2, Math.round(sv / 2.2));
    for (let i = 0; i <= nu; i += 1) for (const sd of [-1, 1]) if (i % 2 === 0) box(u - su / 2 + su * i / nu, v + sd * sv / 2, y, su / nu, 1.1, 0.5, col);
    for (let i = 0; i <= nv; i += 1) for (const sd of [-1, 1]) if (i % 2 === 0) box(u + sd * su / 2, v - sv / 2 + sv * i / nv, y, 0.5, 1.1, sv / nv, col);
  };
  const roundTower = (u, v, y, r, h, col, spire) => {
    cyl(u, v, y - 2, r, h + 2, 12, col);
    if (spire) cyl(u, v, y + h, r * 1.18, r * 2.6, 12, spire, 0, false);
    else for (let m = 0; m < 10; m++) {
      const a = m / 10 * 6.283;
      P.solid.box(X(u, v) + Math.cos(a) * r, base + y + h, Z(u, v) + Math.sin(a) * r, 0.9, 1, 0.45, col, a + 1.57);
    }
  };
  const dome = (u, v, y, r, col) => {
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const a0 = i / steps * 1.57, a1 = (i + 1) / steps * 1.57;
      cyl(u, v, y + Math.sin(a0) * r, Math.cos(a0) * r, (Math.sin(a1) - Math.sin(a0)) * r, 14, col, Math.max(0.01, Math.cos(a1) * r), false);
    }
    box(u, v, y + r, 0.5, 2.2, 0.5, "#d8c070");
  };
  const portico = (u, frontV, width, h, depth) => {
    const n = Math.max(4, Math.round(width / 3));
    box(u, frontV + depth / 2, -0.4, width + 1.6, 1.1, depth + 2.2, st.stone);
    for (let i = 0; i < n; i++) {
      const cu = u - width / 2 + width * (i + 0.5) / n;
      cyl(cu, frontV + depth, 0.7, 0.55, h - 1.4, 8, st.pillar);
    }
    box(u, frontV + depth / 2, h - 0.7, width + 0.6, 1.1, depth + 0.6, st.pillar);
    gable(u, frontV + depth / 2, h + 0.4, width + 0.6, depth + 0.6, Math.min(3, width * 0.13), st.roof);
    glow(u, frontV + 0.08, 0.7, 2.2, 3.4, 0.14);
  };
  const windows = (u, v, y, su, h, count, normalV = true) => {
    for (let i = 0; i < count; i++) {
      const t = -su / 2 + su * (i + 0.5) / count;
      if (normalV) glow(u + t, v, y, 0.95, h, 0.12);
      else glow(u, v + t, y, 0.12, h, 0.95);
    }
  };
  const flag = (u, v, y, h = 5) => {
    box(u, v, y, 0.14, h, 0.14, "#2a2420");
    box(u + 1, v, y + h - 1.3, 2, 1.25, 0.05, st.banner);
  };
  const crate = (u, v) => box(u, v, 0, 1.1, 0.9, 1.1, "#8a6a42");
  const L22 = L2 / 2, W2 = W / 2;
  switch (kind) {
    case "whitecitadel":
    case "palace": {
      const h = 13;
      box(0, 0, -2, L2 * 0.46, h + 2, W * 0.62, st.wall);
      gable(0, 0, h, L2 * 0.46, W * 0.62, 5, st.roof);
      for (const sd of [-1, 1]) {
        box(sd * L2 * 0.34, W * 0.06, -2, L2 * 0.24, h - 1, W * 0.86, st.wall);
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
      box(0, 0, -2, L2 * 0.86, h + 2, nave, st.wall);
      gable(0, 0, h, L2 * 0.86, nave, nave * 0.62, st.roof);
      box(L2 * 0.12, 0, -2, nave * 0.9, h + 2, W, st.wall);
      gable(L2 * 0.12, 0, h, nave * 0.9, W, nave * 0.55, st.roof, true);
      cyl(L2 * 0.42, 0, -2, nave * 0.5, h + 1, 10, st.wall);
      cyl(L2 * 0.42, 0, h - 1, nave * 0.56, nave * 0.55, 10, st.roof, 0, false);
      const n = Math.max(3, Math.floor(L2 * 0.6 / 5));
      for (let i = 0; i < n; i++) {
        const u = -L2 * 0.3 + L2 * 0.52 * (i + 0.5) / n;
        for (const sd of [-1, 1]) {
          box(u + 2.2, sd * nave / 2 + sd * 0.8, 0, 0.9, h * 0.8, 1.7, st.stone);
          glow(u, sd * nave / 2, 3, 1.3, h - 7, 0.14);
        }
      }
      const tw = nave * 0.46, th = h * 1.75, u0 = -L2 * 0.43;
      for (const sd of [-1, 1]) {
        box(u0, sd * nave / 2.4, -2, tw, th + 2, tw, st.wall);
        cyl(u0, sd * nave / 2.4, th, tw * 0.72, tw * 2.5, 4, st.roof, 0, false);
        box(u0, sd * nave / 2.4, th + tw * 2.5, 0.2, 2.2, 0.2, "#d8c070");
        glow(u0 - tw / 2, sd * nave / 2.4, th * 0.68, 0.14, 4, 1.3);
      }
      glow(-L2 * 0.43 - 0.1, 0, h * 0.58, 0.14, 4.2, 4.2);
      box(-L2 * 0.43 - 0.2, 0, 0, 0.2, 5.2, 3.4, st.dark);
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
          const u = Math.cos(a) * (A + 0.05), v = Math.sin(a) * (B + 0.05);
          P.solid.box(X(u, v), base + 1.2 + t * 6.8, Z(u, v), 2.4, 4.8, 0.18, st.dark, rot + Math.atan2(B * Math.cos(a), -A * Math.sin(a)));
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
      box(0, 0, -2, L2, h + 2, W * 0.72, st.wall);
      gable(0, 0, h, L2, W * 0.72, 4, st.roof);
      portico(0, W * 0.36, L2 * 0.46, h - 1, 3);
      for (const f of [2.2, 6.6]) {
        windows(-L2 * 0.36, W * 0.36 + 0.05, f, L2 * 0.24, 2.2, 3);
        windows(L2 * 0.36, W * 0.36 + 0.05, f, L2 * 0.24, 2.2, 3);
        windows(0, -W * 0.36 - 0.05, f, L2 * 0.9, 2.2, 8);
      }
      if (L2 > 26) dome(0, -W * 0.08, h + 3.6, Math.min(W * 0.24, 6), st.dark);
      else {
        box(0, -W * 0.08, h, 4, 8, 4, st.wall);
        P.glow.cyl(X(0, -W * 0.08 + 2.04), base + h + 5.6, Z(0, -W * 0.08 + 2.04), 1, 0.05, 10, "#ffffff");
        cyl(0, -W * 0.08, h + 8, 3, 3.4, 4, st.dark, 0, false);
      }
      flag(L2 * 0.42, 0, h + 2);
      return base + h + 12;
    }
    case "bank": {
      const h = 9.5;
      box(0, 0, -2, L2, h + 2, W * 0.76, st.stone);
      box(0, 0, h, L2 + 0.5, 0.8, W * 0.76 + 0.5, st.pillar);
      gable(0, 0, h + 0.8, L2, W * 0.76, 2.4, st.dark);
      portico(0, W * 0.38, L2 * 0.7, h, 2.6);
      windows(0, -W * 0.38 - 0.05, 3, L2 * 0.8, 3.2, 5);
      for (const sd of [-1, 1]) windows(sd * L2 / 2 + sd * 0.05, 0, 3, W * 0.6, 3.2, 3, false);
      return base + h + 4;
    }
    case "academy": {
      const h = 9;
      box(0, -W * 0.34, -2, L2, h + 2, W * 0.32, st.wall);
      gable(0, -W * 0.34, h, L2, W * 0.32, 3.4, st.roof);
      for (const sd of [-1, 1]) {
        box(sd * (L22 - W * 0.13), W * 0.14, -2, W * 0.26, h + 2, W * 0.64, st.wall);
        gable(sd * (L22 - W * 0.13), W * 0.14, h, W * 0.26, W * 0.64, 3.2, st.roof, true);
        windows(sd * (L22 - W * 0.26) - sd * 0.05, W * 0.14, 2.4, W * 0.5, 2.4, 4, false);
        windows(sd * (L22 - W * 0.26) - sd * 0.05, W * 0.14, 6.2, W * 0.5, 2, 4, false);
      }
      windows(0, -W * 0.18 + 0.05, 2.4, L2 * 0.46, 2.4, 6);
      windows(0, -W * 0.18 + 0.05, 6.2, L2 * 0.46, 2, 6);
      box(0, -W * 0.34, h, 5, 9, 5, st.wall);
      cyl(0, -W * 0.34, h + 9, 3.6, 5.5, 4, st.roof, 0, false);
      cyl(0, W * 0.15, 0, 0.3, 2.2, 6, st.timber);
      cyl(0, W * 0.15, 2.2, 2.2, 3.4, 8, "#4f8038", 0.6);
      return base + h + 15;
    }
    case "fort": {
      const h = 6.5, col = st.stone;
      for (const sd of [-1, 1]) {
        box(0, sd * W2, -2, L2, h + 2, 1.5, col);
        box(sd * L22, 0, -2, 1.5, h + 2, W, col);
        merlons(0, sd * W2, h, L2, 0.1, col);
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) roundTower(a * L22, b * W2, 0, 2.6, h + 3, col);
      box(0, W2 + 0.1, 0, 4.4, 4.4, 1.7, st.dark);
      const rows = Math.max(2, Math.floor(W / 10));
      for (let i = 0; i < rows; i++) {
        const v = -W2 + W * (i + 0.6) / (rows + 0.4);
        if (Math.abs(v - W2) < 8) continue;
        box(-L2 * 0.14, v, -1, L2 * 0.5, 4.2, 4.6, st.wall);
        gable(-L2 * 0.14, v, 3.2, L2 * 0.5, 4.6, 1.8, st.roof);
      }
      box(L2 * 0.32, -W * 0.18, -1, L2 * 0.2, 9, L2 * 0.2, col);
      merlons(L2 * 0.32, -W * 0.18, 8, L2 * 0.2, L2 * 0.2, col);
      flag(L2 * 0.32, -W * 0.18, 9, 6);
      return base + 16;
    }
    case "castle": {
      const h = 9.5, col = st.wall;
      for (const sd of [-1, 1]) {
        box(0, sd * W2, -2, L2, h + 2, 2.4, col);
        box(sd * L22, 0, -2, 2.4, h + 2, W, col);
        merlons(0, sd * W2, h, L2, 0.6, col);
        merlons(sd * L22, 0, h, 0.6, W, col);
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) roundTower(a * L22, b * W2, 0, 4, h + 5, col, b < 0 ? st.dark : void 0);
      box(0, W2 + 0.2, 0, 5, 5.5, 2.8, st.dark);
      roundTower(-4.2, W2, 0, 3, h + 3, col);
      roundTower(4.2, W2, 0, 3, h + 3, col);
      const kh = h * 2.6, ks = Math.min(L2, W) * 0.36;
      box(-L2 * 0.08, -W * 0.08, -2, ks, kh + 2, ks, col);
      merlons(-L2 * 0.08, -W * 0.08, kh, ks, ks, col);
      for (const a of [-1, 1]) for (const b of [-1, 1]) roundTower(-L2 * 0.08 + a * ks / 2, -W * 0.08 + b * ks / 2, 0, 2.2, kh + 3, col, st.dark);
      for (let f = 0; f < 4; f++) for (const sd of [-1, 1]) glow(-L2 * 0.08 + sd * ks / 4, -W * 0.08 + ks / 2 + 0.05, 4 + f * 6, 0.9, 2, 0.12);
      box(L2 * 0.27, W * 0.1, -1, L2 * 0.3, h, W * 0.42, col);
      gable(L2 * 0.27, W * 0.1, h - 1, L2 * 0.3, W * 0.42, 4, st.dark, true);
      flag(-L2 * 0.08, -W * 0.08, kh + 1, 7);
      return base + kh + 8;
    }
    case "longhouse": {
      const h = 3.6, rise = Math.min(5.8, W * 0.41);
      box(0, 0, -1.6, L2 * 0.89, h + 1.6, W * 0.72, st.timber);
      gable(0, 0, h, L2 * 0.98, W * 0.9, rise, st.roof);
      for (const side of [-1, 1]) {
        for (let i = -4; i <= 4; i++) {
          const u = L2 * i * 0.105;
          box(u, side * W * 0.36, -0.4, 0.32, h + 0.55, 0.4, st.dark);
          if (i < 4) glow(u + L2 * 0.052, side * W * 0.36, 2.45, L2 * 0.044, 0.47, 0.12);
        }
        box(side * L2 * 0.447, 0, 0, 0.22, 2.9, 2.4, st.dark);
        box(side * L2 * 0.45, 0, h + rise - 0.4, 0.42, 1.75, 0.48, st.timber);
        box(side * L2 * 0.465, 0, h + rise + 0.86, 1, 0.34, 0.48, st.banner);
      }
      box(0, 0, h + rise - 0.1, L2 * 0.93, 0.26, 0.36, st.dark);
      out.smoke.push([x, base + h + rise + 0.2, z]);
      return base + h + rise + 1.35;
    }
    case "brinewell": {
      cyl(0, 0, -1.6, 3.7, 1.8, 12, st.stone);
      cyl(0, 0, 0.2, 1.9, 1.05, 12, "#cebca2");
      cyl(0, 0, 1.25, 1.56, 0.025, 12, "#1e373b");
      for (const side of [-1, 1]) box(side * 2.25, 0, 0, 0.35, 4.4, 0.35, st.timber);
      box(0, 0, 3, 5.4, 0.24, 0.24, st.dark);
      box(0.15, 0, 1.25, 0.08, 1.76, 0.08, st.timber);
      gable(0, 0, 4.3, 6, 4.8, 1.4, st.roof);
      return base + 5.7;
    }
    case "adit": {
      const h = 6.4;
      box(0, -W * 0.1, -2, L2 * 0.96, h + 2, W * 0.68, st.stone);
      box(0, W * 0.25, 0, 4.6, 4.5, 0.25, st.dark);
      for (let i = -3; i <= 3; i++) box(i * 0.6, W * 0.28, 0, 0.11, 4.6, 0.25, st.timber);
      for (const side of [-1, 1]) box(side * 2.7, W * 0.3, -0.8, 0.9, 5.6, 1.3, st.pillar);
      box(0, W * 0.3, 4.6, 6.5, 0.8, 1.4, st.pillar);
      glow(0, W * 0.38, 4.85, 0.55, 0.7, 0.28);
      return base + h;
    }
    case "pillar": {
      for (let i = 0; i < 6; i++) cyl(0, 0, i * 0.3, 4.5 - i * 0.48, 0.32, 12, st.stone);
      cyl(0, 0, 1.8, 1.45, 5.4, 10, st.pillar, 1.15);
      cyl(0, 0, 7.2, 1.9, 0.4, 10, st.stone);
      for (const side of [-1, 1]) box(0.5 * side, 1.52, 0.9, 0.12, 6.9, 0.14, st.timber);
      for (let i = 0; i < 18; i++) box(0, 1.54, 1.5 + i * 0.34, 1.1, 0.09, 0.12, st.timber);
      return base + 7.8;
    }
    case "tarworks": {
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        box(a * L2 * 0.38, b * W * 0.36, -1, 0.32, 5, 0.32, st.timber);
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
      box(0, 0, -2, L2, h + 2, W, st.wall);
      gable(0, 0, h, L2, W, 3, st.roof);
      const n = Math.max(2, Math.floor(L2 / 8));
      for (let i = 0; i < n; i++) {
        const u = -L22 + L2 * (i + 0.5) / n;
        box(u, W2 + 0.05, 0, 3.2, 3.7, 0.15, st.timber);
        box(u, W2 + 0.1, 3.7, 3.6, 0.3, 0.2, st.dark);
        crate(u + 2.6, W2 + 1.3);
        if (i % 2) crate(u - 2.5, W2 + 1.2);
      }
      return base + h + 3.2;
    }
    case "shipyard": {
      const h = 8;
      for (let i = 0; i <= 6; i++) for (const sd of [-1, 1]) box(-L22 + L2 * i / 6, sd * W2 * 0.86, 0, 0.4, h, 0.4, st.timber);
      gable(0, 0, h, L2, W, 3.4, st.roof);
      const hull = st.timber;
      box(0, 0, 1.1, L2 * 0.66, 1.9, W * 0.34, hull);
      box(0, 0, 3, L2 * 0.54, 0.9, W * 0.26, "#6a4a2c");
      cyl(L2 * 0.36, 0, 1.2, W * 0.17, 2.5, 3, hull, 0.05);
      box(-L2 * 0.33, 0, 2.6, 2, 2.2, W * 0.3, hull);
      box(0, 0, 3.8, 0.35, 9, 0.35, st.timber);
      for (let i = 0; i < 6; i++) box(-L22 + 2 + i * 1.6, W2 - 0.2, 0, 1.3, 0.45, 2.4, "#8a6a42");
      return base + h + 4;
    }
    case "factory": {
      const h = 7.5;
      box(0, 0, -2, L2, h + 2, W, st.wall);
      const n = Math.max(2, Math.floor(L2 / 7));
      for (let i = 0; i < n; i++) gable(-L22 + L2 * (i + 0.5) / n, 0, h, L2 / n, W, 2.6, st.roof, true);
      windows(0, W2 + 0.05, 2.4, L2 * 0.9, 3, n * 2);
      for (const [u, v] of [[-L2 * 0.36, -W * 0.28], [L2 * 0.32, -W * 0.3]]) {
        cyl(u, v, 0, 1.2, h + 11, 9, st.dark, 0.8);
        out.smoke.push([X(u, v), base + h + 11.5, Z(u, v)]);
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
      box(0, 0, -2, w, h + 2, w, st.stone);
      for (let i = -1; i <= 1; i += 2) {
        box(i * w / 2 - i * 0.3, i * w / 2 - i * 0.3, h, 0.6, 4, 0.6, st.stone);
        box(i * w / 2 - i * 0.3, -i * w / 2 + i * 0.3, h, 0.6, 4, 0.6, st.stone);
      }
      cyl(0, 0, h + 0.4, 0.9, 1.8, 8, "#a8863c", 0.45);
      box(0, 0, h + 4, w + 0.6, 0.4, w + 0.6, st.stone);
      cyl(0, 0, h + 4.4, w * 0.72, w * 1.2, 4, st.dark, 0, false);
      glow(0, w / 2 + 0.05, h * 0.6, 0.8, 1.8, 0.12);
      return base + h + 4.4 + w * 1.2;
    }
    case "darktower": {
      const w = Math.min(L2, W) * 0.82, h1 = 9, h2 = 16, h3 = 22;
      const w2 = w * 0.84, w3 = w * 0.66;
      const cornice = st.stone;
      box(0, 0, -2, w + 1.4, 3.2, w + 1.4, st.stone);
      box(0, 0, -2, w, h1 + 2, w, st.wall);
      box(0, 0, h1, w + 0.6, 0.6, w + 0.6, cornice);
      box(0, 0, h1, w2, h2 - h1, w2, st.wall);
      box(0, 0, h2, w2 + 0.6, 0.6, w2 + 0.6, cornice);
      box(0, 0, h2, w3, h3 - h2, w3, st.wall);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * w / 2, b * w / 2, -1, 1.6, h1, 1.6, st.stone);
      const win = (u, v, y, hh, alongU, lit) => {
        if (lit) glow(u, v, y, alongU ? 0.7 : 0.12, hh, alongU ? 0.12 : 0.7);
        else box(u, v, y, alongU ? 0.7 : 0.12, hh, alongU ? 0.12 : 0.7, "#2b333b");
        box(u, v, y - 0.25, alongU ? 1.1 : 0.3, 0.25, alongU ? 0.3 : 1.1, cornice);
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
      box(0, 0, h3, w3 + 1, 0.7, w3 + 1, cornice);
      merlons(0, 0, h3 + 0.7, w3 + 0.8, w3 + 0.8, st.wall);
      cyl(0, 0, h3 + 0.7, w3 * 0.6, w3 * 0.95, 4, st.roof, 0, false);
      box(0, 0, h3 + 0.7 + w3 * 0.95, 0.16, 2.2, 0.16, "#2a2420");
      merlons(0, 0, h1 + 0.6, w - 0.2, w - 0.2, st.wall);
      box(0, w / 2 + 0.2, -0.4, 3.6, 4.6, 0.5, cornice);
      box(0, w / 2 + 0.48, 0, 2.4, 3.4, 0.1, "#3a2a1e");
      return base + h3 + 0.7 + w3 * 0.95 + 2;
    }
  }
}
init_define_import_meta_env();
import * as THREE from "three";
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
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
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
      for (let x = Math.round(x0 * size); x < Math.round(x1 * size); x++) put(at(x, y), jit && p.r !== void 0 ? { ...p, r: p.r + (rnd() - 0.5) * jit } : p);
  };
  const shape = (f, p, jit = 0) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) if (f((x + 0.5) / size, (y + 0.5) / size)) put(at(x, y), jit && p.r !== void 0 ? { ...p, r: p.r + (rnd() - 0.5) * jit } : p);
  };
  const blotch = (cells, amp) => {
    const v = Array.from({ length: cells * cells }, () => (rnd() - 0.5) * amp);
    const get = (i, j) => v[j % cells * cells + i % cells];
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
      data[q] = Math.max(0, Math.min(255, data[q] + (rnd() - 0.5) * amp));
    }
  };
  const px = 1.2 / size;
  const courses = (rows, cols, tone, joint, vary) => {
    rect(0, 0, 1, 1, { r: joint });
    for (let j = 0; j < rows; j++) {
      const shift = (j % 2 ? 0.5 : 0) / cols + rnd() * 0.2 / cols;
      for (let i = 0; i < cols; i++) {
        const x0 = i / cols + shift, x1 = (i + 1) / cols + shift - px * 1.6;
        const t = tone + (rnd() - 0.5) * vary;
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
      let x = rnd() * 0.1;
      const start = x;
      while (x < start + 1) {
        const w = Math.min(0.1 + rnd() * 0.16, start + 1 - x), t = 132 + (rnd() - 0.5) * 56;
        const y0 = j / rows + rnd() * 0.012, y1 = (j + 1) / rows - rnd() * 0.012;
        shape((u, v) => {
          const du = ((u - x) % 1 + 1) % 1;
          if (du > w - px || v < y0 + px || v > y1) return false;
          const a = Math.abs(du / w - 0.5) * 2, b = Math.abs((v - y0) / (y1 - y0) - 0.5) * 2;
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
    const t = 128 + (rnd() - 0.5) * 34;
    rect(i / 11, 0, (i + 1) / 11, 1, { r: t }, 12);
    rect(i / 11, 0, i / 11 + px * 1.4, 1, { r: t - 52 });
  }
  blotch(11, 14);
  L2 = WALL.logs;
  for (let j = 0; j < 8; j++) {
    const t = 128 + (rnd() - 0.5) * 22;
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
        const t = tone + (rnd() - 0.5) * vary;
        for (let y = Math.floor(j / rows * size); y < Math.floor((j + 1) / rows * size); y++) {
          const f = y / size * rows - j;
          for (let x = 0; x < Math.ceil(size / cols); x++) {
            const g = (x + 0.5) / (size / cols), side = Math.abs(g - 0.5) * 2;
            const edge = f > 1 - round * side * side - 0.17 ? -62 : 0;
            put(at(Math.round((i / cols + shift) * size) + x, y), { r: t + edge + (0.5 - f) * 44 - (x < size / 128 ? 38 : 0) + (rnd() - 0.5) * 10 });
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
    const t = 128 + (rnd() - 0.5) * 60;
    for (let y = 0; y < size; y++) put(at(x, y), { r: t + (rnd() - 0.5) * 34 - (y / size * 4 % 1 > 0.86 ? 34 : 0) });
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
    for (let y = 0; y < size; y++) put(at(x, y), { r: r - (y / size * 6 % 1 > 0.9 ? 30 : 0) + (rnd() - 0.5) * 10 });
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
    const inArch = (u, v, g) => u > x0 - g && u < x1 + g && v > y0 - g && (v < spring || ((u - cx) / (rr + g)) ** 2 + ((v - spring) / (rr * 0.9 + g)) ** 2 < 1);
    shape((u, v) => inArch(u, v, 0.075), { r: 164 }, 22);
    shape((u, v) => inArch(u, v, 0.028), { r: 112, g: 255 });
    shape((u, v) => inArch(u, v, 0), { r: 130, b: 255 }, 18);
    shape((u, v) => inArch(u, v, 0) && v > spring, { r: 78, b: 255 });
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
    shape((u, v) => {
      if (v < y0 - 0.06 || v > y1 + 0.03) return false;
      const g = 0.11 - (v - y0) / (y1 - y0) * 0.065;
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
    for (let v = y0 + 0.09; v < y1 - 0.03; v += 0.11) rect(x0, v, x1, v + 0.016, { r: 140, g: 255 });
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
    shape((u, v) => {
      const t = ((u - x0) * dx + (v - y0) * dy) / l2;
      return t >= 0 && t <= 1 && Math.hypot(u - x0 - dx * t, v - y0 - dy * t) < 0.028;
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
    const inside = (u, v, g) => u > x0 - g && u < x1 + g && (arch ? v < spring || ((u - cx) / (rr + g)) ** 2 + ((v - spring) / (0.17 + g)) ** 2 < 1 : v < top + g);
    shape((u, v) => inside(u, v, 0.075), { r: arch ? 168 : 104, g: arch ? 0 : 255 }, 24);
    shape((u, v) => inside(u, v, 0), { r: 92, g: 255 }, 16);
    for (let u = x0 + 0.08; u < x1 - 0.02; u += 0.08) shape((a, v) => inside(a, v, 0) && a > u && a < u + 0.012, { r: 52, g: 255 });
    rect(x0, top - (arch ? 0.14 : 0.09), x1, top - (arch ? 0.11 : 0.06), { r: 54, g: 255 });
    for (const v of [0.18, 0.46]) rect(x0 + 0.02, v, x1 - 0.1, v + 0.025, { r: 46, g: 255 });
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
  const t = new THREE.DataArrayTexture(data, size, size, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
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
var obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
var text = (v) => (Array.isArray(v) ? v.map(text).join(" ") : typeof v === "string" ? v : v && typeof v === "object" ? Object.values(v).map(text).join(" ") : "").toLowerCase();
var hexes = (v) => {
  const out = text(v).match(/#[0-9a-f]{6}\b/g);
  return out?.length ? out : void 0;
};
var pick = (s, table) => table.find(([re]) => re.test(s))?.[1];
var num = (v) => {
  const all = (typeof v === "number" ? [v] : (text(v).match(/\d+/g) ?? []).map(Number)).filter((n) => n >= 1 && n <= 6);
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
          for (const v of [-W / 2 - 0.4, 0, W / 2 + 0.4]) {
            const px = x + ux * u - uz * v, pz = z + uz * u + ux * v;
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
  const a = new THREE2.Vector3(), b = new THREE2.Vector3(), n = new THREE2.Vector3();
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
  const lodge = new THREE2.LOD();
  lodge.name = "city-landmark-" + m.kind;
  const base = env.heightAt(m.x, m.z);
  lodge.position.set(m.x, base, m.z);
  lodge.rotation.y = -m.rot + (transverse ? Math.PI / 2 : 0);
  let top = 0;
  for (const close of [true, false]) {
    const solid = env.newBucket(), roof = env.newBucket();
    const box = (u, y, v, l, h, w, color = wall) => {
      solid.box(u, y, v, l, h, w, color);
    };
    const roofColor = gothic && m.kind === "cathedral" ? "#434859" : st.roof;
    const hip = (u, y, v, l, w, rise, ridge = 0.64, swept = false) => {
      const A = [u - l / 2, y, v - w / 2], B = [u + l / 2, y, v - w / 2];
      const C2 = [u + l / 2, y, v + w / 2], D = [u - l / 2, y, v + w / 2];
      const E = [u - l * ridge / 2, y + rise, v], F = [u + l * ridge / 2, y + rise, v];
      if (swept) {
        const G = [u - l * 0.4, y + rise * 0.19, v - w * 0.38];
        const H = [u + l * 0.4, y + rise * 0.19, v - w * 0.38];
        const I = [u + l * 0.4, y + rise * 0.19, v + w * 0.38];
        const J = [u - l * 0.4, y + rise * 0.19, v + w * 0.38];
        roof.quad(A, B, H, G, roofColor, 0.83);
        roof.quad(D, C2, I, J, roofColor, 0.83);
        roof.quad(B, C2, I, H, roofColor, 0.83);
        roof.quad(A, D, J, G, roofColor, 0.83);
        roof.quad(G, H, F, E, roofColor);
        roof.quad(J, I, F, E, roofColor);
        roof.tri(H, I, F, roofColor);
        roof.tri(G, J, E, roofColor);
      } else {
        roof.quad(A, B, F, E, roofColor);
        roof.quad(D, C2, F, E, roofColor);
        roof.tri(B, C2, F, roofColor);
        roof.tri(A, D, E, roofColor);
      }
    };
    const dome = (u, y, v, r) => {
      const bands = close ? 6 : 3;
      for (let i = 0; i < bands; i++) {
        const a = i * Math.PI / (2 * bands), b = (i + 1) * Math.PI / (2 * bands);
        roof.cyl(
          u,
          y + r * Math.sin(a),
          v,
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
    const opening = (u, y, v, w, h, pointed, color = dark) => {
      solid.quad([u - w / 2, y, v], [u + w / 2, y, v], [u + w / 2, y + h * 0.64, v], [u - w / 2, y + h * 0.64, v], color);
      if (pointed) solid.tri([u - w / 2, y + h * 0.64, v], [u + w / 2, y + h * 0.64, v], [u, y + h, v], color);
      else for (let j = 0; j < 5; j++) {
        const a = Math.PI * j / 5, b = Math.PI * (j + 1) / 5;
        solid.tri(
          [u, y + h * 0.64, v],
          [u + Math.cos(a) * w / 2, y + h * (0.64 + 0.36 * Math.sin(a)), v],
          [u + Math.cos(b) * w / 2, y + h * (0.64 + 0.36 * Math.sin(b)), v],
          color
        );
      }
    };
    const tower = (u, v, w, h, spire) => {
      if (romanesque) solid.cyl(u, -2.8, v, w * 0.62, h + 2.8, close ? 12 : 7, wall);
      else box(u, -2.8, v, w, h + 2.8, w);
      box(u, h - 0.8, v, w * 1.12, 0.65, w * 1.12, wood ? st.stone : st.pillar);
      if (close) {
        const end = w * (romanesque ? 0.623 : 0.5);
        for (const side of [-1, 1]) {
          for (const dx of [-0.135, 0.135]) opening(u + w * dx, h - 4.1, v + side * (end + 0.03), w * 0.17, 2.85, gothic);
          if (!romanesque) {
            for (const s of [-1, 1]) box(u + side * w * 0.454, -1, v + s * w * 0.454, w * 0.136, h + 0.7, w * 0.136, st.stone);
            if (m.kind !== "hall" && !pagoda) for (const level2 of [0.19, 0.58]) {
              const y = h * level2;
              const height = Math.min(3.6, h * 0.16);
              const face = v + side * (end + 0.042);
              opening(u, y, face, w * 0.32, height, gothic, st.stone);
              opening(u, y + 0.1, face + side * 0.04, w * 0.21, height - 0.32, gothic, glass);
              box(u, y - 0.12, face, w * 0.4, 0.22, 0.32, st.pillar);
              box(u, y, face + side * 0.06, 0.084, height * 0.72, 0.08, st.pillar);
              box(u + side * end, y, v, 0.12, height * 0.74, w * 0.14, glass);
            }
            box(u + side * w * 0.503, h - 4, v, 0.09, 2.38, w * 0.22, glass);
          }
        }
        for (const y of [h - 4.65, h * 0.51]) box(u, y, v, w * 1.13, 0.29, w * 1.13, wood ? st.timber : st.stone);
        if (m.kind === "hall") roundel(u, h - 6.55, v + end + 0.07, Math.min(w * 0.345, 1.48), true);
        if (!romanesque && !pagoda && !domes) {
          solid.cyl(u, h + spire - 0.12, v, 0.13, 1.18, 6, brass, 0.03);
          if (gothic) for (const a of [-1, 1]) for (const b of [-1, 1]) {
            solid.cyl(u + a * w * 0.48, h - 0.4, v + b * w * 0.48, w * 0.115, spire * 0.31, 5, st.stone, 0);
          }
        }
      }
      if (pagoda) {
        hip(u, h * 0.44, v, w * 1.58, w * 1.58, 1.6, 0.65, true);
        box(u, h, v, w * 0.69, h * 0.2, w * 0.69, wall);
        hip(u, h, v, w * 1.42, w * 1.42, 2.1, 0.54, true);
        hip(u, h * 1.2, v, w * 1.1, w * 1.1, spire * 0.42, 0.45, true);
        return h * 1.2 + spire * 0.42;
      }
      if (domes) return dome(u, h, v, w * 0.58);
      const cap = gothic ? "#404556" : alpine ? m.kind === "castle" ? "#514248" : "#8a3026" : st.roof;
      const sides = romanesque ? close ? 12 : 8 : 4;
      roof.cyl(u, h, v, w * 0.82, spire * 0.14, sides, cap, w * 0.58, false, Math.PI / 4);
      roof.cyl(u, h + spire * 0.14, v, w * 0.58, spire * 0.86, sides, cap, 0, false, Math.PI / 4);
      return h + spire;
    };
    if (m.kind === "cathedral") {
      const h = THREE2.MathUtils.clamp(0.65 * L2 + 0.25 * W, 12, 24);
      const nave = L2 * 0.49, front = W * 0.438, aisle = h * 0.55;
      const pitch = h * (gothic || wood ? 0.42 : alpine ? 0.34 : 0.23);
      const width = Math.min(L2 * 0.258, W * 0.28);
      const transept = -W * 0.27;
      const skin = alpine ? "#963f32" : gothic ? "#434859" : st.roof;
      const crown = wood ? st.timber : st.pillar;
      box(0, -3, 0, L2 * 0.89, 3.55, W * 0.91, st.stone);
      box(0, 0.53, W * 0.05, nave, h - 0.53, front * 2 - W * 0.1);
      box(0, 0.5, W * 0.05, L2 * 0.82, aisle, W * 0.71);
      box(0, 0.48, transept, L2 * 0.93, h * 0.85, W * 0.22);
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
          box(sign2 * L2 * 0.409, 0.45, z, 0.79, aisle + 0.44, 0.63, st.stone);
          box(sign2 * L2 * 0.409, aisle + 0.8, z, 0.9, 0.25, 0.83, crown);
          if (t < -0.1) continue;
          const bay = z + W * 0.055;
          for (const upper of [false, true]) {
            const x2 = sign2 * (upper ? nave / 2 : L2 * 0.41);
            const a = upper ? h * 0.775 : 1.95, b = upper ? h * 0.953 : aisle - 0.36;
            const d = W * 0.029;
            const p = (v, y) => [x2 + sign2 * 0.035, y, bay + v];
            solid.quad(p(-d, a), p(d, a), p(d, b - 0.65), p(-d, b - 0.65), glass);
            solid.tri(p(-d, b - 0.65), p(d, b - 0.65), p(0, b), glass);
            box(x2, a, bay, 0.19, b - a, 0.095, crown);
          }
          if (gothic) {
            const x1 = sign2 * L2 * 0.41, x2 = sign2 * nave / 2;
            solid.quad([x1, aisle, z], [x1, aisle + 1, z], [x2, h * 0.92, z], [x2, h * 0.85, z], crown);
            solid.cyl(x1, aisle + 1, z, 0.52, 1.9, 4, st.stone, 0);
          }
        }
      }
      for (const z of [front, -W * 0.338]) solid.tri([-nave / 2, h, z], [nave / 2, h, z], [0, h + pitch, z], wall);
      if (domes) {
        const r = Math.min(L2 * 0.315, W * 0.23);
        solid.cyl(0, h, transept, r, pitch + 1.1, 12, wall);
        solid.cyl(0, h + pitch + 0.7, transept, r * 1.08, 0.45, 12, crown);
        top = Math.max(top, dome(0, h + pitch + 1.1, transept, r * 1.06));
      } else if (wood || pagoda) {
        top = Math.max(top, tower(0, transept, width * 1.1, h * 1.45, pitch * 1.4));
      }
      if (close) {
        for (let i = 0; i < 3; i++) box(0, -0.4, front + W * 0.01 * i, nave * 0.73, 0.96 - i * 0.17, W * 0.078, st.stone);
        const door = Math.min(3.35, nave * 0.39);
        opening(0, 0.54, front + 0.04, door * 1.34, 6, gothic, st.stone);
        opening(0, 0.54, front + 0.09, door * 1.15, 5.55, gothic, crown);
        opening(0, 0.54, front + 0.14, door, 5, gothic);
        for (const q of [-0.5, 0, 0.5]) box(q * door * 0.5, 0.52, front + 0.18, 0.1, 4.3, 0.11, st.timber);
        for (const side of [-1, 1]) {
          box(side * door * 0.65, 0.53, front + 0.16, 0.32, 4.2, 0.38, crown);
          box(side * door * 0.65, 4.59, front + 0.16, 0.59, 0.28, 0.6, st.stone);
        }
        box(0, h - 0.38, front, nave, 0.34, 0.4, crown);
        for (const i of [-1, 0, 1]) opening(i * nave * 0.125, h + 0.21, front + 0.04, nave * 0.07, pitch * (i ? 0.29 : 0.47), gothic, glass);
        for (const i of [-1, 1]) {
          box(i * door * 0.22, 1.9, front + 0.19, 0.48, 0.08, 0.1, brass);
          box(i * door * 0.22, 3.2, front + 0.19, 0.48, 0.08, 0.1, brass);
        }
        roundel(0, h * 0.686, front + 0.075, Math.min(h * 0.163, nave * 0.254), false);
      }
    } else if (m.kind === "castle") {
      const h = Math.max(10, Math.min(18, W * 0.56));
      box(0, -3, 0, L2 * 0.53, h + 3, W * 0.62);
      for (const side of [-1, 1]) {
        box(side * L2 * 0.36, -3, 0, W * 0.09, h * 0.54 + 3, W * 0.65, st.stone);
        if (close) for (let j = -3; j <= 3; j++) {
          box(side * L2 * 0.266, h * 0.65, j * W * 0.075, 0.12, h * 0.19, W * 0.04, glass);
          box(side * L2 * 0.36, h * 0.54, j * W * 0.075, 0.79, 1.05, W * 0.043, st.stone);
          opening(j * L2 * 0.07, h * 0.65, side * (W * 0.31 + 0.04), L2 * 0.033, h * 0.19, gothic);
        }
      }
      if (close) {
        box(0, -2, W * 0.38, 6.1, h * 0.65 + 2, W * 0.13, wall);
        opening(0, -0.05, W * 0.445 + 0.05, 4.6, 6, gothic, st.pillar);
        opening(0, -0.05, W * 0.445 + 0.1, 3.8, 5.6, gothic);
        for (let j = -2; j <= 2; j++) box(j * 1.25, h * 0.65, W * 0.43, 0.7, 1.1, 0.8, st.stone);
      }
      hip(0, h, 0, L2 * 0.56, W * 0.67, h * 0.45);
      for (const side of [-1, 1]) {
        box(0, -3, side * W * 0.34, L2 * 0.76, h * 0.54 + 3, W * 0.1, st.stone);
        top = tower(side * L2 * 0.36, W * 0.32, W * 0.24, h * 0.92, h * 0.47);
        tower(side * L2 * 0.36, -W * 0.32, W * 0.23, h * 0.92, h * 0.47);
        if (close) for (let j = -4; j <= 4; j++) box(j * L2 * 0.078, h * 0.54, side * W * 0.37, L2 * 0.045, 1.05, 0.68, st.stone);
      }
      top = Math.max(top, h * 1.45, tower(-L2 * 0.12, -W * 0.105, W * 0.245, h * 1.45, h * 0.61));
    } else if (m.kind === "hall") {
      const h = Math.max(9, Math.min(14, W * 0.74));
      box(0, -2.8, 0, L2 * 0.92, h + 2.8, W * 0.79);
      box(0, h * 0.53, 0, L2 * 0.94, 0.36, W * 0.82, st.pillar);
      hip(0, h, 0, L2 * 0.97, W * 0.84, W * (gothic ? 0.43 : 0.23), 0.92);
      top = tower(L2 * 0.28, W * 0.24, W * 0.32, h * 1.92, h * 0.81);
      for (let i = -3; i <= 3; i++) {
        if (!close) {
          opening(i * L2 * 0.12, 0.3, W * 0.4, L2 * 0.076, h * 0.43, true);
          opening(i * L2 * 0.12, h * 0.6, W * 0.4, L2 * 0.046, h * 0.25, true);
          continue;
        }
        if (Math.abs(i * L2 * 0.12 - L2 * 0.28) < W * 0.16) continue;
        box((i - 0.5) * L2 * 0.12, -0.5, W * 0.392, 0.34, h + 0.52, 0.41, st.stone);
        box(i * L2 * 0.12, h * 0.59, W * 0.4, L2 * 0.07, 0.16, 0.36, st.pillar);
        opening(i * L2 * 0.12, 0.3, W * 0.396, L2 * 0.077, h * 0.45, gothic);
        opening(i * L2 * 0.12, h * 0.6, W * 0.396, L2 * 0.045, h * 0.25, gothic);
      }
    } else if (m.kind === "market") {
      const bazaar2 = era === "eastern" && !pagoda;
      const h = Math.max(bazaar2 ? 4.65 : 3.5, Math.min(6, W * 0.41));
      box(0, -1.6, 0, L2 * 0.94, 1.87, W * 0.86, st.stone);
      for (const side of [-1, 1]) {
        const z = side * W * 0.34;
        for (let i = -2; i <= 2; i++) {
          const u = L2 * i * 0.215, post = W * 0.075;
          box(u, 0.27, z, post, h, post, bazaar2 ? st.pillar : st.timber);
          if (close) {
            box(u, h - 0.44, z, post * 1.58, 0.42, post * 1.58, st.stone);
            box(u, 0.25, z, post * 1.33, 0.52, post * 1.33, st.stone);
          }
          if (i === 2 || !close) continue;
          const x = u + L2 * 0.1075;
          box(x, 0.27, side * W * 0.235, L2 * 0.16, 0.92, W * 0.18, st.timber);
          for (let j = -1; j <= 1; j++) {
            const colors2 = ["#b14734", "#d2a545", "#497e77", "#dfcda0"];
            box(x + j * L2 * 0.05, 1.2, side * W * 0.235, L2 * 0.047, 0.28, W * 0.175, colors2[(j + i + 4) % 4]);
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
        box(0, h - 0.13, z, L2 * 0.94, 0.4, W * 0.105, bazaar2 ? st.stone : st.timber);
      }
      if (bazaar2) {
        box(0, h + 0.25, 0, L2, 0.52, W, wall);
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
      box(0, -2.6, 0, w * 1.23, 3.9, w * 1.23, st.stone);
      if (pagoda && m.kind === "belltower") {
        const red = "#87382b", tile = "#334747";
        let floor = 1.28;
        for (let tier = 0; tier < 4; tier++) {
          const r = w * (0.445 - tier * 0.058), e = r + w * 0.19;
          const height = tier === 0 ? 4.7 : 3.42;
          const y = floor + height, rise = tier === 3 ? 3.25 : 1.94;
          box(0, floor, 0, 2 * r, height, 2 * r, tier ? "#e5c597" : wall);
          box(0, y - 0.42, 0, 2 * r + 0.74, 0.49, 2 * r + 0.74, red);
          for (let j = 0; j < 4; j++) {
            const a = j * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
            const p = (u, v, h2) => [u * c - v * s, h2, v * c + u * s];
            const at = (u, v, h2, dx, dy, dz, col) => solid.box(u * c - v * s, h2, v * c + u * s, dx, dy, dz, col, a);
            const n = close ? 6 : 2;
            for (let i = 0; i < n; i++) {
              const u = 2 * i / n - 1, v = 2 * (i + 1) / n - 1;
              const tip = (t) => y + 0.68 * t ** 4;
              const corner = (t) => p(t * e, e, tip(t));
              const bend = (t) => p(t * e * 0.68, e * 0.68, y + rise * 0.23 + t * t * 0.22);
              roof.quad(corner(u), corner(v), bend(v), bend(u), tile);
              roof.tri(bend(u), bend(v), [0, y + rise, 0], tile);
              if (close) solid.quad(corner(u), corner(v), p(v * e, e, tip(v) - 0.115), p(u * e, e, tip(u) - 0.115), brass);
            }
            if (!close) continue;
            at(r, r, floor, 0.27, height, 0.27, red);
            at(0, r + 0.04, floor + 0.62, 1.26 * r, height - 1.42, 0.09, glass);
            for (const d of [-0.62, -0.31, 0, 0.31, 0.62]) at(d * r, r + 0.115, floor + 0.57, 0.087, height - 1.32, 0.12, red);
            at(0, r + 0.13, y - 1.36, r * 1.35, 0.09, 0.1, red);
            if (tier) {
              at(0, r + 0.43, floor, 2 * r + 1, 0.19, 0.85, red);
              at(0, r + 0.78, floor + 0.76, 2 * r + 1.6, 0.11, 0.12, brass);
              for (const i of [-1, 0, 1]) at(i * (r + 0.76), r + 0.78, floor, 0.095, 0.83, 0.095, red);
            }
          }
          floor = y + (tier === 3 ? rise : 0.57);
        }
        solid.cyl(0, floor - 0.22, 0, 0.19, 2.1, 6, brass, 0.015);
        top = floor + 1.88;
      } else if (alpine && !close) {
        box(0, 1.24, 0, w, h * 0.53, w);
        box(0, h * 0.53 + 1.24, 0, w * 0.88, 3.85, w * 0.88, st.timber);
        hip(0, h * 0.53 + 5.09, 0, w * 1.32, w * 1.32, 3.9, 0.11);
        top = h * 0.53 + 8.99;
      } else if (alpine) {
        const beam = "#623b2b";
        box(0, 1.24, 0, w, h * 0.53, w);
        const floor = 1.24 + h * 0.53;
        box(0, floor - 0.2, 0, w * 1.22, 0.4, w * 1.22, beam);
        for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * w * 0.41, floor, b * w * 0.41, 0.43, 3.8, 0.43, beam);
        solid.cyl(0, floor + 1.05, 0, 1.07, 1.55, 10, "#947044", 0.61);
        solid.cyl(0, floor + 0.99, 0, 1.2, 0.16, 10, brass);
        box(0, floor + 2.6, 0, 0.27, 1.2, 0.27, beam);
        box(0, floor + 3.46, 0, w * 1.18, 0.42, w * 1.18, beam);
        hip(0, floor + 3.85, 0, w * 1.32, w * 1.32, 3.9, 0.11);
        top = floor + 7.75;
      } else top = tower(0, 0, w, h, w * (wood ? 1.18 : 1.35));
      if (close) opening(0, 1.31, w * (pagoda ? 0.47 : 0.51), w * 0.25, 2.25, gothic);
    }
    if (close) {
      masonry(solid, wood ? WALL.logs : alpine ? WALL.plaster : WALL.ashlar);
      masonry(roof, wood ? ROOF.shingle : gothic ? ROOF.slate : pagoda ? ROOF.pantile : ROOF.tile);
    }
    const level = new THREE2.Group();
    for (const [bucket, material] of [[solid, env.solidMat], [roof, env.roofMat]]) {
      const geometry = bucket.geometry();
      if (!geometry) continue;
      env.disposable.push(geometry);
      const mesh = new THREE2.Mesh(geometry, material);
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
  return [[-L2 / 2, -W / 2], [L2 / 2, -W / 2], [L2 / 2, W / 2], [-L2 / 2, W / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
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
  for (const [pattern, type] of exportsByName) if (pattern.test(economy.toLowerCase())) stock.add(type);
  if (stock.size < 2) {
    stock.add("bread");
    stock.add("fruit");
  }
  return [...stock];
}
function* stallRows(r, area) {
  const edges = r.map(([x, z], i) => {
    const [u, v] = r[(i + 1) % r.length];
    const len = Math.hypot(u - x, v - z);
    return { x, z, len, tx: (u - x) / (len || 1), tz: (v - z) / (len || 1) };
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
    for (const [z, y, v, h] of [[-1.29, 2.38, -0.16, 2.77], [-0.16, 2.77, 0.99, 2.38], [0.99, 2.38, 1, 2.22]]) {
      b.quad([x, y, z], [x, h, v], [u, h, v], [u, y, z], "#ffffff");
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
        const c = ["#904437", "#c07444", "#446764"][i + 1], u = x + s * 0.15, v = t * 0.17;
        b.cyl(u, 0.89, v, 0.109, 0.21, 7, c, 0.146);
        b.cyl(u, 1.1, v, 0.146, 0.11, 7, c, 0.075);
        b.cyl(u, 1.21, v, 0.072, 0.113, 7, linen, 0.081);
        if (stock === "herbs") for (const k of [-1, 0, 1]) b.cyl(u + k * 0.059, 1.32, v, 0.06, 0.21 - Math.abs(k) * 0.06, 4, "#598241", 9e-3);
      }
    } else if (stock === "fish") {
      for (let j = -1; j <= 1; j++) {
        const v = j * 0.218;
        b.cyl(x, 0.9, v, 0.078, 0.088, 7, "#96bbc5", 0.045);
        b.box(x, 0.913, v, 0.4, 0.064, 0.139, "#b7d3d8");
        b.tri([x + 0.13, 0.942, v], [x + 0.316, 0.975, v - 0.093], [x + 0.316, 0.975, v + 0.093], "#4c7887");
        b.cyl(x - 0.134, 0.977, v, 0.021, 0.013, 5, iron);
      }
    } else {
      const bread = stock === "bread", c = bread ? "#eaac4b" : stock === "salt" ? "#e5ddd0" : ["#b52f20", "#a6b63c", "#ff9d24"][i + 1];
      for (let j = 0; j < 10; j++) {
        const u = x + (j < 9 ? j % 3 - 1 : 0) * 0.196, v = j < 9 ? (Math.floor(j / 3) - 1) * 0.201 : 0;
        b.cyl(u, j < 9 ? 0.932 : 1.095, v, 0.108, 0.142, 6, c, 0.055);
      }
    }
  }
}
function sign(b, tailor) {
  b.box(0, 0.84, 0.68, 0.074, 0.075, 1.5, iron);
  b.box(0, 0.38, 0.04, 0.15, 0.65, 0.1, iron);
  for (const z of [0.48, 1.14]) b.box(0, 0.44, z, 0.036, 0.43, 0.036, iron);
  b.box(0, -0.17, 0.81, 0.119, 0.75, 0.98, oak);
  b.box(0, -0.118, 0.81, 0.127, 0.65, 0.88, "#234144");
  if (tailor) {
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
    const v = h - 0.64 - j % 3 * 0.153, c = [linen, "#a8b7b2", "#bb624b", "#f4e3ba"][j % 4];
    b.quad([x + 0.06, h, 0.7], [x + 0.09, v, 0.85], [u - 0.045, v + 0.053, 0.84], [u - 0.06, k, 0.7], c);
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
      const image = await flagImage2(heraldry);
      if (!image || disposed) return;
      dye.map = new T2.Texture(image);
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
import * as THREE3 from "three";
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
        e = THREE3.MathUtils.clamp(q.w / 2 - 0.15, 1.4, 5);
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
          const point = (u, v) => [x + ux * u - uz * v, z + uz * u + ux * v];
          fillPoly([point(-rad, -depth), point(rad, -depth), point(rad, depth), point(-rad, depth)], -1);
          towerSpots.push({ x, z, r: rad + 0.65 });
        }
        if (!wood && rank >= 2 && index !== S.citadel) {
          const g = gateAt(cx, cz);
          const c = w.r.reduce((q, p) => [q[0] + p[0] / w.r.length, q[1] + p[1] / w.r.length], [0, 0]);
          const vs = (c[0] - cx) * -uz + (c[1] - cz) * ux >= 0 ? -1 : 1;
          const nx = -uz * vs, nz = ux * vs, rd = gateRoad(cx, cz, nx, nz);
          const at = (u, v) => [cx + ux * u + nx * v, cz + uz * u + nz * v];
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
    const IRON = wood ? "#3a2c20" : "#2b2a28", bars = Math.max(3, Math.round((span - 2.4) / 0.7));
    for (let j = 0; j <= bars; j++) {
      const f = -((span - 2.4) / 2) + (span - 2.4) * j / bars;
      ch.solid.box(cx + ux * f, -0.4, cz + uz * f, 0.16, arch - 0.1, 0.16, IRON, rot);
    }
    for (const hy of [0.7, 2.2]) ch.solid.box(cx, hy, cz, span - 2.4, 0.16, 0.2, IRON, rot);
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
    const p = (u, v, yy) => [x + u * sx / 2 * co - v * sz / 2 * si, yy, z + u * sx / 2 * si + v * sz / 2 * co];
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([u, v], i) => {
      const [u1, v1] = c[(i + 1) % 4], l = i % 2 ? sz : sx;
      curtain(s, p(u, v, y), p(u1, v1, y), p(u1, v1, y + sy), p(u, v, y + sy), 0, l, i % 2 ? mixHex2(col, "#000", 0.05) : col);
    });
    s.quad(p(-1, -1, y + sy), p(1, -1, y + sy), p(1, 1, y + sy), p(-1, 1, y + sy), mixHex2(col, "#000", 0.14));
  };
  const crown = (s, x, y, z, rad, col) => {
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
      const mesh = new THREE3.Mesh(geo, solidMat);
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
  const DARK = ["gloom", "night", "forge", "ash", "abyss"];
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
    const kind = dwStyle || gnStyle ? "dwarf" : elStyle ? "elf" : SOUTH.includes(S.style) ? "south" : DARK.includes(S.style) ? "dark" : "human";
    const D = th + 3.4;
    const rd = gateRoad(cx, cz, nx, nz);
    const pw = gateSpan(ux, uz, nx, nz, rd, D / 2);
    const wc = wallColor, dk = "#1c1713";
    const at = (u, v) => [cx + ux * u + nx * v, cz + uz * u + nz * v];
    const bx = (u, v, h, sx, sh2, sz, col, r = 0) => s.box(...[at(u, v)[0], y + h, at(u, v)[1]], sx, sh2, sz, col, rot + r);
    const bl = (u, v, h, sx, sh2, sz, col) => block(s, at(u, v)[0], y + h, at(u, v)[1], sx, sh2, sz, col, rot);
    const roofC = kind === "dark" ? "#34323a" : kind === "elf" ? "#4f8f72" : st.roof[0];
    const stoneC = mixHex2(st.stone, wc, 0.3);
    const main = gateAt(cx, cz)?.main;
    const list = forms[kind];
    const form = main ? list[0] : list[(gateList.length + Math.floor(Math.abs(cx * 7 + cz * 3))) % list.length];
    const top = Math.max(7, wh + (main ? 2.6 : 1.2) + rank * 0.4);
    const T5 = kind === "dwarf" ? gateTower(rank) + 0.4 : gateTower(rank);
    const cone = (u, v, h, rad, rh, n, col = roofC, ro = 0) => {
      const [x, z] = at(u, v);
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
        for (const v of [-1, 1]) bx(u2, v * 1.9, wh * 0.5, 0.3, 1.6, 0.12, dk);
        bx(sd * (pw + 0.7), 0, -3, 1.6, wh + 4.2, th + 1.6, wc);
        continue;
      }
      const u = sd * (pw + T5 / 2), ht = Math.max(9, wh + (kind === "dwarf" ? 2.6 : form === "keep" ? 0.6 : main ? 6.4 : 4.4) + rank * 0.8);
      if (form === "round" || form === "octagon") {
        const n = form === "round" ? 16 : 8, rad = T5 * 0.56, v0 = D * 0.2, [x, z] = at(u, v0), ro = rot + Math.PI / n;
        bl(u, -D * 0.1, -3, T5, top + 3, D * 0.8, wc);
        drum(s, x, y - 3, z, rad * 1.22, 5.2, n, mixHex2(wc, "#000", 0.1), rad, ro);
        drum(s, x, y, z, rad, ht, n, wc, rad, ro);
        gallery(s, x, y + ht, z, rad, 2.6, n, wc, ro);
        if (detail >= 1) for (const h of [0.36, 0.64]) for (const da of [-0.7, 0, 0.7]) {
          const q = Math.atan2(nz, nx) + da, d = rad * (form === "round" ? 1 : 0.98) + 0.02;
          s.box(x + Math.cos(q) * d, y + ht * h, z + Math.sin(q) * d, 0.3, 1.5, 0.12, dk, q + 1.57);
        }
        if (kind === "south") {
          crown(s, x, y + ht + 2.6, z, rad * 1.12, wc);
          for (let i = 0; i < 4; i++) {
            const a0 = i / 4 * 1.57, a1 = (i + 1) / 4 * 1.57;
            s.cyl(x, y + ht + 2.6 + Math.sin(a0) * rad * 0.9, z, Math.cos(a0) * rad * 0.8, (Math.sin(a1) - Math.sin(a0)) * rad * 0.9, 12, roofC, Math.max(0.02, Math.cos(a1) * rad * 0.8), false);
          }
          flagSites.push([x, y + ht + 2.6 + rad * 0.9, z]);
        } else if (main || (gateList.length + sd) % 3 !== 0) cone(u, v0, ht + 2.6, rad * 1.34, rad * (kind === "dark" ? 3.6 : 2.7), n, roofC, ro);
        else {
          crown(s, x, y + ht + 2.6, z, rad * 1.12, wc);
          flagSites.push([x, y + ht + 2.6, z]);
        }
        continue;
      }
      const hh = form === "portal" ? top : ht;
      bl(u, 0, -3, T5, hh + 3, D, wc);
      bl(u, 0, -3, T5 + 0.7, 4.6, D + 0.7, mixHex2(wc, "#000", 0.12));
      bx(u, 0, hh - 0.6, T5 + 0.9, 0.7, D + 0.9, stoneC);
      if (detail >= 1 && form !== "portal") for (const c0 of [-1.4, 0, 1.4]) bx(u + c0, D / 2 + 0.18, hh - 1.2, 0.35, 0.75, 0.35, stoneC);
      if (form === "portal") {
        const [x, z] = at(sd * (pw + T5 * 0.72), D * 0.3);
        drum(s, x, y - 2, z, T5 * 0.3, top + 7.5, 8, mixHex2(wc, "#fff", 0.1), T5 * 0.25);
        s.cyl(x, y + top + 5.4, z, T5 * 0.36, 0.45, 8, stoneC);
        for (let i = 0; i < 4; i++) {
          const a0 = i / 4 * 1.57, a1 = (i + 1) / 4 * 1.57, q = T5 * 0.34;
          s.cyl(x, y + top + 5.8 + Math.sin(a0) * q * 1.3, z, Math.cos(a0) * q, (Math.sin(a1) - Math.sin(a0)) * q * 1.3, 10, roofC, Math.max(0.02, Math.cos(a1) * q), false);
        }
        flagSites.push([x, y + top + 5.8 + T5 * 0.44, z]);
      } else if (form === "square") {
        if (kind === "human" || kind === "dark") cone(u, 0, hh, (T5 + 1.2) * 0.72, T5 * (kind === "dark" ? 1.9 : 1.35), 4, roofC, rot + Math.PI / 4);
        else {
          flagSites.push([at(u, 0)[0], y + hh, at(u, 0)[1]]);
          for (const f of [-1, 1]) crenel(chunkAt(cx, cz), at(u - T5 / 2 - 0.2, (D / 2 + 0.2) * f), at(u + T5 / 2 + 0.2, (D / 2 + 0.2) * f), y + hh + 0.1, wc, 0.5);
        }
      }
      if (detail >= 1) for (const v of [-1, 1]) for (const du of [-0.9, 0.9]) for (const h of rank >= 2 ? [0.36, 0.62] : [0.5]) bx(u + du, v * (D / 2 + 0.03), wh * h, 0.32, 1.5, 0.1, dk);
    }
    const big = 1 + rank * 0.17;
    const Hs = (kind === "dwarf" ? 4.1 : kind === "dark" ? 2.6 : kind === "elf" ? 3 : 2.9) * big;
    const rise = (kind === "dwarf" ? 0 : kind === "dark" ? 2.9 : kind === "elf" ? 3.6 : kind === "south" ? 2.2 : 2.4) * (kind === "elf" ? 1 : big);
    const round = kind === "south" || kind === "human" && form !== "keep" && S.style !== "empire";
    const sh = (t) => round ? Math.sqrt(Math.max(0, 1 - t * t)) : Math.pow(Math.max(0, 1 - t), kind === "elf" ? 0.55 : 0.7);
    const count = detail ? 16 : 8, depth = (th + 1.6) / 2;
    const pt = (u, v, h) => [cx + ux * u + nx * v, y + h, cz + uz * u + nz * v];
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
      const w = 2 * pw + 2 * T5 - 1.2, h = Math.max(6.5, 5.5 + rank * 1.4), dd = D + 1.2;
      bl(0, 0, top, w, h, dd, wc);
      bx(0, 0, top + h, w + 1, 0.6, dd + 1, stoneC);
      if (detail >= 1) {
        for (let q = -Math.floor(w / 3); q <= Math.floor(w / 3); q++) for (const v of [-1, 1]) bx(q * 1.35, v * (dd / 2 + 0.25), top + h - 0.6, 0.4, 0.7, 0.5, stoneC);
        for (let q = -2; q <= 2; q++) for (const v of [-1, 1]) bx(q * w * 0.17, v * (dd / 2 + 0.03), top + h * 0.35, 0.8, 1.7, 0.1, dk);
      }
      if (kind === "dwarf") for (const f of [-1, 1]) crenel(chunkAt(cx, cz), at(-w / 2, f * dd / 2), at(w / 2, f * dd / 2), y + top + h + 0.6, wc, 0.6);
      else {
        const p = (u, v, yy) => [at(u, v)[0], y + yy, at(u, v)[1]], e = 0.7, rh = dd * (kind === "dark" ? 1.15 : 0.8), y0 = top + h + 0.6;
        const A = p(-w / 2 - e, -dd / 2 - e, y0), B = p(w / 2 + e, -dd / 2 - e, y0), C0 = p(w / 2 + e, dd / 2 + e, y0), E = p(-w / 2 - e, dd / 2 + e, y0), F = p(-w * 0.28, 0, y0 + rh), G = p(w * 0.28, 0, y0 + rh);
        s.quad(A, B, G, F, roofC);
        s.quad(E, C0, G, F, roofC);
        s.tri(B, C0, G, roofC);
        s.tri(A, E, F, roofC);
        for (const q of [-1, 1]) flagSites.push([at(q * w * 0.28, 0)[0], y + y0 + rh, at(q * w * 0.28, 0)[1]]);
      }
    } else if (form === "portal") {
      const w = 2 * pw + T5 * 1.3, h = 5 + rank * 1.2, v = D * 0.16;
      bl(0, v, top, w, h, D * 0.7, mixHex2(wc, "#fff", 0.08));
      for (const [q, hh] of [[0.5, 0.5], [h - 1.3, 0.9]]) bx(0, v, top + q, w + 0.3, hh, D * 0.7 + 0.3, roofC);
      if (detail >= 1) for (let q = -3; q <= 3; q++) {
        bx(q * w * 0.125, v + D * 0.35 + 0.04, top + 1.4, w * 0.085, h - 3.2, 0.1, q % 2 ? mixHex2(roofC, "#fff", 0.35) : mixHex2(roofC, "#000", 0.25));
      }
      for (const f of [-1, 1]) crenel(chunkAt(cx, cz), at(-w / 2, v + f * D * 0.35), at(w / 2, v + f * D * 0.35), y + top + h, wc, 0.5, 1.5);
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
      const front = form === "round" || form === "octagon" ? D * 0.2 + T5 * 0.56 : D / 2;
      for (const side of [-1, 1]) {
        bx(side * (pw + T5 / 2), front + 0.12, wh * 0.4, 1.5, wh * 0.46, 0.12, cloth);
        bx(side * (pw + T5 / 2), front + 0.2, wh * 0.86, 2, 0.16, 0.14, "#c7a25b");
        bx(side * (pw + T5 / 2), front + 0.2, wh * 0.4 + 0.3, 1.5, 0.2, 0.1, "#c7a25b");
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
          crown(s, x, y + low + 3.2, z, 2.3, wc);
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
            const p = (v, off, y) => [v[0] + nx * off, y, v[1] + nz * off];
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
          const up = (v, h) => [v[0], v[1] + h, v[2]];
          const dn = (v) => [v[0], Math.min(v[1] - 2, heightAt(v[0], v[2]) - 0.8), v[2]];
          curtain(ch2.solid, dn(A1), dn(B1), up(B1, wh), up(A1, wh), f0, f1, wallColor);
          curtain(ch2.solid, dn(A2), dn(B2), up(B2, wh), up(A2, wh), f0, f1, mixHex2(wallColor, "#000", 0.08));
          ch2.solid.quad(up(A1, wh), up(B1, wh), up(B2, wh), up(A2, wh), mixHex2(wallColor, "#000", 0.2));
          const side = (v, off, y) => [v[0] + nx * off * out, y, v[1] + nz * off * out];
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
      const sides = shape === "square" ? 4 : shape === "octagon" ? 8 : detail ? 14 : 8;
      const rot = shape === "square" ? Math.atan2(uz, ux) + Math.PI / 4 : 0;
      const rad = shape === "square" ? towerR * 1.24 : towerR;
      drum(ch.solid, a[0], ty - 3, a[1], rad * (rank ? 1.2 : 1.05), 3 + wh * 0.28, sides, mixHex2(wallColor, "#000", 0.12), rad, rot);
      drum(ch.solid, a[0], ty, a[1], rad, th2, sides, wallColor, rad, rot);
      let head = th2, wide = rad;
      if (rank >= 1 && !profile.earth) {
        gallery(ch.solid, a[0], ty + th2, a[1], rad, 2.3, sides, wallColor, rot);
        head += 2.3;
        wide = rad * 1.17;
      }
      if (detail >= 1) for (let q = 0; q < 4; q++) {
        const c = q * 1.571 + (shape === "square" ? rot - Math.PI / 4 : 0.4), d = (shape === "square" ? rad * 0.707 : rad * 0.98) + 0.03;
        ch.solid.box(a[0] + Math.cos(c) * d, ty + wh * 0.55 + q % 2 * 1.6, a[1] + Math.sin(c) * d, 0.32, 1.4, 0.12, "#1c1713", c + 1.57);
      }
      if (i % 3 === 0) flagSites.push([a[0], ty + head + (pitched ? wide * 2.1 : 0), a[1]]);
      if (pitched) {
        ch.solid.cyl(a[0], ty + head, a[1], wide * 1.18, wide * 0.3, sides, st.tower, wide * 0.96, false, rot);
        ch.solid.cyl(a[0], ty + head + wide * 0.3, a[1], wide * 0.96, wide * 1.8, sides, st.tower, 0, false, rot);
      } else {
        if (detail >= 1) {
          if (shape === "square") for (let q = 0; q < 4; q++) {
            const p = (n) => [a[0] + Math.cos(rot + n * 1.571) * wide * 0.95, a[1] + Math.sin(rot + n * 1.571) * wide * 0.95];
            crenel(ch, p(q), p(q + 1), ty + head, wallColor, 0.5, 1.5);
          }
          else crown(ch.solid, a[0], ty + head, a[1], wide * 0.94, wallColor);
        }
        beats.push([[a[0], ty + head, a[1]]]);
      }
    }
  });
  const updateGates = (x, z, camH, nightNow, dt) => {
    for (const g of gateList) {
      const dh = Math.hypot(x - g.x, z - g.z);
      if (g.manual !== null && dh > 60) g.manual = null;
      const auto = nightNow < 0.5 || dh < 20 && camH < 30;
      g.target = g.manual ?? auto ? 1 : 0;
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
import * as THREE8 from "three";
init_define_import_meta_env();
var Heap = class {
  k = new Float32Array(4096);
  v = new Int32Array(4096);
  n = 0;
  push(key, val) {
    if (this.n === this.k.length) {
      const k = new Float32Array(this.n * 2), v = new Int32Array(this.n * 2);
      k.set(this.k);
      v.set(this.v);
      this.k = k;
      this.v = v;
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
import * as THREE4 from "three";
var pack = (hex) => parseInt(hex.slice(1), 16);
var shade = (hex, to, t) => "#" + new THREE4.Color(hex).lerp(new THREE4.Color(to), t).getHexString();
var BAY = 2.7;
var baysOf = (len) => Math.max(1, Math.min(9, Math.round(len / BAY)));
function offsetRing(r, d) {
  const o = r.reduce((s, [x, y], i) => {
    const [u, v] = r[(i + 1) % r.length];
    return s + x * v - u * y;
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
    if (detail) for (const u of [-0.54, 0.54]) for (const v of [-0.54, 0.54]) {
      const [a2, b2] = axis.fromUV(middle + u, axis.hw * 0.45 + v);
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
  const box = (u, v, low, width, height, depth, color) => ch.solid.box(
    (a[0] + b[0]) / 2 + u * Math.cos(angle) + n[0] * v,
    low,
    (a[1] + b[1]) / 2 + u * Math.sin(angle) + n[1] * v,
    width,
    height,
    depth,
    color,
    angle
  );
  if (front === "gallery") {
    for (const sign2 of [-1, 1]) {
      box(sign2 * w / 2, 0.12, base, 0.24, h.h0, 0.26, accent);
      box(sign2 * w / 2, 0.26, y - 0.55, 0.44, 0.28, 0.54, trim);
    }
    box(0, 0.3, y - 0.27, w + 0.58, 0.18, 0.72, accent);
    box(0, 0.38, y - 0.09, w + 0.82, 0.16, 0.9, h.roofCol);
  } else if (front === "courtyard" || front === "windcatcher") {
    for (const side of [-1, 1]) {
      box(side * 0.98, 0.11, base, 0.32, 2.52, 0.32, stone);
      for (let j = 0; j < 4; j++) box(side * 0.98, 0.13, base + 0.42 + j * 0.56, 0.34, 0.2, 0.34, accent);
    }
    box(0, 0.16, base + 2.52, 2.42, 0.25, 0.45, accent);
  } else if (front === "forge") {
    for (const side of [-1, 1]) {
      box(side * w / 2, 0.15, base - 0.12, 0.62, top - base, 0.56, stone);
      box(side * w / 2, 0.26, base, 0.88, 1.08, 0.8, trim);
    }
    box(0, 0.19, top - 0.24, w + 0.85, 0.38, 0.72, accent);
  } else if (front === "quay") {
    box(0, 0.72, top - 0.4, 0.22, 0.24, 1.64, trim);
    box(0, 1.38, top - 1.26, 0.065, 0.89, 0.065, "#49362c");
    box(0, 0.09, top - 1.77, 1.32, 1.36, 0.16, accent);
  } else if (front === "loggia" || front === "leaf") {
    const floor = Math.min(y, top) - 0.45;
    box(0, 0.38, floor, w, 0.19, 0.85, stone);
    if (floors > 1) box(0, 0.78, floor + 0.92, w, 0.13, 0.14, accent);
    for (const side of [-1, 1]) {
      box(side * (w / 2 - 0.14), 0.68, base, 0.21, floor - base, 0.21, trim);
      if (floors > 1) box(side * (w / 2 - 0.14), 0.77, floor, 0.14, 0.95, 0.14, accent);
    }
    if (front === "leaf") for (const side of [-1, 1]) {
      const p = (u, v) => [(a[0] + b[0]) / 2 + u * Math.cos(angle) + n[0] * 0.7, v, (a[1] + b[1]) / 2 + u * Math.sin(angle) + n[1] * 0.7];
      ch.solid.tri(p(side * (w / 2 - 0.14), floor - 1.35), p(side * (w / 2 - 0.14), floor), p(0, floor), accent);
    }
  } else if (front === "gable" || front === "lodge") {
    for (const side of [-1, 1]) {
      box(side * w / 2, 0.16, base, 0.29, h.h0, 0.36, trim);
      box(side * w / 2, 0.18, y - 0.66, 0.38, 0.3, 0.44, accent);
    }
    box(0, 0.19, y - 0.33, w + 0.6, 0.3, 0.43, trim);
    if (front === "lodge") box(w / 2, 0.37, base + 0.6, 0.62, 1.55, 0.09, accent);
  }
  if (style.lanterns && h.seed % 3 !== 0) {
    box(w * 0.38, 0.32, base + 2.35, 0.13, 0.1, 0.7, trim);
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
    const [u, v] = r[(i + 1) % r.length];
    return s + x * v - u * y;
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
    const n = baysOf(e.len);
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
      panel(a, b, out(0.09), 0, 1, low, ph, h.stone, 0, e.len / 2.2, 0, (ph - low) / 2.2, WALL.rubble, OVER.none, 0.75, 1, ph, (ph - low) / 2.2);
      if (!e.hidden) {
        const o = out(0.09);
        flatQuad([a[0] + o[0], ph, a[1] + o[1]], [b[0] + o[0], ph, b[1] + o[1]], [b[0], ph + 0.05, b[1]], [a[0], ph + 0.05, a[1]], shade(h.stone, "#ffffff", 0.18), WALL.ashlar, e.len / 2.2, 0.1);
        if (base - Math.min(ga, gb) > 0.9) {
          const steps = Math.max(2, Math.min(6, Math.round(e.len / 1.8)));
          for (let s = 0; s < steps; s++) {
            const t0 = s / steps, t1 = (s + 1) / steps;
            const g0 = heightAt(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0), g1b = heightAt(a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1);
            const y = Math.min(base - 0.1, Math.max(g0, g1b) + 0.4);
            if (y - Math.min(g0, g1b) < 0.45) continue;
            const o2 = out(0.4);
            panel(a, b, o2, t0, t1, Math.min(g0, g1b) - 0.4, y, h.stone, 0, 0.8, 0, 0.6, WALL.rubble, OVER.none, 0.7, 0.95);
            const p = (t, d) => [a[0] + (b[0] - a[0]) * t + e.n[0] * d, y, a[1] + (b[1] - a[1]) * t + e.n[1] * d];
            flatQuad(p(t0, 0.4), p(t1, 0.4), p(t1, 0.08), p(t0, 0.08), shade(h.stone, "#ffffff", 0.15), WALL.ashlar, 0.8, 0.2);
          }
        }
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
  const roofY = (u, v) => {
    if (form === "flat") return 0;
    const across = rise - Math.abs(v) * pitch;
    return gabled ? across : Math.min(across, Math.min(u - u0, u1 - u) * pitch);
  };
  const result = { roofY, pitch, hwTop, form };
  const roofTint = [0, 0, seed % 977];
  const roofTri = (a, b, c, uv, k = h.roofK) => {
    const M = h.roofMat;
    ch.roof.triF(a, b, c, h.roofCol, [k, k, k], [uv[0], uv[1], M, 1, uv[2], uv[3], M, 1, uv[4], uv[5], M, 1], roofTint);
  };
  const edgeCol = shade(h.roofCol, "#000000", 0.4);
  const fascia = (a, b) => {
    const d = h.roofMat === ROOF.thatch || h.roofMat === ROOF.turf ? 0.34 : 0.16;
    ch.solid.quad([a[0], a[1] - d, a[2]], [b[0], b[1] - d, b[2]], b, a, edgeCol);
  };
  const T5 = 1.6;
  if (form === "flat") {
    const tr = THREE4.ShapeUtils.triangulateShape(upper.map(([x, z]) => new THREE4.Vector2(x, z)), []);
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
      const tris = THREE4.ShapeUtils.triangulateShape(half.map(([u, v]) => new THREE4.Vector2(u, v)), []);
      for (const [i, j, m] of tris) {
        const A = half[i], B = half[j], D = half[m];
        roofTri(P(A), P(B), P(D), [A[0] / T5, Math.abs(A[1]) * slope / T5, B[0] / T5, Math.abs(B[1]) * slope / T5, D[0] / T5, Math.abs(D[1]) * slope / T5]);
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
  const V = (u, v, y) => {
    const w = fromUV(u, v);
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
    const along = (p) => (i % 2 === 0 ? p[0] : p[1]) / T5;
    if (!curved) {
      const A = V(c0[0], c0[1], eaveY), B = V(c1[0], c1[1], eaveY), Cq = V(ridge[j][0], ridge[j][1], topY), D = V(ridge[i][0], ridge[i][1], topY);
      roofTri(A, B, Cq, [along(c0), len / T5, along(c1), len / T5, along(ridge[j]), 0]);
      if (Math.abs(ridge[i][0] - ridge[j][0]) > 0.01) roofTri(A, Cq, D, [along(c0), len / T5, along(ridge[j]), 0, along(ridge[i]), 0]);
      if (detail >= 1) {
        fascia(A, B);
        if (detail >= 2) {
          const l = h.roofCol;
          ch.solid.quad(A, D, [D[0], D[1] + 0.12, D[2]], [A[0], A[1] + 0.14, A[2]], shade(l, "#000000", 0.3));
        }
      }
    } else {
      const cm = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2];
      const A = V(c0[0], c0[1], eaveY + lift), M = V(cm[0], cm[1], eaveY), B = V(c1[0], c1[1], eaveY + lift);
      const m0 = V(mid[i][0], mid[i][1], midY), m1 = V(mid[j][0], mid[j][1], midY);
      const low = len * (1 - f) / T5 + len / T5 * f, up = len * (1 - f) / T5;
      roofTri(A, M, m0, [along(c0), low, along(cm), low, along(mid[i]), up]);
      roofTri(M, m1, m0, [along(cm), low, along(mid[j]), up, along(mid[i]), up]);
      roofTri(M, B, m1, [along(cm), low, along(c1), low, along(mid[j]), up]);
      const D = V(ridge[i][0], ridge[i][1], topY), Cq = V(ridge[j][0], ridge[j][1], topY);
      roofTri(m0, m1, Cq, [along(mid[i]), up, along(mid[j]), up, along(ridge[j]), 0]);
      if (Math.abs(ridge[i][0] - ridge[j][0]) > 0.01) roofTri(m0, Cq, D, [along(mid[i]), up, along(ridge[j]), 0, along(ridge[i]), 0]);
      if (detail >= 1) {
        fascia(A, M);
        fascia(M, B);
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
import * as THREE5 from "three";
var weatherNames = { clear: "Ясно", cloud: "Пасмурно", fog: "Туман", rain: "Дождь", snow: "Снег" };
function climate(style, country = "") {
  if (style === "deep" || style === "cave") return [];
  if (["desert", "windtower", "adobe", "dusk", "redclay"].includes(style)) return ["clear", "cloud", "rain"];
  const result = ["clear", "cloud", "fog", "rain"];
  if (["cloud", "peak", "norse", "fjord", "alpine", "steppe", "dwarf", "gnome", "gloom", "empire", "highland", "plain"].includes(style)) result.push("snow");
  return result;
}
var cover = { clear: 0, cloud: 0.76, fog: 0.9, rain: 1, snow: 0.84 };
function cloudMap(random) {
  const size = 128;
  const pixels = new Uint8Array(size * size);
  for (let n = 4, weight = 113; n <= 64; n *= 2, weight *= 0.56) {
    const cells = Float32Array.from({ length: n * n }, random);
    const at = (i, j) => cells[i % n + j % n * n];
    const fade = (v) => v * v * (3 - 2 * v);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x * n / size, v = y * n / size, i = Math.floor(u), j = Math.floor(v);
      const a = fade(u - i), b = fade(v - j);
      pixels[y * size + x] += (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) * weight + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b * weight;
    }
  }
  const map = new THREE5.DataTexture(pixels, size, size, THREE5.RedFormat);
  map.wrapS = map.wrapT = THREE5.RepeatWrapping;
  map.magFilter = THREE5.LinearFilter;
  map.minFilter = THREE5.LinearMipMapLinearFilter;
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
function precipitation(scene, mobile, random, disposable) {
  const count = mobile ? 560 : 1450;
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < positions.length; i += 6) {
    positions[i] = positions[i + 3] = random() * 32;
    positions[i + 1] = positions[i + 4] = random() * 20;
    positions[i + 2] = positions[i + 5] = random() * 32;
  }
  const geo = new THREE5.BufferGeometry();
  geo.setAttribute("position", new THREE5.BufferAttribute(positions, 3));
  const uniforms = { time: { value: 0 }, snow: { value: 0 }, light: { value: 1 } };
  const mat = new THREE5.ShaderMaterial({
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
  const drops = new THREE5.LineSegments(geo, mat);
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
      if (y < 0.8 || [-6, 0, 6].some((u) => [-6, 0, 6].some((v) => grid(x + u, z + v) !== 0 || Math.abs(ground(x + u, z + v) - y) > 1.6))) continue;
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
function riverQuays(rivers, center, radius, ground, grid, solid, stone, paving) {
  let left = 320;
  for (const { r, w } of rivers) for (let i = 1; i < r.length && left; i++) {
    const [x, z] = r[i - 1], vx = r[i][0] - x, vz = r[i][1] - z, len = Math.hypot(vx, vz);
    if (len < 0.2) continue;
    const dx = vx / len, dz = vz / len, n = Math.ceil(len / 7);
    for (const side of [-1, 1]) {
      let run = [];
      const lay = () => {
        if (run.length > 4) {
          for (let pass = 0; pass < 2; pass++) run = run.map((q, i2) => i2 && i2 < run.length - 1 ? [0, 1, 2].map((c) => (run[i2 - 1][c] + 2 * q[c] + run[i2 + 1][c]) / 4) : q);
          const off = (i2, o, y) => {
            const p = run[Math.max(0, i2 - 1)], q = run[Math.min(run.length - 1, i2 + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
            return [run[i2][0] + (q[1] - p[1]) / l * o * side, y, run[i2][1] - (q[0] - p[0]) / l * o * side];
          };
          for (let i2 = 1; i2 < run.length && left; i2++, left--) {
            const m = solid(run[i2][0], run[i2][1]), A = run[i2 - 1][2], B = run[i2][2];
            for (const o of [0.45, -0.45]) m.quad(off(i2 - 1, o, -2), off(i2, o, -2), off(i2, o, B), off(i2 - 1, o, A), stone);
            for (const o of [0.58, -0.58]) m.quad(off(i2 - 1, o, A - 0.12), off(i2, o, B - 0.12), off(i2, o, B + 0.08), off(i2 - 1, o, A + 0.08), paving);
            m.quad(off(i2 - 1, -0.58, A + 0.08), off(i2, -0.58, B + 0.08), off(i2, 0.58, B + 0.08), off(i2 - 1, 0.58, A + 0.08), paving);
          }
        }
        run = [];
      };
      for (let j = 0; j <= n && left; j++) {
        const px = x + vx * j / n, pz = z + vz * j / n;
        if (Math.hypot(px - center[0], pz - center[1]) > radius * 1.1 + 16 || ground(px, pz) >= 0) {
          lay();
          continue;
        }
        let lo = 0, hi = w / 2 + 16;
        for (let t = 0; t < 7; t++) {
          const m = (lo + hi) / 2;
          if (ground(px - dz * m * side, pz + dx * m * side) < 0.22) lo = m;
          else hi = m;
        }
        const u = px - dz * hi * side, v = pz + dx * hi * side;
        if (grid(u, v) !== 0 || ground(u, v) < 0.1) {
          lay();
          continue;
        }
        const q = run[run.length - 1];
        if (q && (Math.hypot(u - q[0], v - q[1]) > 11 || grid((u + q[0]) / 2, (v + q[1]) / 2) !== 0)) lay();
        run.push([u, v, Math.min(1.5, Math.max(0.52, ground(u - dz * side, v + dx * side) + 0.12))]);
      }
      lay();
    }
  }
}
function moorBoats(b, piers, ground, grid) {
  const used = [];
  for (const { r, w } of piers) {
    if (r.length < 2 || used.length >= 9) continue;
    const a = r[r.length - 2], end = r[r.length - 1], rot = Math.atan2(end[1] - a[1], end[0] - a[0]);
    const dx = Math.cos(rot), dz = Math.sin(rot), off = Math.max(3.2, w) * 0.5 + 2;
    const x = end[0] - dx * 4 - dz * off, z = end[1] - dz * 4 + dx * off;
    if (used.some(([u, v]) => Math.hypot(x - u, z - v) < 8)) continue;
    if ([-3, 0, 3].some((d) => ground(x + dx * d, z + dz * d) > -0.35 || grid(x + dx * d, z + dz * d) === -3)) continue;
    used.push([x, z]);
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
    if (used.length % 2) {
      b.box(x, 0.12, z, 0.14, 4.6, 0.14, "#69482b");
      b.tri(p(0, 0, 4.7), p(0.1, 0.42, 1.3), p(2.5, 0, 1.27), "#f1dfbf");
    }
  }
}
init_define_import_meta_env();
import * as THREE6 from "three";
var KEY = {
  day: { top: "#5b90c6", hor: "#e6e0cf", sun: "#ffe0b0", sunK: 3.4, hemiK: 1.75, sky: "#e8eaf0", gnd: "#948664" },
  gold: { top: "#4a5f92", hor: "#f0b88e", sun: "#ff9a52", sunK: 2.8, hemiK: 0.98, sky: "#cbbcd0", gnd: "#6e5642" },
  night: { top: "#0a1226", hor: "#243655", sun: "#9db4ff", sunK: 1.1, hemiK: 0.92, sky: "#5566a8", gnd: "#20263a" }
};
var mix = (a, b, t) => "#" + new THREE6.Color(a).lerp(new THREE6.Color(b), t).getHexString();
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
    dir: new THREE6.Vector3(Math.cos(az) * flip, up * 1.05, Math.sin(az) * 0.6 * flip + 0.42).normalize()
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
function pavingTile(material) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const g = tile.getContext("2d");
  const columns = material === "wood" ? 2 : material === "slabs" ? 5 : 12;
  const rows = material === "slabs" ? 6 : material === "brick" ? 18 : 12;
  const dx = tile.width / columns, dy = tile.height / rows;
  const joint = material === "slabs" ? 3 : 2;
  g.fillStyle = "#494949";
  g.fillRect(0, 0, tile.width, tile.height);
  for (let row = 0; row < rows; row++) for (let col = -1; col < columns; col++) {
    const n = (row * 211 + (col + columns) % columns * 67) % 17;
    const x = (col + row % 2 * 0.5) * dx;
    const y = row * dy;
    const light = 112 + n * 2;
    g.fillStyle = "rgb(" + [light, light, light].join(",") + ")";
    if (material === "cobble") {
      g.beginPath();
      g.roundRect(x + joint / 2, y + joint / 2, dx - joint, dy - joint, dx * 0.31);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,.14)";
      g.stroke();
    } else {
      g.fillRect(x + joint / 2, y + joint / 2, dx - joint, dy - joint);
      g.fillStyle = "rgba(255,255,255,.24)";
      g.fillRect(x + joint / 2, y + joint / 2, dx - joint, 1);
      if (material === "wood") {
        g.fillStyle = "#505050";
        for (const end of [4, dx - 5]) g.fillRect(x + end, y + 6, 2, 2);
      }
    }
  }
  return tile;
}
function paintRoads(g, roads, squares, style, rural, palette, tint, paving) {
  const materials = { "каменные плиты": "slabs", "кирпич": "brick", "доски": "wood", "булыжник": "cobble" };
  const material = materials[paving ?? ""] ?? (["dragon", "paper", "dwarf", "deep", "desert", "islands", "windtower", "cloud"].includes(style) ? "slabs" : ["olive", "hacienda", "copper", "south", "marble"].includes(style) ? "brick" : "cobble");
  const dirt = rural || paving === "утоптанный грунт";
  const color = dirt ? tint(palette.dirt, "#594434", 0.18) : tint(palette.pave, material === "brick" ? "#9a523a" : material === "wood" ? "#795434" : "#695b4e", material === "brick" || material === "wood" ? 0.55 : 0.19);
  const metres = material === "slabs" ? 3.6 : material === "brick" ? 3 : material === "wood" ? 4 : 3.84;
  const squareInk = new Path2D();
  for (const ring of squares) {
    if (ring.length < 3) continue;
    squareInk.moveTo(...ring[0]);
    for (const p of ring.slice(1)) squareInk.lineTo(...p);
    squareInk.closePath();
  }
  const roadInk = roadSurface(roads);
  const main = roads.filter(({ w }) => w >= 5);
  g.fillStyle = tint(color, palette.grass, 0.46);
  g.fill(roadSurface(roads, 0.52));
  if (!dirt && main.length) {
    g.fillStyle = tint(palette.stone, "#d4c6ae", 0.36);
    g.fill(roadSurface(main, 0.24));
  }
  g.fillStyle = color;
  g.fill(roadInk);
  g.fill(squareInk, "evenodd");
  if (dirt && roads.length) {
    g.save();
    g.clip(roadInk);
    g.strokeStyle = tint(color, "#514433", 0.35);
    g.lineWidth = 0.27;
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
    g.globalCompositeOperation = "destination-out";
    g.globalAlpha = 0.5;
    g.fill(roadInk);
    g.fill(squareInk, "evenodd");
    g.restore();
  }
  return (three, disposable, land) => {
    if (dirt) return land;
    const tile = new three.CanvasTexture(pavingTile(material));
    tile.wrapS = tile.wrapT = three.RepeatWrapping;
    tile.anisotropy = 4;
    disposable.push(tile);
    return (sh) => {
      land(sh);
      sh.uniforms.uPaving = { value: tile };
      sh.uniforms.uPavingMetres = { value: metres };
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uPaving; uniform float uPavingMetres;").replace("#include <map_fragment>", `#include <map_fragment>
          float stone = texture2D(uPaving, vGr / uPavingMetres).r;
          diffuseColor.rgb *= mix(1.0, stone * 2.0, clamp(2.0 - 2.0 * diffuseColor.a, 0.0, 1.0));
          diffuseColor.a = 1.0;`);
    };
  };
}
init_define_import_meta_env();
var TIERS = [1, 0.84, 0.69, 0.55, 0.42, 0.31];
function buildCitadel(P, x, z, R, fa, base, mobile, out) {
  const white = "#efece3", warm = "#dcd6c8", shade2 = "#c4beb2", slate = "#50647c", slate2 = "#62788f", gold = "#cfae5a", dark = "#262a36";
  const step2 = Math.max(8, R * 0.105);
  const N = mobile ? 40 : 72;
  const at = (r, a, y2) => [x + Math.cos(a) * r, base + y2, z + Math.sin(a) * r];
  let seed = 977;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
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
  const spire = (r, a, y2, rad2, h, n, col = slate, flag = false) => {
    const [cx, , cz] = at(r, a, 0), ro = a + Math.PI / n;
    P.solid.cyl(cx, base + y2, cz, rad2, h * 0.12, n, col, rad2 * 0.8, false, ro);
    P.solid.cyl(cx, base + y2 + h * 0.12, cz, rad2 * 0.8, h * 0.88, n, slate2, 0, false, ro);
    P.solid.cyl(cx, base + y2 + h - 0.6, cz, 0.16, 2.2, 5, gold, 0.03);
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
      if (j % 2 === 0) spire(r, a, y0 + h + 2.2, rad2 * 1.35, rad2 * 3.2, 10, slate, i % 2 === 0);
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
        const w = 7 + rnd() * 5, da = w / rc;
        if (a + da > 6.28319 - half / k - 0.05) break;
        const am = fa + a + da / 2;
        if (rnd() < 0.16) {
          for (let q = 0; q < 2; q++) {
            const p = at(rc + (q ? 1.8 : -1.5), am + (q ? 0.3 : -0.3) * da, 0), h = 4 + rnd() * 2.5;
            P.solid.cyl(p[0], base + y1, p[2], 0.22, h * 0.4, 5, "#5d4a35");
            P.solid.cyl(p[0], base + y1 + h * 0.3, p[2], 1.7, h * 0.75, 7, "#4f7a3c", 0.3);
          }
        } else {
          const p = at(rc, am, 0), h = Math.min(step2 * 0.78, 5.5 + rnd() * 4), d = depth * (0.8 + rnd() * 0.2), ww = w - 0.5, col = rnd() < 0.5 ? white : warm;
          P.solid.box(p[0], base + y1, p[2], d, h, ww, col, am);
          const co = Math.cos(am), si = Math.sin(am), e = 0.45, rh = 2.6 + rnd() * 1.6;
          const V = (u, v, yy) => [p[0] + u * co - v * si, base + y1 + yy, p[2] + u * si + v * co];
          const A = V(-d / 2 - e, -ww / 2, h), B = V(-d / 2 - e, ww / 2, h), C2 = V(d / 2 + e, ww / 2, h), D = V(d / 2 + e, -ww / 2, h), E = V(0, -ww / 2, h + rh), F = V(0, ww / 2, h + rh), rc2 = rnd() < 0.6 ? slate : slate2;
          P.solid.quad(D, C2, F, E, rc2);
          P.solid.quad(B, A, E, F, rc2);
          P.solid.tri(A, D, E, col);
          P.solid.tri(C2, B, F, col);
          for (let f = 0; f < Math.floor(h / 3); f++) for (const v of [-0.27, 0.27]) {
            const q = V(d / 2 + 0.04, v * ww, 0);
            P.solid.box(q[0], base + y1 + 1 + f * 3, q[2], 0.1, 1.5, 0.95, dark, am);
            if (rnd() < 0.55) P.glow.box(q[0] + co * 0.06, base + y1 + 1.12 + f * 3, q[2] + si * 0.06, 0.06, 1.25, 0.7, "#ffffff", am);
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
      spire(rr, ga, y1 + 5, 3.1, 7.5, 8, slate, i % 2 === 1);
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
  P.solid.cyl(x, base + H + 3.8 + hh, z, hall * 1.04, step2 * 1.1, 8, slate, hall * 0.42, false, Math.PI / 8);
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
    spire(r, a, H + h + 2.6, rad2 * 1.45, rad2 * 4.6, 10, slate, true);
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
      P.solid.cyl(e[0], base + y + h * 1.05, e[2], rad * 0.11, h * 0.26, 4, slate2, 0, false);
    }
    y += h;
    drum(0, 0, y - 0.6, rad * 1.02, 1.5, 8, warm);
    drum(0, 0, y + 0.9, rad * 1.04, 0.35, 8, gold);
    out.beats.push([at(rad * 0.94, fa, y + 1.25)]);
    rad *= 0.76;
  }
  P.solid.cyl(x, base + y + 1, z, rad * 1.3, step2 * 3.4, 8, slate, 0, false, Math.PI / 8);
  const tip = y + 1 + step2 * 3.4;
  P.solid.cyl(x, base + tip - 1.5, z, 0.35, 7, 6, gold, 0.05);
  out.flags.push([x, base + tip + 3, z]);
  return base + tip + 6;
}
init_define_import_meta_env();
import * as THREE7 from "three";
init_define_import_meta_env();
function oval(b, color, x, y, z, w, h, d, lean = 0) {
  function pt(i, j) {
    const a = i * Math.PI / 5, l = j * Math.PI / 5;
    return [x + w * Math.sin(a) * Math.sin(l), y - h * Math.cos(l), z + d * Math.cos(a) * Math.sin(l) - lean * Math.cos(l)];
  }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) b.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), color);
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
function wheel(b) {
  b.cyl(0, -0.046, 0, 0.411, 0.092, 16, "#442e1e", 0.411, false);
  b.cyl(0, -0.09, 0, 0.091, 0.18, 8, "#5d4127");
  for (let j = 0; j < 5; j++) b.box(0, -0.031, 0, 0.807, 0.063, 0.043, "#97683f", j * Math.PI / 5);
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
  for (const v of vendors) reserve(v.x, v.z, v.a + Math.PI, 3.42);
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
      const circle = Array.from({ length: n }, (_, j) => {
        const a = t + j * 2 * Math.PI / n;
        return { x: x - 0.99 * Math.sin(a), z: z - 0.99 * Math.cos(a), a };
      });
      if (circle.every((p) => free(p.x, p.z))) groups.push(circle);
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
import * as T4 from "three";
init_define_import_meta_env();
import * as T3 from "three";
function citizenAtlas() {
  const size = 128, width = size * 4, data = new Uint8Array(width * size * 2 * 4);
  let seed = 62;
  const bell = (x) => Math.exp(-x * x);
  for (let tile = 0; tile < 8; tile++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i - 4) / 119, y = (j - 4) / 119;
    const noise = (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296 - 0.5;
    let l = 255, warm = 0;
    switch (tile) {
      case 0 /* Linen */:
        l = 234 + 14 * noise + 8 * Math.cos(i * 2.1) * Math.sin(j * 2.1) - 21 * bell(2 * Math.sin(x * 29 + y * 1.3));
        break;
      case 1 /* Leather */:
        l = 223 + noise * 26 + 15 * Math.sin(17 * x + Math.sin(7 * y)) - 40 * bell((y - 0.07) * 55);
        if (Math.abs(y - 0.12) < 8e-3 && i % 8 < 6) l = 255;
        break;
      case 2 /* Steel */:
        l = 176 + 79 * bell(6 * (x - 0.35 - y * 0.21)) + 40 * Math.sin(y * 9) + noise * 8;
        break;
      case 3 /* Hair */:
        l = 191 + 36 * Math.sin(158 * x + 3 * y) + 28 * Math.sin(58 * x - y) + 14 * noise;
        break;
      case 4 /* Face */: {
        const u = Math.abs(x - 0.5) * 6.28;
        const cheeks = bell((u - 0.61) * 3) * bell((y - 0.39) * 10);
        const socket = bell((u - 0.4) * 4) * bell((y - 0.535) * 15);
        l = 248 - 50 * socket - 26 * bell((u - 1.32) * 3) - 55 * bell(y * 5) - 30 * bell((y - 0.85) * 8) + noise * 6;
        warm = 32 * cheeks + 9 * socket;
        break;
      }
      case 5 /* Braid */:
        l = y < 0.12 || y > 0.88 || Math.abs(Math.abs(x * 18 % 1 - 0.5) + Math.abs(y - 0.5) - 0.34) < 0.09 ? 250 : 144;
        break;
      case 6 /* Skin */:
        l = 240 + 11 * noise - 19 * bell(y * 7);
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
var Tailor = class {
  constructor(fine) {
    this.fine = fine;
  }
  positions = [];
  uv = [];
  colors = [];
  indices = [];
  joints = [];
  bones = [];
  offsets = /* @__PURE__ */ new Map();
  joint(parent, x = 0, y = 0, z = 0) {
    const bone = new T3.Bone();
    bone.position.set(x, y, z);
    const offset = bone.position.clone();
    if (parent) {
      parent.add(bone);
      offset.add(this.offsets.get(parent));
    }
    this.offsets.set(bone, offset);
    this.bones.push(bone);
    return bone;
  }
  loft(bone, color, surface, rings, segments = 14, folds = 0, arc = Math.PI) {
    const n = this.fine ? segments : Math.max(4, Math.floor(segments * 0.45));
    const base = this.positions.length / 3, b = this.bones.indexOf(bone);
    const c = new T3.Color(color), offset = this.offsets.get(bone);
    const low = rings[0][0], span = rings[rings.length - 1][0] - low;
    for (let j = 0; j < rings.length; j++) {
      const [y, rx, rz, z = 0, x = 0] = rings[j];
      const v = (y - low) / span;
      for (let i = 0; i <= n; i++) {
        const u = i / n, a = (2 * u - 1) * arc;
        const pleat = folds * Math.cos(a * 9 + 0.55 * v) * (1 - v);
        this.positions.push(offset.x + x + Math.sin(a) * (rx + pleat), offset.y + y, offset.z + z + Math.cos(a) * (rz + pleat));
        this.uv.push((surface % 4 + 0.035 + 0.93 * u) / 4, ((surface >> 2) + 0.035 + 0.93 * v) / 2);
        const ao = (0.8 + 0.2 * v) * (1 + Math.min(0, pleat * 12));
        this.colors.push(c.r * ao, c.g * ao, c.b * ao);
        this.joints.push(b, 0, 0, 0);
        if (j && i) {
          const k = base + j * (n + 1) + i;
          this.indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
        }
      }
    }
  }
  oval(bone, color, surface, x, y, z, w, h, d, n = 10) {
    const rings = [], rows = this.fine ? 6 : 3;
    for (let i = 0; i <= rows; i++) {
      const a = i / rows * Math.PI;
      rings.push([y - Math.cos(a) * h, Math.sin(a) * w, Math.sin(a) * d, z, x]);
    }
    this.loft(bone, color, surface, rings, n);
  }
  finish(material) {
    const g = new T3.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute("position", new T3.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new T3.Float32BufferAttribute(this.colors, 3));
    g.setAttribute("uv", new T3.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("skinIndex", new T3.Uint16BufferAttribute(this.joints, 4));
    const weights = new Uint8Array(this.joints.length);
    for (let i = 0; i < weights.length; i += 4) weights[i] = 1;
    g.setAttribute("skinWeight", new T3.Uint8BufferAttribute(weights, 4));
    g.computeVertexNormals();
    const mesh = new T3.SkinnedMesh(g, material);
    mesh.add(this.bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T3.Skeleton(this.bones));
    mesh.boundingSphere = new T3.Sphere(new T3.Vector3(0, 1, 0), 2);
    return mesh;
  }
};
init_define_import_meta_env();
function sculpt(m, head, l) {
  const { race, role, skin, hair, cloth, trim, sash, cut } = l;
  const f = race.feats ?? [], child = role === "child", guard = role === "guard";
  const tusks = f.includes("tusks"), goblin = race.id === "goblins", elf = f.includes("earsLong");
  const jaw = tusks ? 0.109 : elf || role === "woman" ? 0.067 : 0.081;
  const w = 0.094 + l.seed % 6 * 2e-3;
  const eye = m.joint(head, 0, 9e-3, 0);
  const brow = race.bald ? "#513628" : hair;
  const nose = goblin || race.id === "gnomes" || race.id === "trolls" ? 0.164 : 0.138;
  m.loft(head, skin, 4 /* Face */, [
    [-0.13, 0.028, 0.036, 0.045],
    [-0.118, jaw * 0.69, 0.076, 0.023],
    [-0.084, jaw, 0.094, tusks ? 0.035 : 0.014],
    [-0.048, w * 0.95, 0.106, 8e-3],
    [-0.021, w, 0.115],
    [0.01, w, 0.11],
    [0.038, w, 0.118],
    [0.079, w * 0.95, 0.113, -9e-3],
    [0.111, 0.071, 0.088, -0.01],
    [0.138, 2e-3, 2e-3]
  ], 26);
  if (f.includes("snout")) m.oval(head, skin, 6 /* Skin */, 0, -0.048, 0.132, 0.071, 0.056, 0.1);
  else if (f.includes("beak")) m.loft(head, "#dfad49", 7 /* Plain */, [[-0.066, 1e-3, 1e-3, 0.235], [-0.024, 0.054, 0.063, 0.154], [9e-3, 0.039, 0.035, 0.088]]);
  else {
    m.loft(head, skin, 6 /* Skin */, [[-0.042, 0.011, 9e-3, 0.113], [-0.031, tusks ? 0.033 : 0.02, 0.018, nose - 0.017], [-0.014, 0.014, 0.018, 0.113], [0.035, 9e-3, 0.01, 0.109]], 12);
    m.oval(head, tusks ? "#423732" : "#985448", 7 /* Plain */, 0, -0.065, tusks ? 0.128 : 0.108, tusks ? 0.053 : 0.027, 5e-3, 6e-3);
    if (m.fine) for (const s of [-1, 1]) m.oval(head, "#794934", 7 /* Plain */, s * 0.011, -0.035, nose - 9e-3, 4e-3, 2e-3, 3e-3, 6);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.037, z = 0.103;
    if (m.fine) {
      m.oval(eye, "#e3dace", 7 /* Plain */, x, 0, z, 0.019, 8e-3, 7e-3);
      m.oval(eye, race.id === "dark-elves" ? "#d07bad" : tusks ? "#ceb053" : l.seed % 2 ? "#4a7076" : "#475441", 7 /* Plain */, x, 0, 0.109, 7e-3, 75e-4, 25e-4);
      m.oval(eye, "#231d22", 7 /* Plain */, x, 5e-4, 0.111, 4e-3, 5e-3, 15e-4, 6);
      m.oval(eye, "#ffffff", 7 /* Plain */, x - 2e-3, 35e-4, 0.112, 15e-4, 16e-4, 1e-3, 6);
      m.oval(eye, "#4b3029", 7 /* Plain */, x, 7e-3, 0.106, 0.018, 17e-4, 3e-3);
      m.loft(head, brow, 3 /* Hair */, [[0.025, 0.02, 3e-3, 0.109, s * 0.037], [0.029, 0.026, 5e-3, 0.109, s * 0.038], [0.034, 0.012, 3e-3, 0.108, s * 0.04]], 8);
    } else m.oval(eye, "#38241c", 7 /* Plain */, x, 0, z, 0.014, 8e-3, 6e-3);
    if (elf || f.includes("earsBig") || tusks) {
      const big = f.includes("earsBig");
      m.loft(head, skin, 6 /* Skin */, [[-0.043, 0.012, 0.012, 0, s * 0.094], [2e-3, big ? 0.056 : 0.027, 0.021, -9e-3, s * 0.12], [big ? 0.06 : 0.105, 0, 0, -0.063, s * (big ? 0.242 : 0.18)]]);
    } else if (f.includes("earsCat")) m.loft(head, hair, 3 /* Hair */, [[0.07, 0.034, 0.032, 0, s * 0.07], [0.195, 0, 0, 0, s * 0.099]]);
    else m.oval(head, skin, 6 /* Skin */, s * w, -0.012, -6e-3, 0.019, 0.035, 0.017);
    if (tusks) m.loft(head, "#f4e3ba", 7 /* Plain */, [[-0.09, 0.013, 0.014, 0.117, s * 0.047], [-0.055, 0.012, 0.011, 0.138, s * 0.05], [-0.016, 0, 0, 0.145, s * 0.045]]);
    if (f.includes("horns") || f.includes("hornsBig")) m.loft(head, "#ceb894", 1 /* Leather */, [[0.08, 0.036, 0.04, 0, 0.07 * s], [0.157, 0.025, 0.02, -0.022, 0.115 * s], [f.includes("hornsBig") ? 0.29 : 0.208, 0, 0, -0.075, 0.096 * s]]);
  }
  if (!race.bald && !f.includes("beak")) {
    m.loft(head, hair, 3 /* Hair */, [[-0.078, 0.08, 0.051, -0.066], [0.014, 0.112, 0.093, -0.042], [0.072, 0.113, 0.132, -0.013], [0.118, 0.097, 0.112, -0.013], [0.151, 0.048, 0.057], [0.157, 0, 0]], 20, 4e-3);
    if (m.fine && !guard) {
      for (const s of [-1, 1]) {
        m.loft(head, hair, 3 /* Hair */, [[-0.022, 7e-3, 0.01, 0.042, s * 0.089], [0.053, 0.026, 0.048, 0.052, s * 0.075], [0.099, 0.032, 0.046, 0.046, s * 0.065]]);
      }
      if (l.seed % 3 !== 2) m.loft(head, hair, 3 /* Hair */, [[0.046, 4e-3, 3e-3, 0.096, -0.066], [0.073, 0.058, 0.026, 0.096, -0.027], [0.121, 0.068, 0.04, 0.058, 0.014], [0.147, 0.024, 0.023, 0.013, 0.021]], 16);
    }
    if (role === "woman" || elf) {
      if (l.seed % 2 && !guard) m.oval(head, hair, 3 /* Hair */, 0, 0.094, -0.126, 0.065, 0.072, 0.07);
      else for (const s of [-1, 1]) m.loft(head, hair, 3 /* Hair */, [[-0.31, 0.012, 0.014, -0.071, s * 0.098], [-0.19, 0.046, 0.044, -0.084, s * 0.086], [0.046, 0.061, 0.082, -0.052, s * 0.064]], 12, 5e-3);
    }
    const big = f.includes("beardBig");
    if (!child && role !== "woman" && !tusks && !elf && (big || f.includes("beard") || l.seed % 4 === 1)) {
      m.loft(head, hair, 3 /* Hair */, [[big ? -0.385 : -0.184, 0.018, 0.016, 0.129], [big ? -0.27 : -0.128, 0.078, 0.055, 0.097], [-0.086, 0.09, 0.071, 0.052], [-0.053, 0.088, 0.054, 0.037]], 20, 6e-3);
      for (const s of [-1, 1]) m.oval(head, hair, 3 /* Hair */, s * 0.026, -0.055, 0.106, 0.031, 0.011, 0.011);
      if (big) m.loft(head, trim, 2 /* Steel */, [[-0.35, 0.042, 0.031, 0.119], [-0.322, 0.056, 0.044, 0.111]]);
    }
  }
  if (f.includes("leaves")) {
    for (let i = 0; i < 7; i++) m.oval(head, i % 2 ? "#527337" : "#78974c", 0 /* Linen */, Math.cos(i * 0.9) * 0.089, 0.106, Math.sin(i * 0.9) * 0.09, 0.059, 0.081, 0.049);
  } else if (guard) {
    m.loft(head, "#b7bdc2", 2 /* Steel */, [[0.038, 0.151, 0.161], [0.055, 0.149, 0.159], [0.064, 0.127, 0.149], [0.148, 0.097, 0.108], [0.211, 0, 0]], 20);
    m.loft(head, trim, 2 /* Steel */, [[0.056, 0.137, 0.155], [0.071, 0.13, 0.148]]);
  } else if (cut === "south" || cut === "coast") {
    m.oval(head, cut === "south" ? "#edd5aa" : sash, 0 /* Linen */, 0, 0.117, -0.025, 0.147, cut === "south" ? 0.105 : 0.065, 0.159, 18);
    m.loft(head, sash, 0 /* Linen */, [[0.049, 0.128, 0.144], [0.068, 0.149, 0.159], [0.107, 0.147, 0.154]], 18);
    m.loft(head, trim, 5 /* Braid */, [[0.064, 0.15, 0.16], [0.079, 0.152, 0.163]], 20);
  } else if (cut === "east" && !child) {
    m.loft(head, "#c6a360", 0 /* Linen */, [[0.049, 0.115, 0.135], [0.084, 0.32, 0.32], [0.105, 0.303, 0.303], [0.245, 0.018, 0.018]], 28);
    m.loft(head, sash, 5 /* Braid */, [[0.08, 0.321, 0.321], [0.092, 0.322, 0.322]], 28);
  } else if (l.calling === "жрица" || l.calling === "священник" || l.seed % 5 === 3 && !child) {
    m.loft(head, cloth, 0 /* Linen */, [[-0.194, 0.164, 0.103, -0.07], [-0.051, 0.132, 0.099, -0.055], [0.071, 0.145, 0.121, -0.041]], 20, 8e-3);
    for (const s of [-1, 1]) {
      m.loft(head, cloth, 0 /* Linen */, [[-0.17, 0.054, 0.091, 9e-3, 0.102 * s], [-0.056, 0.031, 0.092, 0.021, 0.112 * s], [0.072, 0.039, 0.107, 0.026, 0.094 * s]], 12);
      m.loft(head, sash, 5 /* Braid */, [[-0.162, 0.025, 0.014, 0.094, 0.073 * s], [-0.05, 0.012, 0.012, 0.11, 0.1 * s], [0.068, 0.015, 0.012, 0.131, 0.083 * s]], 8);
    }
    m.loft(head, cloth, 0 /* Linen */, [[0.052, 0.148, 0.169], [0.091, 0.145, 0.172], [0.166, 0.103, 0.131, -0.03], [0.203, 0, 0, -0.091]], 20, 5e-3);
    m.loft(head, sash, 5 /* Braid */, [[0.051, 0.15, 0.171], [0.067, 0.149, 0.173]], 20);
  } else if (role === "vendor" || l.calling === "знать" || !child && l.seed % 3 === 0) {
    m.loft(head, cloth, 0 /* Linen */, [[0.058, 0.123, 0.14], [0.074, 0.216, 0.214], [0.099, 0.212, 0.21], [0.101, 0.141, 0.149], [0.187, 0.116, 0.129], [0.193, 0, 0]], 20);
    m.loft(head, trim, 5 /* Braid */, [[0.108, 0.142, 0.15], [0.132, 0.136, 0.146]], 20);
  }
  return eye;
}
var STRIDE = 1.04;
var strideFor = (look) => look.skirt ? 0.78 : STRIDE;
function step(phase, moving, stride = STRIDE) {
  const u = phase / Math.PI % 2, swing = u > 1;
  const forward = moving ? stride * 0.5 * (swing ? -0.5 * Math.cos(Math.PI * (u - 1)) : 0.5 - u) : 0;
  const lift = moving && swing ? 0.103 * Math.sin(Math.PI * (u - 1)) ** 2 : 0;
  const rise = moving ? 0.041 * Math.sin(phase) ** 2 : 0.041;
  const drop = 0.756 + rise - lift;
  const half = Math.acos(Math.min(1, Math.hypot(drop, forward) / 0.8));
  return { rise, hip: -Math.atan2(forward, drop) - half, knee: 2 * half };
}
function build(l, fine, material) {
  const m = new Tailor(fine);
  const { role, race, skin, legs, cloth, sash, trim, calling, cut } = l;
  const f = race.feats ?? [], guard = role === "guard", child = role === "child";
  const artisan = calling.startsWith("ремеслен"), priest = calling === "монах" || calling === "священник" || calling === "жрица";
  const rich = calling === "знать" || role === "vendor", apron = artisan || role === "vendor";
  const heavy = f.includes("tusks") || f.includes("crab"), elf = f.includes("earsLong");
  const leather = "#563729", metal = "#afb8bf";
  const root = m.joint(null), trunk = m.joint(root, 0, 0.826);
  const neck = m.joint(trunk, 0, 0.779, heavy ? 0.066 : 0.017);
  const cape = m.joint(trunk, 0, 0.565, -0.068);
  const W = role === "woman" ? 0.92 : child ? 0.96 : heavy ? 1.09 : 1;
  const belly = race.id === "ogres" ? 0.206 : 0.141;
  m.loft(trunk, cloth, 0 /* Linen */, [[-0.102, 0.224, 0.168], [0.019, 0.193, 0.15], [0.151, 0.164, belly], [0.249, 0.168, belly], [0.428, 0.217 * W, 0.161], [0.523, 0.239 * W, 0.135], [0.567, 0.217 * W, 0.124], [0.627, 0.084, 0.087]], 24, 0.011);
  m.loft(trunk, skin, 6 /* Skin */, [[0.557, 0.086, 0.08], [0.692, 0.067, 0.071, heavy ? 0.06 : 0.01], [0.733, 0.074, 0.076, heavy ? 0.066 : 0.01]]);
  m.loft(trunk, sash, 0 /* Linen */, [[0.509, 0.256 * W, 0.159], [0.588, 0.204 * W, 0.129], [0.634, 0.106, 0.11], [0.65, 0.091, 0.095]], 22, 9e-3);
  m.loft(trunk, trim, 5 /* Braid */, [[0.505, 0.259 * W, 0.164], [0.53, 0.25 * W, 0.159]], 24);
  if (guard || cut === "clan" || rich || priest || elf) {
    m.loft(cape, guard || rich ? cloth : sash, 0 /* Linen */, [[-1.09, 0.342, 0.085, -0.244], [-0.82, 0.294, 0.081, -0.208], [-0.373, 0.26, 0.07, -0.159], [-0.045, 0.254 * W, 0.077, -0.055], [0.045, 0.142, 0.065]], 32, 0.021);
    m.loft(cape, trim, 5 /* Braid */, [[-1.075, 0.346, 0.09, -0.243], [-1.03, 0.343, 0.09, -0.234]], 32, 0.02);
    for (const s of [-1, 1]) m.oval(trunk, trim, 2 /* Steel */, s * 0.129, 0.532, 0.13, 0.031, 0.031, 0.014);
  }
  if (guard || f.includes("crab")) {
    m.loft(trunk, guard ? metal : skin, guard ? 2 /* Steel */ : 6 /* Skin */, [[0.204, 0.179, belly + 0.011], [0.267, 0.198, 0.166], [0.437, 0.227 * W, 0.181], [0.513, 0.218 * W, 0.159]], 20);
  }
  if (priest || rich || cut === "east" || cut === "coast") {
    for (const s of [-1, 1]) {
      const x = cut === "east" ? s * 0.078 : 0;
      m.loft(trunk, priest || rich ? trim : sash, 5 /* Braid */, [[0.181, 0.032, 0.01, belly + 0.012, s * 0.065 - x], [0.421, 0.033, 0.011, 0.16, s * 0.058], [0.519, 0.035, 8e-3, 0.15, s * 0.062 + x]], 8);
    }
    if (priest || rich) m.oval(trunk, trim, 2 /* Steel */, 0, 0.435, 0.173, 0.034, 0.047, 0.013);
  }
  m.loft(trunk, cut === "east" || cut === "south" ? sash : leather, 1 /* Leather */, [[0.097, 0.185, belly + 0.012], [0.178, 0.18, belly + 0.012]], 20);
  m.oval(trunk, trim, 2 /* Steel */, 0, 0.137, belly + 0.014, 0.042, 0.033, 0.012);
  if (fine && !child) {
    m.oval(trunk, leather, 1 /* Leather */, -0.166, 0.058, 0.104, 0.064, 0.081, 0.046);
    m.oval(trunk, trim, 2 /* Steel */, -0.166, 0.069, 0.15, 9e-3, 9e-3, 5e-3);
  }
  const hem = l.skirt ? -0.592 : -0.181;
  const skirt = m.joint(trunk, 0, 0.094);
  m.loft(skirt, l.skirt ?? cloth, 0 /* Linen */, [[hem - 0.094, l.skirt ? 0.328 : 0.262, l.skirt ? 0.36 : 0.27], [hem * 0.53, 0.233, l.skirt ? 0.294 : 0.214], [0.02, 0.183, belly + 8e-3]], 32, 0.016);
  m.loft(skirt, trim, 5 /* Braid */, [[hem - 0.082, l.skirt ? 0.33 : 0.265, l.skirt ? 0.363 : 0.273], [hem - 0.051, l.skirt ? 0.325 : 0.257, l.skirt ? 0.36 : 0.26]], 32, 0.016);
  if (apron) {
    m.loft(skirt, artisan ? leather : "#ead7ab", artisan ? 1 /* Leather */ : 0 /* Linen */, [[-0.51, 0.254, 0.049, l.skirt ? 0.302 : 0.248], [-0.265, 0.225, 0.05, l.skirt ? 0.259 : 0.212], [4e-3, 0.138, 0.031, 0.137]], 16, 6e-3, 1.17);
    m.loft(trunk, artisan ? leather : "#ead7ab", 0 /* Linen */, [[0.179, 0.108, 0.023, belly], [0.436, 0.083, 0.024, 0.158]], 10);
  }
  const eyes = sculpt(m, neck, l);
  const wings = [];
  const arms = [], limbs = [];
  for (const s of [-1, 1]) {
    const hip = m.joint(root, s * 0.098, 0.826), knee = m.joint(hip, 0, -0.4), foot = m.joint(knee, 0, -0.4);
    if (!l.skirt) m.loft(hip, legs, 0 /* Linen */, [[-0.442, 0.061, 0.07], [-0.39, 0.074, 0.08], [-0.226, 0.094, 0.103], [-0.048, 0.11, 0.117], [0.054, 0.081, 0.08]]);
    if (!l.skirt) m.loft(knee, legs, 0 /* Linen */, [[-0.324, 0.055, 0.061], [-0.122, 0.078, 0.079], [0.043, 0.071, 0.079]]);
    m.loft(knee, leather, 1 /* Leather */, [[-0.412, 0.067, 0.076], [-0.33, 0.061, 0.071], [l.skirt ? -0.243 : -0.157, 0.08, 0.088], [l.skirt ? -0.22 : -0.139, 0.088, 0.092]]);
    if (!l.skirt) m.loft(knee, sash, 1 /* Leather */, [[-0.17, 0.086, 0.091], [-0.131, 0.091, 0.099]]);
    m.loft(foot, leather, 1 /* Leather */, [[-0.068, 0.069, 0.131, 0.047], [-0.03, 0.074, 0.138, 0.049], [9e-3, 0.067, 0.123, 0.04], [0.064, 0.061, 0.069], [0.085, 0.046, 0.042]]);
    m.loft(foot, "#352621", 1 /* Leather */, [[-0.07, 0.069, 0.134, 0.048], [-0.049, 0.074, 0.14, 0.048]]);
    limbs.push({ hip, knee, foot });
    const arm = m.joint(trunk, s * 0.218 * W, 0.507), elbow = m.joint(arm, 0, -0.29);
    const cuff = !artisan && (cut === "east" || priest) ? 0.092 : 0.054;
    m.loft(arm, cloth, 0 /* Linen */, [[-0.326, 0.064, 0.068], [-0.265, 0.072, 0.077], [-0.127, 0.081, 0.086], [-0.04, 0.099, 0.109], [0.038, 0.081, 0.084], [0.073, 0.021, 0.04]], 14, 6e-3);
    if (artisan) m.loft(arm, sash, 0 /* Linen */, [[-0.325, 0.074, 0.076], [-0.299, 0.081, 0.085], [-0.276, 0.076, 0.081]]);
    if (guard) m.oval(arm, metal, 2 /* Steel */, 0, 8e-3, 0, 0.108, 0.085, 0.114);
    m.loft(elbow, artisan ? skin : cloth, artisan ? 6 /* Skin */ : 0 /* Linen */, [[-0.256, cuff, cuff], [-0.135, 0.061, 0.064], [-0.039, 0.074, 0.075], [0.037, 0.058, 0.062]]);
    m.loft(elbow, guard ? metal : trim, guard ? 2 /* Steel */ : 5 /* Braid */, [[-0.255, cuff + 3e-3, cuff + 3e-3], [-0.215, cuff + 9e-3, cuff + 9e-3]]);
    m.oval(elbow, skin, 6 /* Skin */, 0, -0.307, 0, 0.041, 0.08, 0.049);
    m.oval(elbow, skin, 6 /* Skin */, -s * 0.032, -0.298, 0.034, 0.019, 0.042, 0.024);
    if (f.includes("crab")) m.oval(elbow, skin, 6 /* Skin */, 0, -0.348, 0.056, 0.103, 0.093, 0.119);
    arms.push({ arm, elbow });
    if (f.includes("wings") || l.high) {
      const wing = m.joint(trunk, s * 0.114, 0.489, -0.158);
      wings.push(wing);
      for (let i = 0; i < (fine ? 9 : 5); i++) {
        const a = i / (fine ? 8 : 4);
        m.loft(wing, i % 2 ? hairColor(l) : l.hair, 3 /* Hair */, [[-1 + a * 0.78, 0, 0, -0.27, s * (0.38 + 0.58 * a)], [-0.34 + a * 0.48, 0.102, 0.052, -0.147, s * (0.21 + 0.51 * a)], [0.018 + 0.432 * a, 0.087, 0.054, -0.104, s * (0.053 + 0.568 * a)], [0.08 + 0.46 * a, 0, 0, -0.09, s * 0.59 * a]], 8);
      }
    }
  }
  const prop = guard ? m.joint(arms[1].elbow, 0, -0.31, 0.035) : null;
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
  return { mesh, trunk, cape, skirt, neck, eyes, wings, tail, arms, limbs, fine };
}
function hairColor(l) {
  return l.high ? "#777485" : l.sash;
}
function animate(r, p, t) {
  const { race, role, seed } = p.look;
  const sw = p.moving ? Math.cos(p.ph) : 0;
  const idle = Math.sin(t * 1.7 + seed % 23);
  r.mesh.position.set(p.x, p.y, p.z);
  r.mesh.rotation.y = p.a;
  r.mesh.scale.set(p.scale * race.w, p.scale * race.h, p.scale * race.h);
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
    arm.rotation.z = s * (0.094 + gesture * 0.32);
    arm.rotation.x = carry ? i === 1 ? 0.04 : -0.19 - lift * 1.38 : -0.31 * s * sw + 0.063;
    elbow.rotation.x = carry ? -1.26 + lift * 0.54 : role === "vendor" ? -0.74 + idle * 0.22 : -0.224 - sw * 0.107 * s + idle * 0.028 - gesture * 1.27;
  });
  r.trunk.position.y = r.limbs[0].hip.position.y + (p.moving ? 0 : 3e-3 * idle);
  r.trunk.rotation.y = sw * 0.066 + (p.talking ? idle * 0.14 : 0);
  const headSize = role === "child" ? 1.18 : race.id === "gnomes" || race.id === "goblins" ? 1.15 : 1;
  r.neck.scale.set(headSize * Math.sqrt(race.h / race.w), headSize, headSize);
  r.neck.rotation.y = Math.sin(t * 0.87 + seed % 13) * (p.moving ? 0.13 : 0.4);
  r.eyes.scale.y = (t + seed % 120 / 30) % 4.7 < 0.113 ? 0.09 : 1;
  r.skirt.rotation.y = -0.113 * sw;
  r.cape.rotation.x = 0.066 + Math.abs(sw) * 0.083 + idle * 0.023;
  r.tail.rotation.y = idle * 0.31;
  r.wings.forEach((b, i) => {
    b.rotation.y = (i ? 1 : -1) * (0.44 + idle * 0.081);
  });
}
function createCitizens(scene, capacity) {
  const map = citizenAtlas();
  const material = new T4.MeshLambertMaterial({ map, vertexColors: true, side: T4.DoubleSide });
  const cache = /* @__PURE__ */ new Map();
  function release(r) {
    scene.remove(r.mesh);
    r.mesh.geometry.dispose();
    r.mesh.skeleton.dispose();
  }
  return {
    hand(key, target) {
      const rig = cache.get(key);
      if (!rig?.mesh.visible) return false;
      rig.arms[0].elbow.localToWorld(target.set(0, -0.31, 0.035));
      return true;
    },
    show(list, t) {
      for (const r of cache.values()) r.mesh.visible = false;
      for (const p of list) {
        let rig = cache.get(p.key);
        if (rig) cache.delete(p.key);
        if (!rig || p.fine !== rig.fine) {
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
    },
    dispose() {
      cache.forEach(release);
      cache.clear();
      material.dispose();
      map.dispose();
    }
  };
}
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
    }, setMarks() {
    }, pick: () => null, speak: () => null, census: [], dispose() {
    } };
  }
  const { scene, streets, heightAt, gridAt, doors, pois, gates, rnd: R } = o;
  const dress = wardrobe(o.state ?? "", o.style);
  const clothes = CLOTHES[o.style] ?? CLOTHES.empire;
  const N = o.buildings;
  const pick2 = (a) => a[Math.floor(R() * a.length)];
  const disposable = [];
  const meshes = [];
  const pMat = new THREE7.MeshLambertMaterial({ vertexColors: true });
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
    const p = { kind, x, z, a, ph: R() * 6.28, speed: (1 + R() * 0.55) * (0.75 + race.h * 0.3), side: (R() - 0.5) * (N > 150 ? 3.6 : 1.7), scale: small2 ? 0.62 : 0.94 + R() * 0.12, path: null, seg: 0, laneX: 0, laneZ: 0, rest: 0, home: [x, z], inside: false, race, slots: [], shown: true, y: 0, wander: false, dx: x, dz: z, moving: false, look: null };
    if (small2) p.speed *= 1.25;
    people.push(p);
    return p;
  };
  const walkers = Math.min(o.mobile ? 160 : 1100, Math.round(N * (o.mobile ? 0.38 : 0.95)) + 16);
  const focusNow = new THREE7.Vector3(o.center[0], 0, o.center[1]);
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
  const nextTrip = (p, teleport = false) => {
    if (!streets || !doors.length) return;
    const from = p.path && !teleport ? [p.x, p.z] : nearDoor();
    const roll = R();
    let to = roll < 0.15 && pois.length ? pick2(pois) : nearDoor();
    if (roll >= 0.15 && roll < 0.8) for (let i = 0; i < 20; i++) {
      const d = pick2(doors);
      if (Math.hypot(d[0] - from[0], d[1] - from[1]) < 45) {
        to = d;
        break;
      }
    }
    p.path = streets.trip(from, to) ?? streets.trip(nearDoor(), nearDoor()) ?? streets.trip(pick2(doors), pick2(doors));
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
  for (const v of o.vendors) add(4 /* Vendor */, v.x, v.z, v.a);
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
    const v = o.vendors[Math.floor(o.vendors.length / 2)];
    const x = v.x + Math.sin(v.a) * 5.85, z = v.z + Math.cos(v.a) * 5.85;
    if (gridAt(x, z) === 0 && heightAt(x, z) > 0.2) add(3 /* Guard */, x, z, v.a + Math.PI * 0.78, drawRace(guardRace));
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
  for (const v of o.vendors) if (hubs.every(([x, z]) => Math.hypot(v.x - x, v.z - z) > 26)) hubs.push([v.x, v.z]);
  const circles = gatherings(hubs, stops, free, Math.min(o.mobile ? 4 : 15, Math.ceil(walkers / 31)));
  for (const circle of circles) {
    if (available.length < circle.length) break;
    for (const spot of circle) Object.assign(available.pop(), spot, { wander: false, talking: true });
  }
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
    const m = new THREE7.InstancedMesh(g, pMat, Math.max(1, n));
    m.count = n;
    m.frustumCulled = false;
    m.castShadow = shadow;
    scene.add(m);
    meshes.push(m);
    disposable.push(g);
    return m;
  };
  const part = (f) => {
    const b = new Bucket();
    f(b);
    return b.geometry();
  };
  const torsoG = part((b) => {
    b.cyl(0, 0.76, 0, 0.19, 0.36, 8, "#ffffff", 0.22);
    b.cyl(0, 1.12, 0, 0.22, 0.26, 8, "#ffffff", 0.15);
    b.cyl(-0.25, 0.86, 0, 0.055, 0.46, 6, "#ececec", 0.06);
    b.cyl(0.25, 0.86, 0, 0.055, 0.46, 6, "#ececec", 0.06);
  });
  const skirtG = part((b) => b.cyl(0, 0.02, 0, 0.36, 0.82, 8, "#ffffff", 0.2, false));
  const legG = part((b) => b.cyl(0, -0.82, 0, 0.08, 0.82, 6, "#ffffff", 0.065));
  const headG = part((b) => {
    b.cyl(0, 1.37, 0, 0.08, 0.09, 8, "#ffffff", 0.135);
    b.cyl(0, 1.46, 0, 0.135, 0.12, 8, "#ffffff", 0.125);
    b.cyl(0, 1.58, 0, 0.125, 0.06, 8, "#ffffff", 0.05);
  });
  const hairG = part((b) => b.cyl(0, 1.57, -0.01, 0.145, 0.1, 8, "#ffffff", 0.08));
  const longG = part((b) => b.cyl(0, 1.12, -0.13, 0.13, 0.54, 6, "#ffffff", 0.11));
  const gearG = part((b) => {
    b.cyl(0, 1.64, 0, 0.2, 0.2, 6, "#8a8a90", 0.04, false);
    b.box(0.38, 0, 0.1, 0.05, 2.25, 0.05, "#4a3522");
    b.cyl(0.38, 2.25, 0.1, 0.06, 0.26, 4, "#b8b8c0", 0, false);
    b.box(-0.35, 0.72, 0.1, 0.06, 0.68, 0.46, "#7a2f2f");
  });
  const FEAT = {
    earsLong: part((b) => {
      for (const s of [-1, 1]) {
        b.tri([s * 0.13, 1.5, 0], [s * 0.13, 1.62, 0], [s * 0.48, 1.76, -0.05], "#ffffff");
        b.tri([s * 0.13, 1.5, 0.02], [s * 0.13, 1.62, 0.02], [s * 0.48, 1.76, -0.03], "#ffffff");
      }
    }),
    earsBig: part((b) => {
      for (const s of [-1, 1]) {
        b.tri([s * 0.13, 1.44, 0], [s * 0.13, 1.66, 0], [s * 0.52, 1.6, 0], "#ffffff");
        b.tri([s * 0.13, 1.44, 0.03], [s * 0.13, 1.66, 0.03], [s * 0.52, 1.6, 0.03], "#ffffff");
      }
    }),
    earsCat: part((b) => {
      for (const s of [-1, 1]) b.cyl(s * 0.1, 1.72, 0, 0.08, 0.2, 4, "#ffffff", 0, false);
    }),
    beard: part((b) => b.box(0, 1.2, 0.12, 0.25, 0.28, 0.08, "#ffffff")),
    beardBig: part((b) => {
      b.box(0, 0.86, 0.14, 0.32, 0.62, 0.12, "#ffffff");
      b.box(0, 1.34, 0.14, 0.28, 0.12, 0.05, "#ffffff");
    }),
    horns: part((b) => {
      for (const s of [-1, 1]) b.cyl(s * 0.09, 1.7, -0.05, 0.05, 0.26, 5, "#d8cdb0", 0, false);
    }),
    hornsBig: part((b) => {
      for (const s of [-1, 1]) {
        b.cyl(s * 0.13, 1.68, 0, 0.08, 0.16, 6, "#d8cdb0", 0.06, false);
        b.cyl(s * 0.2, 1.82, -0.02, 0.06, 0.34, 6, "#d8cdb0", 0, false);
      }
    }),
    tail: part((b) => {
      b.quad([-0.05, 0.9, -0.12], [0.05, 0.9, -0.12], [0.03, 0.42, -0.85], [-0.03, 0.42, -0.85], "#ffffff");
      b.quad([0, 0.95, -0.12], [0, 0.85, -0.12], [0, 0.38, -0.85], [0, 0.46, -0.85], "#ffffff");
      b.quad([0.03, 0.42, -0.85], [-0.03, 0.42, -0.85], [0, 0.62, -1.2], [0, 0.62, -1.2], "#ffffff");
    }),
    tailThick: part((b) => {
      b.quad([-0.14, 0.85, -0.12], [0.14, 0.85, -0.12], [0.02, 0.12, -1.25], [-0.02, 0.12, -1.25], "#ffffff");
      b.quad([0, 0.98, -0.12], [0, 0.7, -0.12], [0, 0.08, -1.25], [0, 0.14, -1.25], "#ffffff");
    }),
    tusks: part((b) => {
      for (const s of [-1, 1]) b.cyl(s * 0.09, 1.42, 0.14, 0.035, 0.18, 4, "#efe8d0", 0, false);
    }),
    snout: part((b) => {
      b.box(0, 1.44, 0.22, 0.2, 0.15, 0.24, "#ffffff");
      b.box(0, 1.42, 0.24, 0.16, 0.05, 0.22, "#d8d8d8");
    }),
    beak: part((b) => {
      const t = [0, 1.46, 0.46];
      const a = [-0.1, 1.56, 0.13], c = [0.1, 1.56, 0.13], d = [0.1, 1.42, 0.13], e = [-0.1, 1.42, 0.13];
      b.tri(a, c, t, "#d9a23c");
      b.tri(c, d, t, "#c9902c");
      b.tri(d, e, t, "#b8802a");
      b.tri(e, a, t, "#c9902c");
    }),
    wings: part((b) => {
      for (const s of [-1, 1]) {
        b.quad([s * 0.16, 1.32, -0.13], [s * 0.82, 1.62, -0.3], [s * 0.78, 0.78, -0.3], [s * 0.2, 0.84, -0.13], "#ffffff");
        b.quad([s * 0.16, 1.33, -0.15], [s * 0.82, 1.63, -0.32], [s * 0.78, 0.79, -0.32], [s * 0.2, 0.85, -0.15], "#ffffff");
      }
    }),
    leaves: part((b) => {
      b.cyl(0, 1.62, 0, 0.3, 0.26, 7, "#4f8a38", 0.05, false);
      b.cyl(0, 1.74, 0, 0.2, 0.22, 7, "#5f9a40", 0, false);
      for (const s of [-1, 1]) b.cyl(s * 0.3, 1.26, 0, 0.17, 0.2, 6, "#4f8a38", 0.02, false);
    }),
    crab: part((b) => {
      b.cyl(0, 0.84, 0, 0.5, 0.42, 9, "#ffffff", 0.34);
      for (const s of [-1, 1]) {
        b.box(s * 0.56, 0.96, 0.2, 0.14, 0.14, 0.42, "#ececec");
        b.box(s * 0.56, 0.93, 0.5, 0.25, 0.22, 0.24, "#ffffff");
      }
    })
  };
  const FEAT_NAMES = Object.keys(FEAT);
  const skirted = (p) => p.kind === 1 /* Woman */ && !p.race.feats?.some((f) => f === "crab" || f === "snout" || f === "beak" || f === "leaves");
  const guards = people.filter((p) => p.kind === 3 /* Guard */);
  const longHaired = people.filter((p) => p.kind === 1 /* Woman */ && !p.race.bald && !p.race.feats?.includes("crab"));
  const col = new THREE7.Color();
  const featOf = (p) => p.look?.high ? ["wings"] : (p.race.feats ?? []).filter((f) => !((f === "beard" || f === "beardBig") && p.kind !== 0 /* Man */ && p.kind !== 3 /* Guard */ && p.kind !== 4 /* Vendor */));
  people.forEach((p, i) => {
    const r = p.race;
    const skin = pick2(r.skin), hc = pick2(r.hair);
    const role = p.kind === 1 /* Woman */ ? "woman" : p.kind === 2 /* Child */ ? "child" : p.kind === 3 /* Guard */ ? "guard" : p.kind === 4 /* Vendor */ ? "vendor" : "man";
    const cl = pick2(r.cloth ?? clothes);
    const legs2 = r.feats?.some((f) => ["snout", "beak", "crab", "leaves"].includes(f)) || r.id === "tabaxi" ? skin : "#3a332c";
    p.look = dress({ race: r, role, skin, hair: hc, cloth: role === "guard" ? GUARD[o.style] ?? GUARD.empire : cl, legs: legs2, skirt: null, seed: i * 2654435761 >>> 0 });
    if (p.lamplighter) Object.assign(p.look, { calling: "фонарщик", cloth: "#bb7029", high: false, skirt: null });
  });
  for (const p of people) if (skirted(p)) {
    const color = pick2(p.race.cloth ?? clothes);
    p.look.skirt ??= color;
  }
  const robes = people.filter((p) => p.look.skirt);
  const torso = inst(torsoG, people.length, true), skirt = inst(skirtG, robes.length, true);
  const legs = inst(legG, (people.length - robes.length) * 2, true);
  const head = inst(headG, people.length), hair = inst(hairG, people.length);
  const gear = inst(gearG, guards.length, true), longM = inst(longG, longHaired.length);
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
  let near = [];
  let nearCheck = 0;
  const lastFocus = new THREE7.Vector3(Infinity, 0, Infinity);
  longHaired.forEach((p, i) => longM.setColorAt(i, col.set(p.look.hair)));
  guards.forEach((_, i) => gear.setColorAt(i, col.set("#ffffff")));
  const skirtIdx = new Map(robes.map((p, i) => [p, i]));
  const longIdx = new Map(longHaired.map((p, i) => [p, i]));
  const gearIdx = new Map(guards.map((p, i) => [p, i]));
  const discG = new THREE7.CircleGeometry(0.62, 14);
  discG.rotateX(-Math.PI / 2);
  const discMat = new THREE7.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false });
  const discs = new THREE7.InstancedMesh(discG, discMat, Math.max(1, people.length));
  discs.count = people.length;
  discs.frustumCulled = false;
  discs.visible = false;
  discs.renderOrder = 5;
  people.forEach((p, i) => discs.setColorAt(i, col.set(p.race.mark)));
  scene.add(discs);
  meshes.push(discs);
  disposable.push(discG, discMat);
  const carts = [];
  if (streets && N > 60 && doors.length) {
    const from = gates.length ? gates : doors.slice(0, 6);
    const to = pois.length ? pois : doors;
    const count = Math.min(o.mobile ? 2 : 7, Math.floor(N / 60) + 1);
    for (let i = 0; i < count; i++) {
      const path = streets.trip(pick2(from), pick2(to));
      if (!path || path.length < 12) continue;
      const seg = Math.floor(R() * (path.length / 2 - 1)) * 2;
      carts.push({ path, seg, dir: 1, x: path[seg], z: path[seg + 1], a: 0, along: 0 });
    }
  }
  const cartG = part((b) => {
    b.box(0, 0.62, -0.5, 1.25, 0.14, 2.1, "#7a5a38");
    for (const sd of [-1, 1]) {
      b.box(sd * 0.62, 0.76, -0.5, 0.07, 0.42, 2.1, "#6a4a2c");
    }
    b.box(0, 0.8, -0.8, 0.9, 0.42, 0.9, "#c9b57a");
    quadruped(b, true);
  });
  const wheels = inst(part(wheel).rotateZ(Math.PI / 2), carts.length * 4);
  const hoof = inst(part((b) => {
    b.cyl(0, -0.99, 0, 0.059, 1, 8, "#674027", 0.11);
    b.cyl(0, -1.047, 0.013, 0.081, 0.108, 8, "#352620", 0.071);
  }), carts.length * 4);
  const cartM = inst(cartG, carts.length, true);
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
  const GEO = [
    part(hen),
    part((b) => quadruped(b, false)),
    part((b) => {
      b.box(0, 0.38, 0, 0.5, 0.42, 0.85, "#ffffff");
      b.box(0, 0.56, 0.5, 0.22, 0.24, 0.28, "#3a332c");
      for (const u of [-0.16, 0.16]) for (const v of [-0.28, 0.28]) b.box(u, 0, v, 0.08, 0.4, 0.08, "#3a332c");
    }),
    part((b) => {
      b.box(0, 0.68, 0, 0.62, 0.62, 1.5, "#ffffff");
      b.box(0, 0.98, 0.9, 0.34, 0.36, 0.42, "#ffffff");
      for (const u of [-0.22, 0.22]) for (const v of [-0.52, 0.52]) b.box(u, 0, v, 0.12, 0.7, 0.12, "#3a2c20");
    }),
    part(cat),
    part(pigeon)
  ];
  const paws = inst(part((b) => b.cyl(0, -0.31, 0, 0.027, 0.32, 6, "#eeeeee", 0.041)), beasts.filter((b) => b.type === 1).length * 4);
  const TINT = [["#e8e0d0", "#c9843a", "#3a3a3a", "#a85a30"], ["#6e4a2c", "#3a3028", "#b8a888"], ["#e6e0d2", "#d8d2c4", "#c9c2b2"], ["#7a5a3c", "#d8cdbc", "#3a3028"]];
  TINT.push(["#ffffff", "#beb7b0"], ["#ffffff", "#dfdfef"]);
  const bm = GEO.map((g, t) => inst(g, beasts.filter((b) => b.type === t).length, t > 1));
  bm[4].name = "Кошки";
  bm[5].name = "Голуби";
  const byType = GEO.map((_, t) => beasts.filter((b) => b.type === t));
  const tints = byType.map((list, t) => list.map(() => new THREE7.Color(pick2(TINT[t]))));
  const carriers = [...guards, ...people.filter((p) => p.lamplighter)];
  const lit = /* @__PURE__ */ new Set();
  const handles = inst(part((b) => {
    b.cyl(0, -0.96, 0, 0.026, 0.91, 6, "#593824", 0.042);
    b.cyl(0, -0.14, 0, 0.055, 0.14, 7, "#342c27", 0.085);
  }), carriers.length);
  handles.name = "Факелы";
  const fire = inst(part((b) => b.cyl(0, 0, 0, 0.078, 0.26, 6, "#ffb43a", 0)), carriers.length);
  fire.material = new THREE7.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  disposable.push(fire.material);
  const torchGeo = new THREE7.BufferGeometry();
  const torchPos = new Float32Array(carriers.length * 3);
  torchGeo.setAttribute("position", new THREE7.BufferAttribute(torchPos, 3));
  const torchMat = new THREE7.PointsMaterial({ map: o.dot, color: "#ffa04a", size: 3.4, transparent: true, opacity: 0, depthWrite: false, blending: THREE7.AdditiveBlending, fog: false });
  const torchPts = new THREE7.Points(torchGeo, torchMat);
  torchPts.frustumCulled = false;
  scene.add(torchPts);
  disposable.push(torchGeo, torchMat);
  const M = new THREE7.Matrix4(), Q = new THREE7.Quaternion(), Q2 = new THREE7.Quaternion(), Pos = new THREE7.Vector3(), Sc = new THREE7.Vector3(), UP = new THREE7.Vector3(0, 1, 0), RX = new THREE7.Vector3(1, 0, 0), L2 = new THREE7.Vector3();
  const axle = new THREE7.Matrix4();
  const ZERO = new THREE7.Matrix4().makeScale(0, 0, 0);
  const ID = new THREE7.Quaternion();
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
  const tick = (dt, t, night, focus, boost) => {
    focusNow.copy(focus);
    nightNow = night;
    const body = 1 + (boost - 1) * 0.1;
    nearR = Math.min(o.radius * 1.4, 70 + 16 * boost * boost + (boost > 1 ? 60 : 0));
    for (let c = 0; c < 14 && people.length; c++) {
      const i = Math.floor(R() * people.length), p = people[i];
      if (!p.path && !p.wander || p.trail || i % 6 === 0) continue;
      if (Math.hypot(p.x - focus.x, p.z - focus.z) < nearR * 1.8) continue;
      if (p.wander) {
        const d = nearDoor();
        p.x = d[0];
        p.z = d[1];
        p.rest = 0;
        continue;
      }
      nextTrip(p, true);
      if (p.path) {
        p.seg = Math.floor(R() * Math.max(0, p.path.length / 2 - 1)) * 2;
        p.x = p.path[p.seg];
        p.z = p.path[p.seg + 1];
        p.inside = false;
        p.rest = 0;
      }
    }
    const out = night > 0.55;
    fire.count = handles.count = 0;
    lit.clear();
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      let moving = false;
      const hiddenByNight = p.lamplighter ? night < 0.08 || night > 0.92 : p.race.id === "vampires" ? !out : out && (p.stop || p.talking || p.kind === 4 /* Vendor */ || p.kind === 2 /* Child */ || p.kind !== 3 /* Guard */ && i % 4 !== 0);
      if (p.beat) {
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
            p.a += da * Math.min(1, dt * 6);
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
        const st = p.speed * dt, ax = Math.sin(p.a), az = Math.cos(p.a);
        if (gridAt(p.x + ax * 1.6, p.z + az * 1.6) !== 0 || groundY(p.x + ax * 1.6, p.z + az * 1.6) < 0.2) {
          if (gridAt(p.x, p.z) !== 0 && gridAt(p.x, p.z) !== -3) unstick(p);
          p.a += 0.8 + R() * 2.4;
          if (R() < 0.08) p.rest = 1 + R() * 5;
        } else {
          p.x += ax * st;
          p.z += az * st;
          moving = true;
          if (R() < dt * 0.25) p.a += (R() - 0.5) * 1.6;
          if (R() < dt * 0.04) p.rest = 2 + R() * 7;
        }
      } else if (p.path) {
        let left = p.speed * dt;
        while (left > 0 && p.path) {
          const nx = p.path[p.seg + 2], nz = p.path[p.seg + 3];
          if (nx === void 0) {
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
            p.a += da * Math.min(1, dt * 6);
            moving = true;
          }
        }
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
        const ox = Math.cos(p.a) * p.side - p.laneX, oz = -Math.sin(p.a) * p.side - p.laneZ;
        const k = Math.min(1, dt * 0.7 / (Math.hypot(ox, oz) || 1));
        p.laneX += ox * k;
        p.laneZ += oz * k;
      }
      const x = p.x + p.laneX, z = p.z + p.laneZ;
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
      p.moving = moving;
      Q.setFromAxisAngle(UP, p.a);
      const sh = p.scale * p.race.h * body, sw = p.scale * p.race.w * body;
      Sc.set(sw, sh, sw);
      Pos.set(x, y, z);
      M.compose(Pos, Q, Sc);
      torso.setMatrixAt(i, M);
      head.setMatrixAt(i, M);
      hair.setMatrixAt(i, M);
      if (si !== void 0) skirt.setMatrixAt(si, M);
      if (li !== void 0) longM.setMatrixAt(li, M);
      for (const [m, s] of p.slots) featMeshes.get(featList[m]).setMatrixAt(s, M);
      if (gi !== void 0) gear.setMatrixAt(gi, M);
      if ((p.lamplighter || gi !== void 0) && night > 0.08 && boost < 4 && (x - focus.x) ** 2 + (z - focus.z) ** 2 < (o.mobile ? 75 : 125) ** 2) {
        const raise = p.lamplighter && !moving && p.stop?.back === 0 && p.stop.wait > 0.35;
        p.lift = THREE7.MathUtils.damp(p.lift ?? 0, raise ? 1 : 0, 7, dt);
        lit.add(p);
      }
      if (l2 !== void 0) {
        const swing = moving ? Math.cos(p.ph) * 0.34 : 0;
        for (const sd of [-1, 1]) {
          Q2.setFromAxisAngle(RX, swing * sd);
          Q2.premultiply(Q);
          L2.set(sd * 0.11 * sw, 0.82 * sh, 0).applyQuaternion(Q).add(Pos);
          M.compose(L2, Q2, Sc);
          legs.setMatrixAt(l2 + (sd > 0 ? 1 : 0), M);
        }
      }
      if (discs.visible) {
        const dk = Math.max(boost, 1.2) * Math.max(0.8, p.race.w);
        Sc.set(dk, 1, dk);
        Pos.set(x, y + 0.12, z);
        M.compose(Pos, ID, Sc);
        discs.setMatrixAt(i, M);
      }
    }
    nearCheck -= dt;
    if (nearCheck <= 0 || lastFocus.distanceToSquared(focus) > 16 || boost >= 2.2 && near.length) {
      lastFocus.copy(focus);
      nearCheck = 0.14;
      near = boost < 2.2 ? people.filter((p) => p.shown && p.look && (p.dx - focus.x) ** 2 + (p.dz - focus.z) ** 2 < DETAIL_R * DETAIL_R).sort((a, b) => (a.dx - focus.x) ** 2 + (a.dz - focus.z) ** 2 - ((b.dx - focus.x) ** 2 + (b.dz - focus.z) ** 2)).slice(0, DETAIL) : [];
      const previous = new Set(close);
      close.clear();
      for (const p of near) {
        if (close.size >= CLOSE) break;
        const radius = (previous.has(p) ? 11 : 9) * Math.max(1, p.race.h);
        if ((p.dx - focus.x) ** 2 + (p.dz - focus.z) ** 2 < radius * radius) close.add(p);
      }
    }
    const live = near.filter((p) => p.shown);
    for (const p of live) hideProxy(index.get(p), p);
    detailed.show(live.map((p) => ({ key: p, fine: close.has(p), talking: p.talking, torch: lit.has(p), lift: lit.has(p) ? p.lift : 0, look: p.look, x: p.dx, y: p.y, z: p.dz, a: p.a, scale: p.scale, moving: p.moving, ph: p.ph })), t);
    if (discs.visible) discs.instanceMatrix.needsUpdate = true;
    longM.instanceMatrix.needsUpdate = true;
    for (const m of featMeshes.values()) m.instanceMatrix.needsUpdate = true;
    for (const m of [torso, head, hair, skirt, legs, gear]) m.instanceMatrix.needsUpdate = true;
    for (const p of lit) {
      const scale = p.scale * body;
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
    cartM.count = 0;
    carts.forEach((c) => {
      let left = 1.5 * dt;
      const start = left;
      while (left > 0) {
        const n = c.seg + c.dir * 2;
        if (n < 0 || n + 1 >= c.path.length) {
          c.dir *= -1;
          break;
        }
        const nx = c.path[n], nz = c.path[n + 1], dx = nx - c.x, dz = nz - c.z, l = Math.hypot(dx, dz);
        if (l <= left || l < 1e-3) {
          c.x = nx;
          c.z = nz;
          c.seg = n;
          left -= l;
        } else {
          c.x += dx / l * left;
          c.z += dz / l * left;
          left = 0;
          let da = Math.atan2(dx, dz) - c.a;
          while (da > Math.PI) da -= 6.283;
          while (da < -Math.PI) da += 6.283;
          c.a += da * Math.min(1, dt * 2.2);
        }
      }
      c.along += start - left;
      if (boost > 4 || (c.x - focus.x) ** 2 + (c.z - focus.z) ** 2 > (o.mobile ? 115 : 210) ** 2) return;
      const i = cartM.count++;
      Q.setFromAxisAngle(UP, c.a);
      Pos.set(c.x, groundY(c.x, c.z), c.z);
      Sc.setScalar(body);
      M.compose(Pos, Q, Sc);
      cartM.setMatrixAt(i, M);
      for (let j = 0; j < 4; j++) {
        const side = j % 2 ? 1 : -1, front = j < 2 ? 1 : -1;
        L2.set(side * 0.708, 0.414, front * 0.7 - 0.5).applyMatrix4(M);
        Q2.setFromAxisAngle(RX, c.along / 0.414).premultiply(Q);
        wheels.setMatrixAt(4 * i + j, axle.compose(L2, Q2, Sc));
        L2.set(side * 0.19, 1.045, 2 + front * 0.549).applyMatrix4(M);
        Q2.setFromAxisAngle(RX, side * front * 0.269 * Math.sin(c.along * 4.7)).premultiply(Q);
        hoof.setMatrixAt(4 * i + j, axle.compose(L2, Q2, Sc));
      }
    });
    wheels.count = hoof.count = cartM.count * 4;
    for (const m of [cartM, wheels, hoof]) m.instanceMatrix.needsUpdate = true;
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
        Sc.setScalar(body);
        M.compose(Pos, Q, Sc);
        bm[t2].setMatrixAt(i, M);
        if (t2 === 1) for (let j = 0; j < 4; j++) {
          const side = j % 2 ? 1 : -1, front = j < 2 ? 1 : -1;
          paws.setColorAt(4 * i + j, tints[t2][original]);
          L2.set(side * 0.076, 0.31, front * 0.21).applyMatrix4(M);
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
    const rnd = () => {
      s = Math.imul(s, 1664525) + 1013904223 >>> 0;
      return s / 4294967296;
    };
    const text2 = phrase({ style: o.style, culture: o.culture ?? "", state: o.state ?? "", gov: o.gov ?? "", role: SROLE[p.kind] ?? "man", night: nightNow, rnd });
    said.set(p, { text: text2, dusk });
    return text2;
  };
  return {
    tick,
    census,
    setMarks: (on) => {
      discs.visible = on;
    },
    pick: (ro, rd, maxT) => {
      let best = null, bt = maxT;
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (!p.shown) continue;
        torso.getMatrixAt(i, M);
        Sc.setFromMatrixScale(M);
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
      return best ? { race: best.race, role: best.look?.calling ?? ROLE[best.kind], say: sayOf(best, true) } : null;
    },
    speak: (ro, rd, range, t) => {
      if (t < nextAny) return null;
      let best = null, bd = range, near2 = 0;
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (!p.shown) continue;
        const dx = p.dx - ro.x, dz = p.dz - ro.z, d = Math.hypot(dx, dz);
        if (d < range * 2) near2++;
        if (d > bd || d < 0.01) continue;
        if ((dx * rd.x + dz * rd.z) / (d * Math.hypot(rd.x, rd.z) || 1) < 0.55) continue;
        if ((cool.get(p) ?? -99) > t) continue;
        bd = d;
        best = p;
      }
      if (!best) return null;
      cool.set(best, t + 30);
      nextAny = t + Math.min(16, 6 + near2 * 0.6);
      const h = best.scale * best.race.h * 1.7;
      return { id: index.get(best) ?? 0, text: sayOf(best, true), x: best.dx, y: best.y + h + 0.12, z: best.dz };
    },
    dispose: () => {
      detailed.dispose();
      scene.remove(...meshes, torchPts);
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
  if (!c) colors.set(hex, c = new THREE8.Color(hex));
  return c;
};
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
    const P = (u, v, h2) => [x + u * sx * co - v * sz * si, y + h2 * sy, z + u * sx * si + v * sz * co];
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
    const g = new THREE8.BufferGeometry();
    g.setAttribute("position", new THREE8.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE8.Float32BufferAttribute(this.c, 3));
    while (this.uv.length && this.uv.length < this.p.length / 3 * 2) this.uv.push(0, 0);
    if (this.uv.length) g.setAttribute("uv", new THREE8.Float32BufferAttribute(this.uv, 2));
    if (this.f.length) {
      while (this.f.length < this.p.length / 3 * 4) this.f.push(0, 0, 0, 1);
      while (this.t.length < this.p.length / 3 * 3) this.t.push(0, 0, 0);
      g.setAttribute("aFac", new THREE8.Float32BufferAttribute(this.f, 4));
      g.setAttribute("aTint", new THREE8.Float32BufferAttribute(this.t, 3));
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
var mixHex = (a, b, t) => "#" + new THREE8.Color(a).lerp(new THREE8.Color(b), t).getHexString();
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
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return at(xi, yi) * (1 - u) * (1 - v) + at(xi + 1, yi) * u * (1 - v) + at(xi, yi + 1) * (1 - u) * v + at(xi + 1, yi + 1) * u * v;
  };
}
var ringOf = (flat, k, from = 0) => {
  const out = [];
  for (let i = from; i + 1 < flat.length; i += 2) out.push([flat[i] / k, flat[i + 1] / k]);
  return out;
};
var areaOf = (r) => r.reduce((s, [x, y], i) => {
  const [u, v] = r[(i + 1) % r.length];
  return s + x * v - u * y;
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
  return new THREE8.CanvasTexture(c);
}
function pixelsPerMeter(plan) {
  const scene = plan.scene;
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
  const st = STYLES[S.style] ?? STYLES.empire;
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
  const canvasMask = (paint, passes, rad) => {
    const c = document.createElement("canvas");
    c.width = c.height = MS;
    const g2 = c.getContext("2d", { willReadFrequently: true });
    g2.scale(MS / W, MS / H);
    g2.fillStyle = g2.strokeStyle = "#fff";
    g2.lineCap = g2.lineJoin = "round";
    paint(g2);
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
    const u = Math.max(0, Math.min(MS - 1.001, x / W * MS)), v = Math.max(0, Math.min(MS - 1.001, z / H * MS));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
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
  const n1 = noise2(hashOf(seedName) + 3);
  const T5 = S.terrain;
  const worldH = (x, z) => {
    if (!T5 || !T5.h?.length) return 0;
    const dxW = (x - center[0]) / T5.mPerWorld;
    const dzW = (z - center[1]) / T5.mPerWorld;
    const u = dxW / T5.stepW + (T5.gridN - 1) / 2;
    const v = dzW / T5.stepW + (T5.gridN - 1) / 2;
    const i = Math.max(0, Math.min(T5.gridN - 2, Math.floor(u)));
    const j = Math.max(0, Math.min(T5.gridN - 2, Math.floor(v)));
    const fu = Math.max(0, Math.min(1, u - i)), fv = Math.max(0, Math.min(1, v - j));
    const h00 = T5.h[j * T5.gridN + i], h10 = T5.h[j * T5.gridN + i + 1];
    const h01 = T5.h[(j + 1) * T5.gridN + i], h11 = T5.h[(j + 1) * T5.gridN + i + 1];
    const val = (h00 * (1 - fu) + h10 * fu) * (1 - fv) + (h01 * (1 - fu) + h11 * fu) * fv;
    const hScale = T5.cls >= 4 ? 2.5 : S.hills ? 2 : 1.5;
    return (val - T5.h0) * hScale;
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
  const waterAt = (x, z) => {
    const d = Math.max(0, -x, x - W, -z, z - H);
    if (d <= 0 || !hasWater) return waterIn(x, z);
    const k2 = Math.min(d, margin * 1.2);
    const ox = (n1(x * 35e-4 + 13, z * 35e-4 + 7) - 0.5) * k2 * 1.7 + (n1(x * 0.012 + 3, z * 0.012 + 51) - 0.5) * k2 * 0.5;
    const oz = (n1(x * 35e-4 + 91, z * 35e-4 + 37) - 0.5) * k2 * 1.7 + (n1(x * 0.012 + 77, z * 0.012 + 19) - 0.5) * k2 * 0.5;
    return waterIn(Math.max(0, Math.min(W, x)) + ox, Math.max(0, Math.min(H, z)) + oz);
  };
  const mtnOn = !kranz && !deep;
  const mAmp = mtnOn ? margin * (S.rocky ? 0.42 : S.hills ? 0.24 : 0.1) : 0;
  const SKIRT = mtnOn ? Math.max(EW, EH) * 0.45 : 0;
  const mtnW = (x, z) => smooth2(margin * 0.45, margin * 1.6, Math.max(0, -x, x - W, -z, z - H));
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
  const rawHeight = (x, z) => {
    const f = 1 / Math.max(90, radius * 0.5);
    const hill = n1(x * f, z * f) * 0.65 + n1(x * f * 2.3 + 40, z * f * 2.3) * 0.28 + n1(x * f * 6 + 90, z * f * 6) * 0.07;
    const out = 1 - smooth2(0.02, 0.5, townAt(x, z));
    const edge = Math.min(1.5, Math.max(0, Math.max(-x, x - W, -z, z - H)) / margin);
    const wh = T5 ? worldH(x, z) * (0.28 + 0.72 * out) : 0;
    const mtnFactor = T5 ? T5.cls >= 4 ? 0.95 : smooth2(-25, 15, worldH(x, z)) * 0.75 + 0.25 : 1;
    let baseLand = 1.1 + wh + (n1(x * 0.02, z * 0.02) - 0.5) * 0.6 + Math.max(0, hill - 0.3) * 1.7 * hillAmp * out * (0.45 + edge) + mtn(x, z) * mtnFactor;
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
    const land = kranz ? baseLand : Math.max(0.65, baseLand);
    const w = waterAt(x, z);
    const h = land * (1 - smooth2(0.12, 0.5, w)) - 3 * smooth2(0.3, 0.75, w);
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
      const baseWorld = T5 ? worldH(x, z) * 1.55 : -140;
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
  const fine = channel < EW / baseN * 2;
  const samples = (size) => Math.min(opts.mobile ? 280 : 512, Math.max(baseN, Math.ceil(size * 1.8 / channel) + 40));
  const GN = fine ? samples(W) : baseN;
  const GM = fine ? samples(H) : Math.max(2, Math.round(GN * EH / EW));
  const coordinate = (i, size, n) => !fine ? -margin + i / n * (size + margin * 2) : i < 20 ? margin * (i / 20 - 1) : i > n - 20 ? size + margin * (i - n + 20) / 20 : size * (i - 20) / (n - 40);
  const indexAt = (x, size, n) => !fine ? (x + margin) / (size + 2 * margin) * n : x < 0 ? 20 * (1 + x / margin) : x > size ? n - 20 + 20 * (x - size) / margin : 20 + x / size * (n - 40);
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
    const u = Math.max(0, Math.min(GN - 1e-3, indexAt(x, W, GN))), v = Math.max(0, Math.min(GM - 1e-3, indexAt(z, H, GM)));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, L2 = GN + 1;
    const a = j * L2 + i, b = a + 1, c = a + L2, d = c + 1;
    return fu + fv <= 1 ? hgrid[a] * (1 - fu - fv) + hgrid[b] * fu + hgrid[c] * fv : hgrid[d] * (fu + fv - 1) + hgrid[b] * (1 - fv) + hgrid[c] * (1 - fu);
  };
  const cell = Math.max(0.75, Math.max(W, H) / 1800);
  const gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
  const grid = new Int32Array(gw * gh);
  const fillPoly = (r, v) => {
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
      for (let n = 0; n + 1 < xs.length; n += 2) for (let i = Math.max(0, Math.floor(xs[n] / cell)); i <= Math.min(gw - 1, Math.floor(xs[n + 1] / cell)); i++) grid[j * gw + i] = v;
    }
  };
  const fillLine = (r, w, v) => {
    for (let s = 1; s < r.length; s++) {
      const [ax, ay] = r[s - 1], [bx, by] = r[s];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / (cell / 2)), rr = Math.ceil(w / 2 / cell);
      for (let t = 0; t <= n; t++) {
        const cx = Math.floor((ax + (bx - ax) * t / n) / cell), cy = Math.floor((ay + (by - ay) * t / n) / cell);
        for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
          const gx = cx + dx, gy = cy + dy;
          if (gx >= 0 && gy >= 0 && gx < gw && gy < gh && dx * dx + dy * dy <= rr * rr) grid[gy * gw + gx] = v;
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
    const v = grid[j * gw + i];
    if (v !== -4) return v;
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
        const u = w[0] * ax + w[1] * az, v = -w[0] * az + w[1] * ax;
        a0 = Math.min(a0, u);
        a1 = Math.max(a1, u);
        c0 = Math.min(c0, v);
        c1 = Math.max(c1, v);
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
      const u = a / 3 * (m.L / 2), v = b / 3 * (m.W / 2), x = m.x + u * c - v * n, z = m.z + u * n + v * c;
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
      return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([u, v]) => [m.x + u * m.L / 2 * co - v * m.W / 2 * n, m.z + u * m.L / 2 * n + v * m.W / 2 * co]);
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
      const u = a * m.L / 2, v = d * m.W / 2;
      return [m.x + u * c - v * n, m.z + u * n + v * c];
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
  const groundFill = S.rocky ? mixHex(st.grass, "#8d8a78", 0.45) : st.grass;
  g.fillStyle = groundFill;
  g.fillRect(0, 0, tc.width, tc.height);
  const RT = rng(hashOf(seedName) + 5);
  for (let i = 0; i < 2600; i++) {
    const x = RT() * tc.width, y = RT() * tc.height, r = (6 + RT() * 60) * (tc.width / 2048);
    g.fillStyle = RT() < 0.5 ? st.grass2 : mixHex(groundFill, "#39482a", 0.35);
    g.globalAlpha = 0.09 + RT() * 0.14;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.5 + RT() * 0.5), RT() * 3, 0, 7);
    g.fill();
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
    const T6 = streets, mainMin = Math.max(5, Math.round(N * 0.035));
    for (let q = 0; q < T6.traffic.length; q++) {
      const parent = T6.parent[q];
      if (!T6.traffic[q] || parent < 0 || !T6.traffic[parent]) continue;
      const a = [T6.sp[q * 2], T6.sp[q * 2 + 1]];
      const b = [T6.sp[parent * 2], T6.sp[parent * 2 + 1]];
      const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      if (roadAt(a[0], a[1]) > 0.4 && roadAt(b[0], b[1]) > 0.4 && roadAt(x, z) > 0.4) continue;
      const main = T6.traffic[q] >= mainMin || T6.main[q] && T6.traffic[q] >= 6;
      const width = roads.length === 0 && main ? mainWidth : T6.traffic[q] >= 3 ? laneWidth : 1.15;
      const w = Math.min(width, 2 * T6.clearance[q], 2 * T6.clearance[parent]);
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
  const paving = paintRoads(g, [...planRoads, ...links], squares, S.style, rural && !mons.length || orcCamp, st, mixHex, profile.мощение);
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
  const ink = contact.getContext("2d");
  ink.fillStyle = "#fff";
  ink.fillRect(0, 0, contact.width, contact.height);
  ink.scale(contact.width / W, contact.height / H);
  ink.lineJoin = "round";
  for (const width of [6, 3.2, 1.6]) {
    ink.lineWidth = width;
    ink.strokeStyle = "rgba(0,0,0,.15)";
    blds.forEach((b, i) => {
      if (!removed[i]) {
        trace(ink, b.r);
        ink.stroke();
      }
    });
  }
  const ao = { value: new THREE8.CanvasTexture(contact) };
  const effectsOn = { value: !opts.mobile };
  const groundTex = new THREE8.CanvasTexture(tc);
  groundTex.colorSpace = THREE8.SRGBColorSpace;
  groundTex.anisotropy = 8;
  const scene = new THREE8.Scene();
  const disposable = [groundTex, ao.value];
  const landRock = new THREE8.Color("#8b8878"), landShore = new THREE8.Color(sand), landSnow = new THREE8.Color(1.5, 1.52, 1.6), landWood = new THREE8.Color(0.5, 0.66, 0.46);
  const snowLine = Math.max(95, mAmp * 0.66);
  const mountain = relief && !!S.rocky;
  const cliff = new THREE8.Color(0.58, 0.48, 0.98), snow = new THREE8.Color(3.2, 2.85, 5.3);
  const paintLand = (tmp, x, z, y, sl) => {
    tmp.setRGB(1, 1, 1);
    const mw = mtnOn ? mtnW(x, z) : 0;
    const lo = 12 + mw * mAmp * 0.4;
    if (mw > 0 && forestCover > 0.02) {
      const wood = smooth2(0.42, 0.6, n1(x * 0.011 + 21, z * 0.011 + 8) * 0.7 + n1(x * 0.04, z * 0.04 + 33) * 0.3) * mw * Math.min(1, forestCover * 3) * (1 - smooth2(lo * 0.7, lo * 1.1, y));
      tmp.lerp(landWood, wood * 0.8);
    }
    const rockHeight = harborShore ? y * 0.44 + (n1(x * 9e-3, z * 9e-3) - 0.5) * 16 : y;
    const rk = Math.max(smooth2(lo, lo + 18 + mw * mAmp * 0.3, rockHeight) * 0.85, mw * smooth2(0.55, 1.05, sl) * 0.9);
    if (rk > 0) tmp.lerp(landRock, relief ? rk * 0.32 : rk);
    if (mw > 0 && y > snowLine * 0.7) tmp.lerp(landSnow, smooth2(snowLine * 0.8, snowLine * 1.1, y + (n1(x * 0.03 + 5, z * 0.03) - 0.5) * snowLine * 0.25) * (1 - smooth2(1.1, 2.2, sl) * 0.7) * 0.92);
    if (mountain && y > 1) {
      const grain2 = n1(x * 0.046, z * 0.046);
      const exposure2 = Math.max(smooth2(0.28, 0.8, sl), smooth2(62, 108, y));
      tmp.lerp(cliff, exposure2).multiplyScalar(1 + (grain2 - 0.5) * 0.58 * exposure2);
      const cap2 = smooth2(99, 132, y + 29 * (grain2 - 0.5)) * (1 - 0.9 * smooth2(0.67, 1.65, sl));
      tmp.lerp(snow, cap2);
    }
    if (y < 0.55 && hasWater) tmp.lerp(landShore, 0.75 * smooth2(0.55, 0.1, y));
    if (y < -0.3) tmp.multiplyScalar(0.55);
  };
  const groundGeo = new THREE8.BufferGeometry();
  {
    const n = (GN + 1) * (GM + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
    const rock = C("#8b8878"), white = new THREE8.Color(1, 1, 1), tmp = new THREE8.Color();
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
              const meadow = smooth2(-95, -175, y) * (1 - Math.min(1, sl / (EW / GN) * 0.65));
              tmp.setRGB(0.42, 0.68, 0.36).lerp(darkRock, 1 - meadow);
              const snow2 = smooth2(8, 72, y + (n1(x * 0.03 + 5, z * 0.03) - 0.5) * 40) * (1 - Math.min(1, sl / (EW / GN) * 0.28));
              tmp.lerp(new THREE8.Color(1.52, 1.55, 1.64), snow2 * 0.94);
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
            const meadow = smooth2(-DROP * 0.62, -DROP * 0.92, y) * (1 - Math.min(1, sl / (EW / GN) * 0.8));
            tmp.setRGB(0.74, 1.06, 0.62).lerp(rock, 1 - meadow);
            const snow2 = smooth2(-DROP * 0.55, DROP * 0.02, y + (n1(x * 0.03 + 5, z * 0.03) - 0.5) * DROP * 0.3) * (1 - Math.min(1, sl / (EW / GN) * 0.35));
            tmp.lerp(new THREE8.Color(1.5, 1.52, 1.6), snow2 * 0.9);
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
    groundGeo.setAttribute("position", new THREE8.BufferAttribute(pos, 3));
    groundGeo.setAttribute("uv", new THREE8.BufferAttribute(uv, 2));
    groundGeo.setAttribute("color", new THREE8.BufferAttribute(col, 3));
    groundGeo.setIndex(new THREE8.BufferAttribute(idx, 1));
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
      const v = 70 + Math.floor(RG() * 120);
      q.fillStyle = `rgba(${v},${v},${v},${0.28 + RG() * 0.45})`;
      const x = RG() * 512, y = RG() * 512, w = 1.2 + RG() * 6.5;
      for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) {
        q.beginPath();
        q.ellipse(x + ox, y + oy, w, w * (0.4 + RG() * 0.6), RG() * 3, 0, 7);
        q.fill();
      }
    }
    const t = new THREE8.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE8.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  })();
  const groundMat = new THREE8.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 0.92, metalness: 0.02, bumpMap: grain, bumpScale: 0.65 });
  disposable.push(grain);
  const hazeUni = { value: new THREE8.Vector2(mtnOn ? Math.max(14, mAmp * 0.15) : 1e6, mtnOn ? Math.max(40, mAmp * 0.7) : 2e6) };
  const landShader = (sh) => {
    sh.uniforms.uGrain = { value: grain };
    sh.uniforms.uHz = hazeUni;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGr; varying float vGy; varying vec3 vWn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGr = position.xz; vGy = position.y; vWn = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vGr; varying float vGy; varying vec3 vWn; uniform sampler2D uGrain; uniform vec2 uHz;").replace("#include <map_fragment>", "#include <map_fragment>\nfloat steep = smoothstep(0.16, 0.52, 1.0 - abs(vWn.y));\nfloat g1 = texture2D(uGrain, vGr * 0.08).r;\nfloat g2 = texture2D(uGrain, vGr * 0.28 + 0.37).r;\nfloat crag = abs(sin(vGr.x * 0.09 + vGy * 0.12) * cos(vGr.y * 0.08 - vGy * 0.09));\nfloat rockStrata = texture2D(uGrain, vec2((vGr.x + vGr.y) * 0.04, vGy * 0.18)).r * (0.65 + 0.45 * crag);\ndiffuseColor.rgb *= mix(0.62 + 0.34 * g1 + 0.28 * g2, 0.44 + 0.78 * rockStrata, steep);").replace("#include <fog_fragment>", "#ifdef USE_FOG\nfloat fogK = smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - 0.6 * smoothstep(uHz.x, uHz.y, vGy));\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogK);\n#endif");
  };
  groundMat.onBeforeCompile = paving(THREE8, disposable, (sh) => {
    landShader(sh);
    sh.uniforms.uContact = ao;
    sh.uniforms.uSize = { value: new THREE8.Vector2(W, H) };
    sh.uniforms.uEffects = effectsOn;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uContact; uniform vec2 uSize; uniform bool uEffects;").replace("#include <color_fragment>", `#include <color_fragment>
        vec2 planUV = vGr / uSize;
        if (uEffects && all(greaterThan(planUV,vec2(0.))) && all(lessThan(planUV,vec2(1.))))
          diffuseColor.rgb *= texture2D(uContact, vec2(planUV.x, 1.-planUV.y)).r;`);
  });
  const ground = new THREE8.Mesh(groundGeo, groundMat);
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
    const tmp = new THREE8.Color();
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
    const geo = new THREE8.BufferGeometry();
    geo.setAttribute("position", new THREE8.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE8.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE8.MeshLambertMaterial({ color: groundFill, vertexColors: true });
    mat.onBeforeCompile = landShader;
    scene.add(new THREE8.Mesh(geo, mat));
    disposable.push(geo, mat);
  }
  disposable.push(groundGeo, groundMat);
  const solidMat = new THREE8.MeshStandardMaterial({ vertexColors: true, side: THREE8.DoubleSide, roughness: 0.9 });
  const roofMat = new THREE8.MeshStandardMaterial({ name: "city-roof", vertexColors: true, side: THREE8.DoubleSide, roughness: 0.74 });
  const glowMat = new THREE8.MeshBasicMaterial({ color: "#39464f", toneMapped: false, side: THREE8.DoubleSide, fog: true });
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
  const citadelOut = { beats: [], flags: [] };
  const monOut = { smoke: [], beacon: [] };
  const extraSmoke = [];
  const signs = [], laundry = [], barrels = [], lamps = [];
  const glows = [];
  const sunGlints = [];
  const extraClimbs = [];
  const chimneys = [];
  const tavern = (q) => {
    const c = Math.cos(q.rot), n = Math.sin(q.rot), b = q.ch.solid;
    if (S.style !== "dusk" && S.style !== "adobe") {
      b.box(q.x + c * 2, q.y, q.z + n * 2, 0.14, 3.1, 0.14, st.timber);
      b.box(q.x + c * 2, q.y + 3, q.z + n * 2, 1, 0.08, 0.08, st.timber, q.rot);
      b.box(q.x + c * 2.3, q.y + 2.2, q.z + n * 2.3, 0.75, 0.75, 0.06, S.style === "gloom" ? "#3a2c3a" : "#a8862e", q.rot);
    }
    for (const sd of [-1.1, 0.5]) {
      const tx = q.x + c * sd, tz = q.z + n * sd;
      b.box(tx, q.y, tz, 1.2, 0.8, 0.7, "#7a5a38", q.rot);
      b.box(tx - n * 0.65, q.y, tz + c * 0.65, 1.2, 0.42, 0.26, "#6a4a2c", q.rot);
      b.box(tx + n * 0.65, q.y, tz - c * 0.65, 1.2, 0.42, 0.26, "#6a4a2c", q.rot);
      b.cyl(tx, q.y + 0.8, tz, 0.09, 0.16, 6, "#d9c48e");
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
  const mod = townMod;
  for (const m of mons) {
    const info = { ...m, name: marks.get(m.i) ?? "", y: heightAt(m.x, m.z) };
    if (m.kind === "whitecitadel") {
      tops[m.i] = buildCitadel(chunkAt(m.x, m.z), m.x, m.z, Math.min(m.L, m.W) / 2, Math.PI / 2, heightAt(m.x, m.z), !!opts.mobile, citadelOut);
      continue;
    }
    const customTop = mod?.buildCustomLandmark?.(customCtx, info) ?? null;
    tops[m.i] = customTop ?? buildLandmark(m, landmarks) ?? buildMonument(m.kind === "market" ? "hall" : m.kind, chunkAt(m.x, m.z), m.x, m.z, m.rot, m.L, m.W, heightAt(m.x, m.z), monStyle, monOut);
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
      const [x, z] = r[i], [u, v] = r[(i + 1) % r.length];
      const n = relief ? Math.ceil(Math.hypot(u - x, v - z) / 1.5) : 1;
      for (let j = 0; j < n; j++) highest = Math.max(highest, heightAt(x + (u - x) * j / n, z + (v - z) * j / n));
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
        const u = w[0] * ax + w[1] * az, v = -w[0] * az + w[1] * ax;
        a0 = Math.min(a0, u);
        a1 = Math.max(a1, u);
        c0 = Math.min(c0, v);
        c1 = Math.max(c1, v);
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
    const fromUV = (u, v) => [u * ux - (v + vc) * uz, u * uz + (v + vc) * ux];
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
    if (kind === "civic") floors = Math.max(floors, 3);
    const walls2 = hs.wallColors ?? st.plaster;
    const plaster0 = look ? look.wall[Math.floor(rv() * look.wall.length)] : mixHex(walls2[Math.floor(rv() * walls2.length)], town.tint, town.tintK);
    const plaster = mixHex(mixHex(plaster0, rx() < 0.5 ? "#e8dcc0" : "#b9a98c", rx() * (look ? 0.1 : 0.22)), "#cfc2a4", look ? 0.04 : 0.12);
    const quoin = rx() < 0.4;
    const pal = look ? look.roof : hs.roofColors ?? S.droof[b.d] ?? S.roof ?? st.roof;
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
      const BARK = ["#6a4a2c", "#e2ded0", "#7a6a50", "#8a8478", "#5a4030", "#6a5a3e"][sp];
      const LEAF = [["#4f7a34", "#5a8a3a", "#3f6a2e"], ["#8aae48", "#9ab852", "#7a9e42"], ["#6a9a3e", "#76a846", "#5a8a38"], ["#5a7a3a", "#8a7a2e", "#6a8a3a"], ["#2f5a3a", "#3a6a42", "#27503a"], ["#8aa050", "#9ab060", "#7a9444"]][sp];
      const lc = () => LEAF[Math.floor(rv() * LEAF.length)];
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
      ch.solid.cyl(cx0, base - 0.5, cz0, R2 * 1.18, 1.3, 12, BARK, R2, false);
      ch.solid.cyl(cx0, base + 0.8, cz0, R2, H2 - 0.8, 12, BARK, R2 * 0.72, true);
      if (detail2 >= 1) {
        for (let k2 = 0; k2 < 5; k2++) {
          const a = a0 + 0.6 + k2 / 5 * Math.PI * 2 + (rx() - 0.5) * 0.4, [rx1, rz1] = polar(a, R2 * 0.8), [rx2, rz2] = polar(a, R2 + 1.5 + rx() * 1.2);
          const px = -Math.sin(a) * 0.45, pz = Math.cos(a) * 0.45;
          ch.solid.tri([rx1, base + 1.5, rz1], [rx2 + px, base - 0.1, rz2 + pz], [rx2 - px, base - 0.1, rz2 - pz], BARK);
          ch.solid.tri([rx1, base + 1.5, rz1], [rx2 - px, base - 0.1, rz2 - pz], [rx2 + px, base - 0.1, rz2 + pz], BARK);
        }
        if (sp === 1) for (let k2 = 0; k2 < 7; k2++) {
          const a = rx() * 6.28, y = base + 0.8 + rx() * (H2 - 1.5), [qx, qz] = polar(a, rT(y) * 0.97);
          ch.solid.box(qx, y, qz, 0.1, 0.12, 0.5, "#2f2c28", a);
        }
      }
      const [dx0, dz0] = polar(a0, R2 * 0.95);
      ch.solid.box(dx0, base, dz0, 0.26, 2.15, 1.25, mixHex(BARK, "#000", 0.4), a0);
      ch.solid.box(dx0, base + 0.05, dz0, 0.34, 2.3, 1.45, mixHex(BARK, "#000", 0.2), a0);
      ch.solid.box(dx0, base, dz0, 0.3, 2.1, 1.2, "#241a10", a0);
      ch.glow.box(dx0, base + 0.6, dz0, 0.34, 0.7, 0.5, "#ffffff", a0);
      for (let s = 0; s < 3; s++) {
        const [sx1, sz1] = polar(a0, R2 + 0.5 + s * 0.7);
        ch.solid.box(sx1, base - 0.15, sz1, 0.9, 0.3 + (2 - s) * 0.14, 1.5 - s * 0.2, mixHex(BARK, "#3a2a18", 0.3), a0);
      }
      if (detail2 >= 1) {
        const nW = Math.min(3, floors + (big ? 1 : 0));
        for (let k2 = 0; k2 < nW; k2++) {
          const y = base + 2.7 + k2 * 2.7;
          if (y > base + H2 - 1.4) break;
          for (const sg of [-1, 1]) {
            const a = a0 + sg * (0.8 + k2 * 0.12), [qx, qz] = polar(a, rT(y) * 0.96);
            ch.solid.box(qx, y, qz, 0.24, 0.95, 0.62, mixHex(BARK, "#000", 0.45), a);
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
        ch.solid.quad([qx - px, yb - 0.2, qz - pz], [qx + px, yb - 0.2, qz + pz], [qx + px, yb - 3.2, qz + pz], [qx - px, yb - 3.2, qz - pz], LEAF[1]);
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
            const [qx, qz] = polar(a, dd), v = gridAt(qx, qz);
            if (v > 0 && v !== idx + 1) {
              if (v - 1 < idx) break;
              const oc = centerOf(blds[v - 1].r), L2 = Math.hypot(oc[0] - cx0, oc[1] - cz0), an = Math.atan2(oc[1] - cz0, oc[0] - cx0);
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
      const near = (e) => Math.hypot((e.a[0] + e.b[0]) / 2 - mx, (e.a[1] + e.b[1]) / 2 - mz);
      if (visible.length) door = visible.reduce((a, e) => near(e) < near(a) ? e : a, visible[0]);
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
        const P = (v, y) => {
          const p = fromUV(u, v);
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
      const drop = base - heightAt(cx + door.n[0] * 1.2, cz + door.n[1] * 1.2);
      if (drop > 0.18) {
        const steps = Math.min(6, Math.ceil(drop / 0.24));
        for (let i = 0; i < steps; i++) {
          const d = 0.3 + i * 0.32, y = base - (i + 1) * drop / steps;
          ch.solid.box(cx + door.n[0] * d, y - 0.3, cz + door.n[1] * d, 1.5, drop / steps + 0.3, 0.36, mixHex(st.stone, "#ffffff", 0.1), rot);
        }
      }
      if (!vik && idx % 4 === 1) {
        const lx = cx + Math.cos(rot) * 0.85 + door.n[0] * 0.2, lz = cz + Math.sin(rot) * 0.85 + door.n[1] * 0.2;
        ch.solid.box(lx, base + 2.42, lz, 0.26, 0.07, 0.26, "#2a2420", rot);
        ch.glow.box(lx, base + 2.1, lz, 0.18, 0.3, 0.18, "#ffffff", rot);
        if (first && glows.length < 540) glows.push(lx, base + 2.25, lz);
      }
      if (detail2 >= 2 && !shop && !dwStyle) {
        const ax = cx + door.n[0] * 0.55, az = cz + door.n[1] * 0.55;
        if (rv() < 0.55) ch.solid.box(ax, base + 2.55, az, 1.7, 0.12, 1.1, mixHex(roofCol, st.timber, 0.3), rot);
        if (gridAt(cx + door.n[0] * 2.1, cz + door.n[1] * 2.1) === 0 && rv() < 0.5) {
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
      let cx = 0, cz = 0, v = 0, cu = 0, ok = false;
      for (let t = 0; t < 6 && !ok; t++) {
        const u = u0 + (u1 - u0) * (0.2 + rv() * 0.6);
        v = (rv() - 0.5) * Math.max(0, hw - cw) * 0.8;
        cu = u;
        [cx, cz] = fromUV(u, v);
        const h = cw * 0.5 + 0.25;
        ok = [[-h, -h], [h, -h], [h, h], [-h, h]].every(([a, b2]) => pointIn(fromUV(u + a, v + b2), r));
      }
      const y = base + eave + Math.max(-0.5, res.roofY(cu, Math.abs(v) + cw * 0.5)) - 0.25;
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
    if (!vik && !kind && !flat && detail2 >= 1 && door && !shop && rx() < 0.18) {
      const dx = (door.a[0] + door.b[0]) / 2, dz = (door.a[1] + door.b[1]) / 2, [nx, nz] = door.n;
      const rot = Math.atan2(door.b[1] - door.a[1], door.b[0] - door.a[0]);
      const pw = Math.min(2.6, door.len * 0.45), pd = 1.4, ph = Math.min(eave * 0.85, 3.2);
      const px = dx + nx * (pd * 0.45), pz = dz + nz * (pd * 0.45);
      if (gridAt(px + nx, pz + nz) === 0 && roadAt(px + nx, pz + nz) < 0.4) {
        ch.solid.box(px, base - 0.3, pz, pw, ph, pd, mixHex(wallCol, st.stone, 0.25), rot);
        ch.roof.box(px, base + ph - 0.1, pz, pw + 0.4, 0.28, pd + 0.4, roofCol, rot);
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
        for (const p of r) ch.solid.box(p[0], base - 0.3, p[1], 0.85, eave * 0.85, 0.85, mixHex(st.stone, "#000", 0.2), rot);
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
        for (const s of [-1, 1]) ch.solid.box(dx + co * s * (wdt / 2 - 0.1) + nx * 1.75, base, dz + si * s * (wdt / 2 - 0.1) + nz * 1.75, 0.08, 2.05, 0.08, st.timber);
        for (let i = 0; i < 3; i++) {
          const p = at(-wdt / 2 + 0.5 + i * 0.9, 1);
          ch.solid.box(p[0], base, p[1], 0.7, 0.45, 0.6, "#8a6a42", rot);
          blockProp(p[0], p[1], 0.45);
          ch.solid.box(p[0], base + 0.45, p[1], 0.6, 0.14, 0.5, ["#c9843a", "#8fa04a", "#c94a3a", "#d8c070", "#7a4a8a"][Math.floor(rv() * 5)], rot);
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
        if (free(bx, bz) && free(bx + co * 3, bz + si * 3) && free(bx - co * 3, bz - si * 3) && free(bx - nx * 2.4, bz - nz * 2.4)) {
          const y = heightAt(bx, bz), fw = 6.4, fd = 4.2;
          const corner = (u, v) => [bx + co * u - nx * v, bz + si * u - nz * v];
          for (let u = -fw / 2; u <= fw / 2; u += 0.7) for (let v = -fd / 2; v <= fd / 2; v += 0.7) {
            const c = corner(u, v);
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
            const v = -fd / 2 + 0.7 + i * 0.95, p = corner(0, v);
            ch.solid.box(p[0], y, p[1], fw - 1, 0.14, 0.55, "#5a4430", rot);
            ch.solid.box(p[0], y + 0.14, p[1], fw - 1.4, 0.16, 0.32, ["#5f8a3a", "#6f9a40", "#8aa04a", "#4f7a34"][Math.floor(rv() * 4)], rot);
          }
          const hp = corner(fw / 2 + 1.4, 0);
          if (free(...hp)) {
            blockProp(hp[0], hp[1], 1.1);
            if (rv() < 0.5) ch.solid.cyl(hp[0], y, hp[1], 1.1, 1.9, 9, "#c9b06a", 0.15);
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
      const mesh = new THREE8.Mesh(geo, m);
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
    const n = Math.max(2, Math.ceil(L2 / 0.7)), riser = (hEnd - y0) / n, rot = Math.atan2(uz, ux);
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
  if (!deep && !kranz && !rural && blds.length >= 170) riverQuays(rivers, center, radius, heightAt, gridAt, solidAt, st.stone, st.pave);
  farms(country.sites, heightAt, solidAt, st.roof[0], st.stone);
  const DECK = 1.5;
  planks.forEach((q) => {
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
      const A = Math.max(0, B.d0 - 1.5), Z = Math.min(L2, B.d1 + 1.5), na = Math.max(1, Math.round((Z - A) / 11)), span = (Z - A) / na, pt = 1.6;
      const bottom = (d) => {
        const g2 = heightAt(a[0] + ux * d, a[1] + uz * d);
        if (d < A || d > Z) return Math.min(g2 - 0.6, deckY(B, d) - 0.4);
        const k2 = Math.min(na - 1, Math.floor((d - A) / span)), s0 = A + k2 * span + (k2 ? pt / 2 : 0), s1 = A + (k2 + 1) * span - (k2 < na - 1 ? pt / 2 : 0);
        if (d < s0 || d > s1) return -2.5;
        const mid = (s0 + s1) / 2, half = (s1 - s0) / 2, crown = Math.min(deckY(B, mid) - 0.7, -0.3 + half), f = (d - mid) / half;
        return -0.3 + (crown + 0.3) * Math.sqrt(Math.max(0, 1 - f * f));
      };
      for (let i = 0; i < n; i++) {
        const dA = i * ds, dB = (i + 1) * ds, ch = chunkAt(a[0] + ux * dA, a[1] + uz * dA);
        const yA = deckY(B, dA), yB = deckY(B, dB), bA = bottom(dA), bB = bottom(dB);
        q2(ch, P(dA, -hw + par, yA), P(dA, hw - par, yA), P(dB, hw - par, yB), P(dB, -hw + par, yB), i % 2 ? pave : mixHex(pave, "#000", 0.06));
        q2(ch, P(dA, -hw, bA), P(dA, hw, bA), P(dB, hw, bB), P(dB, -hw, bB), dark);
        for (const sg of [-1, 1]) {
          wallQ(ch, dA, dB, sg * hw, bA, bB, yB + parH, yA + parH, stone);
          if (dB > A && dA < Z && bA >= -0.31 && bB >= -0.31) {
            const offset = sg * (hw + 0.045);
            const rise = 0.38 + 0.17 * Math.max(0, 1 - Math.abs(((dA + dB) / 2 - A) % span - span / 2));
            q2(
              ch,
              P(dA + 0.02, offset, bA),
              P(dB - 0.02, offset, bB),
              P(dB - 0.02, offset, bB + rise),
              P(dA + 0.02, offset, bA + rise),
              mixHex(stone, "#39281b", i % 2 ? 0.18 : 0.28)
            );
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
        const d = A + k2 * span, [x, , z] = P(d, 0, 0), top = Math.max(0.6, bottom(d - pt / 2 - 0.4) + 0.2);
        const ch = chunkAt(x, z);
        ch.solid.box(x, -2.5, z, pt, top + 2.5, w + 0.3, stone, rot);
        for (const sg of [-1, 1]) ch.solid.box(x + px * sg * (hw + 0.4), -2.5, z + pz * sg * (hw + 0.4), pt * 0.75, top + 1.9, pt * 0.75, dark, rot + Math.PI / 4);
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
        const gw2 = 13, gd = 4.2, gh2 = 9.5, pw = 3.2, gold = "#d8b04a", crim = "#8e1e24";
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
        for (let k2 = 0; k2 < 7; k2++) ch.solid.box(cx - 4.5 + k2 * 1.5, y + gh2 + 1.95, cz + gd / 2 - 0.27, 0.9, 0.9, 0.1, k2 < 6 ? gold : "#5a3a26", si);
        ch.solid.box(cx, y + gh2 - 1.85, cz + gd / 2 + 0.7, 4.4, 0.3, 1.4, st.timber, si);
        ch.solid.box(cx, y + gh2 - 1.55, cz + gd / 2 + 1.35, 4.4, 0.8, 0.1, st.timber, si);
        ch.solid.cyl(cx, y + gh2 + 4.05, cz, 1.35, 0.8, 12, gold, 1.5);
        for (let k2 = 0; k2 < 5; k2++) {
          const a = si + k2 / 5 * 6.283;
          ch.solid.cyl(cx + Math.cos(a) * 1.3, y + gh2 + 4.85, cz + Math.sin(a) * 1.3, 0.24, 0.7, 5, gold, 0);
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
          const pt = (u, v) => [cx + u * ca - v * sa, cz + u * sa + v * ca];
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
    const stalls = Math.min(opts.mobile ? 9 : 14, Math.floor(Math.sqrt(area) / 3.2));
    if (area > 500 && detail >= 1) {
      for (let i = 0; i < 4; i++) {
        const a = si + i * Math.PI * 0.5 + 0.35, bx = cx + Math.cos(a) * 5.8, bz = cz + Math.sin(a) * 5.8;
        if (pointIn([bx, bz], r) && gridAt(bx, bz) === 0) ch.solid.box(bx, y, bz, 2.2, 0.48, 0.65, st.timber, a + Math.PI / 2);
      }
    }
    const start = stalls3d.length;
    for (const [sx, sz, dx, dz] of stallRows(r, areaOf(r))) {
      if (stalls3d.length - start >= stalls) break;
      if (!pointIn([sx, sz], r) || !pointIn([sx - dx * 2.35, sz - dz * 2.35], r)) continue;
      const ground2 = heightAt(sx, sz);
      if (ground2 < 0.2 || stalls3d.some((s) => (s.x - sx) ** 2 + (s.z - sz) ** 2 < 11)) continue;
      const clear = [-1.32, 0, 1.32].every((u) => [-0.65, 0.65, 1.27].every((v) => {
        const x = sx - dz * u + dx * v, z = sz + dx * u + dz * v;
        return gridAt(x, z) === 0 && Math.abs(heightAt(x, z) - ground2) < 0.36;
      }));
      if (!clear || gridAt(sx - dx * 2.35, sz - dz * 2.35) !== 0) continue;
      const facing = Math.atan2(-dx, -dz);
      stalls3d.push({ x: sx, z: sz, a: facing, y: ground2, color: AWN[vendors.length % AWN.length], stock: stock[vendors.length % stock.length] });
      for (let u = -1.3; u <= 1.31; u += 0.26) for (const v of [-0.42, 0, 0.42])
        blockProp(sx - dz * u + dx * v, sz + dx * u + dz * v, 0.2);
      vendors.push({ x: sx + dx * 1.15, z: sz + dz * 1.15, a: facing });
    }
  });
  const treeSpots = [];
  const cap = opts.mobile ? 600 : 2800;
  const forest = Math.min(1, forestCover * 2.6);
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
  const byRoad = (x, z) => country.paths.some((q) => polyDist2([x, z], q.r, false) < 4) || country.sites.some((q) => Math.hypot(x - q.x, z - q.z) < 7);
  const coniferP = S.rocky ? 0.72 : st.conifer;
  if (!deep && !kranz && (forest > 0.04 || ofir || S.style === "desert")) for (let i = 0; i < fields.length && treeSpots.length < cap * 0.18; i += 4) {
    const field = fields[i];
    if (field.length < 3) continue;
    const [x, z] = centerOf(field), a = Math.atan2(field[1][1] - field[0][1], field[1][0] - field[0][0]);
    for (let u = -16; u <= 16; u += 8) for (let v = -8; v <= 8; v += 8) {
      const px = x + u * Math.cos(a) - v * Math.sin(a), pz = z + u * Math.sin(a) + v * Math.cos(a);
      if (!pointIn([px, pz], field) || gridAt(px, pz) !== 0 || byRoad(px, pz) || roadAt(px, pz) > 0.1) continue;
      const y = heightAt(px, pz);
      if (y > 0.4) treeSpots.push({ x: px, z: pz, y, h: 4.5 + n1(px, pz) * 2, t: 0 });
    }
  }
  for (let i = 0; i < cap * 8 && treeSpots.length < cap; i++) {
    const far = R() < 0.7;
    const x = far ? center[0] + (R() - 0.5) * Math.min(EW, radius * 7) : R() * W;
    const z = far ? center[1] + (R() - 0.5) * Math.min(EH, radius * 7) : R() * H;
    if (x < x0 || z < z0 || x > x0 + EW || z > z0 + EH) continue;
    const y = heightAt(x, z);
    if (kranz && kz ? y > 42 || gridAt(x, z) !== 0 || y > -55 && R() > 0.28 : kranz ? Math.hypot(x - center[0], z - center[1]) < RP + 8 || y > -DROP * 0.5 || y < -DROP * 1.1 : y < 0.5 || y > (mountain ? 79 : 34) || gridAt(x, z) !== 0) continue;
    const inPlan = x >= 0 && z >= 0 && x <= W && z <= H;
    if (inPlan && paved(x, z) > 0.25) continue;
    const d = Math.hypot(x - center[0], z - center[1]) / radius;
    const clump = n1(x * 9e-3 + 7, z * 9e-3 + 3);
    if (!kranz && (clump < 0.43 || byRoad(x, z))) continue;
    if (R() > forest * (0.25 + clump * 1.6) * Math.min(1.4, 0.35 + d * 0.5)) continue;
    const fringe = smooth2(0.43, 0.69, clump);
    treeSpots.push({ x, z, y, h: 3 + R() * 5 + 6 * fringe, t: R() < coniferP * (0.55 + 0.55 * fringe) ? 1 : 0 });
    if (!mtnOn || fringe < 0.24 || d < 0.85 || forest < 0.14) continue;
    for (let j = 0; j < 9 && treeSpots.length < cap; j++) {
      const a = j * 2.4 + clump * 7, offset = 6 + 1.65 * j;
      const u = x + Math.sin(a) * offset, v = z + Math.cos(a) * offset;
      if (u < x0 || v < z0 || u > W + margin || v > H + margin || gridAt(u, v) !== 0 || byRoad(u, v)) continue;
      if (u >= 0 && u <= W && v >= 0 && v <= H && paved(u, v) > 0.15) continue;
      const g2 = heightAt(u, v);
      if (g2 > 0.55 && g2 < 34) treeSpots.push({ x: u, z: v, y: g2, h: 6 + R() * 8 - j * 0.36, t: R() < coniferP ? 1 : 0 });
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
      const [x, z] = q.r[i], [u, v] = q.r[i - 1];
      const a = Math.atan2(z - v, x - u);
      const off = (i % 4 === 1 ? 1 : -1) * (q.w / 2 + 5);
      const px = x - Math.sin(a) * off, pz = z + Math.cos(a) * off;
      if (px < 0 || pz < 0 || px > W || pz > H || gridAt(px, pz) !== 0 || paved(px, pz) > 0.12) continue;
      const y = heightAt(px, pz);
      if (y > 0.5) treeSpots.push({ x: px, z: pz, y, h: 6 + 3 * n1(px, pz), t: 0 });
    }
  }
  const instanced = [];
  const addTrees = (t) => {
    const list = treeSpots.filter((q) => q.t === t);
    if (!list.length) return;
    const b = new Bucket();
    if (t === 0 && (ofir || S.style === "desert")) {
      b.cyl(0, 0, 0, 0.043, 0.83, 5, "#856042", 0.026, false);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, dx = Math.cos(a), dz = Math.sin(a);
        const h = i % 2 ? 0.99 : 0.9;
        const base = [0, 0.82, 0], tip = [dx * 0.42, h - 0.21, dz * 0.42];
        const l = [dx * 0.19 - dz * 0.074, h, dz * 0.19 + dx * 0.074];
        const r = [dx * 0.19 + dz * 0.074, h, dz * 0.19 - dx * 0.074];
        b.quad(base, l, tip, r, "#c5c37d");
        b.quad(r, tip, l, base, "#e3db84");
      }
    } else if (t === 0) {
      b.cyl(0, 0, 0, 0.09, 0.45, 5, "#5a4632", 0.06, false);
      const blob = new THREE8.IcosahedronGeometry(0.34, 0);
      const add = (ox, oy, oz, sc) => {
        const p = blob.attributes.position;
        for (let i = 0; i < p.count; i += 3) {
          const V = (j) => [p.getX(j) * sc + ox, p.getY(j) * sc + oy, p.getZ(j) * sc + oz];
          b.tri(V(i), V(i + 1), V(i + 2), "#ffffff");
        }
      };
      add(0, 0.65, 0, 1);
      if (!opts.mobile) add(0.14, 0.5, 0.08, 0.68);
      blob.dispose();
    } else {
      b.cyl(0, 0, 0, 0.07, 0.25, 5, "#4a3a2a", 0.05, false);
      b.cyl(0, 0.18, 0, 0.3, 0.42, 7, "#ffffff", 0, false);
      if (!opts.mobile) b.cyl(0, 0.42, 0, 0.23, 0.36, 7, "#e8e8e8", 0, false);
      b.cyl(0, opts.mobile ? 0.43 : 0.66, 0, opts.mobile ? 0.22 : 0.15, opts.mobile ? 0.57 : 0.34, 7, "#d8d8d8", 0, false);
    }
    const geo = b.geometry();
    const mat = new THREE8.MeshLambertMaterial({ vertexColors: true });
    const m = new THREE8.InstancedMesh(geo, mat, list.length);
    const M = new THREE8.Matrix4(), Q = new THREE8.Quaternion(), UP = new THREE8.Vector3(0, 1, 0), col = new THREE8.Color();
    const greensOf = S.style === "gloom" || S.style === "night" ? ["#30442a", "#3d5232", "#263a24"] : S.style === "dusk" || S.style === "adobe" || S.style === "redclay" ? ["#7a7a42", "#6e7238", "#8a8648"] : S.style === "azure" || S.style === "harbor" || S.style === "copper" ? ["#427e38", "#528e40", "#366c32"] : S.style === "south" || S.style === "ochre" || S.style === "coral" || S.style === "tuscan" || S.style === "desert" ? ["#6a8440", "#7c8f45", "#5d7a3a"] : ["#4f8038", "#5f9040", "#3f7234", "#6f9a44"];
    list.forEach((q, i) => {
      const w = q.h * (t ? 0.8 + R() * 0.3 : 0.85 + R() * 0.45);
      Q.setFromAxisAngle(UP, R() * 6.28);
      M.compose(new THREE8.Vector3(q.x, q.y - 0.1, q.z), Q, new THREE8.Vector3(w, q.h, w));
      m.setMatrixAt(i, M);
      m.setColorAt(i, col.set(t ? mixHex(greensOf[i % greensOf.length], "#1f3a2a", 0.4) : greensOf[i % greensOf.length]));
    });
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    instanced.push(m);
    disposable.push(geo, mat);
  };
  addTrees(0);
  addTrees(1);
  if (S.rocky || S.hills) {
    const b = chunkAt(center[0], center[1]).solid;
    for (let i = 0; i < (S.rocky ? 160 : 50); i++) {
      const x = R() * W, z = R() * H;
      if (gridAt(x, z) !== 0 || paved(x, z) > 0.2) continue;
      const s = 0.6 + R() * 2.2;
      b.cyl(x, heightAt(x, z) - 0.2, z, s, s * 1.1, 5, "#8a8678", s * 0.35, true, R() * 3);
    }
  }
  if (mountain) {
    const random = rng(hashOf(seedName) + 171);
    for (let i = 0; i < (opts.mobile ? 110 : 300); i++) {
      const px = random() * W, pz = random() * H;
      const drop = Math.hypot(heightAt(px + 4, pz) - heightAt(px - 4, pz), heightAt(px, pz + 4) - heightAt(px, pz - 4));
      if (drop < 3 || drop > 13) continue;
      for (let j = 0; j < 6; j++) {
        const x = px + random() * 12 - 6, z = pz + random() * 12 - 6;
        const y = heightAt(x, z), size = 0.32 + random() ** 2 * 1.8;
        if (y < 1 || y > 105 || gridAt(x, z) || paved(x, z) > 0.05) continue;
        solidAt(x, z).cyl(x, y - size, z, size, size * 1.7, 5, j % 2 ? "#847b6d" : "#686560", size * 0.5, true, random() * 3);
      }
    }
  }
  const lamp = (x, z) => {
    if (gridAt(x, z) !== 0) return;
    const y = heightAt(x, z), ch = chunkAt(x, z);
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
    if (detail >= 1 && streets && N >= 40) {
      const T6 = streets, stepCells = Math.max(6, Math.round(LAMP_STEP / T6.cell));
      let count = 0;
      for (let q = 0; q < T6.traffic.length && glows.length < 900; q++) {
        if (!T6.main[q] || !T6.traffic[q] || T6.parent[q] < 0) continue;
        if ((q % T6.gw + (q / T6.gw | 0)) % stepCells !== 0 || count++ % 2) continue;
        const w = T6.parent[q], dx = T6.sp[w * 2] - T6.sp[q * 2], dz = T6.sp[w * 2 + 1] - T6.sp[q * 2 + 1], l = Math.hypot(dx, dz) || 1;
        const sd = q % 2 ? 1 : -1;
        lamp(T6.sp[q * 2] - dz / l * 3 * sd, T6.sp[q * 2 + 1] + dx / l * 3 * sd);
      }
    }
    squares.forEach((r) => r.forEach((p, i) => {
      if (i % 2 === 0) lamp(p[0] + (centerOf(r)[0] - p[0]) * 0.08, p[1] + (centerOf(r)[1] - p[1]) * 0.08);
    }));
  }
  mod?.buildCountryFeatures(customCtx);
  climbs.push(...extraClimbs);
  const dot = softDot();
  const glowGeo = new THREE8.BufferGeometry();
  glowGeo.setAttribute("position", new THREE8.Float32BufferAttribute(glows, 3));
  const glowPts = new THREE8.PointsMaterial({ map: dot, color: "#ffb864", size: 5.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE8.AdditiveBlending, sizeAttenuation: true, fog: false });
  scene.add(new THREE8.Points(glowGeo, glowPts));
  disposable.push(dot, glowGeo, glowPts);
  let glintMat;
  if (sunGlints.length) {
    const geo = new THREE8.BufferGeometry();
    geo.setAttribute("position", new THREE8.Float32BufferAttribute(sunGlints, 3));
    glintMat = new THREE8.PointsMaterial({
      map: dot,
      color: "#ffac62",
      size: 14,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE8.AdditiveBlending,
      toneMapped: false
    });
    scene.add(new THREE8.Points(geo, glintMat));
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
  const atmosphere = { uClouds: { value: cloudsTex }, uTime: { value: 0 }, uCover: { value: 0 }, uCloudTint: { value: new THREE8.Color() } };
  const rain = precipitation(scene, opts.mobile, weatherRandom, disposable);
  let currentWeather = "clear";
  const waterUni = { ...atmosphere, uT: { value: 0 }, uDeep: { value: new THREE8.Color("#235872") }, uSky: { value: new THREE8.Color("#9fc8d8") }, uFog: { value: new THREE8.Color() }, uNear: { value: 1 }, uFar: { value: 2 }, uDay: { value: 1 }, uSunDir: { value: new THREE8.Vector3(0.4, 0.7, 0.4).normalize() } };
  if (hasWater) {
    const shore = new THREE8.DataTexture(Uint8Array.from(hgrid, (y) => Math.round(Math.max(0, Math.min(255, 96 - 32 * y)))), GN + 1, GM + 1, THREE8.RedFormat);
    shore.minFilter = shore.magFilter = THREE8.LinearFilter;
    shore.needsUpdate = true;
    disposable.push(shore);
    const geo = new THREE8.PlaneGeometry(Math.max(EW * 1.5, EW + SKIRT * 2.1), Math.max(EH * 1.5, EH + SKIRT * 2.1));
    geo.rotateX(-Math.PI / 2);
    geo.translate(W / 2, 0, H / 2);
    const mat = new THREE8.ShaderMaterial({
      uniforms: { ...waterUni, uDepth: { value: shore }, uFine: { value: fine }, uDomain: { value: new THREE8.Vector4(x0, z0, EW, EH) } },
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
            uv = (20. + p/size*(sz-41.) + 20.*(p-vW.xz)/uDomain.xy)/(sz-1.);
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
    const m = new THREE8.Mesh(geo, mat);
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
      const bm = new THREE8.Mesh(bg, solidMat);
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
        let near = false;
        for (let k2 = 0; k2 < 8 && !near; k2++) for (const dd of [10, 24, 40, 56]) if (heightAt(x + Math.cos(k2 * 0.785) * dd, z + Math.sin(k2 * 0.785) * dd) > 0.3) {
          near = true;
          break;
        }
        if (!near) continue;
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
        const mesh = new THREE8.Mesh(g2, m2);
        mesh.castShadow = m2 !== glowMat;
        mesh.receiveShadow = m2 !== glowMat;
        scene.add(mesh);
        disposable.push(g2);
      }
    }
  }
  const skyUni = { ...atmosphere, uTop: { value: new THREE8.Color() }, uHor: { value: new THREE8.Color() }, uSun: { value: new THREE8.Vector3(0, 1, 0) }, uSunCol: { value: new THREE8.Color() }, uSunK: { value: 1 } };
  const skyGeo = new THREE8.SphereGeometry(1, 24, 16);
  const skyMat = new THREE8.ShaderMaterial({
    uniforms: skyUni,
    side: THREE8.BackSide,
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
  const sky = new THREE8.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
  disposable.push(skyGeo, skyMat);
  const starPos = [];
  for (let i = 0; i < 700; i++) {
    const a = R() * 6.283, y = 0.05 + R() * 0.95, q = Math.sqrt(1 - y * y);
    starPos.push(Math.cos(a) * q, y, Math.sin(a) * q);
  }
  const starGeo = new THREE8.BufferGeometry();
  starGeo.setAttribute("position", new THREE8.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE8.PointsMaterial({ color: "#dfe8ff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false });
  const stars = new THREE8.Points(starGeo, starMat);
  stars.scale.setScalar(4e3);
  stars.renderOrder = -9;
  stars.frustumCulled = false;
  scene.add(stars);
  disposable.push(starGeo, starMat);
  const clouds = new THREE8.Group();
  if (kranz) scene.add(clouds);
  const market = bazaar(scene, opts.mobile, stalls3d, signs, laundry, barrels);
  const skyLife = skyline(scene, opts.mobile, abandoned ? [] : flagSites, opts.heraldry, center, radius, deep || abandoned);
  const life = createLife({ scene, streets, lamps, hub: hub0, heightAt: (x, z) => bridgeAt(x, z) ?? heightAt(x, z), gridAt, doors, pois, gates: gatePts, beats: [...citadelOut.beats, ...beats], rank, vendors, center, radius, size: [W, H], style: S.style, buildings: N, mobile: opts.mobile, rnd: R, dot, population, state: opts.state, culture: opts.culture, gov: opts.gov, abandoned });
  let marksOn = false;
  const smokeSrc = [...monOut.smoke, ...monOut.smoke, ...extraSmoke, ...extraSmoke, ...chimneys.filter((_, i) => i % (opts.mobile ? 8 : 3) === 0).slice(0, opts.mobile ? 20 : 70)];
  const PUFFS = 3;
  const smokePos = new Float32Array(smokeSrc.length * PUFFS * 3);
  const smokeGeo = new THREE8.BufferGeometry();
  smokeGeo.setAttribute("position", new THREE8.BufferAttribute(smokePos, 3));
  const smokeMat = new THREE8.PointsMaterial({ map: dot, color: "#cfcfcf", size: 3.6, transparent: true, opacity: 0.34, depthWrite: false });
  const smokePts = new THREE8.Points(smokeGeo, smokeMat);
  smokePts.frustumCulled = false;
  scene.add(smokePts);
  disposable.push(smokeGeo, smokeMat);
  const labels = new THREE8.Group();
  labels.visible = false;
  const labelCache = /* @__PURE__ */ new Map();
  const setPlaces = (list) => {
    const merged = hasPlanMarks ? [
      ...list.filter((q) => !q.id.startsWith("city-") || (plan.landmarks ?? []).some((l) => l.b === q.building && l.name === q.name)),
      ...(plan.landmarks ?? []).filter((l) => !list.some((q) => q.id.startsWith("city-") && q.building === l.b && q.name === l.name)).map((l, idx) => {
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
      const tex = new THREE8.CanvasTexture(c);
      tex.colorSpace = THREE8.SRGBColorSpace;
      const mat = new THREE8.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false, fog: false });
      const sp = new THREE8.Sprite(mat);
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
    for (const [id, v] of labelCache) if (!seen.has(id)) {
      labels.remove(v.sp);
      v.tex.dispose();
      v.mat.dispose();
      labelCache.delete(id);
    }
  };
  setPlaces(opts.places);
  scene.add(labels);
  let labelCheck = 0;
  const tmpLbl = new THREE8.Vector3();
  const declutter = (cam) => {
    const pc = cam;
    const tf = pc.isPerspectiveCamera ? Math.tan(pc.fov * Math.PI / 360) : 1, asp = pc.isPerspectiveCamera ? pc.aspect : 1;
    const list = [...labelCache.values()].map((v) => ({ sp: v.sp, d: v.sp.position.distanceToSquared(cam.position) })).sort((m, n) => m.d - n.d);
    const shown = [];
    for (const { sp } of list) {
      tmpLbl.copy(sp.position).project(cam);
      if (tmpLbl.z > 1) {
        sp.visible = false;
        continue;
      }
      const hw = 0.5 * sp.scale.x / tf / asp + 0.01, hh = 0.5 * sp.scale.y / tf + 8e-3;
      const box = [tmpLbl.x - hw, tmpLbl.y - hh, tmpLbl.x + hw, tmpLbl.y + hh];
      sp.visible = !shown.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1]);
      if (sp.visible) shown.push(box);
    }
  };
  let nightNow = 0;
  const shellMat = (color, op) => new THREE8.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE8.DoubleSide, depthWrite: false, toneMapped: false, fog: false });
  const hoverMat = shellMat("#fff3c4", 0.32), selMat = shellMat("#ffd76a", 0.5);
  const shell = (mat) => {
    const m = new THREE8.Mesh(new THREE8.BufferGeometry(), mat);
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
        const u = a * m.L / 2 + a * 0.6, v = d * m.W / 2 + d * 0.6;
        return [m.x + u * c - v * n, m.z + u * n + v * c];
      });
    } else r = grow(r, 0.25);
    const ce = centerOf(r), y0 = heightAt(ce[0], ce[1]) - 0.2, y1 = Math.max(tops[i], y0 + 3) + 0.4;
    const pos = [];
    r.forEach((a, e) => {
      const b = r[(e + 1) % r.length];
      pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
    });
    mesh.geometry.setAttribute("position", new THREE8.Float32BufferAttribute(pos, 3));
    mesh.visible = true;
  };
  let lastHover = null, lastSel = null;
  const hemi = new THREE8.HemisphereLight("#ffffff", "#7a8a5a", 1);
  scene.add(hemi);
  const sun = new THREE8.DirectionalLight("#ffffff", 3);
  sun.castShadow = !(opts.mobile && N > 500);
  sun.shadow.mapSize.setScalar(opts.mobile ? 1024 : 2048);
  sun.shadow.bias = -6e-4;
  sun.shadow.normalBias = 0.25;
  scene.add(sun, sun.target);
  const lampLights = [];
  for (let i = 0; i < (opts.mobile ? 0 : 6); i++) {
    const l = new THREE8.PointLight(hs.front === "gallery" ? "#ff8e4c" : hs.front === "leaf" ? "#c1f2c0" : "#ffb866", 0, 30, 2);
    scene.add(l);
    lampLights.push(l);
  }
  let lampCheck = 0;
  scene.fog = new THREE8.Fog("#ffffff", 300, 1500);
  const fog = scene.fog;
  [fog.near, fog.far] = hazeRange(radius);
  waterUni.uNear.value = fog.near;
  waterUni.uFar.value = fog.far;
  if (deep) {
    const RX = radius * 1.12 + 40, RY = Math.max(60, Math.min(150, radius * 0.55 + 34));
    const y0 = heightAt(center[0], center[1]) - 4;
    const cr = rng(hashOf(seedName) + 991);
    const geo = new THREE8.SphereGeometry(1, 72, 30, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const pos = geo.attributes.position;
    const cols = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const k2 = 1 + Math.sin(x * 9 + z * 5) * 0.035 + Math.sin(z * 13 - y * 7) * 0.03 + Math.sin(x * 23 + y * 17) * 0.015;
      pos.setXYZ(i, center[0] + x * RX * k2, y0 + y * RY * k2, center[1] + z * RX * k2);
      const c = C(mixHex(grotta ? "#554e61" : "#55493e", grotta ? "#302b3b" : "#2c2520", (Math.sin(x * 31 + z * 27) + 1) / 2));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE8.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const caveMat = new THREE8.MeshLambertMaterial({ vertexColors: true, side: THREE8.BackSide });
    const cave = new THREE8.Mesh(geo, caveMat);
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
    const crysMat = new THREE8.MeshBasicMaterial({ color: "#6fcfe8", toneMapped: false, fog: true });
    for (const [b, m, sh] of [[rock, solidMat, true], [crys, crysMat, false], [lant, glowMat, false]]) {
      const g2 = b.geometry();
      if (!g2) continue;
      const mesh = new THREE8.Mesh(g2, m);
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
          const steps = Math.max(5, Math.floor(L2 / 2.2));
          for (let q = 0; q < steps; q++) {
            const t = (q + 0.5) / steps, sx = a[0] + (b[0] - a[0]) * t, sz = a[1] + (b[1] - a[1]) * t;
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
      const cableMat = new THREE8.MeshBasicMaterial({ color: "#2a2622", fog: true, side: THREE8.DoubleSide });
      const gondGeo = new THREE8.BoxGeometry(4.2, 3.6, 5.4);
      const gondMat = new THREE8.MeshLambertMaterial({ color: "#6a4a30" });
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
          const A = new THREE8.Vector3(tx + ox, ty + 7.5, tz + oz), B = new THREE8.Vector3(bx + ox, by + 7.5, bz + oz);
          const sag = A.distanceTo(B) * 0.055;
          const STEPS = 32;
          const P = (t) => new THREE8.Vector3().lerpVectors(A, B, t).add(new THREE8.Vector3(0, -sag * 4 * t * (1 - t), 0));
          for (let k2 = 0; k2 < STEPS; k2++) {
            const p = P(k2 / STEPS), q = P((k2 + 1) / STEPS);
            cableB.quad([p.x, p.y, p.z], [q.x, q.y, q.z], [q.x, q.y + 0.6, q.z], [p.x, p.y + 0.6, p.z], "#2a2622");
          }
          for (let k2 = 0; k2 < 4; k2++) {
            const m = new THREE8.Mesh(gondGeo, gondMat);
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
        const mesh = new THREE8.Mesh(g2, m);
        mesh.castShadow = sh;
        mesh.receiveShadow = sh;
        scene.add(mesh);
        disposable.push(g2);
      }
      const lowMat = new THREE8.SpriteMaterial({ map: dot, color: "#ffffff", transparent: true, opacity: 0.65, depthWrite: false, fog: false });
      disposable.push(lowMat);
      for (let i = 0; i < (opts.mobile ? 20 : 45); i++) {
        const a = kr() * Math.PI * 2, d = 580 + kr() * 520;
        const sp = new THREE8.Sprite(lowMat);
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
      const cableMat = new THREE8.MeshBasicMaterial({ color: "#2a2622", fog: true, side: THREE8.DoubleSide });
      const gondGeo = new THREE8.BoxGeometry(4.2, 3.6, 5.4);
      const gondMat = new THREE8.MeshLambertMaterial({ color: "#6a4a30" });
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
          const A = new THREE8.Vector3(tx + ox, ty + 7, tz + oz), B = new THREE8.Vector3(bx + ox, by + 7, bz + oz);
          const sag = A.distanceTo(B) * 0.06;
          const STEPS = 28;
          const P = (t) => new THREE8.Vector3().lerpVectors(A, B, t).add(new THREE8.Vector3(0, -sag * 4 * t * (1 - t), 0));
          for (let k2 = 0; k2 < STEPS; k2++) {
            const p = P(k2 / STEPS), q = P((k2 + 1) / STEPS);
            cableB.quad([p.x, p.y, p.z], [q.x, q.y, q.z], [q.x, q.y + 0.6, q.z], [p.x, p.y + 0.6, p.z], "#2a2622");
          }
          for (let k2 = 0; k2 < 4; k2++) {
            const m = new THREE8.Mesh(gondGeo, gondMat);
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
        const mesh = new THREE8.Mesh(g2, m);
        mesh.castShadow = sh;
        mesh.receiveShadow = sh;
        scene.add(mesh);
        disposable.push(g2);
      }
      const lowMat = new THREE8.SpriteMaterial({ map: dot, color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false, fog: false });
      disposable.push(lowMat);
      for (let i = 0; i < (opts.mobile ? 30 : 70); i++) {
        const a = kr() * Math.PI * 2, d = RP + 40 + kr() * DROP * 1.6;
        const sp = new THREE8.Sprite(lowMat);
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
    const overcast = new THREE8.Color("#a5b5c5").multiplyScalar(1 - nightK * 0.9);
    skyUni.uTop.value.lerp(overcast, grey * 0.65);
    skyUni.uHor.value.lerp(overcast, grey * 0.92);
    skyUni.uSunK.value *= 1 - grey;
    atmosphere.uCloudTint.value.copy(skyUni.uHor.value).lerp(new THREE8.Color("#fffbef"), (1 - nightK) * (1 - grey) * 0.68).multiplyScalar(1 - grey * 0.36);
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
    const glow = hs.front === "leaf" ? new THREE8.Color(0.56, 1, 0.74) : hs.front === "gallery" ? new THREE8.Color(1, 0.43, 0.14) : new THREE8.Color(1, 0.72, 0.36);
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
      glowMat.color.set(new THREE8.Color(1, 0.72, 0.36).multiplyScalar(1.5));
      glowPts.opacity = 0.8;
      facade.uNight.value = 1;
      starMat.opacity = 0;
      nightNow = 1;
      for (const l of lampLights) l.intensity = 45;
      smokeMat.color.set("#50566a");
    }
  };
  const tmpFocus = new THREE8.Vector3(), tmpDir = new THREE8.Vector3();
  const tick = (dt, t, cam) => {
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
      const near = [];
      for (let i = 0; i < glows.length; i += 3) {
        const d = (glows[i] - fx) ** 2 + (glows[i + 2] - fz) ** 2;
        if (near.length < lampLights.length) near.push([d, i]);
        else {
          let w = 0;
          for (let k2 = 1; k2 < near.length; k2++) if (near[k2][0] > near[w][0]) w = k2;
          if (d < near[w][0]) near[w] = [d, i];
        }
      }
      lampLights.forEach((l, k2) => {
        const n = near[k2];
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
    updateGates(cam.position.x, cam.position.z, camH, nightNow, dt);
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
      const v = gridAt(x, z);
      if (v > 0 && v <= N && y <= tops[v - 1]) return v - 1;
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
      const v = gridAt(x, z);
      return (v === 0 || v === -3) && !gateShut(x, z);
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
      const v = gridAt(x, z);
      if (v !== 0 && v !== -3 || gateShut(x, z)) return null;
      return Math.max(heightAt(x, z), v === -3 ? bridgeAt(x, z) ?? DECK : -99);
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
        return gridAt(x, z) === 0 && heightAt(x, z) > 0.2;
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
        const v = gridAt(x, z);
        if (y < heightAt(x, z) - 0.2 || v > 0 && v <= N && y <= tops[v - 1]) {
          tMax = q + 3;
          break;
        }
      }
      return life.pick(o, d, tMax);
    },
    toggleGate,
    speak: life.speak,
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
  __default as LOOKS,
  RACES,
  STYLES,
  buildCity,
  pixelsPerMeter,
  weatherNames
};
