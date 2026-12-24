import assert from 'node:assert/strict';
import test from 'node:test';
import { SPOTS, LISTS, ADM, ZONES, zonesOf, CITIES, COUNTRIES, FLAGS, REGIONS, RIVERS, SOVS, currency, geo } from '../src/data';
import { details, nameOf } from '../src/logic/answer';
import { age, countFound, isFound, learn, medalOf, nextMedal, toReview, type Mem } from '../src/logic/collection';
import { percent, progress } from '../src/logic/progress';
import { bonus, buildCollection, buildGame, computeCount, computePlaces, placeCount, tierOf, questionCount, levelsOf, MODES, summary } from '../src/logic/game';
import { fit, hitShape, near, px, shapes, unpx, wrap } from '../src/logic/geo';
import { scene } from '../src/map/spec';
import type { Diff, Mode, Pt } from '../src/types';
const WORLD = geo('monde'), SOVGEO = geo('contestes'), RIVGEO = geo('fleuves');
const M: Mode[] = ['drapeau', 'capitale', 'pays', 'fleuve', 'devise', 'ville', 'dept', 'usa', 'mix', 'pref', 'sspref', 'villefr', 'alsace', 'rues', 'metro', 'lbreg', 'lbville', 'usville', 'jppref', 'jpville'], D: Diff[] = ['facile', 'normal', 'difficile', 'souverainete'];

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
  for (const m of MODES) { assert.equal(zonesOf(m).length, 1, m); assert.equal(levelsOf(m).includes('souverainete'), m === 'pays', m); for (const d of D) assert.equal(questionCount(m, zonesOf(m)[0].id, d) > 0, levelsOf(m).includes(d), m + d); }
});
test('départements, États et mélange', () => {
  const dg = new Set(geo('divisions').features.map((f) => f.properties!.id));
  for (const a of ADM.filter((x) => x.g !== 'LB')) assert.ok(dg.has(a.id) && a.n.fr && a.n.en && a.pop > 0 && a.area > 0 && a.pt, a.id);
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
  assert.equal(progress({}, 'france').total, 101 + 101 + 334 + 1048 + 239 + 400 + 326); for (const m of ['dept', ...Object.keys(LISTS)] as Mode[]) assert.equal(zonesOf(m).length, 1, m);
  for (const m of ['dept', 'pref', 'sspref', 'villefr'] as Mode[]) assert.ok(buildGame(m, zonesOf(m)[0].id, 'difficile').active.length > 95);
});

const rngOf = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
/** Lieux d'un mode, du plus connu au plus rare. */
const ranked = (m: Mode) => { const l = [...buildCollection(m, zonesOf(m)[0].id).questions].sort((a, b) => a.r - b.r); return new Map(l.map((x, i) => [x.id, tierOf(i, l.length)])); };
const cont = (c: string) => REGIONS.find((r) => r.kind === 'c' && r.m.includes(c))!.id;

test('collection : mémoire, médailles et pourcentages', () => {
  const a = learn(undefined, [['x', true], ['y', false]]); assert.equal(a.fresh, 1); assert.ok(isFound(a.mem, 'x') && !isFound(a.mem, 'y') && toReview(a.mem, 'y'));
  const b = learn(a.mem, [['x', false], ['y', true]]); assert.equal(b.fresh, 1); assert.ok(isFound(b.mem, 'x') && toReview(b.mem, 'x') && !toReview(b.mem, 'y')); assert.equal(age(b.mem, 'x'), 1);
  assert.equal(countFound(b.mem), 2); assert.equal(a.mem.g, 1);
  assert.deepEqual([[24, 50], [25, 50], [37, 50], [38, 50], [45, 50], [9, 10], [8, 10]].map(([good, total]) => medalOf({ good, total })), [0, 1, 1, 2, 3, 3, 2]);
  const res = { good: 30, total: 50, time: 1, bonus: 0 };
  assert.deepEqual(nextMedal(undefined, res), { medal: 2, miss: 8 }); assert.deepEqual(nextMedal({ ...res, good: 40 }, res), { medal: 3, miss: 15 }); assert.equal(nextMedal({ ...res, good: 46 }, res), null);
  assert.equal(percent({ done: 0, total: 899 }, 'fr'), '0\u00a0%'); assert.equal(percent({ done: 1, total: 2549 }, 'fr'), '0,1\u00a0%'); assert.equal(percent({ done: 30, total: 899 }, 'en'), '3.3%'); assert.equal(percent({ done: 898, total: 899 }, 'en'), '99%'); assert.equal(percent({ done: 5, total: 5 }, 'en'), '100%');
  assert.deepEqual(progress({ ville: a.mem }, 'ville'), { done: 1, total: 899 });
  for (const m of MODES) assert.equal(placeCount(m, zonesOf(m)[0].id), computePlaces(m, zonesOf(m)[0].id), m);
});
test('le niveau dose la notoriété et varie les continents', () => {
  for (const m of ['ville', 'pays', 'fleuve', 'metro', 'mix'] as Mode[]) {
    const tier = ranked(m), z = zonesOf(m)[0].id, rnd = rngOf(7), part = (d: Diff) => { const n = [0, 0, 0]; for (let i = 0; i < 12; i++) for (const q of buildGame(m, z, d, undefined, rnd).questions) n[tier.get(q.id)!]++; const t = n[0] + n[1] + n[2]; return n.map((x) => x / t); };
    const f = part('facile'), h = part('difficile'); assert.ok(f[0] > 0.7 && f[2] === 0, m + f); assert.ok(h[0] < 0.25 && h[2] > 0.4, m + h);
  }
  const rnd = rngOf(3);
  for (let i = 0; i < 20; i++) for (const m of ['ville', 'pays', 'fleuve'] as Mode[]) for (const [d, n] of [['facile', 4], ['normal', 9]] as [Diff, number][]) {
    const by: Record<string, number> = {}, per: Record<string, number> = {};
    for (const q of buildGame(m, 'monde', d, undefined, rnd).questions) { const c = m === 'pays' ? q.id : m === 'ville' ? CITIES.find((x) => x.id === q.id)!.co : RIVERS.find((x) => x.id === q.id)!.co[0]; by[cont(c)] = (by[cont(c)] ?? 0) + 1; per[c] = (per[c] ?? 0) + 1; }
    assert.ok(Math.max(...Object.values(by)) <= n, m + d + JSON.stringify(by)); if (d === 'facile') assert.ok(Math.max(...Object.values(per)) <= 2, m + JSON.stringify(per));
  }
});
test('rejouer apporte du nouveau et ramène les lieux ratés', () => {
  for (const m of ['ville', 'pays', 'fleuve', 'metro', 'rues', 'usa'] as Mode[]) {
    const z = zonesOf(m)[0].id, rnd = rngOf(11), total = placeCount(m, z); let mem: Mem | undefined, prev: string[] = [], back = 0, g = 0;
    const got: number[] = [];
    for (; g < 90 && countFound(mem) < total; g++) {
      const ids = buildGame(m, z, 'difficile', mem, rnd).questions.map((q) => q.id); assert.equal(new Set(ids).size, ids.length);
      if (g > 2) back += prev.filter((x) => ids.includes(x)).length;
      const l = learn(mem, ids.map((id) => [id, rnd() < 0.6])); mem = l.mem; prev = Object.keys(mem.s).filter((id) => toReview(mem, id)); got.push(l.fresh);
    }
    assert.equal(countFound(mem), total, `${m} : ${countFound(mem)}/${total} en ${g} parties`); assert.ok(back > 0, m);
    if (total > 300) assert.ok(got[1] >= 15, m + got);
    console.log(`# ${m} : ${total} lieux trouvés en ${g} parties, gains ${got.slice(0, 8).join(' ')}`);
  }
});
test('carte de collection', () => {
  for (const m of MODES) {
    const z = zonesOf(m)[0].id, all = buildCollection(m, z).questions, mem = learn(undefined, all.slice(0, 5).map((q) => [q.id, true])).mem, c = buildCollection(m, z, mem);
    assert.equal(c.questions.length, placeCount(m, z)); assert.ok(c.found!.length >= 5 && c.found!.every((x) => c.active.includes(x)), m); assert.ok(isFound(mem, c.questions[4].id));
    const s = scene(c, []); assert.ok(JSON.stringify(s.layers).includes('"case"'), m); for (const l of s.layers) assert.ok(s.sources[l.source], m + l.id);
  }
});

// --- 1.5.0 : proximité, Arcade, Grand mélange, repères
import { closeness, neighbours } from '../src/logic/proximity';
import { choice, chosen, shownAt, LIVES, makeRun, MIXED, OPT_IN, PICKS } from '../src/logic/run';
import { bonus as pts15, buildGame as build15, MODES as MODES15 } from '../src/logic/game';
import { zonesOf as zones15 } from '../src/data';
import { scene as scene15 } from '../src/map/spec';

const ask15 = (mode: any, id: string) => { const g = build15(mode, zones15(mode)[0].id, 'normal'); return [g, { ...g.questions[0], id, answers: [id] }] as const; };
test('proximité : le voisin garde la moitié des points, un lieu lointain rien', () => {
  const [g, q] = ask15('pays', 'FRA');
  assert.ok(neighbours('poly', 'FRA', 'DEU'));
  assert.ok(!neighbours('poly', 'FRA', 'POL'));
  assert.equal(closeness(g, q, 'DEU', [13, 52]).part, 0.5);
  assert.equal(closeness(g, q, 'BRA', [-47, -22]).part, 0, 'la Guyane ne rend pas Rio proche');
  assert.equal(closeness(g, q, 'JPN', [138, 36]).part, 0);
  const [m, s] = ask15('metro', build15('metro', zones15('metro')[0].id, 'normal').questions[0].id);
  assert.ok(closeness(m, s, 'x', [2.35, 48.86]).km < 40);
});
test('points : une erreur proche vaut moins que la même réponse juste', () => {
  const o = { seconds: 5, r: 0.5 };
  assert.ok(pts15({ ...o, ok: true }) > pts15({ ...o, ok: false, part: 0.5 }));
  assert.ok(pts15({ ...o, ok: false, part: 0.5 }) > pts15({ ...o, ok: false, part: 0.25 }));
  assert.equal(pts15({ ...o, ok: false }), 0);
  assert.equal(pts15({ ...o, ok: false, part: 0 }), 0);
});
test('Arcade : sans fin, dans tous les modes, sans répétition rapprochée', () => {
  for (const mode of MODES15) {
    const run = makeRun(mode, 'arcade', {});
    assert.equal(run.lives, LIVES);
    const ids = Array.from({ length: 120 }, (_, i) => run.at(i).q.id);
    const some = Math.min(50, placeCount(mode, zonesOf(mode)[0].id) - 1); assert.equal(new Set(ids.slice(0, some)).size, some, mode);
    for (let i = 1; i < ids.length; i++) assert.notEqual(ids[i], ids[i - 1], mode + ' ' + i);
  }
});
test('Grand mélange : 10 questions, seulement les modes cochés, tous différents si possible', () => {
  const run = makeRun('melange', 'quiz', {});
  assert.equal(run.total, MIXED);
  const kinds = Array.from({ length: MIXED }, (_, i) => run.at(i).game).map((g) => g.diff === 'souverainete' ? 'souverainete' : g.mode);
  assert.equal(new Set(kinds).size, Math.min(MIXED, PICKS.length));
  const two = makeRun('melange', 'arcade', {}, ['drapeau', 'metro']);
  for (let i = 0; i < 60; i++) assert.ok(['drapeau', 'metro'].includes(two.at(i).game.mode));
  const one = makeRun('melange', 'quiz', {}, ['souverainete']);
  assert.equal(new Set(Array.from({ length: 10 }, (_, i) => one.at(i).q.id)).size, 10);
});
test('repères : présents sur demande, sans rivières en mode Fleuves', () => {
  for (const mode of MODES15) {
    const g = build15(mode, zones15(mode)[0].id, 'facile');
    assert.ok(!scene15(g, []).layers.some((l) => l.id === 'gr'));
    const on = scene15(g, [], true).layers.map((l) => l.id);
    if (mode === 'fleuve') assert.ok(!on.includes('ge') && on.includes('gr'));
    if (mode === 'pays') assert.ok(on.includes('ge') && on.includes('gr') && on.includes('gl'));
  }
});

// --- 1.6.0 : parties partagées
import { decode, encode, findCode } from '../src/logic/share-code';
import { levelsOf as levels16 } from '../src/logic/game';
import type { Level } from '../src/types';

const res16 = { good: 7, total: 10, time: 93, bonus: 1234 };
const see16 = (r: ReturnType<typeof makeRun>, n: number) => Array.from({ length: n }, (_, i) => { const s = r.at(i); return [s.q.id, s.leg, s.game.mode, s.game.diff, s.game.active.join()].join('|'); });
test('partie partagée : mêmes questions et mêmes cartes, quelle que soit la collection', () => {
  const all: [Mode | 'melange', Level][] = [...MODES15.flatMap((m) => [...levels16(m), 'arcade' as const].map((d): [Mode, Level] => [m, d])), ['melange', 'quiz'], ['melange', 'arcade']];
  let longest = 0;
  for (const [m, d] of all) {
    const col: any = {};
    if (m !== 'melange') { const g = build15(m, zones15(m)[0].id, 'normal'); col[m] = learn(undefined, g.questions.map((q): [string, boolean] => [q.id, true])).mem; }
    const a = makeRun(m, d, col), n = a.total ?? 20, mine = see16(a, n), code = encode(a.plan(), res16), x = decode(code);
    assert.ok(typeof x === 'object', `${m} ${d}`);
    assert.deepEqual(x.foe, res16);
    assert.deepEqual(see16(makeRun(x.mode, x.level, {}, x.picks, x.seed, x.legs), n), mine, `${m} ${d}`);
    if (d === 'arcade') { const more = () => see16(makeRun(x.mode, x.level, {}, x.picks, x.seed, x.legs), 100); assert.deepEqual(more(), more(), 'la suite est la même pour tous'); }
    const again = makeRun(x.mode, x.level, {}, x.picks, x.seed, x.legs); see16(again, n);
    assert.equal(encode(again.plan(), res16), code, 'repartager donne le même code');
    longest = Math.max(longest, code.length);
  }
  assert.ok(longest < 200, String(longest));
});
test('partie partagée : le mélange garde la sélection', () => {
  const a = makeRun('melange', 'arcade', {}, ['drapeau', 'metro']); a.at(3);
  const x = decode(encode(a.plan(), res16)); assert.ok(typeof x === 'object'); assert.deepEqual(x.picks, ['drapeau', 'metro']);
  const b = makeRun(x.mode, x.level, {}, x.picks, x.seed, x.legs); for (let i = 0; i < 40; i++) assert.ok(['drapeau', 'metro'].includes(b.at(i).game.mode));
});
test('codes abîmés : refusés sans planter', () => {
  const code = encode(makeRun('ville', 'normal', {}).plan(), res16);
  assert.equal(findCode(`Salut ! https://exemple.fr/x.html#p=${code}\nà toi`), code);
  assert.equal(findCode(`cartequestion://p/${code}`), code); assert.equal(findCode(` ${code} `), code); assert.equal(findCode('bonjour à tous'), null);
  for (const c of ['', 'z', 'abc', code.slice(0, -1), code.slice(0, 30), code.slice(1), code + 'A']) assert.equal(decode(c), 'bad', c);
  for (let i = 0; i < code.length; i++) { const x = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1); assert.equal(typeof decode(x), 'string', String(i)); }
});

import { duelOf, keepDuel } from '../src/store';
test('invitation : partie sans score, comparée ensuite', () => {
  const x = decode(encode(makeRun('pays', 'facile', {}).plan())); assert.ok(typeof x === 'object'); assert.equal(x.foe, undefined);
  const a = { good: 7, total: 10, time: 60, bonus: 900 }, b = { good: 6, total: 10, time: 60, bonus: 1000 };
  assert.equal(duelOf(a, b, false), 'win'); assert.equal(duelOf(a, b, true), 'lose'); assert.equal(duelOf(a, a, false), 'tie');
  let l = keepDuel(undefined, 5, a); assert.equal(keepDuel(l, 5, b), l); for (let i = 10; i < 60; i++) l = keepDuel(l, i, b); assert.equal(Object.keys(l).length, 30); assert.ok(l.s59 && !l.s5);
});

// --- 1.7.0 : moins de répétitions, difficulté progressive
import { ENTRY } from '../src/logic/run';
import { learnAll } from '../src/logic/collection';
/** Joue des parties à la suite et mesure la part de lieux déjà vus à la partie précédente. */
const repeats = (mode: Mode | 'melange', level: Level, games: number) => {
  let col: any = {}, prev = new Set<string>(), again = 0, n = 0;
  const rnd = rngOf(5);
  for (let g = 0; g < games; g++) {
    const run = makeRun(mode, level, col, undefined, 1000 + g), seen: [Mode, string, boolean][] = [], now = new Set<string>();
    for (let i = 0; i < (run.total ?? 18); i++) { const s = run.at(i), k = s.game.mode + s.q.id; now.add(k); n++; if (prev.has(k)) again++; if (s.game.diff !== 'souverainete') seen.push([s.game.mode, s.q.id, rnd() < 0.7]); }
    prev = now; col = learnAll(col, seen).col;
  }
  return again / n;
};
test('deux parties de suite ne se ressemblent pas', () => {
  for (const m of ['pays', 'drapeau', 'capitale', 'ville', 'fleuve', 'dept', 'metro', 'alsace', 'usa'] as Mode[]) for (const d of ['facile', 'normal', 'arcade'] as Level[]) {
    if (m === 'usa' && d !== 'facile') continue; // 51 lieux seulement
    const x = repeats(m, d, 8); assert.ok(x < 0.06, `${m} ${d} : ${x}`);
  }
  assert.ok(repeats('melange', 'quiz', 8) < 0.05);
});
test('Arcade : la difficulté monte au fil des questions', () => {
  for (const m of MODES15) {
    const l = [...buildCollection(m, zonesOf(m)[0].id).questions].sort((a, b) => a.r - b.r), rank = new Map(l.map((x, i) => [x.id, i / l.length])), part = [0, 0, 0];
    for (let g = 0; g < 10; g++) { const run = makeRun(m, 'arcade', {}, undefined, 50 + g); for (let i = 0; i < 30; i++) part[Math.floor(i / 10)] += rank.get(run.at(i).q.id)! / 100; }
    assert.ok(part[0] < part[1] && part[1] < part[2], m + part); assert.ok(part[0] < 0.36, m + part);
  }
});
test('Grand mélange : les lieux contestés et les modes difficiles arrivent plus tard', () => {
  for (let g = 0; g < 60; g++) {
    const run = makeRun('melange', 'arcade', {}, undefined, g), kinds: string[] = [];
    for (let i = 0; i < 60; i++) { const s = run.at(i), p = s.game.diff === 'souverainete' ? 'souverainete' : s.game.mode; kinds.push(p); assert.ok(ENTRY[p] <= i / 40 + 1e-9, `${p} à la question ${i + 1}`); if (i) assert.notEqual(kinds[i - 1], p); }
    assert.equal(new Set(kinds).size, PICKS.length);
    for (let i = 1; i < 12; i++) { const a = run.at(i).q.answers, b = run.at(i - 1).q.answers; if (a.length < 4 && b.length < 4) assert.ok(!a.some((x) => b.includes(x))); }
  }
});
test('partage : les anciens liens d’Arcade sont refusés, les autres marchent toujours', () => {
  const a = encode(makeRun('pays', 'arcade', {}).plan()), f = encode(makeRun('pays', 'facile', {}).plan());
  assert.equal('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef'.indexOf(a[0]) >> 2, 7); assert.equal('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef'.indexOf(f[0]) >> 2, 5);
  assert.equal(typeof decode('FgOds-3zlAYCgDIAEYCUUYrg6mrbQM-FPA0az'), 'object', 'lien créé avec la 1.6.0');
});

test('Liban : districts et villes au bon endroit', () => {
  const g = buildGame('lbreg', 'lb-reg', 'difficile'), h = scene(g, []).hit, lb = ADM.filter((a) => a.g === 'LB');
  assert.equal(lb.length, 26); assert.deepEqual(lb.filter((a) => h(a.pt, 9, 'LB') !== a.id).map((a) => a.id), []);
  for (const a of lb) assert.ok(a.n.fr && a.n.en && a.gov && a.area > 0, a.id);
  assert.ok(neighbours('adm', 'LB-TYR', 'LB-BIN')); assert.ok(!neighbours('adm', 'LB-TYR', 'LB-TRI'));
  for (const [id] of LISTS.lbville!) { const s = SPOTS[id], x = h(s.p, 11, 'LB'); assert.ok(x === s.d || closeness(g, { ...g.questions[0], answers: [s.d!] }, 'x', s.p).km < 1.5, `${s.n} ${x} ${s.d}`); }
  for (const m of ['lbreg', 'lbville'] as Mode[]) { const y = buildGame(m, zonesOf(m)[0].id, 'normal'), v = scene(y, zonesOf(m)[0].m, true); assert.ok(v.sources.local && v.layers.every((l) => v.sources[l.source])); for (const q of y.questions) assert.ok(details(y, q, 'fr').facts.length >= 2); }
});
test('villes des États-Unis : dans le bon État', () => {
  const g = buildGame('usa', 'us-tout', 'difficile'), all = { ...g, active: ADM.filter((a) => a.g === 'US').map((a) => a.id) }, h = scene(all, []).hit;
  assert.ok(LISTS.usville!.length > 200); assert.equal(LISTS.usville!.filter(([id]) => SPOTS[id].s === 1).length, 50);
  const off = LISTS.usville!.filter(([id]) => h(SPOTS[id].p, 9, 'US') !== SPOTS[id].d && closeness(all, { ...g.questions[0], answers: [SPOTS[id].d!] }, 'x', SPOTS[id].p).km > 12).map(([id]) => SPOTS[id].n);
  assert.deepEqual(off, []);
  assert.equal(new Set(LISTS.usville!.map(([id]) => SPOTS[id].n)).size, LISTS.usville!.length, 'homonymes');
});
test('Grand mélange : le Liban et le Japon sont décochés par défaut', () => {
  const s: any = { best: {}, col: {} };
  assert.deepEqual(OPT_IN, ['lbreg', 'lbville', 'jppref', 'jpville']); assert.deepEqual(chosen(s), PICKS.filter((p) => !OPT_IN.includes(p)));
  assert.deepEqual(chosen({ ...s, off: ['pays'] }), PICKS.filter((p) => p !== 'pays' && !OPT_IN.includes(p)));
  assert.deepEqual(chosen({ ...s, ...choice(PICKS) }), PICKS); assert.deepEqual(chosen({ ...s, ...choice(['lbville']) }), ['lbville']); assert.deepEqual(chosen({ ...s, ...choice([]) }), []);
});

test('Arcade : peu de points au début, puis de plus en plus', () => {
  assert.equal(shownAt(0), 20); assert.equal(shownAt(40), 100);
  for (const m of ['ville', 'fleuve', 'villefr', 'pref', 'sspref', 'alsace', 'rues', 'metro', 'lbville', 'usville', 'jpville'] as Mode[]) {
    const run = makeRun(m, 'arcade', {}), l = [0, 5, 10, 20, 35, 60].map((i) => run.at(i).game.active.length);
    assert.ok(l[0] <= 20 && l[0] >= 12, `${m} ${l}`); assert.ok(l[5] > 2 * l[0], `${m} ${l}`);
    for (let i = 0; i < 40; i++) { const { game, q } = run.at(i); assert.ok(q.answers.every((a) => game.active.includes(a))); }
  }
  assert.equal(makeRun('ville', 'normal', {}).at(0).game.active.length, 100);
});

test('Japon : préfectures et villes au bon endroit', () => {
  const jp = ADM.filter((a) => a.g === 'JP'), g = buildGame('jppref', 'jp-pref', 'difficile'), h = scene(g, []).hit;
  assert.equal(jp.length, 47); assert.equal(g.active.length, 47);
  assert.deepEqual(jp.filter((a) => h(a.pt, 9, 'JP') !== a.id || !a.n.fr || !a.n.en || !a.cap || !a.isle || !(a.pop > 4e5) || !(a.area > 1500)).map((a) => a.id), []);
  assert.ok(neighbours('adm', 'JP-13', 'JP-14')); assert.ok(!neighbours('adm', 'JP-13', 'JP-01'));
  const l = LISTS.jpville!; assert.ok(l.length > 200); assert.equal(SPOTS[l[0][0]].n, 'Tokyo');
  assert.equal(l.filter(([id]) => SPOTS[id].s === 1).length, 46);
  assert.deepEqual(l.filter(([id]) => h(SPOTS[id].p, 10, 'JP') !== SPOTS[id].d && closeness(g, { ...g.questions[0], answers: [SPOTS[id].d!] }, 'x', SPOTS[id].p).km > 6).map(([id]) => SPOTS[id].n), []);
  assert.equal(new Set(l.map(([id]) => SPOTS[id].n)).size, l.length, 'homonymes');
  assert.ok([...l.map(([id]) => SPOTS[id].n + (SPOTS[id].e ?? '')), ...jp.map((a) => a.n.fr + a.cap!.fr + a.isle!.fr)].every((n) => !/[^\x20-\x7eéèêïôç’'-]/.test(n)), 'lettres absentes de la police');
  for (const m of ['jppref', 'jpville'] as Mode[]) { const y = buildGame(m, zonesOf(m)[0].id, 'normal'), v = scene(y, [], true); assert.ok(v.layers.every((x) => v.sources[x.source])); for (const q of y.questions) assert.ok(details(y, q, 'fr').facts.length >= 3); }
});

// --- 1.9.0 : manches communes
import { nextCode } from '../src/logic/share-code';
import { newSeed, ROUNDS, roundOf } from '../src/logic/run';
const plan19 = (code: string) => { const x = decode(code); assert.ok(typeof x === 'object'); return x; };
const play19 = (code: string) => { const x = plan19(code); return makeRun(x.mode, x.level, {}, x.picks, x.seed, x.legs); };
test('manches : rejouer donne la même suite à tous, où qu’ils arrivent et aussi loin qu’ils aillent', () => {
  for (const [m, d] of [['pays', 'facile'], ['pays', 'souverainete'], ['ville', 'difficile'], ['usa', 'normal'], ['fleuve', 'arcade'], ['melange', 'quiz'], ['melange', 'arcade']] as [Mode | 'melange', Level][]) {
    const host = makeRun(m, d, {}); host.at(host.total ? host.total - 1 : 30);
    let a = encode(host.plan(), res16), b = a;
    for (let k = 2; k <= 5; k++) {
      // A va loin et repartage avec son score ; B s'arrête vite et garde le lien reçu.
      const far = play19(a); far.at(far.total ? far.total - 1 : 70);
      a = nextCode(encode(far.plan(), { good: k, total: 10, bonus: k, time: k }))!; b = nextCode(b)!;
      assert.equal(a, b, `${m} ${d} ${k}`); assert.equal(plan19(a).round, k); assert.equal(plan19(a).foe, undefined);
      const n = far.total ?? 60; assert.deepEqual(see16(play19(a), n), see16(play19(b), n));
    }
  }
});
test('manches : les lieux changent, la suite ne s’arrête jamais et reste rapide', () => {
  const ids = (c: string) => play19(c).plan().legs.flatMap((l) => l.ids.map((i) => l.pick + i));
  for (const [m, d, max] of [['pays', 'facile', 0.05], ['ville', 'normal', 0.05], ['capitale', 'normal', 0.05], ['villefr', 'arcade', 0.1], ['melange', 'quiz', 0.1]] as [Mode | 'melange', Level, number][]) {
    const h = makeRun(m, d, {}); h.at(9); let c = nextCode(encode(h.plan()))!, two: string[] = [], one: string[] = ids(c), same = 0, n = 0;
    for (let k = 0; k < 10; k++) { c = nextCode(c)!; const now = ids(c); for (const i of now) { n++; if (one.includes(i) || two.includes(i)) same++; } two = one; one = now; }
    assert.ok(same / n <= max, `${m} ${d} ${(same / n).toFixed(2)}`);
  }
  let worst = 0;
  for (const [m, d] of [['villefr', 'difficile'], ['melange', 'arcade'], ['pays', 'facile']] as [Mode | 'melange', Level][]) {
    const x = makeRun(m, d, {}, undefined, 5 * ROUNDS + ROUNDS - 2), c = encode(x.plan()), t = Date.now(), last = nextCode(c)!;
    worst = Math.max(worst, Date.now() - t);
    assert.equal(plan19(last).round, ROUNDS); const over = nextCode(last)!; assert.equal(plan19(over).round, 2); assert.equal(over, nextCode(last)); assert.notEqual(over, nextCode(c));
  }
  console.log('manche 32 calculée en', worst, 'ms');
  for (let i = 0; i < 50; i++) assert.equal(roundOf(newSeed()), 1);
});
test('liens de la 1.8.0 : encore lisibles, sans numéro de manche', () => {
  const old = 'EQQRAC94xAcCgE0gF0CVG3ZYbhGBDJiI1AEUz', x = plan19(old); assert.equal(x.round, undefined); assert.equal(nextCode(old), nextCode(old)); assert.equal(typeof plan19(nextCode(old)!).round, 'number');
});
