import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../logic.js";

const set = { start: "2026-12-15", water: 10, steps0: 4000, kracht: [1, 4], meds: [{ id: "a" }, { id: "b" }] };

test("datums rekenen lokaal", () => {
  assert.equal(L.add("2026-12-31", 1), "2027-01-01");
  assert.equal(L.diff("2026-12-15", "2026-12-22"), 7);
  assert.equal(L.nice("2026-12-15"), "di 15 dec");
});

test("weeknummer en doelen", () => {
  assert.equal(L.weekNo(set.start, "2026-12-15"), 1);
  assert.equal(L.weekNo(set.start, "2026-12-22"), 2);
  assert.equal(L.weekNo(set.start, "2026-12-14"), 0);
  assert.equal(L.stepGoal(4000, 1), 4000);
  assert.equal(L.stepGoal(4000, 30), 10000);
  assert.equal(L.walkGoal(1), 10);
  assert.equal(L.walkGoal(11), 60);
  assert.equal(L.walkGoal(40), 60);
});

test("injectiedagen en dosis", () => {
  assert.ok(L.isInjDay(set.start, "2026-12-22"));
  assert.ok(!L.isInjDay(set.start, "2026-12-23"));
  assert.ok(!L.isInjDay(set.start, "2026-12-08"));
  assert.equal(L.nextInj(set.start, "2026-12-08"), "2026-12-15");
  assert.equal(L.nextInj(set.start, "2026-12-16"), "2026-12-22");
  assert.equal(L.nextInj(set.start, "2026-12-22"), "2026-12-22");
  assert.equal(L.doseFor(4), "2,5 mg");
  assert.equal(L.doseFor(5), "volgens arts");
});

test("prikplek wisselt links/rechts in de buik", () => {
  const s = ["Buik links", "Buik rechts", "Dij links", "Dij rechts"];
  assert.equal(L.nextSite(null, s), "Buik links");
  assert.equal(L.nextSite("Buik links", s), "Buik rechts");
  assert.equal(L.nextSite("Buik rechts", s), "Buik links");
  assert.equal(L.nextSite("onbekend", s), "Buik rechts");
});

test("score telt checks, water, stappen, medicijnen en kracht", () => {
  assert.deepEqual(L.score({}, set, "2026-12-16"), [0, 9]);
  const dag = { vast: true, kh: true, water: 10, steps: 4000, med: { a: true } };
  assert.deepEqual(L.score(dag, set, "2026-12-16"), [5, 9]);
  // maandag in week 3: kracht telt mee
  assert.deepEqual(L.score({ kracht: true }, set, "2027-01-04"), [1, 10]);
});

test("maandkalender begint op maandag", () => {
  const w = L.maandKalender(2026, 11, (d) => (d === "2026-12-15" ? 4 : null));
  assert.equal(w[0][0], null); // 1 dec 2026 is een dinsdag
  assert.equal(w[0][1].dag, "2026-12-01");
  assert.equal(w.flat().find((c) => c && c.dag === "2026-12-15").v, 4);
  assert.ok(w.every((r) => r.length === 7));
});

test("kleur stress is omgedraaid", () => {
  assert.equal(L.kleurVoor("stem", 5), L.KLEUR[5]);
  assert.equal(L.kleurVoor("stress", 5), L.KLEUR[1]);
  assert.equal(L.kleurVoor("stress", null), null);
});

test("koolhydraten: totaal en antwoord van Claude lezen", () => {
  assert.equal(L.khTotaal([{ kh: 20 }, { kh: "15" }, { kh: "" }, { kh: -3 }]), 35);
  assert.deepEqual(L.parseKh('Hier: {"gerecht":"Pasta","kh":"72,4","zeker":"hoog","tip":"Halve portie"}'), { gerecht: "Pasta", kh: 72, zeker: "hoog", tip: "Halve portie" });
  assert.equal(L.parseKh("geen json"), null);
  assert.equal(L.parseKh('{"kh":"veel"}'), null);
  assert.equal(L.parseKh({ gerecht: "Ei", kh: 1, zeker: "x" }).zeker, "midden");
});

test("gemiddelde negeert lege waarden", () => {
  assert.equal(L.gem([1, 2, null, undefined, 4]), 2.3);
  assert.equal(L.gem([]), null);
});

test("esc maakt tekst veilig", () => {
  assert.equal(L.esc('<img src=x onerror="a">'), "&lt;img src=x onerror=&quot;a&quot;&gt;");
});
