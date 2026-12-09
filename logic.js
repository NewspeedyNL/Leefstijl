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
  const r = { gerecht: s(o.gerecht, 80), kh, zeker: ["laag", "midden", "hoog"].includes(o.zeker) ? o.zeker : "midden", tip: s(o.tip, 240) };
  const ew = Math.round(Number(String(o.eiwit ?? "").replace(",", ".")));
  if (o.eiwit != null && o.eiwit !== "" && Number.isFinite(ew) && ew >= 0 && ew <= 500) r.eiwit = ew;
  return r;
}
export const eiwitTotaal = (maaltijden) => (maaltijden || []).reduce((s, m) => s + (Number(m.eiwit) > 0 ? Number(m.eiwit) : 0), 0);

export const KH_PROMPT = (moment, notitie) =>
  "Je helpt iemand met diabetes type 2 koolhydraten bij te houden. Schat de koolhydraten van deze maaltijd" +
  (moment ? " (" + moment + ")" : "") + (notitie ? ". Omschrijving van de gebruiker: " + notitie : "") +
  '. Antwoord ALLEEN met JSON: {"gerecht": korte naam in het Nederlands, "kh": geschatte grammen koolhydraten als getal, "eiwit": geschatte grammen eiwit als getal, "zeker": "laag" | "midden" | "hoog", "tip": één korte, vriendelijke tip in het Nederlands om minder koolhydraten te eten}. Geen medisch advies over medicatie.';

// 5-ploegendienst: een vaste cyclus vanaf een ankerdag. V=vroeg, L=laat, N=nacht, -=vrij.
export const PLOEG = { V: "vroeg", L: "laat", N: "nacht", "-": "vrij", F: "vrij", R: "vrij" };
export const patroon = (s) => String(s || "").toUpperCase().replace(/[^VLNFR-]/g, "").split("").map((c) => PLOEG[c]);
/** Dienst op dag d: wat je zelf koos wint, anders het rooster, anders vrij. */
export function dienstVoor(day, set, d) {
  if (day && day.dienst) return day.dienst;
  const r = set && set.rooster, p = r && r.aan ? patroon(r.patroon) : [];
  if (!p.length || !r.anker) return "vrij";
  const i = diff(r.anker, d) % p.length;
  return p[(i + p.length) % p.length];
}

// Mounjaro (bijsluiter EMA): vergeten dosis binnen 4 dagen alsnog, anders overslaan; minstens 3 dagen tussen doses.
/** Laatste geplande injectiedag op of vóór d, of null vóór de start. */
export const laatsteGepland = (start, d) => (diff(start, d) < 0 ? null : add(start, Math.floor(diff(start, d) / 7) * 7));
/** Stand van de geplande dosis: null | 'gedaan' | 'vandaag' | 'inhalen' | 'overslaan', met dagen te laat. */
export function dosisStatus(start, injDatums, d) {
  const g = laatsteGepland(start, d);
  if (!g) return null;
  if ((injDatums || []).some((x) => diff(g, x) >= -3 && diff(x, d) >= 0)) return { s: "gedaan", te: 0 };
  const te = diff(g, d);
  return { s: te === 0 ? "vandaag" : te <= 4 ? "inhalen" : "overslaan", te };
}
/** Paren injecties die minder dan 3 dagen uit elkaar liggen. */
export const teDichtBij = (datums) => { const a = [...(datums || [])].sort(); return a.slice(1).filter((x, i) => diff(a[i], x) < 3); };
/** Hoe lang al op de huidige dosis, en de volgende stap volgens de bijsluiter (alleen ter info; de arts beslist). */
export function dosisOpbouw(log, d) {
  const l = (log || []).filter((x) => x.d <= d).sort((a, b) => (a.d < b.d ? -1 : 1));
  if (!l.length) return null;
  const getal = (x) => +String(x.mg).replace(",", "."), mg = getal(l.at(-1)), anders = l.findLastIndex((x) => getal(x) !== mg);
  const sinds = l[anders + 1].d;
  const weken = Math.floor(diff(sinds, d) / 7) + 1;
  return { mg, weken, volgende: weken > 4 && mg < 15 ? mg + 2.5 : null };
}

// Water
/** Drinkmomenten verdeeld over de wakkere uren van de dienst (ontbijt tot 1 uur voor slapen). */
export function waterPlan(tijden, glazen) {
  const m = (t) => { const [h, mi] = t.split(":").map(Number); return h * 60 + mi; };
  const van = m(tijden.ontbijt); let tot = m(tijden.slapen) - 60;
  if (tot <= van) tot += 1440;
  const n = Math.max(1, Math.round(glazen)), stap = n > 1 ? (tot - van) / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => { const x = Math.round((van + stap * i) / 15) * 15 % 1440; return pad(Math.floor(x / 60)) + ":" + pad(x % 60); });
}
/** Signaal uitdroging: misselijk (matig/erg), braken of diarree terwijl je onder 75% van je waterdoel zit. */
export const uitdroging = (day, set) => { const x = day || {}; return (+x.mis >= 2 || !!x.braken || !!x.diarree) && (x.water || 0) < set.water * 0.75; };

// Voortgang
export const heeftData = (day) => !!day && Object.keys(day).some((k) => k !== "k" && day[k] !== "" && day[k] !== false && day[k] != null);
/** Niveau 1-5 voor de kalender, of null. soort: voortgang | water | stem | stress | energie | slaap. */
export function niveau(soort, day, set, d) {
  if (!heeftData(day)) return null;
  if (soort === "voortgang") { const [n, t] = score(day, set, d); return Math.min(5, 1 + Math.floor((n / t) * 5)); }
  if (soort === "water") return day.water ? Math.min(5, 1 + Math.floor((day.water / set.water) * 4)) : null;
  return +day[soort] || null;
}
/** Goede dag: minstens 70% van de dagscore. */
export const goedeDag = (day, set, d) => { if (!heeftData(day)) return false; const [n, t] = score(day, set, d); return n / t >= 0.7; };
/** Reeks goede dagen tot en met vandaag (vandaag telt nog niet tegen als hij nog niet gehaald is). */
export function reeks(dagVan, set, vandaag) {
  let d = goedeDag(dagVan(vandaag), set, vandaag) ? vandaag : add(vandaag, -1), n = 0;
  while (diff(set.start, d) >= 0 && goedeDag(dagVan(d), set, d)) { n++; d = add(d, -1); }
  return n;
}

// Export voor arts of diëtist
export const CSV_KOP = ["datum", "dienst", "score", "water_glazen", "stappen", "bewegen_min", "gewicht_kg", "taille_cm", "bloedsuiker", "misselijk", "braken", "diarree", "obstipatie", "stemming", "stress", "energie", "slaap", "uren_slaap", "kh_g", "eiwit_g", "injectie_mg", "prikplek", "notitie"];
/** CSV met ; (Nederlandse Excel), één regel per dag met gegevens. */
export function naarCsv(mem, set) {
  const v = Object.values(mem || {}), dagen = new Set();
  v.forEach((x) => { const m = x && x.k && x.k.match(/^[dfi]-(\d{4}-\d{2}-\d{2})/); if (m) dagen.add(m[1]); });
  const c = (x) => { const s = String(x ?? "").replace(/\r?\n/g, " "); return /[;"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const num = (x) => (x === "" || x == null ? "" : String(x).replace(".", ","));
  const rijen = [...dagen].sort().map((d) => {
    const x = mem["d-" + d] || {}, i = mem["i-" + d], [n, t] = score(x, set, d);
    const fm = v.filter((m) => m && m.k && m.k.startsWith("f-" + d + "-")), kh = khTotaal(fm), ew = eiwitTotaal(fm);
    return [d, dienstVoor(x, set, d), heeftData(x) ? n + "/" + t : "", x.water, x.steps, x.walk, num(x.kg), num(x.taille), num(x.bg), x.mis, x.braken ? 1 : "", x.diarree ? 1 : "", x.obstipatie ? 1 : "", x.stem, x.stress, x.energie, x.slaap, num(x.uren), kh || "", ew || "", i ? num(i.mg) : "", i ? i.site : "", x.note].map(c).join(";");
  });
  return [CSV_KOP.join(";"), ...rijen].join("\n");
}

/** Back-up: alle opgeslagen onderdelen als JSON. */
export const naarBackup = (mem) => JSON.stringify({ app: "leefstijl", v: 1, data: Object.fromEntries(Object.entries(mem || {}).filter(([k, v]) => v && typeof v === "object" && !v.del)) });

/** Leest een back-up of instellingencode. Geeft { sleutel: waarde } of null. Accepteert ook alleen instellingen ({ set: {...} } of losse velden). */
export const leesBackup = (txt) => {
  let o;
  try { o = JSON.parse(String(txt || "").trim()); } catch { return null; }
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const data = o.app === "leefstijl" && o.data && typeof o.data === "object" ? o.data : o.set ? { set: o.set } : "meds" in o || "kg0" in o ? { set: o } : null;
  if (!data) return null;
  const uit = {};
  for (const [k, v] of Object.entries(data)) {
    if (!/^(set|d-\d{4}-\d{2}-\d{2}|[a-z][\w-]{0,60})$/.test(k) || !v || typeof v !== "object" || Array.isArray(v)) continue;
    uit[k] = { ...v, k };
  }
  return Object.keys(uit).length ? uit : null;
};

// Gewicht
/** Voortgang t.o.v. start en streefgewicht. null als start of huidig gewicht ontbreekt. */
export function gewichtVoortgang(kg0, nu, goal) {
  kg0 = +kg0; nu = +nu; goal = +goal;
  if (!(kg0 > 0) || !(nu > 0)) return null;
  const af = Math.round((kg0 - nu) * 10) / 10, pct = Math.round((af / kg0) * 1000) / 10;
  const r = { af, pct, mijlpaal: [15, 10, 5].find((p) => pct >= p) || 0 };
  if (goal > 0 && goal < kg0) { r.rest = Math.max(0, Math.round((nu - goal) * 10) / 10); r.doelPct = Math.max(0, Math.min(100, Math.round(((kg0 - nu) / (kg0 - goal)) * 100))); }
  return r;
}
/** Gemiddeld verlies per week tussen eerste en laatste meting (pts gesorteerd, {d, kg}). */
export const perWeek = (pts) => { if (!pts || pts.length < 2) return null; const dg = diff(pts[0].d, pts.at(-1).d); return dg < 7 ? null : Math.round(((pts[0].kg - pts.at(-1).kg) / dg) * 7 * 10) / 10; };

// Bloedsuiker (mmol/L): richtwaarden bij diabetes type 2 (NHG): 4-8 nuchter / voor maaltijd, onder 4 is een hypo.
export const bgLabel = (v) => { v = +v; return !(v > 0) ? null : v < 4 ? "laag" : v <= 8 ? "goed" : v <= 10 ? "hoog" : "te hoog"; };

// Agenda: wekelijkse injectie als .ics met herinnering
export function injectieIcs(start, tijd = "09:00", nu = new Date()) {
  const [h, m] = String(tijd || "09:00").split(":").map((x) => pad(+x || 0));
  const st = start.replace(/-/g, "") + "T" + h + m + "00", stamp = nu.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Leefstijl//NL", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:injectie-" + start + "@leefstijl", "DTSTAMP:" + stamp, "DTSTART:" + st, "DURATION:PT15M", "RRULE:FREQ=WEEKLY", "SUMMARY:Mounjaro-injectie", "DESCRIPTION:Wekelijkse injectie. Leg hem vast in de app (Injecties).", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Mounjaro-injectie", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
