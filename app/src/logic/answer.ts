import { ADM, SPOTS, CITIES, RIVERS, SOVS, country, currency } from '../data';
import { num, STR } from '../i18n';
import type { Kind, L10n, Lang, Pt } from '../types';
import type { Game, Question } from './game';

const adm = new Map(ADM.map((a) => [a.id, a]));
const river = new Map(RIVERS.map((r) => [r.id, r])), city = new Map(CITIES.map((c) => [c.id, c])), sov = new Map(SOVS.map((s) => [s.id, s]));
const place = (k: Kind, id: string): { n: L10n; pt: Pt } => (k === 'spot' || k === 'street' ? { n: { fr: SPOTS[id].n, en: SPOTS[id].e ?? SPOTS[id].n }, pt: SPOTS[id].p } : k === 'adm' ? adm.get(id)! : k === 'poly' ? country.get(id)! : k === 'river' ? river.get(id)! : k === 'city' ? city.get(id)! : sov.get(id)!);
export const nameOf = (k: Kind, id: string, l: Lang) => place(k, id).n[l];
export const pointOf = (k: Kind, id: string) => place(k, id).pt;
const sq = (n: number) => (n >= 1000 ? Math.round(n) : Math.round(n * 100) / 100);

const ordinal = (n: number, l: Lang) => (l === 'fr' ? (n === 1 ? '1er' : `${n}e`) : `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`);

/** Quelques détails affichés après chaque réponse. */
export function details(g: Game, q: Question, l: Lang): { flag?: string; facts: [string, string][]; note?: string } {
  const t = STR[l], id = q.answers[0];
  if (g.kind === 'spot' || g.kind === 'street') {
    const s = SPOTS[id], f: [string, string][] = [], arr = s.a?.map((x) => ordinal(x, l)).join(', ');
    if (s.d && adm.get(s.d)!.gov) f.push([t.district, adm.get(s.d)!.n[l]], [t.governorate, adm.get(s.d)!.gov![l]]);
    else if (s.d && adm.get(s.d)!.g === 'US') {
      if (s.s) f.push([t.status, t.stateCapital]);
      f.push([t.state, adm.get(s.d)!.n[l]], [t.pop, `${num(s.h!, l)} ${t.hab}`]);
    } else if (s.d && adm.get(s.d)!.g === 'JP') {
      if (s.s) f.push([t.status, t.prefSeat]);
      f.push([t.jpPref, adm.get(s.d)!.n[l]], [t.region, adm.get(s.d)!.isle![l]], [t.pop, `${num(s.h!, l)} ${t.hab}`]);
    } else if (s.d) {
      const d = adm.get(s.d)!;
      if (s.s) f.push([t.status, s.s === 1 ? t.prefecture : t.subprefecture]);
      f.push([t.department, `${d.n[l]} (${d.no})`]);
      if (d.up) f.push([t.region, adm.get(d.up)!.n[l]]);
      f.push([t.pop, `${num(s.h!, l)} ${t.hab}`]);
    } else if (s.m) f.push([s.m.length > 1 ? t.lines : t.line, s.m.join(', ')], [t.arr, arr ?? t.suburb]);
    else { f.push([t.arr, arr!]); if (s.l) f.push([t.len, `${num(s.l, l)} m`]); }
    return { facts: f };
  }
  if (g.kind === 'adm') {
    const a = adm.get(id)!, f: [string, string][] = [];
    if (g.mode === 'mix') f.push([t.country, t.admCountry[a.g]]);
    if (a.no) f.push([t.number, a.no]);
    if (a.cap) f.push([a.g === 'FRD' ? t.prefecture : a.gov || a.isle ? t.seat : t.capital, a.cap[l]]);
    if (a.isle) f.push([t.region, a.isle[l]]);
    if (a.gov) f.push([t.governorate, a.gov[l]]);
    if (a.up) f.push([t.region, adm.get(a.up)!.n[l]]);
    if (a.pop) f.push([t.pop, `${num(a.pop, l)} ${t.hab}`]);
    f.push([t.area, `${num(a.area, l)} km²`]);
    return { facts: f };
  }
  if (g.kind === 'poly') {
    if (g.mode === 'devise') {
      const c = currency.get(q.id)!, names = c.co.map((x) => country.get(x)!.n[l]);
      return { flag: c.co.length === 1 ? id : undefined, facts: [[t.cur, `${c.n[l]} (${c.sym && c.sym !== c.id ? c.sym : c.id})`], [t.countries, names.slice(0, 6).join(', ') + (names.length > 6 ? ` +${names.length - 6}` : '')]] };
    }
    const c = country.get(id)!;
    return { flag: id, facts: [[t.capital, c.cap[l]], [t.pop, `${num(c.pop, l)} ${t.hab}`], [t.area, `${num(sq(c.area), l)} km²`], [t.cur, c.cur.map((x) => currency.get(x)!.n[l]).join(', ')]] };
  }
  if (g.kind === 'river') {
    const r = river.get(id)!, f: [string, string][] = [];
    if (r.len) f.push([t.len, `${num(r.len, l)} km`]);
    if (r.mouth) f.push([t.mouth, r.mouth[l]]);
    f.push([t.countries, r.co.map((x) => country.get(x)?.n[l]).filter(Boolean).slice(0, 6).join(', ')]);
    return { facts: f };
  }
  if (g.kind === 'city') {
    const c = city.get(id)!;
    return { flag: c.co, facts: [[t.country, country.get(c.co)!.n[l]], [t.pop, `${num(c.pop, l)} ${t.hab}`]] };
  }
  const s = sov.get(id)!, f: [string, string][] = [];
  if (s.cap) f.push([t.capital, s.cap[l]]);
  if (s.cur) f.push([t.cur, s.cur[l]]);
  return { flag: s.flag ? id : undefined, facts: f, note: s.info[l] };
}
