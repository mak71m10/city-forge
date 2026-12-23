// Планировка улиц и участков: города и сёла. Файл собран автоматически, править его руками не нужно.

var MON_SIZE = {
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
  darktower: [18, 18],
  market: [24, 13],
  longhouse: [26, 13]
};
var KINDS = /* @__PURE__ */ new Map();
var kindOf = (name) => KINDS.get(name) ?? null;
var wave = (seed) => {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => (h = Math.imul(h ^ h >>> 15, 2246822507) + 2654435769 >>> 0, h / 4294967296);
};
var polygon = (n, soft) => (t) => {
  const s = Math.PI / n, a = (t % (2 * s) + 2 * s) % (2 * s) - s;
  return Math.min(1 / soft, Math.cos(s) / Math.cos(a) * 1.25);
};
var dent = (t, at, wide, deep) => {
  const d = Math.abs((t - at + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  return 1 - deep * Math.exp(-((d / wide) ** 2));
};
function shapeOf(G) {
  const r = wave("form" + (G.formSeed ?? G.seed ?? "")), turn = r() * Math.PI * 2;
  const make = {
    round: () => () => 1,
    square: () => (t) => 1.02 / (Math.abs(Math.cos(t)) ** 7 + Math.abs(Math.sin(t)) ** 7) ** (1 / 7) * 0.92,
    triangle: () => {
      const f2 = polygon(3, 0.74);
      return (t) => f2(t - Math.PI / 3) * 1.08;
    },
    hexagon: () => {
      const f2 = polygon(6, 0.8);
      return (t) => f2(t) * 0.86;
    },
    star: () => (t) => 1 + 0.2 * Math.cos(5 * (t - turn)),
    bean: () => (t) => dent(t, Math.PI * (1.35 + r.k), 0.62, 0.36) * 1.09,
    drop: () => (t) => 0.86 + 0.34 * Math.max(0, Math.cos((t - turn) / 2)) ** 5,
    cross: () => (t) => 0.84 + 0.26 * Math.cos(2 * t) ** 6,
    blob: () => {
      const w = [2, 3, 4, 5, 7].map((n) => [n, (r() - 0.5) * 0.62 / Math.sqrt(n), r() * 6.283]);
      return (t) => w.reduce((s, [n, a, p]) => s + a * Math.sin(n * t + p), 1);
    }
  };
  r.k = (r() - 0.5) * 0.3;
  const f = (make[G.form] ?? make.round)();
  return (t) => Math.max(0.6, Math.min(1.5, f(t)));
}
var hashStr = (s) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};
var rnd = (seed) => () => (seed = Math.imul(seed ^ seed >>> 15, 2246822507) + 2654435769 >>> 0, seed / 4294967296);
var TAU = Math.PI * 2;
var polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
var lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
var add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
var dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
var unit = (a, b) => {
  const l = dist(a, b) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
var norm = (a) => (a % TAU + TAU) % TAU;
var adiff = (a, b) => Math.abs(norm(a - b + Math.PI) - Math.PI);
var ring = (pts) => [...pts, pts[0]];
var centroid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
var signedArea = (p) => p.reduce((s, [x, y], i) => {
  const [u, v] = p[(i + 1) % p.length];
  return s + x * v - u * y;
}, 0) / 2;
var segDist = ([px, py], [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
var lineDist = (p, r) => {
  let d = Infinity;
  for (let i = 1; i < r.length; i++) d = Math.min(d, segDist(p, r[i - 1], r[i]));
  return d;
};
var pip = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
var sat = (A, B) => {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) {
      const d = p[0] * nx + p[1] * ny;
      a0 = Math.min(a0, d);
      a1 = Math.max(a1, d);
    }
    for (const p of B) {
      const d = p[0] * nx + p[1] * ny;
      b0 = Math.min(b0, d);
      b1 = Math.max(b1, d);
    }
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
};
var rect = (cx, cy, ux, uy, L, W) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * L / 2 * ux - b * W / 2 * uy, cy + a * L / 2 * uy + b * W / 2 * ux]);
var shrink = (q, d) => {
  const c = centroid(q);
  return q.map((p) => {
    const l = dist(p, c) || 1, k = Math.max(0, l - d) / l;
    return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k];
  });
};
var probes = (q) => {
  const out = [...q, centroid(q)];
  for (let i = 0; i < q.length; i++) out.push(lerp(q[i], q[(i + 1) % q.length], 0.5));
  return out;
};
var pathAt = (r) => {
  const cum = [0];
  for (let i = 1; i < r.length; i++) cum.push(cum[i - 1] + dist(r[i], r[i - 1]));
  return {
    len: cum.at(-1),
    cum,
    at(s) {
      let i = 1;
      while (i < r.length - 1 && cum[i] < s) i++;
      const d = unit(r[i - 1], r[i]);
      return { p: add(r[i - 1], d, s - cum[i - 1]), d };
    }
  };
};
var rayR = (poly, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  let best = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ey = q[1] - p[1], den = c * ey - s * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = (p[0] * ey - p[1] * ex) / den, u = (p[0] * s - p[1] * c) / den;
    if (t > 0 && u >= 0 && u <= 1) best = best ? Math.min(best, t) : t;
  }
  return best;
};
var BASE = {
  front: [[5.2, 7.2], [5.8, 8], [6.5, 9]],
  deep: [[10, 13], [9, 11.5], [7.5, 10]],
  gap: [{ once: true, n: [4, 8], g: [2.4, 2.4] }, { n: [2, 5], g: [1.8, 3.2] }, { n: [1, 2], g: [2.4, 8] }],
  block: 37,
  cut: 52,
  main: 7,
  ring: 4.6,
  lane: 3.8,
  plaza: [1, 0.72],
  sheds: 1
};
var profile = (p) => ({ ...BASE, ...p });
var PROFILES = {
  central: BASE,
  south: profile({
    front: [[4.8, 6.6], [5.2, 7.4], [6, 8.4]],
    deep: [[9.5, 12], [8.5, 11], [7.5, 9.5]],
    gap: [BASE.gap[0], { n: [4, 8], g: [1.2, 2.4] }, { n: [2, 4], g: [2, 5] }],
    block: 34,
    cut: 46,
    main: 6.5,
    ring: 4,
    lane: 3.2
  }),
  courtyard: profile({
    front: [[6.5, 9], [7, 9.5], [7.5, 10]],
    deep: [[8, 10.5], [8, 10], [7, 9]],
    gap: [BASE.gap[0], { once: true, n: [3, 6], g: [2.2, 2.2] }, { n: [3, 6], g: [2, 3.5] }],
    block: 33,
    cut: 44,
    main: 6.5,
    ring: 4,
    lane: 3,
    plaza: [1.25, 0.5],
    sheds: 1.9
  }),
  north: profile({
    front: [[6, 8.5], [6.5, 9], [7, 10]],
    deep: [[9.5, 13], [9, 12], [8, 11]],
    gap: [{ n: [2, 3], g: [1, 2.2] }, { n: [1, 2], g: [1.5, 4] }, { n: [1, 1], g: [3, 7] }],
    block: 40,
    cut: 54
  }),
  estate: profile({
    front: [[7.5, 10.5], [8, 11], [8, 11]],
    deep: [[8, 10], [7.5, 9.5], [7, 9]],
    gap: [{ n: [2, 3], g: [2, 3.5] }, { n: [1, 2], g: [2.5, 5] }, { n: [1, 1], g: [4, 9] }],
    block: 44,
    cut: 58,
    main: 8,
    sheds: 1.6
  }),
  asia: profile({
    front: [[6, 8.5], [6.5, 9], [7, 9.5]],
    deep: [[9, 12], [8.5, 11], [7.5, 10]],
    gap: [BASE.gap[0], { n: [3, 6], g: [1.5, 3] }, { n: [2, 3], g: [2, 5] }],
    main: 9,
    ring: 5,
    lane: 3.6,
    plaza: [1.15, 0.85]
  }),
  steppe: profile({
    front: [[7, 9.5], [7, 10], [7, 10]],
    deep: [[7, 9.5], [7, 9], [6.5, 8.5]],
    gap: [{ n: [1, 3], g: [3, 5] }, { n: [1, 2], g: [3.5, 7] }, { n: [1, 1], g: [4, 10] }],
    block: 46,
    cut: 60,
    main: 10,
    ring: 5.5,
    lane: 4.5,
    plaza: [1.3, 1],
    sheds: 1.4
  }),
  forest: profile({
    front: [[6, 8.5], [6, 9], [6, 9]],
    deep: [[8, 11], [8, 10], [7, 9.5]],
    gap: [{ n: [1, 3], g: [2, 4] }, { n: [1, 2], g: [2.5, 6] }, { n: [1, 1], g: [4, 10] }],
    block: 42,
    cut: 50,
    lane: 3.4,
    sheds: 0.6
  }),
  coast: profile({
    gap: [{ n: [3, 6], g: [1.5, 3] }, { n: [1, 3], g: [1.5, 4] }, { n: [1, 1], g: [3, 8] }],
    block: 38,
    main: 7.5
  })
};
var BY_STYLE = {
  south: "south",
  marble: "south",
  rose: "south",
  olive: "south",
  amber: "south",
  ochre: "south",
  tuscan: "south",
  copper: "south",
  turf: "south",
  hacienda: "south",
  coral: "south",
  desert: "courtyard",
  islands: "courtyard",
  dusk: "courtyard",
  adobe: "courtyard",
  azure: "courtyard",
  norse: "north",
  fjord: "north",
  grey: "north",
  steppe: "north",
  timber: "estate",
  terem: "estate",
  thatch: "estate",
  yew: "estate",
  dragon: "asia",
  paper: "asia",
  redclay: "steppe",
  elf: "forest",
  grove: "forest",
  shore: "coast",
  tent: "coast",
  harbor: "coast"
};
var BY_CULTURE = { elven: "forest", eluin: "forest", nordic: "north", desert: "courtyard", romance: "south", kaltrans: "south", cin: "asia", yut: "steppe" };
var profileFor = (style, culture) => PROFILES[BY_STYLE[style] || (!style || style === "empire") && BY_CULTURE[culture] || "central"];
function build(c, R, quiet) {
  const G = c.grow;
  const rand = rnd(hashStr(c.slug + (G.seed ?? "") + "dense")), between = (a, b) => a + (b - a) * rand();
  const N = G.houses || 260, walls = G.walls !== 0;
  const K = profileFor(c.style, G.culture);
  const OUT = G.outside ?? (walls ? 0.14 : 0.18);
  const el = G.stretch ?? 1.45, Ru = R * Math.sqrt(el), Rv = R / Math.sqrt(el);
  const type = G.type;
  const ww = type === "river" ? G.water ?? 18 : 0;
  const wet = type === "river" || type === "port";
  const D = type === "river" ? Rv * 0.86 + ww / 2 : Rv * 0.9;
  const wph = between(0, 6.3);
  const shoreV = (u) => D + R * 0.05 * Math.sin(u / (R * 0.6) + wph);
  const wetDist = type === "river" ? (p) => Math.abs(p[1] - shoreV(p[0])) - ww / 2 : type === "port" ? (p) => shoreV(p[0]) - p[1] : () => Infinity;
  const log = [];
  let dirs = G.dirs?.map((d) => d * Math.PI / 180);
  if (!dirs) {
    const n = Math.max(2, G.roads ?? 3);
    dirs = [0, Math.PI + between(-0.2, 0.2)];
    if (n >= 3) dirs.push(-Math.PI / 2 + between(-0.3, 0.3));
    if (n >= 4) dirs.push(Math.PI / 2 + between(-0.3, 0.3));
  }
  if (wet) dirs = dirs.filter((a, i) => i === 0 || Math.sin(a) < 0.75);
  const ph = [between(0, 6.3), between(0, 6.3)];
  const bulge = (t) => dirs.reduce((s, a) => s + Math.exp(-((adiff(t, a) / 0.4) ** 2)), 0);
  const form = shapeOf(G);
  const baseR = (t) => form(t) * (1 / Math.hypot(Math.cos(t) / Ru, Math.sin(t) / Rv)) * (1 + 0.06 * Math.sin(3 * t + ph[0]) + 0.04 * Math.sin(5 * t + ph[1]) + 0.07 * bulge(t));
  const contourR = (t) => {
    const rb = baseR(t);
    if (!wet) return rb;
    for (let r = 6; r <= rb; r += 1.5) if (wetDist(polar(r, t)) < 9) return r - 1.5;
    return rb;
  };
  const gates = dirs.map((a, i) => ({ a, main: i === 0, d: 11 / contourR(a) }));
  const angs = [];
  for (const g of gates) angs.push(g.a - g.d, g.a + g.d);
  for (let a = between(0, 0.2); a < TAU; a += between(0.3, 0.45)) if (!gates.some((g) => adiff(a, g.a) < g.d + 0.12)) angs.push(a);
  const wall = angs.map(norm).sort((a, b) => a - b).map((a) => polar(contourR(a), a));
  for (const g of gates) {
    g.p = lerp(polar(contourR(g.a - g.d), g.a - g.d), polar(contourR(g.a + g.d), g.a + g.d), 0.5);
    g.dir = polar(1, g.a);
  }
  const scale = Math.max(0.7, Math.min(1.5, Math.sqrt(N / 280)));
  const pl = G.keep ?? G.plaza ?? 48 * scale * K.plaza[0], pw = G.keep ?? 48 * scale * K.plaza[1];
  const a0 = dirs[0], su = polar(1, a0), sn = [-su[1], su[0]];
  const sq = (x, y) => [su[0] * x + sn[0] * y, su[1] * x + sn[1] * y];
  const j = () => between(0.9, 1.1);
  const plaza = [sq(-pl / 2 * j(), -pw / 2 * j()), sq(pl / 2 * j(), -pw / 2 * j()), sq(pl / 2 * j(), pw / 2 * j()), sq(-pl / 2 * j(), pw / 2 * j())];
  const POM = walls ? 11 : 4;
  const sqR = (a) => rayR(plaza, a);
  const inR = (a) => Math.max(sqR(a) + 16, rayR(wall, a) - POM);
  let mean = 0;
  for (let k = 0; k < 24; k++) mean += (inR(k / 24 * TAU) - sqR(k / 24 * TAU)) / 24;
  const J = Math.max(1, Math.round(mean / (G.block ?? K.block)));
  const wob = between(0, 6.3);
  const baseAt = (t, a) => sqR(a) + (inR(a) - sqR(a)) * t + 3.2 * Math.sin(4 * a + wob) * Math.sin(Math.PI * t);
  const at = (a, t) => polar(baseAt(t, a), a);
  const bendOf = /* @__PURE__ */ new Map();
  const bend = (a02) => {
    if (!bendOf.has(a02)) bendOf.set(a02, between(-0.13, 0.13));
    return bendOf.get(a02);
  };
  const radialA = (a02, t) => a02 + bend(a02) * Math.sin(Math.PI * t);
  const radial = (a02, t0, t1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + (t1 - t0) * i / n;
    return at(radialA(a02, t), t);
  });
  const arc = (A, B, t) => {
    const a = radialA(A, t);
    let b = radialA(B, t);
    while (b <= a) b += TAU;
    const n = Math.max(2, Math.ceil((b - a) * baseAt(t, (a + b) / 2) / 7));
    return Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n, t));
  };
  const mainA = [...dirs].map(norm).sort((a, b) => a - b);
  const W_MAIN = K.main, W_RING = K.ring, W_LANE = K.lane;
  const blocks = [], lanes = [];
  const inSector = (want, a, b) => norm(want - a) < b - a;
  const sectorOf = (want) => mainA.findIndex((a, i) => inSector(want, a, i + 1 < mainA.length ? mainA[i + 1] : mainA[0] + TAU));
  const cathSec = Math.max(0, sectorOf(norm(G.templeAngle ?? a0 + Math.PI)));
  let hallSec = Math.max(0, sectorOf(norm(a0 + Math.PI / 2)));
  if (hallSec === cathSec && mainA.length > 1) hallSec = (cathSec + 1) % mainA.length;
  const bigSec = /* @__PURE__ */ new Set([cathSec, hallSec]);
  for (let k = 0; k < J; k++) {
    const t0 = k / J, t1 = (k + 1) / J, cuts = [];
    for (let i = 0; i < mainA.length; i++) {
      const a = mainA[i], b = i + 1 < mainA.length ? mainA[i + 1] : mainA[0] + TAU;
      cuts.push({ a, main: true, sec: i });
      const mid = (a + b) / 2, L = (b - a) * baseAt((t0 + t1) / 2, mid);
      const n = k === 0 && bigSec.has(i) ? 0 : Math.max(0, Math.round(L / (k === 0 ? K.cut : K.cut + 12)) - 1);
      for (let q = 1; q <= n; q++) {
        const x = a + (b - a) * q / (n + 1) + between(-0.18, 0.18) * ((b - a) / (n + 1));
        cuts.push({ a: x, main: false, sec: i });
      }
    }
    for (let i = 0; i < cuts.length; i++) {
      const A = cuts[i], B = cuts[(i + 1) % cuts.length];
      const edges = [
        { pts: arc(A.a, B.a, t0), hw: k === 0 ? 0 : W_RING / 2, kind: k === 0 ? "square" : "ring" },
        { pts: radial(B.a, t0, t1), hw: (B.main ? W_MAIN : W_LANE) / 2, kind: B.main ? "main" : "lane" },
        { pts: arc(A.a, B.a, t1).reverse(), hw: k === J - 1 && !walls ? 1.9 : W_RING / 2, kind: "ring" },
        { pts: radial(A.a, t1, t0), hw: (A.main ? W_MAIN : W_LANE) / 2, kind: A.main ? "main" : "lane" }
      ];
      const poly = edges.flatMap((e) => e.pts.slice(0, -1));
      blocks.push({ band: k, sec: A.sec, poly, edges, sign: Math.sign(signedArea(poly)) || 1, mid: norm((A.a + (B.a > A.a ? B.a : B.a + TAU)) / 2) });
      if (!A.main) lanes.push({ r: radial(A.a, t0, t1), w: W_LANE });
    }
  }
  const rings = [];
  for (let k = 1; k <= J; k++) {
    const t = k / J, n = Math.ceil(TAU * baseAt(t, 0) / 7);
    rings.push({ r: ring(Array.from({ length: n }, (_, i) => at(i / n * TAU, t))), w: k === J && !walls ? W_LANE : W_RING });
  }
  const mains = gates.map((g) => {
    const a = g.a;
    const inner = radial(norm(a), 0, 1, 12);
    const start = lerp(inner[0], [0, 0], Math.min(1, 7 / (Math.hypot(...inner[0]) || 1)));
    const far = polar(contourR(a) + R * between(0.85, 1.15), a + between(-0.1, 0.1));
    const mid = add(lerp(g.p, far, 0.5), [-g.dir[1], g.dir[0]], between(-9, 9));
    const out = [g.p, mid, far];
    return { r: [start, ...inner, ...out], w: W_MAIN, gate: g, out };
  });
  const houses = [], cell = 14, hmap = /* @__PURE__ */ new Map(), zones = [];
  const cellsOf = (q) => {
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), out = [];
    for (let x = Math.floor(Math.min(...xs) / cell); x <= Math.floor(Math.max(...xs) / cell); x++) for (let y = Math.floor(Math.min(...ys) / cell); y <= Math.floor(Math.max(...ys) / cell); y++) out.push(x * 100003 + y);
    return out;
  };
  const hit = (q) => {
    const s = shrink(q, 0.2);
    for (const k of cellsOf(s)) for (const o of hmap.get(k) || []) if (sat(s, o)) return true;
    return zones.some((z) => sat(s, z));
  };
  const put = (q, extra) => {
    const h = { q, ...extra };
    houses.push(h);
    const s = shrink(q, 0.2);
    for (const k of cellsOf(s)) {
      if (!hmap.has(k)) hmap.set(k, []);
      hmap.get(k).push(s);
    }
    return h;
  };
  const dry = (q) => probes(q).every((p) => wetDist(p) >= 3);
  const inBlock = (b, q) => probes(q).every((p) => pip(p, b.poly) && b.edges.every((e) => lineDist(p, e.pts) >= e.hw + (e.hw ? 0.4 : 0.5))) && dry(q);
  const sites = [];
  const onSquare = blocks.filter((b) => b.band === 0);
  const used = /* @__PURE__ */ new Set();
  const pickBlock = (list, want) => list.filter((b) => !used.has(b)).sort((x, y) => adiff(x.mid, want) - adiff(y.mid, want))[0];
  const siteAt = (b, wide, deep, along = 0.5, min = 0.44) => {
    const P = pathAt(b.edges[0].pts);
    const nIn = (d) => [-d[1] * b.sign, d[0] * b.sign];
    for (let k = 0; 1 - k * 0.07 >= min - 1e-3; k++) {
      for (const [w, dp] of [[wide, deep], [deep, wide]].map(([x, y]) => [x * (1 - k * 0.07), y * (1 - k * 0.07)])) {
        for (const f of [along, 0.5, 0.35, 0.65, 0.22, 0.78, 0.12, 0.88]) {
          for (const set of [0, 2.5, 5]) {
            const m = P.at(P.len * f), n = nIn(m.d), ctr = add(m.p, n, b.edges[0].hw + 1.3 + set + dp / 2);
            const q = rect(ctr[0], ctr[1], m.d[0], m.d[1], w, dp);
            if (inBlock(b, q) && q.every((p) => !pip(p, plaza) && lineDist(p, ring(plaza)) >= 1.1) && !hit(q)) return { q, c: ctr, front: [-n[0], -n[1]], L: w, W: dp, t: m.d };
          }
        }
      }
    }
    return null;
  };
  const keepOut = (s, name) => {
    const kind = name && kindOf(name);
    const [mL, mW] = kind ? MON_SIZE[kind].map((x) => x * townScale2) : [0, 0];
    const along = s.L >= s.W ? s.t : [-s.t[1], s.t[0]];
    return rect(s.c[0], s.c[1], along[0], along[1], Math.max(s.L, s.W, mL) + 6, Math.max(Math.min(s.L, s.W), mW) + 6);
  };
  const outSite = (wide, deep) => {
    for (const m of mains) {
      const P = pathAt(m.out);
      for (let at2 = 26; at2 < P.len - 8; at2 += 9) for (const side of [1, -1]) {
        const { p, d } = P.at(at2), n = [-d[1] * side, d[0] * side], ctr = add(p, n, m.w / 2 + 4 + deep / 2);
        const q = rect(ctr[0], ctr[1], d[0], d[1], wide, deep);
        if (probes(q).every((x) => !pip(x, wall) && lineDist(x, ring(wall)) >= 12 && wetDist(x) >= 4 && mains.every((o) => lineDist(x, o.r) >= o.w / 2 + 2)) && !hit(q)) return { q, c: ctr, front: [-n[0], -n[1]], L: wide, W: deep, t: d };
      }
    }
    return null;
  };
  const reserve = (kind, b, s, extra) => {
    if (b) used.add(b);
    zones.push(keepOut(s, extra.name));
    sites.push({ kind, block: b, ...s, ...extra });
    return sites.at(-1);
  };
  const addSite = (kind, list, want, wide, deep, extra = {}) => {
    const order = list.filter((b) => !used.has(b)).sort((x, y) => adiff(x.mid, want) - adiff(y.mid, want));
    for (const b of order) {
      const s = siteAt(b, wide, deep);
      if (s) return reserve(kind, b, s, extra);
    }
    log.push(`нет места: ${extra.name ?? kind}`);
    return null;
  };
  const lm = (c.landmarks || []).filter(([, , rule]) => rule !== "plaza2" && rule !== "parade").map(([name, , rule]) => ({ name, rule: rule || "center" }));
  const named = (rule) => {
    const i = lm.findIndex((l) => l.rule === rule);
    return i < 0 ? {} : { name: lm.splice(i, 1)[0].name };
  };
  const nf = N * 1.15, townScale2 = nf < 60 ? 0.42 : nf < 150 ? 0.62 : nf < 500 ? 0.84 : 1;
  const sizeOf = (name, wide, deep) => {
    const kind = name && kindOf(name);
    if (!kind) return [wide, deep];
    const [L, W] = MON_SIZE[kind].map((x) => x * townScale2);
    return [Math.max(wide, L), Math.max(deep, W)];
  };
  let cit = null, citLane = null;
  if (c.gen?.citadel) {
    const want = G.citadelAngle ?? a0 + Math.PI * 1.35;
    for (const b of blocks.filter((b2) => b2.band === J - 1).sort((x, y) => adiff(x.mid, want) - adiff(y.mid, want))) {
      const corners = [b.edges[0].pts[0], b.edges[0].pts.at(-1), b.edges[2].pts[0], b.edges[2].pts.at(-1)];
      const o = centroid(corners);
      let q = null;
      for (const inset of [8, 10, 12, 14]) {
        const t2 = corners.map((p) => {
          const l = dist(p, o);
          return lerp(p, o, Math.min(0.45, inset / l));
        });
        if (b.edges.every((e) => e.pts.every((p) => !pip(p, t2) && lineDist(p, ring(t2)) >= e.hw + 1.2))) {
          q = t2;
          break;
        }
      }
      if (!q) continue;
      const sides = q.map((p, i) => dist(p, q[(i + 1) % 4]));
      if (Math.min(...sides) < 17 || !dry(q)) continue;
      const front = lerp(q[0], q[1], 0.5), n = unit(front, o), t = unit(q[0], q[1]);
      const name = named("citadel");
      const [wide, deep] = sizeOf(name.name, 22, 16);
      const ctr = lerp(front, o, 1.1);
      let s = null;
      for (let k = 1; k > 0.3 && !s; k -= 0.08) {
        const r = rect(ctr[0], ctr[1], t[0], t[1], wide * k, deep * k);
        if (probes(r).every((p) => pip(p, q) && lineDist(p, ring(q)) >= 3.5)) s = { q: r, c: ctr, front: [-n[0], -n[1]], L: wide * k, W: deep * k, t };
      }
      if (!s) {
        if (name.name) lm.unshift({ name: name.name, rule: "citadel" });
        continue;
      }
      cit = q;
      b.citadel = true;
      reserve("castle", b, s, name);
      const ringMid = pathAt(b.edges[0].pts).at(pathAt(b.edges[0].pts).len / 2).p;
      citLane = { r: [ringMid, add(front, n, 4)], w: W_LANE };
      break;
    }
  }
  {
    const t = named("temple"), h = named("plaza"), inSec = (s) => onSquare.filter((b) => b.sec === s);
    addSite("cathedral", inSec(cathSec), 0, ...sizeOf(t.name, 19 * scale, 31 * scale), t) || addSite("cathedral", onSquare, 0, 19 * scale, 31 * scale, t);
    addSite("townhall", inSec(hallSec), 0, ...sizeOf(h.name, 21 * scale, 12 * scale), h) || addSite("townhall", onSquare, 0, 21 * scale, 12 * scale, h);
    if (!cit && N >= 120 && (c.gen?.citadel || lm.some((l) => l.rule === "citadel"))) {
      const k = named("citadel");
      addSite("castle", blocks.filter((b) => b.band === J - 1), G.citadelAngle ?? a0 + Math.PI * 1.35, ...sizeOf(k.name, 34 * scale, 24 * scale), k);
    }
  }
  const goal = { gate: gates[0].p, water: [0, Rv], river: [0, Rv], shore: [0, Rv] };
  for (const l of lm) {
    const [wide, deep] = sizeOf(l.name, 16, 11);
    let best = null;
    for (const b of blocks) {
      if (used.has(b)) continue;
      const s = siteAt(b, wide, deep, 0.5, 0.65);
      if (!s) continue;
      const near = Math.min(R, ...sites.filter((o) => o.name).map((o) => dist(o.c, s.c)));
      const pull = goal[l.rule] ? -dist(s.c, goal[l.rule]) * 0.25 : l.rule === "edge" ? Math.hypot(...s.c) * 0.3 : l.rule === "center" ? -Math.hypot(...s.c) * 0.4 : 0;
      const score = near < 45 ? near - 1e3 : near + pull;
      if (!best || score > best.score) best = { b, s, score };
    }
    if (G.spreadSites && best?.score < 0) {
      const o = outSite(wide, deep);
      if (o && sites.every((t) => !t.name || dist(t.c, o.c) >= 43)) best = { b: null, s: o };
    }
    if (best) reserve("landmark", best.b, best.s, { name: l.name });
    else {
      const o = outSite(wide, deep);
      if (o) reserve("landmark", null, o, { name: l.name });
      else if (!addSite("landmark", blocks, a0, wide * 0.6, deep * 0.7, { name: l.name })) log.push(`«${l.name}» без своего дома`);
    }
  }
  const ORDER = { square: 0, main: 1, ring: 2, lane: 3 };
  const zoneOf = (b, e) => b.band === 0 || e.kind === "main" ? 0 : b.band < J - 1 || J < 3 ? 1 : 2;
  const FRONT = K.front, DEEP = K.deep;
  const jobs = blocks.filter((b) => !b.citadel).flatMap((b) => b.edges.map((e) => ({ b, e }))).sort((x, y) => zoneOf(x.b, x.e) - zoneOf(y.b, y.e) || ORDER[x.e.kind] - ORDER[y.e.kind] || x.b.band - y.b.band);
  for (const { b, e } of jobs) {
    const z = zoneOf(b, e);
    const nIn = (d) => [-d[1] * b.sign, d[0] * b.sign];
    const off = e.hw + (e.hw ? 0.45 : 0.7);
    const line = e.pts.map((p, i) => {
      const d = unit(e.pts[Math.max(0, i - 1)], e.pts[Math.min(e.pts.length - 1, i + 1)]);
      return add(p, nIn(d), off);
    });
    const P = pathAt(line);
    const normalAt = (s2) => {
      const d0 = P.at(Math.max(0, s2 - 2)).p, d1 = P.at(Math.min(P.len, s2 + 2)).p;
      return nIn(unit(d0, d1));
    };
    const rule = K.gap[z], nextRow = () => Math.floor(between(rule.n[0], rule.n[1] + 1));
    let s = 0, inRow = 0, nextGap = nextRow();
    while (s < P.len - 4.6) {
      let w = between(...FRONT[z]);
      const left = P.len - s;
      if (left < w + 4.8) w = Math.min(left, FRONT[z][1] + 1);
      const depth = between(...DEEP[z]);
      let placed = null;
      for (const [fw, dp] of [[w, depth], [w, Math.min(8, depth)], [Math.max(4.8, w * 0.8), depth * 0.8], [4.8, 6.5]]) {
        if (s + fw > P.len + 0.05) continue;
        const p0 = P.at(s).p, p1 = P.at(s + fw).p;
        const q = [p0, p1, add(p1, normalAt(s + fw), dp), add(p0, normalAt(s), dp)];
        if (dist(q[2], q[3]) < fw * 0.62) continue;
        if (inBlock(b, q) && !hit(q)) {
          placed = { q, fw };
          break;
        }
      }
      if (!placed) {
        s += 0.5;
        inRow = 0;
        continue;
      }
      put(placed.q, { block: b, zone: z });
      s += placed.fw;
      inRow++;
      if (inRow >= nextGap && !(rule.once && b.passage)) {
        s += between(...rule.g);
        b.passage = true;
        inRow = 0;
        nextGap = nextRow();
      }
    }
  }
  for (const h of [...houses]) {
    if (!h.block.passage || rand() > (h.zone === 0 ? 0.3 : 0.18) * K.sheds) continue;
    const [p0, p1, p2, p3] = h.q, back = lerp(p3, p2, 0.5), n = unit(lerp(p0, p1, 0.5), back), t = unit(p0, p1);
    const dp = between(3.4, 5), fw = Math.min(dist(p0, p1) * 0.75, between(3.6, 5.5)), ctr = add(back, n, between(3, 6) + dp / 2);
    const q = rect(ctr[0], ctr[1], t[0], t[1], fw, dp);
    if (inBlock(h.block, q) && !hit(shrink(q, -1))) put(q, { block: h.block, zone: h.zone, shed: true });
  }
  const inside = houses.length;
  const greens = [];
  const Nout = Math.round(N * OUT);
  const clearRoad = (p) => Math.min(...mains.map((m) => lineDist(p, m.r) - m.w / 2));
  const farOk = (q) => probes(q).every((p) => !pip(p, wall) && lineDist(p, ring(wall)) >= 11 && wetDist(p) >= 4 && clearRoad(p) >= 0.6);
  const spots = [];
  for (const m of mains) {
    const P = pathAt(m.out);
    for (const side of [-1, 1]) {
      let s = between(14, 22);
      while (s < P.len - 6) {
        const k = s / P.len, fw = between(6, 9.5), dp = between(6.5, 9);
        spots.push({ m, P, s, side, fw, dp, key: k + rand() * 0.25 + (m.gate.main ? 0 : 0.15) });
        s += fw + (k < 0.28 ? between(0, 1.4) : k < 0.55 ? between(2, 9) : between(10, 24));
      }
    }
  }
  spots.sort((a, b) => a.key - b.key);
  let outN = 0;
  for (const o of spots) {
    if (outN >= Nout) break;
    const { p, d } = o.P.at(o.s), n = [-d[1] * o.side, d[0] * o.side], back = o.m.w / 2 + (o.key < 0.4 ? 0.9 : between(1.5, 4));
    const ctr = add(p, n, back + o.dp / 2), q = rect(ctr[0], ctr[1], d[0], d[1], o.fw, o.dp);
    if (!farOk(q) || hit(q) || greens.some((g) => sat(q, g))) continue;
    put(q, { out: true });
    outN++;
    const gl = between(9, 18), gc = add(p, n, back + o.dp + 1.5 + gl / 2), garden = rect(gc[0], gc[1], d[0], d[1], o.fw + between(-1, 2), gl);
    if (farOk(garden) && !hit(garden) && !greens.some((g) => sat(garden, g))) greens.push(garden);
    if (o.key > 0.65 && outN < Nout) {
      const bc = add(add(p, n, back + o.dp + 7), d, o.fw / 2 + 4), barn = rect(bc[0], bc[1], d[0], d[1], 8, 5.5);
      if (farOk(barn) && !hit(barn) && !greens.some((g) => sat(barn, g))) {
        put(barn, { out: true, shed: true });
        outN++;
      }
    }
  }
  if (citLane) lanes.push(citLane);
  const roadsAll = [...mains, ...rings, ...lanes], edge = ring(plaza);
  const clash = (h) => {
    const o = centroid(h.q);
    return [o, ...h.q.map((p) => lerp(p, o, 0.08))].some((p) => pip(p, plaza) || lineDist(p, ring(plaza)) < 0.4 || lineDist(p, edge) < 0.36 || roadsAll.some((m) => lineDist(p, m.r) < m.w / 2 + 0.36));
  };
  const live = houses.filter((h) => !clash(h));
  const fields = [];
  for (let i = 0, made = 0; i < 400 && made < (G.fields ?? 22); i++) {
    const a = between(0, TAU), r = baseR(a) * between(1.5, 2.4), p = polar(r, a), t = a + Math.PI / 2 + between(-0.2, 0.2);
    const q = rect(p[0], p[1], Math.cos(t), Math.sin(t), between(40, 80), between(20, 34));
    const clear = probes(q).every((x) => !pip(x, wall) && wetDist(x) >= 4 && clearRoad(x) >= 3) && mains.every((m) => m.r.every((x) => !pip(x, q)));
    if (clear && !live.some((h) => h.out && sat(h.q, q)) && !greens.some((g) => sat(g, q)) && !fields.some((f) => sat(f, q))) {
      fields.push(q);
      made++;
    }
  }
  if (!quiet && outN < Nout) log.push(`за стеной ${outN} из ${Nout}`);
  return { R, J, cit, wall, walls, plaza, gates, mains, rings, lanes, houses: live, sites, greens, fields, inside, outN, Nin: N - Nout, wetDist, shoreV, ww, type, log };
}
function elongation(L) {
  const C = L.houses.map((h) => centroid(h.q)), n = C.length;
  if (n < 10) return 9;
  const mx = C.reduce((s, p) => s + p[0], 0) / n, my = C.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const [x, y] of C) {
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
    sxy += (x - mx) * (y - my);
  }
  const g = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(g), uy = Math.sin(g);
  const sp = (v) => {
    v.sort((p, q) => p - q);
    return v[Math.floor(n * 0.95)] - v[Math.floor(n * 0.05)];
  };
  const ratio = sp(C.map(([x, y]) => (x - mx) * ux + (y - my) * uy)) / Math.max(1, sp(C.map(([x, y]) => -(x - mx) * uy + (y - my) * ux)));
  return Math.max(ratio / 1.4, L.houses.filter((h) => h.out).length / n / 0.25);
}
function fit(c) {
  const G = c.grow, N = G.houses || 260, walls = G.walls !== 0;
  const Nin = Math.round(N * (1 - (G.outside ?? (walls ? 0.14 : 0.18))));
  let R = Math.sqrt(Nin * 150 / Math.PI), best = null;
  for (let k = 0; k < 9; k++) {
    const L = build(c, R, true);
    if (!best || Math.abs(L.inside - L.Nin) < Math.abs(best.inside - best.Nin)) best = L;
    if (Math.abs(L.inside - L.Nin) <= L.Nin * 0.07) break;
    R *= Math.max(0.82, Math.min(1.18, Math.sqrt(L.Nin / Math.max(1, L.inside))));
  }
  return best;
}
function radialBlocks(c) {
  const G0 = c.grow;
  let best = null, pick = c;
  for (const stretch of G0.stretch != null ? [G0.stretch] : [1.45, 1.8, 2.2, 2.7, 3.2]) {
    const cc = { ...c, grow: { ...G0, stretch } };
    const L = fit(cc);
    if (!best || elongation(L) > elongation(best)) {
      best = L;
      pick = cc;
    }
    if (elongation(L) >= 1.12) break;
  }
  c = pick;
  return build(c, best.R, false);
}
var profiles = /* @__PURE__ */ new Map();
var streetTypes = { "прямая сетка": "grid", "кольцами вокруг центра": "rings", "вдоль берега": "shore", "каналы": "canal", "кривые узкие": "bends" };
function settlement(c) {
  const g = c.grow ?? {};
  const p = profiles.get(c.state?.trim().toLowerCase()) ?? profiles.get(c.analogue?.toLowerCase()) ?? {};
  const profile2 = profileFor(c.style, g.culture);
  const houses = g.houses ?? (g.type === "village" ? 32 : 250);
  const scale = houses < 60 || g.type === "village" && houses < 100 ? "village" : houses < 220 ? "town" : "city";
  const pattern = g.pattern ? g.pattern : p.застройка === "террасы на склоне" ? "terrace" : streetTypes[p.улицы] ?? (g.type === "hill" ? "terrace" : "bends");
  const walls = scale !== "village" && (g.walls != null ? !!g.walls : p.городская_стена !== "нет" && (scale === "city" || g.type === "castle"));
  const waterside = g.type === "port" || g.type === "river" || g.layout === "fishing";
  const lots = g.lots ? g.lots : waterside && (/сва/.test(p.застройка) || pattern === "shore" || c.style === "shore") ? "piles" : p.застройка === "замкнутые дворы" ? "court" : /отдельные/.test(p.застройка) ? "yards" : "row";
  return {
    ...g,
    profile: profile2,
    pattern,
    scale,
    lots,
    houses,
    walls: Number(walls),
    outside: g.outside ?? (scale === "city" ? 0.16 : 0),
    stretch: g.stretch ?? 1.5,
    block: Math.max(32, g.block ?? (lots === "court" ? 44 : 37))
  };
}
function rows(G, Ru, Rv, shoreV) {
  const { pattern, walls, type } = G;
  const wet = type === "port" || type === "river";
  const canal = pattern === "canal", small = G.scale === "town";
  const step = pattern === "terrace" ? 31 : canal ? 48 : 38;
  const X = Math.max(60, Ru * 0.88);
  const Y = Math.max(22, Rv * (wet ? 0.69 : 0.86));
  const nx = Math.max(1, Math.round(X / (small ? 52 : 46)));
  const ny = Math.max(1, Math.round(Y / step));
  const pl = Math.min(23, X * 0.31), pw = Math.min(15, Y * 0.32);
  const plaza = rect(0, 0, 1, 0, pl * 2, pw * 2);
  const pad = walls ? 14 : 6;
  const wave2 = pattern === "shore" || pattern === "terrace";
  const form = G.form && G.form !== "round" && G.form !== "square" ? shapeOf(G) : null;
  const rough = (i, j) => {
    const x = X * i / nx, y = Y * j / ny;
    if (pattern === "bends" && Math.abs(i) < nx && Math.abs(j) < ny) {
      const t = (G.axis ?? 0) + i * 36 + j * 71;
      return [x + 4 * Math.sin(t), y + 5 * Math.sin(t * 0.47)];
    }
    const dy = wave2 ? pattern === "shore" ? shoreV(x) - shoreV(0) : 6 * Math.sin(x / 54) : 0;
    return [x, y + Math.max(-7, Math.min(7, dy))];
  };
  const node = (i, j) => {
    const p = rough(i, j);
    if (!form || wet && j > 0) return p;
    const q = Math.max(Math.abs(p[0]) / X, Math.abs(p[1]) / Y), a = Math.atan2(p[1] / Y, p[0] / X);
    if (q < 0.01) return p;
    const box = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    let f = Math.max(0.6, Math.min(1.45, form(a) * 1.12 / box));
    if (wet) f = 1 + (f - 1) * Math.min(1, -j / ny * 1.6);
    return [p[0] * (1 + (f - 1) * q * q), p[1] * (1 + (f - 1) * q * q)];
  };
  const edge = [];
  for (let i = -nx; i <= nx; i++) edge.push([i, -ny]);
  for (let j = 1 - ny; j <= ny; j++) edge.push([nx, j]);
  for (let i = nx - 1; i >= -nx; i--) edge.push([i, ny]);
  for (let j = ny - 1; j > -ny; j--) edge.push([-nx, j]);
  let wall = form ? edge.flatMap(([i, j]) => {
    const p = node(i, j);
    if (!i || !j) {
      const d = i ? [Math.sign(i), 0] : [0, Math.sign(j)], o = add(p, d, pad), t = [-d[1], d[0]];
      return [add(o, t, -9), add(o, t, 9)];
    }
    return [add(p, unit([0, 0], p), pad * (Math.abs(i) === nx && Math.abs(j) === ny ? 1.4 : 1.12))];
  }) : [[-X - pad, -Y - pad], [X + pad, -Y - pad], [X + pad, Y + pad], [-X - pad, Y + pad]];
  let blocks = [], lanes = [], mains = [], gates = [], canals = [], crossings = [];
  const J = Math.max(nx, ny);
  const channel = (j) => canal && j !== 0 && Math.abs(j) < ny && Math.abs(j) % 2 === 1;
  const width = (j) => channel(j) ? 14 : j === 0 ? 7 : 4;
  for (let j = -ny; j <= ny; j++) {
    const r = Array.from({ length: 2 * nx + 1 }, (_, i) => node(i - nx, j));
    if (channel(j)) {
      canals.push({ r, w: 7 });
      for (const d of [-5.5, 5.5]) lanes.push({ r: r.map(([x, y]) => [x, y + d]), w: 3 });
    } else if (j) lanes.push({ r, w: width(j) });
  }
  for (let i = -nx; i <= nx; i++) {
    if (i) lanes.push({ r: Array.from({ length: 2 * ny + 1 }, (_, j) => node(i, j - ny)), w: 4 });
    for (let j = -ny; j < ny; j++) {
      if (channel(j)) crossings.push({ r: [add(node(i, j), [0, -6]), add(node(i, j), [0, 6])], w: i ? 5 : 8 });
      if (i === nx) continue;
      const poly = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)];
      const band = Math.max(Math.abs(i + 0.5), Math.abs(j + 0.5)) - 0.5;
      const edges = poly.map((p, k) => {
        const line = [j, i + 1, j + 1, i][k];
        return { pts: [p, poly[(k + 1) % 4]], hw: (k % 2 ? line ? 4 : 7 : width(line)) / 2, kind: line ? "lane" : "main" };
      });
      const mid = centroid(poly);
      edges.sort((a, b) => Number(b.kind === "main") - Number(a.kind === "main"));
      blocks.push({ poly, edges, sign: 1, band, mid: norm(Math.atan2(mid[1], mid[0])) });
    }
  }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
    const n = dx ? nx : ny;
    const r = Array.from({ length: n + 1 }, (_, i) => node(i * dx, i * dy));
    const exit = !!dx || !wet && dy < 0 && (G.roads ?? 3) > 2;
    if (!exit) {
      lanes.push({ r, w: 7 });
      continue;
    }
    const dir = [dx, dy], p = add(r.at(-1), dir, pad), gate = { p, dir, main: dx === 1 };
    const out = [p, add(p, dir, X * 0.85)];
    gates.push(gate);
    mains.push({ r: [...r, ...out], gate, w: 7, out });
  }
  return { wall, gates, mains, blocks, lanes, rings: [], J, plaza, canals, crossings };
}
function build2(c, R) {
  const G = c.grow;
  const rand = rnd(hashStr(c.slug + (G.seed ?? "") + "dense")), between = (a, b) => a + (b - a) * rand();
  const N = G.houses || 260, walls = G.walls !== 0;
  const OUT = G.outside ?? (walls ? 0.14 : 0.18);
  const el = G.stretch ?? 1.45, Ru = R * Math.sqrt(el), Rv = R / Math.sqrt(el);
  const type = G.type;
  const ww = type === "river" ? G.water ?? 18 : 0;
  const wet = type === "river" || type === "port";
  const margin = (walls ? 22 : 9) + R * 0.05;
  const D = Math.max(Rv * 0.9, Math.max(22, Rv * 0.69) + margin) + ww / 2;
  const wph = between(0, 6.3);
  const shoreV = (u) => D + R * 0.05 * Math.sin(u / (R * 0.6) + wph);
  const shoreDistance = type === "river" ? (p) => Math.abs(p[1] - shoreV(p[0])) - ww / 2 : type === "port" ? (p) => shoreV(p[0]) - p[1] : () => Infinity;
  const log = [];
  let dirs = G.dirs?.map((d) => d * Math.PI / 180);
  if (!dirs) {
    const n = Math.max(2, G.roads ?? 3);
    dirs = [0, Math.PI + between(-0.2, 0.2)];
    if (n >= 3) dirs.push(-Math.PI / 2 + between(-0.3, 0.3));
    if (n >= 4) dirs.push(Math.PI / 2 + between(-0.3, 0.3));
  }
  if (wet) dirs = dirs.filter((a, i) => i === 0 || Math.sin(a) < 0.75);
  const ph = [between(0, 6.3), between(0, 6.3)];
  const bulge = (t) => dirs.reduce((s, a) => s + Math.exp(-((adiff(t, a) / 0.4) ** 2)), 0);
  const form = shapeOf(G);
  const baseR = (t) => form(t) * (1 / Math.hypot(Math.cos(t) / Ru, Math.sin(t) / Rv)) * (1 + 0.06 * Math.sin(3 * t + ph[0]) + 0.04 * Math.sin(5 * t + ph[1]) + 0.07 * bulge(t));
  const contourR = (t) => {
    const rb = baseR(t);
    if (!wet) return rb;
    for (let r = 6; r <= rb; r += 1.5) if (shoreDistance(polar(r, t)) < 9) return r - 1.5;
    return rb;
  };
  let gates = dirs.map((a, i) => ({ a, main: i === 0, d: 11 / contourR(a) }));
  const angs = [];
  for (const g of gates) angs.push(g.a - g.d, g.a + g.d);
  for (let a = between(0, 0.2); a < TAU; a += between(0.3, 0.45)) if (!gates.some((g) => adiff(a, g.a) < g.d + 0.12)) angs.push(a);
  let wall = angs.map(norm).sort((a, b) => a - b).map((a) => polar(contourR(a), a));
  for (const g of gates) {
    g.p = lerp(polar(contourR(g.a - g.d), g.a - g.d), polar(contourR(g.a + g.d), g.a + g.d), 0.5);
    g.dir = polar(1, g.a);
  }
  const scale = Math.max(0.7, Math.min(1.5, Math.sqrt(N / 280)));
  const pl = G.plaza ?? 48 * scale, pw = pl * 0.72;
  const a0 = dirs[0], su = polar(1, a0), sn = [-su[1], su[0]];
  const sq = (x, y) => [su[0] * x + sn[0] * y, su[1] * x + sn[1] * y];
  const j = () => between(0.9, 1.1);
  let plaza = [sq(-pl / 2 * j(), -pw / 2 * j()), sq(pl / 2 * j(), -pw / 2 * j()), sq(pl / 2 * j(), pw / 2 * j()), sq(-pl / 2 * j(), pw / 2 * j())];
  const POM = walls ? 11 : 4;
  const sqR = (a) => rayR(plaza, a);
  const inR = (a) => Math.max(sqR(a) + 16, rayR(wall, a) - POM);
  let mean = 0;
  for (let k = 0; k < 24; k++) mean += (inR(k / 24 * TAU) - sqR(k / 24 * TAU)) / 24;
  let J = Math.max(1, Math.round(mean / (G.block ?? 37)));
  const wob = between(0, 6.3);
  const baseAt = (t, a) => sqR(a) + (inR(a) - sqR(a)) * t + 3.2 * Math.sin(4 * a + wob) * Math.sin(Math.PI * t);
  const at = (a, t) => polar(baseAt(t, a), a);
  const bendOf = /* @__PURE__ */ new Map();
  const bend = (a02) => {
    if (G.pattern === "rings") return 0;
    if (!bendOf.has(a02)) bendOf.set(a02, between(-0.13, 0.13));
    return bendOf.get(a02);
  };
  const radialA = (a02, t) => a02 + bend(a02) * Math.sin(Math.PI * t);
  const radial = (a02, t0, t1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + (t1 - t0) * i / n;
    return at(radialA(a02, t), t);
  });
  const arc = (A, B, t) => {
    const a = radialA(A, t);
    let b = radialA(B, t);
    while (b <= a) b += TAU;
    const n = Math.max(2, Math.ceil((b - a) * baseAt(t, (a + b) / 2) / 7));
    return Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n, t));
  };
  const mainA = [...dirs].map(norm).sort((a, b) => a - b);
  const W_MAIN = 7, W_RING = 4.6, W_LANE = 3.8;
  let blocks = [], lanes = [];
  for (let k = 0; k < J; k++) {
    const t0 = k / J, t1 = (k + 1) / J, cuts = [];
    for (let i = 0; i < mainA.length; i++) {
      const a = mainA[i], b = i + 1 < mainA.length ? mainA[i + 1] : mainA[0] + TAU;
      cuts.push({ a, main: true });
      const mid = (a + b) / 2, L = (b - a) * baseAt((t0 + t1) / 2, mid);
      const n = Math.max(0, Math.round(L / (k === 0 ? 52 : 64)) - 1);
      for (let q = 1; q <= n; q++) {
        const x = a + (b - a) * q / (n + 1) + between(-0.18, 0.18) * ((b - a) / (n + 1));
        cuts.push({ a: x, main: false });
      }
    }
    for (let i = 0; i < cuts.length; i++) {
      const A = cuts[i], B = cuts[(i + 1) % cuts.length];
      const edges = [
        { pts: arc(A.a, B.a, t0), hw: k === 0 ? 0 : W_RING / 2, kind: k === 0 ? "square" : "ring" },
        { pts: radial(B.a, t0, t1), hw: (B.main ? W_MAIN : W_LANE) / 2, kind: B.main ? "main" : "lane" },
        { pts: arc(A.a, B.a, t1).reverse(), hw: k === J - 1 && !walls ? 1.9 : W_RING / 2, kind: "ring" },
        { pts: radial(A.a, t1, t0), hw: (A.main ? W_MAIN : W_LANE) / 2, kind: A.main ? "main" : "lane" }
      ];
      const poly = edges.flatMap((e) => e.pts.slice(0, -1));
      blocks.push({ band: k, poly, edges, sign: Math.sign(signedArea(poly)) || 1, mid: norm((A.a + (B.a > A.a ? B.a : B.a + TAU)) / 2) });
      if (!A.main) lanes.push({ r: radial(A.a, t0, t1), w: W_LANE });
    }
  }
  let rings = [];
  for (let k = 1; k <= J; k++) {
    const t = k / J, n = Math.ceil(TAU * baseAt(t, 0) / 7);
    rings.push({ r: ring(Array.from({ length: n }, (_, i) => at(i / n * TAU, t))), w: k === J && !walls ? W_LANE : W_RING });
  }
  const grid = G.pattern !== "rings" ? rows(G, Ru, Rv, shoreV) : null;
  const canals = grid?.canals ?? [];
  const wetDist = (p) => canals.reduce((d, canal) => Math.min(d, lineDist(p, canal.r) - canal.w / 2), shoreDistance(p));
  if (grid) {
    ;
    ({ wall, gates, plaza, blocks, rings, lanes, J } = grid);
  }
  const houses = [], cell = 14, hmap = /* @__PURE__ */ new Map(), zones = [];
  const cellsOf = (q) => {
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), out = [];
    for (let x = Math.floor(Math.min(...xs) / cell); x <= Math.floor(Math.max(...xs) / cell); x++) for (let y = Math.floor(Math.min(...ys) / cell); y <= Math.floor(Math.max(...ys) / cell); y++) out.push(x * 100003 + y);
    return out;
  };
  const hit = (q) => {
    const s = shrink(q, 0.2);
    for (const k of cellsOf(s)) for (const o of hmap.get(k) || []) if (sat(s, o)) return true;
    return zones.some((z) => sat(s, z));
  };
  const put = (q, extra) => {
    const h = { q, ...extra };
    houses.push(h);
    const s = shrink(q, 0.2);
    for (const k of cellsOf(s)) {
      if (!hmap.has(k)) hmap.set(k, []);
      hmap.get(k).push(s);
    }
    return h;
  };
  const dry = (q) => probes(q).every((p) => wetDist(p) >= 3);
  const inBlock = (b, q) => !(grid && sat(q, plaza)) && probes(q).every((p) => pip(p, b.poly) && b.edges.every((e) => lineDist(p, e.pts) >= e.hw + (e.hw ? 0.4 : 0.5))) && dry(q);
  const sites = [];
  const onSquare = blocks.filter((b) => b.band === 0);
  const used = /* @__PURE__ */ new Set();
  const span = Math.min(316, 3.8 * Math.hypot(Ru, Rv));
  const separation = (p) => Math.min(span, ...sites.filter((s) => s.name).map((s) => dist(s.c, p)));
  const siteAt = (b, wide, deep, along = 0.5) => {
    const P = pathAt(b.edges[0].pts);
    const nIn = (d) => [-d[1] * b.sign, d[0] * b.sign];
    for (let k = 0; k < 9; k++) {
      const w = wide * (1 - k * 0.07), dp = deep * (1 - k * 0.07);
      for (const f of [along, 0.5, 0.35, 0.65, 0.22, 0.78]) {
        const m = P.at(P.len * f), n = nIn(m.d), ctr = add(m.p, n, b.edges[0].hw + 1 + dp / 2);
        const q = rect(ctr[0], ctr[1], m.d[0], m.d[1], w, dp);
        if (inBlock(b, q) && !hit(q)) return { q, c: ctr, front: [-n[0], -n[1]], L: w, W: dp };
      }
    }
    return null;
  };
  const addSite = (kind, list, want, wide, deep, extra = {}) => {
    const preferred = new Set(list);
    const score = (b) => {
      const p = centroid(b.poly);
      const close = extra.name ? Math.max(0, 0.132 - separation(p) / span) * 90 : 0;
      const water = /water|shore|river/.test(extra.rule) ? Math.min(5, wetDist(p) / 18) : 0;
      const gate = extra.rule === "gate" ? Math.min(...gates.map((g) => dist(g.p, p))) / 25 : 0;
      return close + water + gate + adiff(b.mid, want) * 0.55 + (preferred.has(b) ? 0 : 1.8);
    };
    const ranked = blocks.filter((b) => !used.has(b)).map((b) => ({ b, cost: score(b) })).sort((a, b) => a.cost - b.cost);
    let choice;
    for (const { b, cost } of ranked) {
      if (choice && cost > choice.cost + 1) break;
      for (const edge2 of b.edges) {
        const s = siteAt({ ...b, edges: [edge2, ...b.edges.filter((e) => e !== edge2)] }, wide, deep);
        if (!s) continue;
        const loss = cost + 2 * (1 - s.L / wide) + (extra.name ? 150 * Math.max(0, 0.13 - separation(s.c) / span) : 0);
        if (!choice || loss < choice.cost) choice = { b, s, cost: loss };
        if (s.L >= wide * 0.85 && (!extra.name || separation(s.c) >= span * 0.13)) break;
      }
    }
    if (choice) {
      const { b, s } = choice;
      used.add(b);
      const margin2 = /гулям|казарм.*гвардии/i.test(extra.name ?? "") ? 3.5 : 2;
      zones.push(rect(s.c[0], s.c[1], -s.front[1], s.front[0], s.L + 2 * margin2, s.W + 2 * margin2));
      sites.push({ kind, block: b, ...s, ...extra });
      return sites.at(-1);
    }
    log.push(`нет места: ${extra.name ?? kind}`);
    return null;
  };
  const lm = (c.landmarks || []).filter(([, , rule]) => !["plaza2", "parade", "oath-square"].includes(rule)).map(([name, , rule]) => ({ name, rule: rule || "center" }));
  const named = (rule) => {
    const i = lm.findIndex((l) => l.rule === rule);
    return i < 0 ? {} : { name: lm.splice(i, 1)[0].name };
  };
  addSite("cathedral", onSquare, G.templeAngle ?? a0 + Math.PI, 19 * scale, 31 * scale, named("temple"));
  if (G.scale !== "village") addSite("townhall", onSquare, a0 + Math.PI / 2, 21 * scale, 12 * scale, named("plaza"));
  let cit = null;
  const wantCastle = G.citadelAngle ?? a0 + Math.PI * 1.35;
  const outer = blocks.filter((b) => b.band === J - 1).sort((a, b) => adiff(a.mid, wantCastle) - adiff(b.mid, wantCastle));
  if (c.gen?.citadel && G.scale !== "village") {
    findCourt: for (const b of outer) {
      if (used.has(b)) continue;
      for (const edge2 of b.edges) {
        if (!edge2.hw || edge2.hw > 5) continue;
        const path = pathAt(edge2.pts);
        const { p, d } = path.at(path.len / 2);
        const n = [-d[1] * b.sign, d[0] * b.sign];
        for (const width of [32, 27, 22]) {
          const depth = width * 0.74;
          const center = add(p, n, edge2.hw + 5 + depth / 2);
          const yard = rect(...center, ...d, width, depth);
          if (!inBlock(b, rect(...center, ...d, width + 7, depth + 7)) || hit(yard)) continue;
          cit = yard;
          used.add(b);
          b.citadel = true;
          const L = width - 10, W = depth - 9;
          sites.push({
            kind: "castle",
            block: b,
            c: center,
            q: rect(...center, ...d, L, W),
            front: [-n[0], -n[1]],
            L,
            W,
            ...named("citadel")
          });
          lanes.push({ r: [p, add(p, n, edge2.hw + 8.5)], w: 3.5 });
          break findCourt;
        }
      }
    }
  }
  if (!cit && G.scale !== "village" && (c.gen?.citadel || lm.some((l) => l.rule === "citadel"))) {
    addSite("castle", outer, wantCastle, 34 * scale, 24 * scale, named("citadel"));
  }
  lm.forEach((l, i) => addSite("landmark", i < 1 ? onSquare : blocks, a0 - Math.PI / 2 + i * 2.2, ...(MON_SIZE[kindOf(l.name)] ?? [16, 11]).map((x) => Math.max(9, x * Math.min(1, scale * 0.8))), { name: l.name, rule: l.rule }));
  const ORDER = { square: 0, main: 1, ring: 2, lane: 3 };
  const zoneOf = (b, e) => b.band === 0 || e.kind === "main" ? 0 : b.band < J - 1 || J < 3 ? 1 : 2;
  const { front: FRONT, deep: DEEP } = G.profile;
  const jobs = blocks.filter((b) => !b.citadel).flatMap((b) => b.edges.map((e) => ({ b, e }))).sort((x, y) => zoneOf(x.b, x.e) - zoneOf(y.b, y.e) || ORDER[x.e.kind] - ORDER[y.e.kind] || x.b.band - y.b.band);
  for (const { b, e } of jobs) {
    const z = zoneOf(b, e);
    const nIn = (d) => [-d[1] * b.sign, d[0] * b.sign];
    const off = e.hw + (["yards", "piles"].includes(G.lots) ? 1.8 : 0.72);
    const line = e.pts.map((p, i) => {
      const d = unit(e.pts[Math.max(0, i - 1)], e.pts[Math.min(e.pts.length - 1, i + 1)]);
      return add(p, nIn(d), off);
    });
    const P = pathAt(line);
    const normalAt = (s2) => {
      const d0 = P.at(Math.max(0, s2 - 2)).p, d1 = P.at(Math.min(P.len, s2 + 2)).p;
      return nIn(unit(d0, d1));
    };
    let s = 0, inRow = 0, nextGap = Math.floor(between(3, 7));
    while (s < P.len - 4.6) {
      let w = between(...FRONT[z]);
      const left = P.len - s;
      if (left < w + 4.8) w = Math.min(left, FRONT[z][1] + 1);
      const depth = G.lots === "court" ? between(7, 9.5) : between(...DEEP[z]);
      let placed = null;
      for (const [fw, dp] of [[w, depth], [w, 8], [Math.max(4.8, w * 0.8), depth * 0.8], [4.8, 6.5]]) {
        if (s + fw > P.len + 0.05) continue;
        const p0 = P.at(s).p, p1 = P.at(s + fw).p;
        const q = [p0, p1, add(p1, normalAt(s + fw), dp), add(p0, normalAt(s), dp)];
        if (dist(q[2], q[3]) < fw * 0.62) continue;
        if (inBlock(b, q) && !hit(q)) {
          placed = { q, fw };
          break;
        }
      }
      if (!placed) {
        s += 0.5;
        inRow = 0;
        continue;
      }
      put(placed.q, { block: b, zone: z });
      s += placed.fw + (["yards", "piles"].includes(G.lots) ? between(2.8, 6) : G.pattern === "terrace" ? 1.1 : 0);
      inRow++;
      if (G.lots === "court") continue;
      if (z === 0 && inRow >= nextGap && !b.passage) {
        s += 2.4;
        b.passage = true;
        inRow = 0;
        nextGap = Math.floor(between(4, 8));
      } else if (z === 1 && inRow >= nextGap) {
        s += between(1.8, 3.2);
        b.passage = true;
        inRow = 0;
        nextGap = Math.floor(between(2, 5));
      } else if (z === 2 && rand() < 0.65) {
        s += between(2.4, 8);
        b.passage = true;
        inRow = 0;
      }
    }
  }
  for (const h of [...houses]) {
    if (G.lots !== "yards" || G.scale === "city" || !h.block.passage || rand() > (h.zone === 0 ? 0.3 : 0.18)) continue;
    const [p0, p1, p2, p3] = h.q, back = lerp(p3, p2, 0.5), n = unit(lerp(p0, p1, 0.5), back), t = unit(p0, p1);
    const dp = between(3.4, 5), fw = Math.min(dist(p0, p1) * 0.75, between(3.6, 5.5)), ctr = add(back, n, between(3, 6) + dp / 2);
    const q = rect(ctr[0], ctr[1], t[0], t[1], fw, dp);
    if (inBlock(h.block, q) && !hit(shrink(q, -1))) put(q, { block: h.block, zone: h.zone, shed: true });
  }
  const mains = grid?.mains ?? gates.map((g) => {
    const a = g.a;
    const inner = radial(norm(a), 0, 1, 12);
    const start = lerp(inner[0], [0, 0], Math.min(1, 7 / (Math.hypot(...inner[0]) || 1)));
    const far = polar(contourR(a) + R * between(0.85, 1.15), a + between(-0.1, 0.1));
    const mid = add(lerp(g.p, far, 0.5), [-g.dir[1], g.dir[0]], between(-9, 9));
    const out = [g.p, mid, far];
    return { r: [start, ...inner, ...out], w: g.main ? 8 : W_MAIN, gate: g, out };
  });
  const greens = [];
  const Nout = Math.round(N * OUT);
  const clearRoad = (p) => Math.min(...mains.map((m) => lineDist(p, m.r) - m.w / 2));
  const farOk = (q) => probes(q).every((p) => !pip(p, wall) && lineDist(p, ring(wall)) >= 11 && wetDist(p) >= 4 && clearRoad(p) >= 0.6);
  const spots = [];
  for (const m of mains) {
    const P = pathAt(m.out);
    for (const side of [-1, 1]) {
      let s = between(14, 22);
      while (s < P.len - 6) {
        const k = s / P.len, fw = between(6, 9.5), dp = between(6.5, 9);
        spots.push({ m, P, s, side, fw, dp, key: k + rand() * 0.25 + (m.gate.main ? 0 : 0.15) });
        s += fw + (k < 0.28 ? between(0, 1.4) : k < 0.55 ? between(2, 9) : between(10, 24));
      }
    }
  }
  spots.sort((a, b) => a.key - b.key);
  let outN = 0;
  for (const o of spots) {
    if (outN >= Nout) break;
    const { p, d } = o.P.at(o.s), n = [-d[1] * o.side, d[0] * o.side], back = o.m.w / 2 + (o.key < 0.4 ? 0.9 : between(1.5, 4));
    const ctr = add(p, n, back + o.dp / 2), q = rect(ctr[0], ctr[1], d[0], d[1], o.fw, o.dp);
    if (!farOk(q) || hit(q) || greens.some((g) => sat(q, g))) continue;
    put(q, { out: true });
    outN++;
    const gl = between(9, 18), gc = add(p, n, back + o.dp + 1.5 + gl / 2), garden = rect(gc[0], gc[1], d[0], d[1], o.fw + between(-1, 2), gl);
    if (farOk(garden) && !hit(garden) && !greens.some((g) => sat(garden, g))) greens.push(garden);
    if (o.key > 0.65 && outN < Nout) {
      const bc = add(add(p, n, back + o.dp + 7), d, o.fw / 2 + 4), barn = rect(bc[0], bc[1], d[0], d[1], 8, 5.5);
      if (farOk(barn) && !hit(barn) && !greens.some((g) => sat(barn, g))) {
        put(barn, { out: true, shed: true });
        outN++;
      }
    }
  }
  const roadsAll = [...mains, ...rings, ...lanes], edge = ring(plaza);
  const clash = (h) => {
    const o = centroid(h.q);
    return [o, ...h.q.map((p) => lerp(p, o, 0.08))].some((p) => pip(p, plaza) || lineDist(p, edge) < 0.36 || roadsAll.some((m) => lineDist(p, m.r) < m.w / 2 + 0.36));
  };
  const live = houses.filter((h) => !clash(h));
  if (G.lots === "yards" || G.scale === "village") for (const h of live) {
    if (h.out || h.shed) continue;
    const [a, b, c2, d] = h.q, back = lerp(c2, d, 0.5), n = unit(lerp(a, b, 0.5), back);
    const p = add(back, n, 4), t = unit(a, b);
    const garden = rect(...p, ...t, dist(a, b), 6);
    if (inBlock(h.block, garden) && !hit(garden) && !greens.some((g) => sat(g, garden))) greens.push(garden);
  }
  const fields = [];
  for (let i = 0, made = 0; i < 400 && made < (G.fields ?? 22); i++) {
    const a = between(0, TAU), r = baseR(a) * between(1.5, 2.4), p = polar(r, a), t = a + Math.PI / 2 + between(-0.2, 0.2);
    const q = rect(p[0], p[1], Math.cos(t), Math.sin(t), between(40, 80), between(20, 34));
    const clear = probes(q).every((x) => !pip(x, wall) && wetDist(x) >= 4 && clearRoad(x) >= 3) && mains.every((m) => m.r.every((x) => !pip(x, q)));
    if (clear && !live.some((h) => h.out && sat(h.q, q)) && !greens.some((g) => sat(g, q)) && !fields.some((f) => sat(f, q))) {
      fields.push(q);
      made++;
    }
  }
  if (outN < Nout) log.push(`за стеной ${outN} из ${Nout}`);
  return { cit, canals, crossings: grid?.crossings ?? [], R, J, wall, walls, plaza, gates, mains, rings, lanes, houses: live, sites, greens, fields, inside: live.length - outN, outN, Nin: N - Nout, wetDist, shoreV, ww, type, log };
}
function countryBlocks(c, G) {
  const config = { ...c, grow: G };
  const N = G.houses || 260;
  const Nin = Math.round(N * (1 - G.outside * 0.4));
  let R = Math.sqrt(Nin * (["yards", "piles"].includes(G.lots) ? 240 : 165) / Math.PI), L = null, best = null;
  for (let k = 0; k < 6; k++) {
    L = build2(config, R);
    if (!best || Math.abs(L.inside + L.outN - N) < Math.abs(best.inside + best.outN - N)) best = L;
    if (Math.abs(L.inside + L.outN - N) <= N * 0.07) break;
    R *= Math.max(0.82, Math.min(1.18, Math.sqrt(N / Math.max(1, L.inside + L.outN))));
  }
  return best;
}
function dense(c) {
  const G = settlement(c);
  const radial = c.grow?.dense === true || G.pattern === "rings";
  const L = radial ? radialBlocks(c) : countryBlocks(c, G);
  const a = (G.axis ?? 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const turn = ([u, v]) => [u * ca - v * sa, -(u * sa + v * ca)];
  const T = (r) => r.map((p) => turn(p).map((x) => +x.toFixed(2)));
  const poly = (list) => list.map((r) => [ring(T(r))]);
  const lines = (list) => list.map((m) => ({ type: "LineString", width: m.w, coordinates: T(m.r) }));
  const plain = L.sites.filter((s) => s.kind !== "cathedral"), churches = L.sites.filter((s) => s.kind === "cathedral");
  const buildings = [...L.houses.map((h) => h.q), ...plain.map((s) => s.q)];
  const indexOf = (s) => s.kind === "cathedral" ? buildings.length + churches.indexOf(s) : L.houses.length + plain.indexOf(s);
  const dn = c.districts || [], nd = Math.max(1, dn.length || 4), E = L.R * 8;
  const first = rnd(hashStr(c.slug))() * TAU;
  const districts = Array.from({ length: nd }, (_, i) => {
    const pts = [[0, 0]];
    for (let k = 0; k <= 8; k++) {
      const t = first + (i + k / 8) / nd * TAU;
      pts.push(polar(rayR(L.wall, norm(t)), t));
    }
    return pts;
  });
  c.gen = { ...c.gen, walls: Number(L.walls), citadel: Number(!!L.cit) };
  if (L.cit) districts.push(L.cit);
  const rivers = [...L.canals ?? []], water = [], bridges = [...L.crossings ?? []], planks = [];
  if (L.type === "river") {
    const r = [];
    for (let u = -L.R * 4; u <= L.R * 4; u += 10) r.push([u, L.shoreV(u)]);
    rivers.push({ r, w: L.ww });
    for (const m of L.mains) for (let i = 1; i < m.r.length; i++) {
      const A = m.r[i - 1], B = m.r[i], n = Math.ceil(dist(A, B) / 1.5), pts = Array.from({ length: n + 1 }, (_, k) => lerp(A, B, k / n)).filter((p) => L.wetDist(p) < 0);
      if (pts.length) {
        const d = unit(A, B);
        bridges.push({ r: [add(pts[0], d, -6), add(pts.at(-1), d, 6)], w: m.w + 1.5 });
      }
    }
  }
  if (L.type === "port") {
    const U = Math.max(L.R * 1.6, 120), F = L.R * 12, r = [];
    for (let u = -U; u <= U; u += 10) r.push([u, L.shoreV(u)]);
    const v = L.shoreV(0);
    water.push([[-F, v], ...r, [F, v], [F, v + F], [-F, v + F]]);
    for (let u = -L.R * 0.8; u < L.R * 0.8; u += 34) planks.push({ r: [[u, L.shoreV(u) - 5], [u, L.shoreV(u) + 30]], w: 4 });
  }
  const town = {
    type: "Feature",
    id: "town",
    pattern: radial ? "rings" : G.pattern,
    lots: G.lots,
    scale: G.scale,
    dense: 1,
    walls: L.walls ? 1 : 0,
    outline: T(L.wall),
    gates: (radial || L.walls ? L.gates : []).map((g) => ({ p: T([g.p])[0], dir: turn(g.dir).map((x) => +x.toFixed(3)), w: g.main ? 8 : 7, main: g.main ? 1 : 0 })),
    sites: L.sites.map((s) => ({
      kind: s.kind,
      ...s.name ? { name: s.name } : {},
      b: indexOf(s),
      r: T(s.q),
      p: T([s.c])[0],
      front: turn(s.front).map((x) => +x.toFixed(3)),
      L: +s.L.toFixed(1),
      W: +s.W.toFixed(1)
    }))
  };
  const fixedLm = L.sites.filter((s) => s.name).map((s) => ({ name: s.name, b: indexOf(s) }));
  return {
    type: "FeatureCollection",
    features: [
      { type: "Feature", id: "values", ...c.provId != null ? { provId: c.provId } : {}, roadWidth: 5, towerRadius: 4.5, wallThickness: 6, riverWidth: L.ww || 18, generator: "organic" },
      town,
      { type: "Polygon", id: "earth", coordinates: [ring(T([[-E, -E], [E, -E], [E, E], [-E, E]]))] },
      { type: "GeometryCollection", id: "roads", geometries: lines([...L.mains, ...L.lanes, ...L.rings]) },
      { type: "GeometryCollection", id: "walls", geometries: [L.walls && L.wall, L.cit].filter(Boolean).map((w) => ({ type: "Polygon", width: 6, coordinates: [ring(T(w))] })) },
      { type: "GeometryCollection", id: "rivers", geometries: lines(rivers) },
      { type: "GeometryCollection", id: "planks", geometries: lines(planks) },
      { type: "GeometryCollection", id: "bridges", geometries: lines(bridges) },
      { type: "MultiPolygon", id: "buildings", coordinates: poly(buildings) },
      { type: "MultiPolygon", id: "prisms", coordinates: poly(churches.map((s) => s.q)) },
      { type: "MultiPolygon", id: "squares", coordinates: poly([L.plaza]) },
      { type: "MultiPolygon", id: "greens", coordinates: poly(L.greens) },
      { type: "MultiPolygon", id: "fields", coordinates: poly(L.fields) },
      { type: "MultiPoint", id: "trees", coordinates: [] },
      { type: "GeometryCollection", id: "districts", geometries: districts.map((d, i) => ({ type: "Polygon", name: dn[i] || "", coordinates: [ring(T(d))] })) },
      { type: "MultiPolygon", id: "water", coordinates: poly(water) },
      { type: "Feature", id: "landmarks", items: fixedLm }
    ]
  };
}
var orcSites = {};
var hashStr2 = (s) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};
var rnd2 = (seed) => () => (seed = Math.imul(seed ^ seed >>> 15, 2246822507) + 2654435769 >>> 0, seed / 4294967296);
var polar2 = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
var lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
var segDist2 = ([px, py], [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
var ring2 = (pts) => [...pts, pts[0]];
var pip2 = (p, poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
var edgeDist = (p, poly) => {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist2(p, poly[i], poly[(i + 1) % poly.length]));
  return d;
};
var rect2 = (cx, cy, ux, uy, L, W) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * L / 2 * ux - b * W / 2 * uy, cy + a * L / 2 * uy + b * W / 2 * ux]);
var samples = (q, n = 3) => {
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const s = 0.03 + 0.94 * i / (n - 1), t = 0.03 + 0.94 * j / (n - 1);
    out.push(lerp2(lerp2(q[0], q[1], s), lerp2(q[3], q[2], s), t));
  }
  return out;
};
var sat2 = (A, B) => {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) {
      const d = p[0] * nx + p[1] * ny;
      a0 = Math.min(a0, d);
      a1 = Math.max(a1, d);
    }
    for (const p of B) {
      const d = p[0] * nx + p[1] * ny;
      b0 = Math.min(b0, d);
      b1 = Math.max(b1, d);
    }
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
};
var townScale = (n) => n < 60 ? 0.42 : n < 150 ? 0.62 : n < 500 ? 0.84 : 1;
var pathAt2 = (r) => {
  const cum = [0];
  for (let i = 1; i < r.length; i++) cum.push(cum[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
  return {
    len: cum[cum.length - 1],
    at(s) {
      let i = 1;
      while (i < r.length - 1 && cum[i] < s) i++;
      const L = cum[i] - cum[i - 1] || 1, dx = (r[i][0] - r[i - 1][0]) / L, dy = (r[i][1] - r[i - 1][1]) / L, k = s - cum[i - 1];
      return { p: [r[i - 1][0] + dx * k, r[i - 1][1] + dy * k], d: [dx, dy] };
    }
  };
};
var dense2 = (r, step = 6) => {
  const out = [r[0]];
  for (let i = 1; i < r.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]) / step));
    for (let k = 1; k <= n; k++) out.push(lerp2(r[i - 1], r[i], k / n));
  }
  return out;
};
function lineIndex(cell = 24) {
  const m = /* @__PURE__ */ new Map(), segs = [];
  return {
    add(r, w) {
      for (let i = 1; i < r.length; i++) {
        const s = { a: r[i - 1], b: r[i], w }, id = segs.push(s) - 1;
        for (let x = Math.floor((Math.min(s.a[0], s.b[0]) - w) / cell); x <= Math.floor((Math.max(s.a[0], s.b[0]) + w) / cell); x++)
          for (let y = Math.floor((Math.min(s.a[1], s.b[1]) - w) / cell); y <= Math.floor((Math.max(s.a[1], s.b[1]) + w) / cell); y++) {
            const k = x * 100003 + y;
            if (!m.has(k)) m.set(k, []);
            m.get(k).push(id);
          }
      }
    },
    clear(p) {
      let d = Infinity;
      const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell);
      for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const id of m.get(x * 100003 + y) || []) {
        const s = segs[id];
        d = Math.min(d, segDist2(p, s.a, s.b) - s.w / 2);
      }
      return d;
    }
  };
}
function imperialFrontage(L, side) {
  const street = L.mains.find((m) => m.gate?.main);
  const r = street.r.slice(street.nOut), path = pathAt2(r);
  const { houses, wall, cit, plaza, market, reserved, wetDist } = L;
  const old = houses.filter((h) => h.mainSide === side);
  const fixed = houses.filter((h) => h.mainSide !== side);
  const roadIdx = lineIndex();
  for (const m of [...L.mains, ...L.streets, ...L.lanes]) roadIdx.add(m.r, m.w);
  const nearby = fixed.map(({ q }) => ({ q, center: lerp2(q[0], q[2], 0.5) }));
  const squares = [plaza, market].filter(Boolean);
  const minWidth = 5.5, maxWidth = 9, gap = 1.4;
  const parcels = [], rejected = {};
  const reject = (reason) => {
    rejected[reason] = (rejected[reason] || 0) + 1;
  };
  const separated = (a, b) => a.every((p) => edgeDist(p, b) >= 0.7) && b.every((p) => edgeDist(p, a) >= 0.7);
  const make = (x, width) => {
    const { p, d } = path.at(x);
    const box = (depth) => {
      const offset = street.w / 2 + 2.45 + depth / 2;
      return rect2(p[0] - d[1] * side * offset, p[1] + d[0] * side * offset, d[0], d[1], width, depth);
    };
    return { q: box(8.5), lot: box(13) };
  };
  const obstacle = ({ q, lot }) => {
    const center = lerp2(lot[0], lot[2], 0.5);
    for (const p of [...dense2(ring2(lot), 1), center]) {
      if (wetDist(p) < 3) return "вода";
      if (!pip2(p, wall) || edgeDist(p, wall) < 6.5) return "стена";
      if (cit && (pip2(p, cit) || edgeDist(p, cit) < 5.5)) return "двор цитадели";
      if (squares.some((square) => pip2(p, square) || edgeDist(p, square) < 2)) return "площадь";
      if (roadIdx.clear(p) < 2) return "дорога или поворот";
    }
    if (reserved.some((z) => sat2(lot, z))) return "ориентир";
    for (const h of nearby) {
      if (Math.hypot(center[0] - h.center[0], center[1] - h.center[1]) > 25) continue;
      if (sat2(lot, h.q) || !separated(q, h.q)) return "соседний дом";
    }
    return null;
  };
  const runs = [];
  const step = 0.5;
  let start = null, end = null;
  for (let x = minWidth / 2; x <= path.len - minWidth / 2; x += step) {
    const reason = obstacle(make(x, minWidth));
    if (reason) {
      reject(reason);
      if (start !== null) runs.push([start, end]);
      start = null;
      continue;
    }
    start ??= x - minWidth / 2;
    end = x + minWidth / 2;
  }
  if (start !== null) runs.push([start, end]);
  const fits = (a, b) => !sat2(a.lot, b.lot) && separated(a.q, b.q);
  for (const [from, to] of runs) {
    const length = to - from;
    const count = Math.floor((length + gap) / (minWidth + gap));
    for (let n = count; n >= 1; n--) {
      const width = Math.min(maxWidth, (length - (n - 1) * gap) / n);
      let accepted = false;
      for (const w of [width, minWidth]) {
        const slack = length - n * w - (n - 1) * gap;
        for (const offset of [slack / 2, 0, slack]) {
          const row = Array.from({ length: n }, (_, i) => make(from + offset + w / 2 + i * (w + gap), w));
          const reason = row.map(obstacle).find(Boolean);
          if (reason) {
            reject(reason);
            continue;
          }
          if (!row.every((a, i) => [...parcels, ...row.slice(0, i)].every((b) => fits(a, b)))) {
            reject("стык наделов на повороте");
            continue;
          }
          parcels.push(...row);
          accepted = true;
          break;
        }
        if (accepted) break;
      }
      if (accepted) break;
    }
  }
  if (!parcels.length || parcels.length < old.length) return;
  L.houses = [...fixed, ...parcels.map(({ q }) => ({ q, out: false }))];
  L.frontage = { side, road: L.mains.indexOf(street), gate: street.nOut, start: fixed.length, count: parcels.length, rejected };
  L.log.push(`имперский ряд: ${old.length} → ${parcels.length} домов`);
}
function build3(c, hint, dens) {
  const G = c.grow, type = G.type || "road";
  const rand = rnd2(hashStr2(c.slug + (G.seed ?? ""))), between = (a, b) => a + (b - a) * rand();
  const rand2 = rnd2(hashStr2(c.slug + (G.seed ?? "") + "#2")), between2 = (a, b) => a + (b - a) * rand2();
  const LAY = type === "village" ? G.layout || "street" : null;
  const sea = type === "port" || LAY === "fishing";
  const useTerr = type === "hill" || LAY === "terrace";
  const oneGate = LAY === "round" || LAY === "glade";
  const noWall = G.walls === 0 && type !== "village" && type !== "shrine" && type !== "castle" && type !== "hill";
  const noMainHouses = LAY === "glade" || LAY === "farmsteads", noPlazaHouses = noMainHouses || LAY === "round";
  const open = type === "shrine" || type === "village", older = type === "river" || type === "road" || type === "port";
  const N = G.houses || (type === "village" ? 40 : 250), OUT = G.outside ?? (noWall ? 0 : { cross: 0.35, castle: 0.28, hill: 0.25, shrine: 0, village: 0 }[type] ?? 0.3);
  const Nin = Math.round(N * (1 - OUT)), Nout = N - Nin;
  const R = Math.sqrt(Nin * 65 / (dens ?? G.density ?? 0.33) / Math.PI);
  const el = G.stretch ?? ({ road: 1.4, cross: 1, castle: 1.45, hill: 2.7, shrine: 1.7, village: { cluster: 1.3, round: 1, fishing: 2.4, terrace: 2.4, farmsteads: 1.5, glade: 1 }[LAY] ?? 2.4 }[type] ?? 1.12), Ru = R * Math.sqrt(el), Rv = R / Math.sqrt(el);
  const ph = [between(0, 6.3), between(0, 6.3)];
  const norm2 = (a) => (a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const adiff2 = (a, b) => Math.abs(norm2(a - b + Math.PI) - Math.PI);
  const tc0 = G.citadelAngle ?? (type === "castle" ? Math.PI : -Math.PI / 2 - 0.62);
  let gates = [];
  const lobe = [between2(0, 6.3), between2(0, 6.3)];
  const gateBulge = (t) => gates.reduce((a, g) => a + Math.exp(-((adiff2(t, g.a) / 0.42) ** 2)), 0);
  const shapeK = open ? () => 1 : type === "castle" ? (t) => 1 - 0.17 * Math.cos(t - tc0) : (t) => (1 + 0.16 * gateBulge(t)) * (1 + 0.12 * Math.sin(2 * t + lobe[0]) + 0.08 * Math.sin(3 * t + lobe[1]) + (G.harborHeadland ? 0.31 * Math.exp(-((adiff2(t, tc0) / 0.53) ** 2)) : 0));
  const rBase = (t) => 1 / Math.hypot(Math.cos(t) / Ru, Math.sin(t) / Rv) * (1 + 0.05 * Math.sin(3 * t + ph[0]) + 0.035 * Math.sin(5 * t + ph[1])) * shapeK(t);
  const log = [];
  const ww = G.water ?? (type === "river" ? 18 : 0);
  const wph = between(0, 6.3), lam = R * between(0.5, 0.7), amp = R * 0.07;
  const D = type === "river" ? Rv * 0.8 : LAY === "fishing" ? 18 : Rv * 0.88;
  const shoreU = Math.max(Ru, Rv) * 1.1;
  const fade = (u) => sea ? Math.min(1, Math.max(0, (shoreU - Math.abs(u)) / (0.3 * shoreU))) : 1;
  const headland = (u) => G.harborHeadland ? Rv * 0.7 * Math.exp(-(((u + Ru * 0.73) / (Ru * 0.23)) ** 2)) : 0;
  const shoreV = (u) => D + fade(u) * (amp * Math.sin(u / lam + wph) + amp * 0.5 * Math.sin(u / (lam * 0.43) + 2 * wph) + headland(u));
  const wetDist = type === "river" ? (p) => Math.abs(p[1] - shoreV(p[0])) - ww / 2 : sea ? (p) => shoreV(p[0]) - p[1] : () => Infinity;
  const wallGap = type === "river" ? 12 : type === "port" ? 24 : LAY === "fishing" ? 3 : 0;
  const rWall = (t) => {
    const rb = rBase(t);
    if (type === "road") return rb;
    for (let r = 4; r <= rb; r += 1.5) if (wetDist(polar2(r, t)) < wallGap) return r - 1.5;
    return rb;
  };
  const nR = G.roads ?? 4;
  if (older) {
    gates = [{ a: 0, main: true }, { a: Math.PI + between(-0.15, 0.15) }];
    if (nR >= 3) gates.push({ a: -Math.PI / 2 + 0.5 + between(-0.1, 0.1) });
    if (type !== "road" || nR >= 4) gates.push({ a: Math.PI / 2 + 0.22 + between(-0.08, 0.08), water: type !== "road" });
    if (G.paradeFort) gates[1].a = type === "port" ? -2 : 1.18;
    if (G.harborHeadland) gates[1].a = -2.35;
  } else if (type === "cross") {
    const n = Math.max(3, G.dirs?.length ?? nR);
    gates = (G.dirs ? G.dirs.map((d) => d * Math.PI / 180) : Array.from({ length: n }, (_, i) => i ? i * 2 * Math.PI / n + between(-0.25, 0.25) : 0)).map((a, i) => ({ a, main: i === 0 }));
  } else if (type === "castle") {
    gates = [{ a: tc0 + Math.PI, main: true }];
    if (nR >= 3) gates.push({ a: tc0 + Math.PI / 2 + 0.45 + between(-0.1, 0.1) });
    if (nR >= 4) gates.push({ a: tc0 - Math.PI / 2 - 0.45 + between(-0.1, 0.1) });
  } else gates = oneGate ? [{ a: 0, main: true }] : [{ a: 0, main: true }, { a: Math.PI + between(-0.12, 0.12) }];
  const angs = [];
  for (const g of gates) {
    g.d = 15 / rWall(g.a);
    angs.push([norm2(g.a - g.d), 1], [norm2(g.a + g.d), 1]);
  }
  const nearGate = (a) => gates.some((g) => adiff2(a, g.a) < g.d + 0.09);
  for (let a = between(0, 0.2); a < 2 * Math.PI; a += type === "castle" ? between(0.26, 0.4) : between(0.45, 0.75)) if (!nearGate(a)) angs.push([a, type === "castle" ? 1 : between(0.92, 1.05)]);
  angs.sort((a, b) => a[0] - b[0]);
  const wall = angs.map(([t, k]) => polar2(rWall(t) * k, t));
  for (const g of gates) {
    g.p = lerp2(polar2(rWall(g.a - g.d), g.a - g.d), polar2(rWall(g.a + g.d), g.a + g.d), 0.5);
    g.dir = polar2(1, g.a);
  }
  const ts = townScale(N + 4);
  const lms = (c.landmarks || []).filter(([, , rule]) => !["plaza2", "parade", "oath-square"].includes(rule)).map(([name, , rule]) => {
    const kind = kindOf(name);
    const span = c.style?.startsWith("orc-camp-") ? orcSites[name]?.span : void 0;
    const [L, W] = span ? span.map((x) => x * ts) : kind ? MON_SIZE[kind].map((x) => x * ts) : rule === "temple" ? [28 * ts + 6, 15 * ts + 3] : [17, 12];
    return { name, rule: rule || "center", kind, L, W };
  });
  let cit = null, citGate = null, cc = null, ga = 0, parade = null;
  const keepRe = /кастра|замок|цитадел|крепост|кастелян/i;
  const citLm = c.gen?.citadel ? lms.find((l) => l.rule === "citadel") || (type === "shrine" ? lms.find((l) => l.rule === "temple") : type === "castle" ? lms.find((l) => keepRe.test(l.name) || l.kind === "fort" || l.kind === "castle") : null) : null;
  if (c.gen?.citadel) {
    const lm = citLm || { L: 30, W: 22 };
    const rc = Math.hypot(lm.L / 2 + 4, lm.W / 2 + 4) + 9;
    const tc = type === "shrine" ? G.shrineAngle ?? -Math.PI / 2 : tc0;
    let rC = type === "shrine" ? rWall(tc) + rc + (G.shrineGap ?? 45) : Math.max(rWall(tc) - rc - (type === "castle" ? 22 : 14), rc * 0.3);
    const buildCit = (rad) => {
      const c0 = polar2(rad, tc), g0 = Math.atan2(-c0[1], -c0[0]);
      if (G.paradeFort) {
        const [u, v] = polar2(1, g0);
        const wide = lm.L / 2 + 11, front = lm.W / 2 + 33, back = lm.W / 2 + 10;
        const point = (a, b) => [c0[0] + a * u - b * v, c0[1] + a * v + b * u];
        const pts2 = [
          point(front, -13),
          point(front, -wide),
          point(-back, -wide),
          point(-back, wide),
          point(front, wide),
          point(front, 13)
        ];
        return { c0, g0, pts: pts2, gate: point(front, 0), parade: rect2(...point(front - 14, 0), u, v, 21, 2 * wide - 15) };
      }
      const dc = 13 / rc, pts = [], n = 14;
      for (let i = 0; i <= n; i++) {
        const a = g0 + dc + i / n * (2 * Math.PI - 2 * dc);
        pts.push(polar2(rc * (i === 0 || i === n ? 1 : 1 + 0.04 * Math.sin(i * 2.3 + ph[0])), a).map((v, k) => v + c0[k]));
      }
      return { c0, g0, pts, gate: lerp2(pts[0], pts[n], 0.5) };
    };
    let cur = buildCit(rC);
    if (!open && !noWall) {
      const minGap = type === "castle" ? 12 : 6;
      while (rC > rc * 0.3 && !cur.pts.every((p) => pip2(p, wall) && edgeDist(p, wall) >= minGap && (!G.paradeFort || wetDist(p) >= 5))) {
        rC = Math.max(rc * 0.3, rC - 4);
        cur = buildCit(rC);
      }
    }
    cc = cur.c0;
    ga = cur.g0;
    cit = cur.pts;
    citGate = cur.gate;
    parade = cur.parade ?? null;
  }
  const pa = G.plazaAngle ?? (useTerr ? Math.PI - 0.22 : 0.16), pc = polar2(rWall(pa) * ({ round: 0, glade: 0, cluster: 0.12 }[LAY] ?? 0.5), pa), pd = polar2(1, pa), pn = [-pd[1], pd[0]];
  const hallLm = lms.find((l) => l.rule === "plaza");
  const vPlaza = { round: Math.round(1.7 * (3.2 * Math.sqrt(N) - 5)), cluster: 30, glade: 26 }[LAY];
  const pl = Math.max(G.plaza ?? vPlaza ?? ({ village: 22, shrine: 30, hill: 30 }[type] ?? 44), hallLm ? hallLm.L + 20 : 0), pw = Math.max(pl * 0.72, hallLm ? hallLm.W + 22 : 0);
  const P = (x, y) => [pc[0] + pd[0] * x + pn[0] * y, pc[1] + pd[1] * x + pn[1] * y];
  let plaza = [P(-pl / 2, -pw / 2), P(pl / 2, -pw / 2), P(pl / 2, pw / 2), P(-pl / 2, pw / 2)];
  const spots = [];
  if (hallLm) {
    const hy = pw / 2 - hallLm.W / 2 - 1.5, hx = hallLm.L / 2 + 2, hb = hy - hallLm.W / 2 - 2;
    const cx = G.churchSquare ? pl / 2 - hx - 6 : 0;
    plaza = [P(-pl / 2, -pw / 2), P(pl / 2, -pw / 2), P(pl / 2, pw / 2), P(cx + hx, pw / 2), P(cx + hx, hb), P(cx - hx, hb), P(cx - hx, pw / 2), P(-pl / 2, pw / 2)];
    spots.push({ lm: hallLm, c: P(cx, hy), u: pd, L: hallLm.L, W: hallLm.W });
  }
  const squareChurch = G.churchSquare ? lms.find((l) => l.rule === "temple") : null;
  if (squareChurch) {
    const cy = -pw / 2 - squareChurch.W / 2 - 3;
    const cx = (pl - squareChurch.L) / 2 - 4;
    spots.push({ lm: squareChurch, c: P(-cx, cy), u: pd, L: squareChurch.L, W: squareChurch.W });
  }
  const plazaIn = P(-pl / 2, -pw / 4), plazaOut = P(pl / 2, -pw / 4);
  let market = null;
  if (!open && !noWall && N >= 100 && Nout > 0 && gates[0]) {
    const g0 = gates[0], mc = [g0.p[0] + g0.dir[0] * 36, g0.p[1] + g0.dir[1] * 36], mL = 34, mW = 22;
    market = rect2(mc[0], mc[1], g0.dir[0], g0.dir[1], mL, mW);
  }
  const O = [0, 0];
  const keepOff = (r) => dense2(r, 4).map((p, i) => {
    if (!cit || i === 0) return p;
    const d = Math.hypot(p[0] - cc[0], p[1] - cc[1]), rcMax = Math.max(...cit.map((q) => Math.hypot(q[0] - cc[0], q[1] - cc[1]))) + 18;
    return d < rcMax ? [cc[0] + (p[0] - cc[0]) / (d || 1) * rcMax, cc[1] + (p[1] - cc[1]) / (d || 1) * rcMax] : p;
  });
  const wobble = (a, b, amp0, step = 10) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, f = between(0, 6.3);
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, w = amp0 * Math.sin(Math.PI * t) * Math.sin(t * 5 + f);
      return [a[0] + dx * t - dy / L * w, a[1] + dy * t + dx / L * w];
    });
  };
  const serp = (a, b, amp2, n) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, pts = [a];
    for (let i = 1; i < n; i++) {
      const t = (i - 0.5) / (n - 1), sg = i % 2 ? 1 : -1;
      let p;
      for (let k = 1; k > 0.05; k *= 0.85) {
        p = [a[0] + dx * t - dy / L * amp2 * sg * k, a[1] + dy * t + dx / L * amp2 * sg * k];
        if (pip2(p, wall) && edgeDist(p, wall) >= (type === "hill" ? 13 : 16)) break;
      }
      pts.push(p);
    }
    pts.push(b);
    return pts;
  };
  const mains = [];
  const quayV = (u) => shoreV(u) - 8;
  for (const g of gates) {
    const inner2 = g.main ? useTerr ? serp(g.p, plazaOut, Rv * (LAY === "terrace" ? 0.5 : 0.72), G.turns ?? (type === "hill" ? 6 : 4)) : wobble(g.p, plazaOut, 3) : wobble(g.p, O, 4);
    let outer;
    if (g.water && type === "river") {
      const vEnd = shoreV(g.p[0]) + ww / 2 + R * 1.3, L = (vEnd - g.p[1]) / Math.max(0.3, g.dir[1]);
      const bridgeEnd = [g.p[0] + g.dir[0] * (shoreV(g.p[0]) + ww / 2 + 14 - g.p[1]) / Math.max(0.3, g.dir[1]), shoreV(g.p[0]) + ww / 2 + 14];
      outer = [g.p, ...wobble(bridgeEnd, [g.p[0] + g.dir[0] * L, g.p[1] + g.dir[1] * L], 6, 12)];
    } else if (g.water && type === "port") {
      outer = [g.p, [g.p[0], quayV(g.p[0])]];
    } else {
      const far = polar2(rBase(g.a) * between(2.2, 2.6), g.a + between(-0.12, 0.12));
      if (LAY === "fishing") far[1] = Math.min(far[1], D - 16);
      outer = wobble(g.p, far, LAY === "fishing" ? 4 : 10, 12);
      if (type === "shrine") outer = keepOff(outer);
    }
    const inside = keepOff(dense2(inner2, 10)).reverse();
    const r = [...outer.slice().reverse(), ...inside.slice(1).reverse().reverse()];
    const rr = [...outer.slice().reverse(), ...keepOff(dense2(inner2, 10)).slice(1)];
    mains.push({ r: rr, w: G.mainWidth ?? (g.main ? 8 : 7), gate: g, nOut: outer.length - 1 });
  }
  const toO = wobble(plazaIn, O, 2), squareRoadWidth = G.mainWidth ?? 7;
  if (cit) {
    const outG = [citGate[0] + Math.cos(ga) * 8, citGate[1] + Math.sin(ga) * 8];
    const into = [citGate[0] + Math.cos(ga + Math.PI) * 13, citGate[1] + Math.sin(ga + Math.PI) * 13];
    if (G.paradeFort) mains.push({ r: toO, w: 7 }, { r: dense2([O, into], 8), w: 8 });
    else if (Math.hypot(citGate[0] - O[0], citGate[1] - O[1]) < 18) mains.push({ r: [...toO, ...dense2([O, outG], 10).slice(1), citGate, into], w: 7 });
    else mains.push({ r: toO, w: 7 }, { r: [...dense2([O, outG], 10), citGate, into], w: 6 });
  } else mains.push({ r: toO, w: squareRoadWidth });
  if (type === "port") {
    const u0 = -R * 1.5, u1 = R * 1.5, q = [];
    for (let u = u0; u <= u1; u += 10) q.push([u, quayV(u)]);
    mains.push({ r: q, w: 6, quay: true });
  }
  const mainIdx = lineIndex();
  mains.forEach((m) => mainIdx.add(m.r, m.w));
  const Wext = (Math.max(Ru, Rv) * 2 + R * 1.2) * 1.44, minD = 0.18 * Wext + 10;
  const inWall = (p, m) => pip2(p, wall) && edgeDist(p, wall) >= m;
  const offCit = (p, m) => !cit || !pip2(p, cit) && edgeDist(p, cit) >= m;
  const spotOk = (s, forCit) => {
    const box = rect2(s.c[0], s.c[1], s.u[0], s.u[1], s.L + 6, s.W + 6);
    for (const p of samples(box, 5)) {
      if (forCit) {
        if (!pip2(p, cit) || edgeDist(p, cit) < 4) return false;
        continue;
      }
      const shoreOk = s.lm.rule === "shore" && sea ? Math.abs(p[0]) <= shoreU * 0.85 && wetDist(p) >= 11 && wetDist(p) <= 42 : inWall(p, 5);
      if (!shoreOk || !offCit(p, 4) || wetDist(p) < 2 || pip2(p, plaza)) return false;
    }
    for (const p of samples(rect2(s.c[0], s.c[1], s.u[0], s.u[1], s.L, s.W), 4)) if (mainIdx.clear(p) < 0.5 && !forCit) return false;
    for (const o of spots) {
      if (Math.hypot(o.c[0] - s.c[0], o.c[1] - s.c[1]) < s.minD) return false;
      if (sat2(box, rect2(o.c[0], o.c[1], o.u[0], o.u[1], o.L + 8, o.W + 8))) return false;
    }
    return true;
  };
  const prefer = (l) => {
    switch (l.rule) {
      case "temple":
        return polar2(rWall(G.templeAngle ?? 2.75) * 0.56, G.templeAngle ?? 2.75);
      case "river":
      case "water":
        return polar2(rWall(Math.PI / 2 - 0.55) - l.W - 14, Math.PI / 2 - 0.55);
      case "shore":
        return sea ? [Ru * 0.68, quayV(Ru * 0.68) - l.W / 2 - 6] : polar2(rWall(Math.PI / 2 - 0.55) - l.W - 14, Math.PI / 2 - 0.55);
      case "gate":
        return lerp2(gates[0].p, O, 0.3);
      case "edge":
        return polar2(rWall(-2.2) * 0.78, -2.2);
      case "plaza-house":
      case "center":
        return hint || [0, 0];
      case "plaza":
        return pc;
      default:
        return polar2(rWall(-1.1) * 0.55, -1.1);
    }
  };
  const order = [.../* @__PURE__ */ new Set([...citLm ? [citLm] : [], ...lms.filter((l) => l.rule === "citadel"), ...lms.filter((l) => l.rule === "temple" && l !== squareChurch), ...lms.filter((l) => l.rule === "center"), ...lms.filter((l) => l !== hallLm && !["citadel", "center", "temple"].includes(l.rule))])];
  for (const l of order) {
    if ((l.rule === "citadel" || l === citLm) && cit && !spots.some((s) => s.c === cc)) {
      const u = polar2(1, ga + Math.PI / 2);
      spots.push({ lm: l, c: cc, u, L: l.L, W: l.W });
      continue;
    }
    const p0 = prefer(l);
    let got = null;
    for (const relax of [1, 0.9, 0.82, 0.75, 0.7, 0.6, 0.45, 0]) {
      for (let rr = 0; rr <= Math.max(Ru, Rv) * 1.4 && !got; rr += 6)
        for (let k = 0, nk = rr ? Math.max(14, Math.round(rr / 5)) : 1; k < nk && !got; k++) {
          const a = k / nk * 2 * Math.PI + rr * 0.07, s = { lm: l, c: [p0[0] + rr * Math.cos(a), p0[1] + rr * Math.sin(a)], u: [1, 0], L: l.L, W: l.W, minD: minD * relax };
          if (spotOk(s, false)) got = s;
        }
      if (got) {
        if (relax < 1) log.push(`место «${l.name}» ближе нормы`);
        break;
      }
    }
    if (got) spots.push(got);
    else log.push(`нет места для «${l.name}»`);
  }
  const reserved = spots.map((s) => rect2(s.c[0], s.c[1], s.u[0], s.u[1], s.L + 9, s.W + 9));
  const streets = [];
  const rMax = Math.max(Ru, Rv) * 1.15;
  const sv = G.block ?? (type === "hill" ? between(24, 28) : between(32, 38));
  const rowAt = [], vMin = Math.min(...wall.map((p) => p[1])), vMax = Math.max(...wall.map((p) => p[1]));
  const nRows = Math.max(1, Math.round((vMax - vMin - 24) / sv)), vStep = (vMax - vMin - 24) / nRows;
  for (let i = 0, v0 = vMin + 12 + vStep / 2; i < nRows; i++, v0 += vStep * between(0.92, 1.08)) {
    const f = between(0, 6.3), bend = type === "road" ? 0.3 : Math.max(0, 1 - Math.abs(v0 - D) / (2.2 * R));
    rowAt.push(type === "hill" ? (u) => v0 + 7 * Math.sin(u / 55 + f) : (u) => v0 + (shoreV(u) - D) * bend + 3 * Math.sin(u / 37 + f));
  }
  if (open) rowAt.length = 0;
  const terr = [];
  if (useTerr) {
    rowAt.length = 0;
    const uMin = Math.min(...wall.map((p) => p[0])), uMax = Math.max(...wall.map((p) => p[0])), tv = G.block ?? (LAY === "terrace" ? between(19, 22) : between(26, 30));
    const nT = Math.max(1, Math.round((uMax - uMin - 24) / tv)), uStep = (uMax - uMin - 24) / nT;
    for (let i = 0, u0 = uMin + 12 + uStep / 2; i < nT; i++, u0 += uStep * between(0.94, 1.06)) {
      const f = between(0, 6.3), bow = between(10, 16);
      terr.push((v) => u0 + bow * (v / Rv) ** 2 - bow * 0.5 + 4 * Math.sin(v / 23 + f));
    }
  }
  const streetOk = (p) => inWall(p, 9) && offCit(p, 9) && wetDist(p) >= 6 && !pip2(p, plaza) && edgeDist(p, plaza) >= 1 && !reserved.some((q) => pip2(p, q));
  const clipRuns = (r, ok) => {
    const out = [];
    let cur = [];
    for (const p of r) {
      if (ok(p)) cur.push(p);
      else {
        if (cur.length >= 3) out.push(cur);
        cur = [];
      }
    }
    if (cur.length >= 3) out.push(cur);
    return out;
  };
  if (!open && !noWall) {
    const ringIn = dense2([...wall, wall[0]], 6).map((p) => {
      const d = Math.hypot(p[0], p[1]) || 1, k = Math.max(0, d - 13) / d;
      return [p[0] * k, p[1] * k];
    });
    for (const run of clipRuns(ringIn, streetOk)) streets.push({ r: run, w: 4.5 });
  }
  if (type === "village" && G.layout === "scatter")
    for (const m of mains.filter((m2) => m2.gate)) {
      const Pth = pathAt2(m.r);
      for (let x = between(10, 25); x < Pth.len - 10; x += between(28, 45)) {
        const { p, d } = Pth.at(x), sd = rand() < 0.5 ? -1 : 1, L = between(25, 50), b = between(-0.3, 0.3);
        const end = [p[0] + (-d[1] * sd + d[0] * b) * L, p[1] + (d[0] * sd + d[1] * b) * L];
        for (const run of clipRuns(dense2([p, end], 6).slice(1), streetOk)) if (Math.hypot(run[0][0] - p[0], run[0][1] - p[1]) < 8) streets.push({ r: [p, ...run], w: 4 });
      }
    }
  const farms = [];
  const jetU = [];
  if (LAY === "round") {
    const rho = 3.2 * Math.sqrt(N), f1 = between(0, 6.3), pts = [];
    for (let a = 0; a <= 2 * Math.PI + 0.01; a += 0.12) pts.push([pc[0] + rho * (1 + 0.04 * Math.sin(3 * a + f1)) * Math.cos(a), pc[1] + rho * (1 + 0.04 * Math.sin(3 * a + f1)) * Math.sin(a)]);
    pts.push(pts[0]);
    for (const run of clipRuns(pts, streetOk)) streets.push({ r: run, w: 4.5 });
  }
  if (LAY === "cluster") {
    const K = Math.max(5, Math.round(Math.sqrt(N) * 0.9)), a0c = between(0, 6.3), r0 = Math.max(pl, pw) * 0.5 + 3, lanes0 = [];
    for (let i = 0; i < K; i++) {
      const a = a0c + i / K * 2 * Math.PI + between(-0.25, 0.25), st = [pc[0] + r0 * Math.cos(a), pc[1] + r0 * Math.sin(a)], L = between(34, 58), b = a + between(-0.5, 0.5);
      const en = [st[0] + L * Math.cos(b), st[1] + L * Math.sin(b)], r = wobble(st, en, between(4, 8), 7);
      lanes0.push(r);
      for (const run of clipRuns(r, streetOk)) streets.push({ r: run, w: G.localWidth ?? 4 });
    }
    for (let i = 0; i < K; i++) if (rand() < 0.7) {
      const A = lanes0[i], B = lanes0[(i + 1) % K], pa1 = A[Math.floor(A.length * between(0.55, 0.75))], pb1 = B[Math.floor(B.length * between(0.55, 0.75))];
      for (const run of clipRuns(wobble(pa1, pb1, between(3, 7), 7), streetOk)) streets.push({ r: run, w: G.localWidth ?? 3.8 });
    }
  }
  if (LAY === "farmsteads") {
    const Kf = Math.max(3, Math.ceil(Nin / 5)), minF = Math.max(36, Math.sqrt(Math.PI * Ru * Rv / Kf) * 0.8);
    const nodes = [];
    for (const m of mains) for (const p of dense2(m.r, 12)) nodes.push(p);
    for (let t = 0; t < 600 && farms.length < Kf; t++) {
      const p = [between(-Ru, Ru), between(-Rv, Rv)];
      if (!inWall(p, 22) || pip2(p, plaza) || edgeDist(p, plaza) < 18 || mainIdx.clear(p) < 14 || wetDist(p) < 14 || !offCit(p, 20)) continue;
      if (farms.some((f) => Math.hypot(f.c[0] - p[0], f.c[1] - p[1]) < minF)) continue;
      if (farms.length < 2 ? false : Math.min(...nodes.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))) > minF * 2.2) continue;
      let best = null, bd = Infinity;
      for (const q of nodes) {
        const dd = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (dd < bd) {
          bd = dd;
          best = q;
        }
      }
      const dd0 = Math.hypot(p[0] - best[0], p[1] - best[1]) || 1, dir = [(p[0] - best[0]) / dd0, (p[1] - best[1]) / dd0], end = [p[0] + dir[0] * 24, p[1] + dir[1] * 24];
      farms.push({ c: p, d: dir, end });
      for (const run of clipRuns(dense2([p, end], 6), streetOk)) streets.push({ r: run, w: 3.6 });
      if (best && bd > 4) for (const run of clipRuns(wobble(best, p, 2, 8), streetOk)) streets.push({ r: run, w: 3, noHouse: true });
      nodes.push(p);
    }
  }
  if (LAY === "fishing") {
    if (!G.quietShore) for (let u = -Ru * 0.8 + between2(0, 20); u < Ru * 0.8; u += between2(30, 46)) jetU.push(u);
  }
  if (!open && N >= 400) {
    const f1 = between2(0, 6.3), pts = [];
    for (let a = 0; a <= 2 * Math.PI + 0.05; a += 0.1) pts.push(polar2(rWall(a) * (0.5 + 0.04 * Math.sin(4 * a + f1)), a));
    for (const run of clipRuns(pts, streetOk)) streets.push({ r: run, w: 6 });
  }
  for (let k = 0; k < terr.length; k++) {
    const row = [];
    for (let v = -rMax; v <= rMax; v += 6) row.push([terr[k](v), v]);
    for (const run of clipRuns(row, streetOk)) streets.push({ r: run, w: 4.5, sides: LAY === "terrace" ? [1] : void 0 });
    if (k + 1 < terr.length && k % 2 === 0) {
      const v = between(-Rv * 0.6, Rv * 0.6), v2 = v + between(-10, 10);
      for (const run of clipRuns(dense2([[terr[k](v), v], [terr[k + 1](v2), v2]], 6), streetOk)) streets.push({ r: run, w: 3.5 });
    }
  }
  for (let k = 0; k < rowAt.length; k++) {
    const row = [];
    for (let u = -rMax; u <= rMax; u += 6) row.push([u, rowAt[k](u)]);
    for (const run of clipRuns(row, streetOk)) streets.push({ r: run, w: G.localWidth ?? 5 });
    if (k + 1 < rowAt.length)
      for (let u = -rMax + between(0, 50); u < rMax; u += between(46, 72)) {
        const u2 = u + between(-6, 6);
        for (const run of clipRuns(dense2([[u, rowAt[k](u)], [u2, rowAt[k + 1](u2)]], 6), streetOk)) streets.push({ r: run, w: G.localWidth ?? 5 });
      }
  }
  const roadIdx = lineIndex();
  for (const m of [...mains, ...streets]) roadIdx.add(m.r, m.w);
  const roadClearance = G.roadClearance ?? 1.65;
  const roadSamples = (q) => [lerp2(q[0], q[2], 0.5), ...samples(q, 3)];
  const houses = [], hcell = 14, hmap = /* @__PURE__ */ new Map();
  const cellsOf = (q) => {
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), out = [];
    for (let x = Math.floor(Math.min(...xs) / hcell); x <= Math.floor(Math.max(...xs) / hcell); x++) for (let y = Math.floor(Math.min(...ys) / hcell); y <= Math.floor(Math.max(...ys) / hcell); y++) out.push(x * 100003 + y);
    return out;
  };
  const houseGap = G.houseGap ?? 1.8;
  const fat = (q) => {
    const un = (x, y) => {
      const l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    }, u = un(q[1][0] - q[0][0], q[1][1] - q[0][1]), v = un(q[3][0] - q[0][0], q[3][1] - q[0][1]), sg = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    return q.map(([x, y], i) => [x + (sg[i][0] * u[0] + sg[i][1] * v[0]) * houseGap, y + (sg[i][0] * u[1] + sg[i][1] * v[1]) * houseGap]);
  };
  const hit = (q) => {
    const g = fat(q);
    for (const k of cellsOf(g)) for (const id of hmap.get(k) || []) if (houses[id] && sat2(g, houses[id].q)) return true;
    return false;
  };
  const put = (q, out) => {
    const id = houses.push({ q, out }) - 1;
    for (const k of cellsOf(q)) {
      if (!hmap.has(k)) hmap.set(k, []);
      hmap.get(k).push(id);
    }
  };
  const frontage = (r, w, extra = 0, sides = [-1, 1]) => {
    const Pth = pathAt2(r), cand2 = [];
    const setback = G.alignRoadClearance && w > 0 ? Math.max(0.8, roadClearance) : 0.8;
    for (const s of sides) {
      let x = between(0, 4);
      while (x < Pth.len - 3) {
        const fw = between(5.5, 9), dp = between(7, 11.5), back = w / 2 + setback + between(0, 1.2) + extra;
        const { p, d } = Pth.at(x + fw / 2);
        const nx = -d[1] * s, ny = d[0] * s;
        cand2.push({ q: rect2(p[0] + nx * (back + dp / 2), p[1] + ny * (back + dp / 2), d[0], d[1], fw, dp), at: p, side: s });
        x += fw + (rand() < 0.1 ? between(3, 7) : between(1.1, 1.8));
      }
    }
    return cand2;
  };
  const common = (q) => {
    if (G.alignRoadClearance && roadSamples(q).some((p) => roadIdx.clear(p) < roadClearance)) return false;
    for (const p of samples(q)) if (wetDist(p) < 3 || pip2(p, plaza) || edgeDist(p, plaza) < 0.6 || market && (pip2(p, market) || edgeDist(p, market) < 0.6) || !G.alignRoadClearance && roadIdx.clear(p) < 0.4 || !offCit(p, 5.5)) return false;
    return !reserved.some((z) => sat2(q, z)) && !hit(q);
  };
  const okIn = (q) => samples(q).every((p) => inWall(p, 6.5)) && common(q);
  const okOut = (q) => samples(q).every((p) => !pip2(p, wall) && edgeDist(p, wall) >= 12 && wetDist(p) >= 4) && common(q);
  if (LAY === "fishing") {
    for (let u = -Ru * 0.9 + between2(0, 8); u < Ru * 0.9; u += between2(7, 12)) {
      if (rand2() < 0.3 || jetU.some((j) => Math.abs(j - u) < 7)) continue;
      const dv = (shoreV(u + 1) - shoreV(u - 1)) / 2, l = Math.hypot(1, dv), ux = 1 / l, uy = dv / l, fw = between2(5, 8);
      const q = rect2(u, shoreV(u) - 6.8, ux, uy, fw, 5);
      if (samples(q).every((t) => wetDist(t) >= 3.5) && !pip2(q[0], plaza) && roadIdx.clear(lerp2(q[0], q[2], 0.5)) >= 3 && !hit(q)) {
        put(q, false);
        houses[houses.length - 1].shed = true;
      }
    }
  }
  if (LAY === "glade") {
    const rin = Math.max(pl, pw) / 2 + 9, a0g = between(0, 6.3);
    for (let rr = rin, k = 0; houses.length < Nin && k < 7 && rr < Math.max(Ru, Rv) * 1.1; rr += between(13, 17), k++) {
      const n = Math.floor(2 * Math.PI * rr / 11), off = between(0, 6.3);
      for (let i = 0; i < n && houses.length < Nin; i++) {
        if (rand() < 0.14) continue;
        const a = a0g + off + i / n * 2 * Math.PI + between(-0.1, 0.1), rj = rr + between(-3, 3), t = a + Math.PI / 2 + between(-0.14, 0.14);
        const cp = [pc[0] + rj * Math.cos(a), pc[1] + rj * Math.sin(a)];
        let tt = t;
        if (mainIdx.clear(cp) < 28) {
          let bs = null, bdd = Infinity;
          for (const m of mains) for (let j = 1; j < m.r.length; j++) {
            const d2 = segDist2(cp, m.r[j - 1], m.r[j]);
            if (d2 < bdd) {
              bdd = d2;
              bs = [m.r[j - 1], m.r[j]];
            }
          }
          if (bs) tt = Math.atan2(bs[1][1] - bs[0][1], bs[1][0] - bs[0][0]);
        }
        const q = rect2(cp[0], cp[1], Math.cos(tt), Math.sin(tt), between(6, 9.5), between(5.5, 8.5));
        if (okIn(q)) put(q, false);
      }
    }
  }
  for (const m of [...noMainHouses ? [] : mains, ...streets.filter((m2) => !m2.noHouse), ...noPlazaHouses ? [] : [{ r: ring2(plaza), w: 0 }]]) for (const h of frontage(m.r, m.w, 0, m.sides)) {
    if (!okIn(h.q)) continue;
    put(h.q, false);
    if (m.gate?.main && G.imperialFrontage === h.side) houses.at(-1).mainSide = h.side;
  }
  for (const extra of LAY === "fishing" ? [13.5, 27] : [13.5]) if (houses.length < Nin && LAY !== "glade") {
    for (const m of [...noMainHouses ? [] : mains, ...streets.filter((m2) => !m2.noHouse)]) for (const h of frontage(m.r, m.w, extra, m.sides)) if (houses.length < Nin * 1.05 && okIn(h.q)) put(h.q, false);
  }
  const inner = houses.map((h, i) => h.shed ? null : { i, k: rand() * 0.65 + Math.hypot(...lerp2(h.q[0], h.q[2], 0.5)) / rWall(Math.atan2(...lerp2(h.q[0], h.q[2], 0.5).slice().reverse())) * 0.35 }).filter(Boolean);
  const inCount = inner.length;
  if (inCount < Nin) log.push(`внутри стены поместилось ${inCount} из ${Nin}`);
  inner.sort((a, b) => b.k - a.k).slice(0, Math.max(0, inCount - Nin)).forEach(({ i }) => {
    houses[i] = null;
  });
  const outLines = [];
  for (const m of mains) {
    if (m.quay) {
      outLines.push(m);
      continue;
    }
    if (m.nOut === void 0) continue;
    if (!older && (Nout === 0 || type === "castle" && !m.gate.main)) continue;
    const outer = m.r.slice(0, m.nOut + 1);
    const Pth = pathAt2(outer.slice().reverse());
    const reach = between2(0.75, 1.3);
    const gw = m.gate?.main ? 1.6 : N >= 400 ? 1 : 0.6;
    const ends = { "-1": [], 1: [] };
    const farOk = (q) => !pip2(q, wall) && edgeDist(q, wall) >= 14 && wetDist(q) >= 6 && offCit(q, 9) && !(market && pip2(q, market));
    outLines.push({ r: outer, w: m.w, gw });
    for (let x = between(22, 34); x < Math.min(Pth.len - 20, R * (type === "cross" ? 1.8 : 1.3) * reach); x += between(17, 27)) {
      for (const side of [-1, 1]) {
        if (rand() < 0.12) continue;
        const { p, d } = Pth.at(x), n = [-d[1] * side, d[0] * side], L = between(42, 95) * (0.6 + 0.4 * gw), b = between(-0.35, 0.35);
        const end = [p[0] + (n[0] + d[0] * b) * L, p[1] + (n[1] + d[1] * b) * L];
        const lane = wobble(p, end, between(3, 7), 7);
        const runs = clipRuns(lane.slice(1), farOk);
        for (const run of runs) if (Math.hypot(run[0][0] - p[0], run[0][1] - p[1]) < 10) {
          const r = [p, ...run];
          outLines.push({ r, w: 4.5, lane: true, gw });
          roadIdx.add(r, 4.5);
          ends[side].push(r[Math.floor(r.length * 0.8)]);
        }
      }
    }
    for (const side of [-1, 1]) for (let i = 1; i < ends[side].length; i++) {
      const A = ends[side][i - 1], B = ends[side][i];
      if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 80) continue;
      for (const run of clipRuns(wobble(A, B, 3, 7), farOk)) {
        outLines.push({ r: run, w: 4, lane: true, gw });
        roadIdx.add(run, 4);
      }
    }
  }
  if (market) outLines.push({ r: ring2(market), w: 0, gw: 1.6 });
  const cand = [];
  for (const m of outLines) for (const h of frontage(m.r, m.w)) {
    const dw = edgeDist(h.at, wall);
    cand.push({ q: h.q, key: Math.pow(rand(), 1 / Math.max(0.02, (m.gw ?? 1) * Math.exp(-dw / (0.55 * R)))) });
  }
  cand.sort((a, b) => b.key - a.key);
  let outN = 0;
  for (const h of cand) {
    if (outN >= Nout) break;
    if (okOut(h.q)) {
      put(h.q, true);
      outN++;
    }
  }
  if (outN < Nout) log.push(`за стеной ${outN} из ${Nout}`);
  if (spots.length > 1) {
    let dmin = Infinity;
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) dmin = Math.min(dmin, Math.hypot(spots[i].c[0] - spots[j].c[0], spots[i].c[1] - spots[j].c[1]));
    const maxW = dmin / 0.12 * 0.96;
    const ax = (G.axis ?? 0) * Math.PI / 180, ca = Math.cos(ax), sa = Math.sin(ax);
    const rot = (p) => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca];
    const shorePts = sea ? Array.from({ length: 23 }, (_, k) => {
      const u = -shoreU + 2 * shoreU * k / 22;
      return [u, shoreV(u)];
    }) : [];
    const fixedPts = [...wall, ...shorePts, ...houses.filter((h) => h && !h.out).flatMap((h) => h.q), ...spots.flatMap((s) => rect2(s.c[0], s.c[1], s.u[0], s.u[1], s.L, s.W))].map(rot);
    const outs = houses.map((h, i) => h && h.out ? { i, r: h.q.map(rot) } : null).filter(Boolean);
    const bb = (pts) => {
      let x02 = Infinity, x12 = -Infinity, y02 = Infinity, y12 = -Infinity;
      for (const [x, y] of pts) {
        if (x < x02) x02 = x;
        if (x > x12) x12 = x;
        if (y < y02) y02 = y;
        if (y > y12) y12 = y;
      }
      return [x02, x12, y02, y12];
    };
    const fb = bb(fixedPts), fcx = (fb[0] + fb[1]) / 2, fcy = (fb[2] + fb[3]) / 2;
    const planW = (x02, x12, y02, y12) => x12 - x02 + 0.44 * Math.max(x12 - x02, y12 - y02);
    outs.forEach((o) => {
      const b = bb(o.r);
      o.k = planW(Math.min(fb[0], b[0]), Math.max(fb[1], b[1]), Math.min(fb[2], b[2]), Math.max(fb[3], b[3]));
    });
    outs.sort((a, b) => a.k - b.k);
    let [x0, x1, y0, y1] = fb, keep = 0;
    for (const o of outs) {
      const b = bb(o.r), nx0 = Math.min(x0, b[0]), nx1 = Math.max(x1, b[1]), ny0 = Math.min(y0, b[2]), ny1 = Math.max(y1, b[3]);
      if (planW(nx0, nx1, ny0, ny1) > maxW) break;
      [x0, x1, y0, y1] = [nx0, nx1, ny0, ny1];
      keep++;
    }
    const cut = outs.length - keep;
    if (cut > 0) {
      outs.slice(keep).forEach(({ i }) => {
        houses[i] = null;
      });
      outN -= cut;
      log.push(`пригород ужат на ${cut} домов ради разноса особых зданий`);
    }
  }
  {
    const oc = houses.filter((h) => h && h.out).map((h) => lerp2(h.q[0], h.q[2], 0.5));
    for (let i = outLines.length - 1; i >= 0; i--) {
      const m = outLines[i];
      if (m.lane && !oc.some((cc2) => {
        for (let j = 1; j < m.r.length; j++) if (segDist2(cc2, m.r[j - 1], m.r[j]) < 13) return true;
        return false;
      })) outLines.splice(i, 1);
    }
  }
  const lanes = outLines.filter((m) => m.lane);
  let keepQ = null;
  if (cit && type !== "castle" && type !== "shrine" && !spots.some((s) => Math.hypot(s.c[0] - cc[0], s.c[1] - cc[1]) < 6)) {
    for (const side of [18, 15, 12]) {
      const q = rect2(cc[0], cc[1], Math.cos(ga), Math.sin(ga), side, side * 0.9);
      if (samples(q).every((t) => pip2(t, cit) && roadIdx.clear(t) >= 1.6 && (open || noWall || pip2(t, wall) && edgeDist(t, wall) >= 4.5)) && !reserved.some((z) => sat2(q, z)) && !hit(q)) {
        keepQ = q;
        break;
      }
    }
  }
  const midSpot = cit && !parade && type !== "castle" && type !== "shrine" && !keepQ ? spots.find((s) => Math.hypot(s.c[0] - cc[0], s.c[1] - cc[1]) < 6) : null;
  const midZone = midSpot ? rect2(midSpot.c[0], midSpot.c[1], midSpot.u[0], midSpot.u[1], midSpot.L + 4, midSpot.W + 4) : null;
  if ((type === "castle" || keepQ || midSpot) && cit) {
    const rcm = cit.reduce((t, q) => t + Math.hypot(q[0] - cc[0], q[1] - cc[1]), 0) / cit.length;
    const rIn = edgeDist(cc, cit), small = type !== "castle" && rIn < 32;
    for (const dp of type === "castle" ? [between(8, 10), between(6, 7.5)] : small ? [between(5, 6.5)] : [between(7, 9)]) {
      const rr = small ? rIn - 3.6 - dp / 2 - 1.4 : rcm - 4.5 - dp / 2 - (type === "castle" && dp < 8 ? 11 : 0);
      for (let x = between(0, 4); x < 2 * Math.PI * rr; ) {
        const fw = type === "castle" ? between(9, 15) : small ? between(6, 9) : between(8, 12), a = ga + 0.38 + (x + fw / 2) / rr;
        x += fw + between(1.2, 2.5);
        if (adiff2(a, ga) < 0.38) continue;
        const p = [cc[0] + rr * Math.cos(a), cc[1] + rr * Math.sin(a)], q = rect2(p[0], p[1], -Math.sin(a), Math.cos(a), fw, dp);
        if (!samples(q).every((t) => pip2(t, cit) && edgeDist(t, cit) >= 4.6 && roadIdx.clear(t) >= (type === "castle" ? 1.3 : 1.5))) continue;
        if (reserved.some((z, zi) => !(small && spots[zi] === midSpot) && sat2(q, z)) || hit(q) || keepQ && sat2(q, rect2(cc[0], cc[1], Math.cos(ga), Math.sin(ga), 30, 30)) || midZone && sat2(q, midZone)) continue;
        put(q, false);
        houses[houses.length - 1].ring = true;
      }
    }
  }
  const onRoad = (h) => roadSamples(h.q).some((p) => roadIdx.clear(p) < (h.ring ? 1.3 : roadClearance) || wetDist(p) < 1.6 || pip2(p, plaza) || edgeDist(p, plaza) < 1.6 || market && (pip2(p, market) || edgeDist(p, market) < 1.6) || cit && !h.ring && (pip2(p, cit) || edgeDist(p, cit) < 4.5) || !open && !noWall && edgeDist(p, wall) < 4.5 || sea && p[1] > shoreV(p[0]) - 6.5);
  let live = houses.filter((h) => h && !onRoad(h));
  {
    const segs = [];
    for (const m of [...mains, ...streets, ...lanes]) for (let i = 1; i < m.r.length; i++) segs.push([m.r[i - 1], m.r[i]]);
    const half = Math.PI / 2, lim = 15 * Math.PI / 180;
    live = live.filter((h) => {
      const q = h.q, c2 = lerp2(q[0], q[2], 0.5);
      let bd = 30;
      const dl = segs.map((g) => segDist2(c2, g[0], g[1]));
      for (const d2 of dl) if (d2 < bd) bd = d2;
      if (bd >= 30) return true;
      const e1 = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), e2 = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
      if (Math.max(e1, e2) < 1.12 * Math.min(e1, e2)) return true;
      const ha = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]);
      const ds = segs.filter((g, gi) => dl[gi] < bd + 1.5).map((g) => {
        const sa = Math.atan2(g[1][1] - g[0][1], g[1][0] - g[0][0]);
        let d2 = ((sa - ha) % half + half) % half;
        if (d2 > half / 2) d2 -= half;
        return d2;
      });
      if (ds.every((d2) => Math.abs(d2) <= lim)) return true;
      const d = (Math.min(...ds) + Math.max(...ds)) / 2;
      const cs = Math.cos(d), sn = Math.sin(d), nq = q.map(([x, y]) => [c2[0] + (x - c2[0]) * cs - (y - c2[1]) * sn, c2[1] + (x - c2[0]) * sn + (y - c2[1]) * cs]);
      const id = houses.indexOf(h);
      houses[id] = null;
      const ok = !onRoad({ q: nq }) && (h.ring ? samples(nq).every((t) => pip2(t, cit) && edgeDist(t, cit) >= 4.6 && roadIdx.clear(t) >= 1.1) && !hit(nq) && !reserved.some((z) => sat2(nq, z)) : (h.out ? okOut : okIn)(nq));
      houses[id] = h;
      if (!ok) {
        houses[id] = null;
        return false;
      }
      h.q = nq;
      return true;
    });
  }
  if (type === "village") {
    const sg = [];
    for (const m of [...mains, ...streets, ...lanes]) for (let i = 1; i < m.r.length; i++) sg.push([m.r[i - 1], m.r[i]]);
    live = live.filter((h) => {
      const q = h.q, c2 = lerp2(q[0], q[2], 0.5), e1 = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), e2 = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
      if (Math.max(e1, e2) < 1.1 * Math.min(e1, e2)) return true;
      let bd = 30, best = null;
      for (const g of sg) {
        const d2 = segDist2(c2, g[0], g[1]);
        if (d2 < bd) {
          bd = d2;
          best = g;
        }
      }
      if (!best) return true;
      const ha = e1 >= e2 ? Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) : Math.atan2(q[3][1] - q[0][1], q[3][0] - q[0][0]);
      let d = Math.abs(Math.atan2(best[1][1] - best[0][1], best[1][0] - best[0][0]) - ha) % (Math.PI / 2);
      d = Math.min(d, Math.PI / 2 - d);
      return d <= 14 * Math.PI / 180;
    });
  }
  if (midSpot && /замок|цитадел|гнездо/i.test(midSpot.lm.name)) {
    const nAll = live.length + spots.length, nRing = live.filter((h) => h.ring).length;
    if (nAll > 150 && nAll - nRing > 150) {
      live = live.filter((h) => !h.ring);
      log.push(`кольцо служб снято: крепость «${midSpot.lm.name}» займёт весь двор`);
    } else if (nAll > 150) {
      const far = live.filter((h) => !h.ring).map((h) => [h, Math.hypot(h.q[0][0] - cc[0], h.q[0][1] - cc[1])]).sort((a, b) => b[1] - a[1]).slice(0, nAll - 150).map((e) => e[0]);
      live = live.filter((h) => !far.includes(h));
      log.push(`снято ${far.length} дальних домов, чтобы «${midSpot.lm.name}» осталось с кольцом служб`);
    }
  }
  const anchors = spots.filter((s) => s.lm.rule !== "temple").map((s) => rect2(s.c[0], s.c[1], s.u[0], s.u[1], s.L * 0.8, s.W * 0.8));
  const verts = [...live.flatMap((h) => h.q), ...anchors.flat()];
  const ce = [verts.reduce((a, p) => a + p[0], 0) / verts.length, verts.reduce((a, p) => a + p[1], 0) / verts.length];
  const prisms = [];
  for (const s of spots.filter((s2) => s2.lm.rule === "temple")) {
    const L = s.L - 6, W = s.W - 3, [x, y] = s.c, ap = [], e = x + L / 2 - W * 0.4;
    for (let i = 0; i <= 4; i++) {
      const a = -Math.PI / 2 + i / 4 * Math.PI;
      ap.push([e + Math.cos(a) * W * 0.4, y + Math.sin(a) * W * 0.4]);
    }
    prisms.push([[x - L / 2, y - W / 2], [e - 0.01, y - W / 2], ...ap.slice(1, -1).map(([px, py]) => [px, py]), [e - 0.01, y + W / 2], [x - L / 2, y + W / 2]]);
  }
  if (keepQ) prisms.push(keepQ);
  const fields = [], greens = [];
  const freeOut = (q, pad) => samples(q, 4).every((p) => !pip2(p, wall) && edgeDist(p, wall) >= pad && wetDist(p) >= 4 && roadIdx.clear(p) >= 2 && offCit(p, 10)) && !live.some((h) => Math.hypot(h.q[0][0] - q[0][0], h.q[0][1] - q[0][1]) < 120 && sat2(h.q, q));
  for (const f of farms) {
    const t = Math.atan2(f.d[1], f.d[0]);
    for (const [off, side] of [[24 + 22, 0], [24 + 8, 26], [24 + 8, -26], [-32, 0], [24 + 34, 20], [24 + 34, -20]]) {
      const cx = f.c[0] + f.d[0] * off - f.d[1] * side, cy = f.c[1] + f.d[1] * off + f.d[0] * side;
      const q = rect2(cx, cy, Math.cos(t), Math.sin(t), between(36, 52), between(18, 26));
      if (samples(q, 4).every((p) => !pip2(p, plaza) && roadIdx.clear(p) >= 2 && wetDist(p) >= 4 && offCit(p, 10)) && !live.some((h) => sat2(h.q, q)) && !fields.some((g) => sat2(g, q))) {
        fields.push(q);
        break;
      }
    }
  }
  for (let i = 0, made = 0; i < 260 && made < (G.fields ?? (LAY === "farmsteads" ? 4 : 26)); i++) {
    const a = between(0, 2 * Math.PI), r = rBase(a) * between(1.35, 2.3), p = polar2(r, a), t = a + Math.PI / 2 + between(-0.2, 0.2);
    const q = rect2(p[0], p[1], Math.cos(t), Math.sin(t), between(40, 80), between(18, 32));
    if (freeOut(q, 30) && !fields.some((f) => sat2(f, q))) {
      fields.push(q);
      made++;
    }
  }
  for (let i = 0, made = 0; i < 200 && made < (c.gen?.greens ? 4 : 1); i++) {
    const a = between(-Math.PI, 0), p = polar2(rBase(a) + between(24, 50), a), t = a + Math.PI / 2;
    const q = rect2(p[0], p[1], Math.cos(t), Math.sin(t), between(36, 60), between(18, 26));
    if (freeOut(q, 14) && !fields.some((f) => sat2(f, q)) && !greens.some((f) => sat2(f, q))) {
      greens.push(q);
      made++;
    }
  }
  const nd = Math.max(1, (c.districts || []).length || 4), a0 = between(0, 2 * Math.PI), districts = [];
  for (let i = 0; i < nd; i++) {
    const s0 = a0 + i / nd * 2 * Math.PI, s1 = a0 + (i + 1) / nd * 2 * Math.PI, pts = [O];
    for (let k = 0; k <= 8; k++) {
      const a = s0 + (s1 - s0) * k / 8;
      pts.push(polar2(G.paradeFort ? rWall(a) * 0.95 : R * 6, a));
    }
    districts.push(pts);
  }
  if (cit) districts.push(cit);
  const rivers = [], water = [], planks = [];
  if (type === "river") {
    const r = [];
    for (let u = -R * 4; u <= R * 4; u += 10) r.push([u, shoreV(u)]);
    rivers.push({ r, w: ww });
    for (let i = 0; i < (G.pierCount ?? 0); i++) {
      const u = R * 0.95 * ((i + 0.5) / G.pierCount - 0.5);
      const shore = shoreV(u) - ww / 2;
      planks.push({ r: [[u, shore - 2], [u, shore + ww * 0.55]], w: 3 });
    }
  }
  if (sea) {
    const r = [], U = shoreU, F = R * 12;
    for (let u = -U; u <= U; u += 10) r.push([u, shoreV(u)]);
    water.push([[-F, D], ...r, [F, D], [F, D + F], [-F, D + F]]);
    if (LAY === "fishing") for (const u of jetU) planks.push({ r: [[u, shoreV(u) - 4], [u + between2(-2, 2), shoreV(u) + between2(14, 28)]], w: 3 });
    else {
      const addPier = (u) => planks.push({ r: [[u, quayV(u) + 3], [u + between(-3, 3), shoreV(u) + between(24, 44)]], w: 4 });
      if (G.pierCount) {
        for (let i = 0; i < G.pierCount; i++) addPier(R * 1.65 * ((i + 0.5) / G.pierCount - 0.5));
      } else {
        for (let u = -R * 0.9 + between(0, 20); u < R * 0.9; u += between(28, 44)) addPier(u);
      }
    }
    if (G.harborHeadland) {
      const u = -Ru * 0.73, v = shoreV(u);
      planks.push({ r: [[u, quayV(u) + 2], [u + 8, v + R * 0.34], [u + R * 0.55, v + R * 0.43]], w: 10 });
    }
  }
  const bridges = [];
  if (type === "river") for (const m of [...mains, ...lanes, ...streets]) {
    if (m.quay) continue;
    const pts = dense2(m.r, 1.5);
    for (let i = 0; i < pts.length; i++) {
      if (wetDist(pts[i]) >= 0) continue;
      let j = i;
      while (j + 1 < pts.length && wetDist(pts[j + 1]) < 0) j++;
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, j + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ex = 5;
      bridges.push({ r: [[a[0] - dx / L * ex, a[1] - dy / L * ex], [b[0] + dx / L * ex, b[1] + dy / L * ex]], w: m.w + 1.5, main: !!m.gate });
      i = j;
    }
  }
  return { R, el, ww, wall, open, noWall, market, cit, plaza, parade, mains, streets, lanes, houses: live, spots, anchors, prisms, fields, greens, districts, rivers, water, planks, bridges, ce, log, inCount, outN, Nin, Nout, minD, reserved, wetDist };
}
function organic(c) {
  const initial = c.grow || {};
  const special = c.style?.startsWith("orc-camp-") || c.ruins || initial.dense === false || initial.paradeFort || initial.imperialFrontage || initial.harborHeadland || initial.churchSquare;
  if (!special && !initial.dense) {
    const layout = settlement(c);
    if (initial.type !== "village" || layout.scale !== "village") {
      return dense(c);
    }
    const layoutName = initial.layout && initial.layout !== "street" ? initial.layout : { rings: "round", terrace: "terrace", shore: "street" }[layout.pattern] ?? "street";
    c = { ...c, grow: {
      ...initial,
      layout: layoutName,
      houseGap: initial.houseGap ?? (layout.lots === "yards" ? 2.8 : 1.25),
      fields: initial.fields ?? 8,
      pattern: layout.pattern,
      scale: layout.scale,
      lots: layout.lots
    } };
    if (c.gen?.temple && !c.landmarks?.some(([, , rule]) => rule === "temple") && !["glade", "farmsteads"].includes(layoutName)) {
      c.landmarks = [...c.landmarks ?? [], ["", "landmark", "temple"]];
    }
  }
  const G = c.grow || {};
  const genBy = { castle: { citadel: 1, walls: 1 }, shrine: { citadel: 1, walls: 0 }, village: { citadel: 0, walls: 0 }, cross: { walls: 1 }, hill: { walls: 1 } }[G.type];
  if (genBy) c.gen = { ...c.gen || {}, ...genBy };
  if (G.walls === 0 && ["road", "cross", "river", "port"].includes(G.type || "road")) c.gen = { ...c.gen || {}, walls: 0 };
  if (G.dense) return dense(c);
  let dens = G.density ?? { farmsteads: 0.1, glade: 0.2 }[G.layout] ?? 0.33, L = null;
  for (let k = 0; k < 6; k++) {
    const first = build3(c, null, dens);
    L = build3(c, first.ce, dens);
    if (L.inCount >= L.Nin * 0.97) break;
    dens *= Math.max(0.6, Math.min(0.95, (L.inCount / L.Nin) ** 0.8));
  }
  if (G.type === "village" && G.minHouses) {
    for (let i = 1; i <= 6 && L.houses.length < G.minHouses; i++) {
      const grow = { ...G, houses: Math.min(60, G.houses + 10 * i), seed: (G.seed ?? "") + "/yards/" + i };
      const cfg = { ...c, grow };
      const density = Math.min(dens, 0.22);
      const next = build3(cfg, build3(cfg, null, density).ce, density);
      if (next.houses.length > L.houses.length) L = next;
    }
  }
  const ok10 = (X) => {
    const C = X.houses.map((h) => [h.q.reduce((a2, p) => a2 + p[0], 0) / h.q.length, h.q.reduce((a2, p) => a2 + p[1], 0) / h.q.length]), n = C.length;
    if (n < 10) return 9;
    const mx = C.reduce((a2, p) => a2 + p[0], 0) / n, my = C.reduce((a2, p) => a2 + p[1], 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (const [x, y] of C) {
      sxx += (x - mx) ** 2;
      syy += (y - my) ** 2;
      sxy += (x - mx) * (y - my);
    }
    const g = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(g), uy = Math.sin(g);
    const sp = (v) => (v.sort((p, q) => p - q), v[Math.floor(n * 0.95)] - v[Math.floor(n * 0.05)]);
    const ratio = sp(C.map(([x, y]) => (x - mx) * ux + (y - my) * uy)) / Math.max(1, sp(C.map(([x, y]) => -(x - mx) * uy + (y - my) * ux)));
    return Math.max(ratio / 1.4, X.outN / n / 0.25);
  };
  if (G.stretch == null && G.type !== "village" && ok10(L) < 1.04) {
    const own = c.grow, O = own.outside ?? 0.3;
    const tries = [{ stretch: 1.5 }, { stretch: 1.8 }, { stretch: 2.1 }, { stretch: 1.8, outside: O + 0.12 }];
    let best = L, bestT = null;
    for (const t of tries) {
      c.grow = { ...own, ...t };
      let d2 = dens, L2 = null;
      for (let k = 0; k < 6; k++) {
        const first = build3(c, null, d2);
        L2 = build3(c, first.ce, d2);
        if (L2.inCount >= L2.Nin * 0.97) break;
        d2 *= Math.max(0.6, Math.min(0.95, (L2.inCount / L2.Nin) ** 0.8));
      }
      if (ok10(L2) > ok10(best)) {
        best = L2;
        bestT = t;
      }
      if (ok10(L2) >= 1.04) break;
    }
    c.grow = own;
    L = best;
    if (bestT) L.log.push(`город-блин — ${Object.entries(bestT).map(([k, v]) => `${k} ${+v.toFixed(2)}`).join(", ")}`);
  }
  const center = L.spots.find((s) => s.lm.rule === "center");
  if (center) {
    const d = Math.hypot(center.c[0] - L.ce[0], center.c[1] - L.ce[1]);
    if (d > 18) L.log.push(`«${center.lm.name}» в ${d.toFixed(0)} м от середины`);
  }
  if (G.imperialFrontage === -1 || G.imperialFrontage === 1) imperialFrontage(L, G.imperialFrontage);
  const a = (G.axis ?? 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const T = (r) => r.map(([u, v]) => [+(u * ca - v * sa).toFixed(2), +(-(u * sa + v * ca)).toFixed(2)]);
  const poly = (list) => list.map((r) => [ring2(T(r))]);
  const lines = (list) => list.map((m) => ({ type: "LineString", width: m.w, coordinates: T(m.r) }));
  const buildings = [...L.houses.map((h) => h.q), ...L.anchors];
  const N = buildings.length;
  const nh = L.houses.length, mons = L.spots.filter((s) => s.lm.rule !== "temple"), tem = L.spots.filter((s) => s.lm.rule === "temple");
  const fixedLm = [...mons.map((s, i) => ({ name: s.lm.name, b: nh + i })), ...tem.map((s, i) => ({ name: s.lm.name, b: N + i }))];
  const E = L.R * 8;
  const dn = c.districts || [];
  const town = G.scale === "village" && G.type === "village" ? {
    type: "Feature",
    id: "town",
    dense: 1,
    scale: G.scale,
    pattern: G.pattern,
    lots: G.lots,
    outline: T(L.wall),
    gates: [],
    sites: tem.map((s, i) => ({ kind: "cathedral", b: N + i, r: T(L.prisms[i]), p: T([s.c])[0], front: T([[0, 1]])[0], L: s.L - 6, W: s.W - 3 }))
  } : L.open || L.noWall ? null : {
    type: "Feature",
    id: "town",
    walls: 1,
    outline: T(L.wall),
    gates: L.mains.filter((m) => m.gate).map((m) => ({ p: T([m.gate.p])[0], dir: T([m.gate.dir])[0], w: m.w, main: m.gate.main ? 1 : 0 }))
  };
  return {
    type: "FeatureCollection",
    features: [
      { type: "Feature", id: "values", ...c.provId != null ? { provId: c.provId } : {}, roadWidth: 5, towerRadius: 7, wallThickness: 8, riverWidth: L.ww || 18, generator: "organic", ...L.frontage ? { frontage: L.frontage } : {} },
      ...town ? [town] : [],
      { type: "Polygon", id: "earth", coordinates: [ring2(T([[-E, -E], [E, -E], [E, E], [-E, E]]))] },
      { type: "GeometryCollection", id: "roads", geometries: lines([...L.mains, ...L.lanes, ...L.streets]) },
      { type: "GeometryCollection", id: "walls", geometries: (L.open ? [L.cit] : L.noWall ? [L.cit] : [L.wall, L.cit]).filter(Boolean).map((w, i) => ({ type: "Polygon", width: i || L.open ? 6 : 8, coordinates: [ring2(T(w))] })) },
      { type: "GeometryCollection", id: "rivers", geometries: lines(L.rivers) },
      { type: "GeometryCollection", id: "planks", geometries: lines(L.planks) },
      { type: "GeometryCollection", id: "bridges", geometries: lines(L.bridges) },
      { type: "MultiPolygon", id: "buildings", coordinates: poly(buildings) },
      { type: "MultiPolygon", id: "prisms", coordinates: poly(L.prisms) },
      { type: "MultiPolygon", id: "squares", coordinates: poly([L.plaza, L.market, L.parade].filter(Boolean)) },
      { type: "MultiPolygon", id: "greens", coordinates: poly(L.greens) },
      { type: "MultiPolygon", id: "fields", coordinates: poly(L.fields) },
      { type: "MultiPoint", id: "trees", coordinates: [] },
      { type: "GeometryCollection", id: "districts", geometries: L.districts.map((d, i) => ({ type: "Polygon", name: dn[i] || "", coordinates: [ring2(T(d))] })) },
      { type: "MultiPolygon", id: "water", coordinates: poly(L.water) },
      { type: "Feature", id: "landmarks", items: fixedLm }
    ]
  };
}
export {
  KINDS,
  MON_SIZE,
  organic as layout
};
