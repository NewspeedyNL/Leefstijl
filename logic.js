// Pure functies voor de leefstijl-app. Geen DOM, geen opslag: getest met node --test.
export const pad = (n) => String(n).padStart(2, "0");
export const ds = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const pd = (s) => { const [a, b, c] = s.split("-").map(Number); return new Date(a, b - 1, c); };
export const add = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
export const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
export const DAG = ["zo", "ma", "di", "wo", "do", "vr", "za"];
export const MND = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
export const MAAND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
export const nice = (s) => { const d = pd(s); return DAG[d.getDay()] + " " + d.getDate() + " " + MND[d.getMonth()]; };
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Traject
export const weekNo = (start, d) => Math.floor(diff(start, d) / 7) + 1;
export const stepGoal = (steps0, w) => Math.min(10000, steps0 + 500 * Math.max(0, w - 1));
export const walkGoal = (w) => Math.min(60, 10 + 5 * Math.max(0, w - 1)); // afspraak: opbouwen naar 1 uur per dag
export const isInjDay = (start, d) => diff(start, d) >= 0 && diff(start, d) % 7 === 0;
export const nextInj = (start, d) => { const n = diff(start, d); return n <= 0 ? start : add(start, Math.ceil(n / 7) * 7); };
export const doseFor = (w) => (w <= 4 ? "2,5 mg" : "volgens arts");
/** Afgesproken plek is de buik: wissel links en rechts. */
export const nextSite = (lastSite, sites) => (lastSite ? sites[(Math.max(0, sites.indexOf(lastSite)) + 1) % 2] : sites[0]);
export const isKracht = (start, kracht, d) => weekNo(start, d) >= 3 && (kracht || []).includes(pd(d).getDay());

export const CHK = [
  ["vast", "3 vaste maaltijden", "Eventueel fruit of noten eind van de middag, verder niets"],
  ["bord", "Klein bord, kleinere portie", "Durf je portie te verkleinen, stop bij vol"],
  ["kh", "Zeer terughoudend met koolhydraten", "Weinig of geen brood, pasta, rijst, aardappel"],
  ["suiker", "Niets zoets, geen zoetstoffen", "Ook geen light/zero; water, thee, koffie zonder suiker"],
  ["eiwit", "Voeding, geen vulling", "Bij elke maaltijd eiwit en groente"],
];

/** Dagscore: [gehaald, totaal]. */
export function score(day, set, d) {
  const x = day || {}, w = weekNo(set.start, d), meds = set.meds || [], mx = x.med || {};
  let n = CHK.filter((c) => x[c[0]]).length + ((x.water || 0) >= set.water) + ((x.steps || 0) >= stepGoal(set.steps0, w)) + meds.filter((m) => mx[m.id]).length;
  let t = CHK.length + 2 + meds.length;
  if (isKracht(set.start, set.kracht, d)) { t++; n += x.kracht ? 1 : 0; }
  return [n, t];
}

// Gevoel (zelfde schaal en kleuren als Gelukspoor)
export const SMILEYS = [[1, "😞", "slecht"], [2, "🙁", "matig"], [3, "😐", "gewoon"], [4, "🙂", "goed"], [5, "😄", "top"]];
export const KLEUR = { 1: "#C62828", 2: "#EF6C00", 3: "#B0A47A", 4: "#7CB342", 5: "#2E7D32" };
/** Bij stress is hoog slecht: kleur omdraaien. */
export const kleurVoor = (soort, v) => (v ? KLEUR[soort === "stress" ? 6 - v : v] : null);

/** Maand als weken (maandag eerst). maand: 0-11. Cellen: null of { dag, d, v }. */
export function maandKalender(jaar, maand, waarde = () => null) {
  const eerste = new Date(jaar, maand, 1, 12), aantal = new Date(jaar, maand + 1, 0).getDate();
  const cellen = Array((eerste.getDay() + 6) % 7).fill(null);
  for (let d = 1; d <= aantal; d++) { const dag = ds(new Date(jaar, maand, d, 12)); cellen.push({ dag, d, v: waarde(dag) ?? null }); }
  while (cellen.length % 7) cellen.push(null);
  return Array.from({ length: cellen.length / 7 }, (_, i) => cellen.slice(i * 7, i * 7 + 7));
}

export const gem = (a) => { const v = a.filter((x) => typeof x === "number" && !Number.isNaN(x)); return v.length ? Math.round((v.reduce((p, q) => p + q, 0) / v.length) * 10) / 10 : null; };

// Koolhydraten
export const khTotaal = (maaltijden) => (maaltijden || []).reduce((s, m) => s + (Number(m.kh) > 0 ? Number(m.kh) : 0), 0);

/** Haalt { gerecht, kh, zeker, tip } uit het antwoord van Claude (JSON, eventueel met tekst eromheen). */
export function parseKh(antwoord) {
  let o = antwoord;
  if (typeof o === "string") {
    const m = o.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { o = JSON.parse(m[0]); } catch { return null; }
  }
  if (!o || typeof o !== "object") return null;
  const kh = Math.round(Number(String(o.kh ?? "").toString().replace(",", ".")));
  if (!Number.isFinite(kh) || kh < 0 || kh > 1000) return null;
  const s = (v, n) => String(v ?? "").slice(0, n);
  return { gerecht: s(o.gerecht, 80), kh, zeker: ["laag", "midden", "hoog"].includes(o.zeker) ? o.zeker : "midden", tip: s(o.tip, 240) };
}

export const KH_PROMPT = (moment, notitie) =>
  "Je helpt iemand met diabetes type 2 koolhydraten bij te houden. Schat de koolhydraten van deze maaltijd" +
  (moment ? " (" + moment + ")" : "") + (notitie ? ". Omschrijving van de gebruiker: " + notitie : "") +
  '. Antwoord ALLEEN met JSON: {"gerecht": korte naam in het Nederlands, "kh": geschatte grammen koolhydraten als getal, "zeker": "laag" | "midden" | "hoog", "tip": één korte, vriendelijke tip in het Nederlands om minder koolhydraten te eten}. Geen medisch advies over medicatie.';
