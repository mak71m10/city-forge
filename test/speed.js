// Где уходит время постройки 3D: await import('/test/speed.js'); await speed() — список функций с долей времени
window.speed = async (n = 25) => {
  const F = window.forge, p = new Profiler({ sampleInterval: 2, maxBufferSize: 200000 }), t = performance.now()
  F.view.build(F.city, true)
  const all = Math.round(performance.now() - t), r = await p.stop(), self = new Map(), total = new Map(), name = (i) => { const f = r.frames[i]; return `${f.name || '~'}:${f.line ?? ''}` }
  for (const s of r.samples) { let k = s.stackId, first = true; const seen = new Set(); while (k !== undefined) { const q = r.stacks[k], a = name(q.frameId); if (first) self.set(a, (self.get(a) ?? 0) + 1); if (!seen.has(a)) { seen.add(a); total.set(a, (total.get(a) ?? 0) + 1) } first = false; k = q.parentId } }
  const show = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([a, v]) => `${((v / r.samples.length) * 100).toFixed(1)}% ${a}`).join('\n')
  return `всего ${all} мс, замеров ${r.samples.length}\nСАМИ\n${show(self)}\nС ВЛОЖЕННЫМИ\n${show(total)}`
}
