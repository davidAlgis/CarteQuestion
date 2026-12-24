import assert from 'node:assert/strict';
import test from 'node:test';
import { SPOTS, LISTS, ADM, ZONES, zonesOf, CITIES, COUNTRIES, FLAGS, REGIONS, RIVERS, SOVS, currency, geo } from '../src/data';
import { details, nameOf } from '../src/logic/answer';
import { progress } from '../src/logic/progress';
import { bonus, buildGame, computeCount, questionCount, levelsOf, MODES, summary } from '../src/logic/game';
import { fit, hitShape, near, px, shapes, unpx, wrap } from '../src/logic/geo';
import { scene } from '../src/map/spec';
import type { Diff, Mode, Pt } from '../src/types';
const WORLD = geo('monde'), SOVGEO = geo('contestes'), RIVGEO = geo('fleuves');
const M: Mode[] = ['drapeau', 'capitale', 'pays', 'fleuve', 'devise', 'ville', 'dept', 'usa', 'mix', 'pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro'], D: Diff[] = ['facile', 'normal', 'difficile', 'souverainete'];

test('données complètes', () => {
  assert.equal(COUNTRIES.length, 195);
  const geo = new Set(WORLD.features.map((f) => f.properties!.id)), sg = new Set(SOVGEO.features.map((f) => f.properties!.id));
  for (const c of COUNTRIES) { assert.ok(geo.has(c.id) && FLAGS[c.id] && c.n.fr && c.n.en && c.cap.fr && c.cap.en && c.pop > 0 && c.area > 0 && c.cur.length, c.id); for (const k of c.cur) assert.ok(currency.get(k), k); }
  for (const s of SOVS) { assert.ok(sg.has(s.id), s.id); if (s.flag) assert.ok(FLAGS[s.id], s.id); }
  const rg = new Set(RIVGEO.features.filter((f) => f.geometry).map((f) => f.properties!.id));
  for (const r of RIVERS) assert.ok(rg.has(r.id) && r.n.fr && r.n.en, r.n.fr);
  for (const c of CITIES) assert.ok(c.n.fr && c.n.en && c.pop > 0, c.n.fr);
});
test('chaque partie possible est valide et répond juste quand on touche la cible', () => {
  let n = 0;
  for (const m of M) for (const r of zonesOf(m)) for (const d of D) {
    const c = questionCount(m, r.id, d);
    assert.equal(c, computeCount(m, r.id, d), 'relancer npm run optimiser');
    if (!c) continue;
    n++;
    const g = buildGame(m, r.id, d);
    assert.equal(g.questions.length, c); assert.equal(new Set(g.questions.map((q) => q.id)).size, c);
    if (d === 'facile') assert.ok(c <= 10); if (d === 'normal') assert.ok(c <= 25); assert.ok(c <= 50);
    const act = new Set(g.active);
    for (const q of g.questions) { assert.ok(q.answers.length); for (const a of q.answers) assert.ok(act.has(a), `${m} ${r.id} ${a}`); for (const l of ['fr', 'en'] as const) { assert.ok(nameOf(g.kind, q.answers[0], l)); details(g, q, l); } }
  }
  assert.equal(n, MODES.length * 3 + 1);
});
test('toucher la position de chaque lieu le sélectionne', () => {
  const run = (m: Mode, r: string, d: Diff, list: { id: string; pt: Pt }[], z: number) => {
    const g = { ...buildGame(m, r, d), active: list.map((x) => x.id) }, h = scene(g, []).hit;
    return list.filter((x) => h(x.pt, z) !== x.id).map((x) => x.id);
  };
  assert.deepEqual(run('pays', 'monde', 'difficile', COUNTRIES, 5), []);
  assert.deepEqual(run('ville', 'monde', 'difficile', CITIES, 6), []);
  const riv = run('fleuve', 'monde', 'difficile', RIVERS, 6); assert.ok(riv.length <= 3, riv.join());
  const sov = run('pays', 'monde', 'souverainete', SOVS, 6); assert.deepEqual(sov, []);
});
test('petits pays, mer et pays inactifs', () => {
  const all = shapes(WORLD), sm = COUNTRIES.filter((c) => c.small).map((c) => ({ id: c.id, pt: c.pt })), act = new Set(COUNTRIES.map((c) => c.id));
  const hit = (p: Pt, z = 4, a = act) => hitShape(p, z, all, a, sm);
  assert.equal(hit([2.3, 48.8]), 'FRA'); assert.equal(hit([12.45, 41.9]), 'VAT'); assert.equal(hit([28.2, -29.5]), 'LSO'); assert.equal(hit([-30, 40]), null);
  assert.equal(hit([34.2, 45.2]), 'UKR'); assert.equal(hit([45, 9.5]), 'SOM'); assert.equal(hit([-13, 24.5]), null); assert.equal(hit([35.8, 33]), 'SYR');
  assert.equal(hit([2.3, 48.8], 4, new Set(['DEU'])), null);
});
test('projection et cadrage', () => {
  const p = unpx(px([12, 34], 3), 3); assert.ok(Math.abs(p[0] - 12) < 1e-6 && Math.abs(p[1] - 34) < 1e-6);
  assert.equal(wrap(190), -170); assert.equal(near(-170, 180), 190);
  for (const r of [...REGIONS, ...ZONES]) for (const [w, h] of [[390, 844], [1280, 720], [844, 390]]) { const v = fit(r.b, w, h, { t: 78, b: 170, s: 14 }); assert.ok(Number.isFinite(v.zoom) && Math.abs(v.center[1]) < 80, r.id); }
});
test('la rareté augmente avec la difficulté', () => {
  const avg = (d: Diff) => { let t = 0, n = 0; for (let i = 0; i < 40; i++) for (const q of buildGame('pays', 'monde', d).questions) { t += q.r; n++; } return t / n; };
  const [a, b, c] = [avg('facile'), avg('normal'), avg('difficile')]; assert.ok(a < b && b < c, `${a} ${b} ${c}`);
});
test('score', () => {
  assert.equal(bonus({ ok: false, seconds: 1, r: 1 }), 0); assert.equal(bonus({ ok: true, seconds: 0, r: 0 }), 100); assert.equal(bonus({ ok: true, seconds: 20, r: 1 }), 150);
  assert.ok(bonus({ ok: true, seconds: 5, r: 0.8 }) > bonus({ ok: true, seconds: 5, r: 0.1 }));
  assert.deepEqual(summary([{ ok: true, seconds: 4, r: 0 }, { ok: false, seconds: 6, r: 0 }]), { good: 1, total: 2, time: 10, bonus: 90 });
});
test('surbrillance et progression', () => {
  const g = buildGame('pays', 'monde', 'difficile'), sc = scene(g, COUNTRIES.map((c) => c.id));
  const n = (m: any) => JSON.parse(sc.hi({ sel: null, good: [], bad: [], ...m })).features;
  assert.equal(n({}).length, 0); assert.deepEqual(n({ sel: 'FRA' }).map((f: any) => [f.properties.k, f.properties.t]), [['s', 'p']]);
  assert.deepEqual(n({ good: ['VAT'], bad: ['ITA'] }).map((f: any) => f.properties.k + f.properties.t), ['gp', 'gd', 'bp']);
  for (const [m, d] of [['fleuve', 'normal'], ['ville', 'normal'], ['pays', 'souverainete']] as [Mode, Diff][]) { const x = buildGame(m, 'monde', d), y = scene(x, []); for (const q of x.questions) assert.ok(JSON.parse(y.hi({ sel: q.answers[0], good: [], bad: [] })).features.length, m + q.id); }
  const p0 = progress({}, 'pays'); assert.deepEqual(p0, { done: 0, total: 4 });
  assert.deepEqual(progress({ 'pays/monde/facile': 1, 'pays/monde/normal': 1, 'pays/asie/facile': 1, 'capitale/monde/facile': 1 }, 'pays'), { done: 2, total: p0.total });
  assert.deepEqual(progress({ 'pays/monde/facile': 1 }, 'pays', 'monde', 'facile'), { done: 1, total: 1 });
  for (const m of MODES) { assert.equal(zonesOf(m).length, 1, m); assert.equal(levelsOf(m).includes('souverainete'), m === 'pays', m); for (const d of D) assert.equal(questionCount(m, zonesOf(m)[0].id, d) > 0, levelsOf(m).includes(d), m + d); }
});
test('départements, États et mélange', () => {
  const dg = new Set(geo('divisions').features.map((f) => f.properties!.id));
  for (const a of ADM) assert.ok(dg.has(a.id) && a.n.fr && a.n.en && a.pop > 0 && a.area > 0 && a.pt, a.id);
  assert.equal(ADM.filter((a) => a.g === 'FRD').length, 101); assert.equal(ADM.filter((a) => a.g === 'FRR').length, 13); assert.equal(ADM.filter((a) => a.g === 'US').length, 51);
  const g = buildGame('mix', 'mx-tout', 'difficile'), h = scene(g, []).hit;
  const bad = ADM.filter((a) => g.active.includes(a.id) && h(a.pt, 8, a.g) !== a.id).map((a) => a.id); assert.deepEqual(bad, []);
  assert.equal(h([-3.5, 48.2], 6, 'FRR'), 'FR-BRE'); assert.equal(h([-4, 48.3], 6, 'FRD'), 'FR-29');
  assert.ok(new Set(buildGame('mix', 'mx-tout', 'facile').questions.map((q) => q.g)).size >= 4);
  assert.ok(buildGame('mix', 'mx-tout', 'facile').questions.every((q) => q.box));
  const d = buildGame('dept', 'fr-metro', 'difficile'), hd = scene(d, []).hit; assert.equal(hd([2.35, 48.86], 8, 'FRD'), 'FR-75'); assert.equal(d.questions.length, 50);
});
test('mode France', () => {
  const n = (m: Mode) => LISTS[m]!.length;
  assert.equal(n('pref'), 101); assert.ok(n('sspref') > 325 && n('sspref') < 340); assert.ok(LISTS.villefr!.every(([i]) => SPOTS[i].h! > 10000) && n('villefr') > 1000); assert.equal(n('rues'), 400); assert.ok(n('metro') > 300);
  assert.equal(new Set(LISTS.pref!.map(([i]) => SPOTS[i].d)).size, 101);
  for (const m of ['pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro'] as Mode[]) for (const z of zonesOf(m)) for (const d of ['facile', 'normal', 'difficile'] as Diff[]) {
    if (!questionCount(m, z.id, d)) continue;
    const g = buildGame(m, z.id, d), s = scene(g, []); assert.ok(g.active.length <= 101, z.id);
    for (const q of g.questions) { const f = m === 'rues' ? geo('rues').features.find((x) => x.properties!.id === q.id)!.geometry as any : null;
      const pts = f ? [SPOTS[q.id].p, ...(f.type === 'LineString' ? [f.coordinates] : f.coordinates).flatMap((l: any) => l.slice(1).map((b: any, i: number) => [(l[i][0] + b[0]) / 2, (l[i][1] + b[1]) / 2]))] : [SPOTS[q.id].p];
      assert.ok(pts.some((x: any) => s.hit(x, f || m === 'metro' ? 16 : 12) === q.id), `${z.id} ${SPOTS[q.id].n}`); assert.ok(JSON.parse(s.hi({ sel: q.id, good: [], bad: [] })).features.length); }
  }
  assert.equal(progress({}, 'france').total, 21); for (const m of ['dept', ...Object.keys(LISTS)] as Mode[]) assert.equal(zonesOf(m).length, 1, m);
  for (const m of ['dept', 'pref', 'sspref', 'villefr'] as Mode[]) assert.ok(buildGame(m, zonesOf(m)[0].id, 'difficile').active.length > 95);
  assert.equal(progress({ 'dept/fr-metro/facile': 1, 'metro/mt-tout/facile': 1, 'usa/us-tout/facile': 1 }, 'france').done, 2);
});
