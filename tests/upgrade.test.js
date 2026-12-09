import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../logic.js";
import { MT } from "../config.js";

const set = { start: "2026-12-15", water: 10, steps0: 4000, kracht: [1, 4], meds: [{ id: "a" }], rooster: { aan: true, patroon: "VVLLNN----", anker: "2026-12-15" } };

test("5-ploegenrooster draait door, ook vóór de ankerdag", () => {
  assert.equal(L.dienstVoor({}, set, "2026-12-15"), "vroeg");
  assert.equal(L.dienstVoor({}, set, "2026-12-17"), "laat");
  assert.equal(L.dienstVoor({}, set, "2026-12-20"), "nacht");
  assert.equal(L.dienstVoor({}, set, "2026-12-21"), "vrij");
  assert.equal(L.dienstVoor({}, set, "2026-12-25"), "vroeg"); // cyclus 10 dagen
  assert.equal(L.dienstVoor({}, set, "2026-12-14"), "vrij"); // dag vóór anker = laatste van de cyclus
  assert.equal(L.dienstVoor({}, set, "2026-12-13"), "vrij");
  assert.equal(L.dienstVoor({}, set, "2026-12-10"), "nacht");
});

test("zelf gekozen dienst wint; rooster uit of leeg is vrij", () => {
  assert.equal(L.dienstVoor({ dienst: "laat" }, set, "2026-12-15"), "laat");
  assert.equal(L.dienstVoor({}, { ...set, rooster: { ...set.rooster, aan: false } }, "2026-12-15"), "vrij");
  assert.equal(L.dienstVoor({}, { ...set, rooster: { aan: true, patroon: "xyz", anker: "2026-12-15" } }, "2026-12-15"), "vrij");
  assert.deepEqual(L.patroon("v l n -"), ["vroeg", "laat", "nacht", "vrij"]);
});

test("vergeten dosis: binnen 4 dagen inhalen, daarna overslaan", () => {
  assert.equal(L.dosisStatus(set.start, [], "2026-12-14"), null);
  assert.equal(L.dosisStatus(set.start, [], "2026-12-15").s, "vandaag");
  assert.deepEqual(L.dosisStatus(set.start, [], "2026-12-19"), { s: "inhalen", te: 4 });
  assert.deepEqual(L.dosisStatus(set.start, [], "2026-12-20"), { s: "overslaan", te: 5 });
  assert.equal(L.dosisStatus(set.start, ["2026-12-17"], "2026-12-19").s, "gedaan");
  // injectie van vorige week telt niet voor deze week
  assert.equal(L.dosisStatus(set.start, ["2026-12-15"], "2026-12-22").s, "vandaag");
  // een dag eerder geprikt (binnen 3 dagen) telt wel
  assert.equal(L.dosisStatus(set.start, ["2026-12-21"], "2026-12-22").s, "gedaan");
});

test("injecties te dicht op elkaar", () => {
  assert.deepEqual(L.teDichtBij(["2026-12-22", "2026-12-15", "2026-12-24"]), ["2026-12-24"]);
  assert.deepEqual(L.teDichtBij(["2026-12-15", "2026-12-18"]), []);
});

test("dosisopbouw telt weken op huidige dosis", () => {
  const log = [{ d: "2026-12-15", mg: "2.5" }, { d: "2026-12-22", mg: "2.5" }, { d: "2026-12-29", mg: "2.5" }, { d: "2027-01-05", mg: "2.5" }];
  assert.deepEqual(L.dosisOpbouw(log, "2027-01-05"), { mg: 2.5, weken: 4, volgende: null });
  assert.deepEqual(L.dosisOpbouw(log, "2027-01-12"), { mg: 2.5, weken: 5, volgende: 5 });
  const op5 = [...log, { d: "2027-01-12", mg: "5" }];
  assert.deepEqual(L.dosisOpbouw(op5, "2027-01-12"), { mg: 5, weken: 1, volgende: null });
  assert.equal(L.dosisOpbouw([], "2027-01-12"), null);
  assert.equal(L.dosisOpbouw([{ d: "2027-01-01", mg: "15" }], "2027-03-01").volgende, null);
});

test("waterplan verdeelt over wakkere uren, ook over middernacht", () => {
  const v = L.waterPlan(MT.vrij, 10);
  assert.equal(v.length, 10);
  assert.equal(v[0], "08:00");
  assert.equal(v.at(-1), "22:00");
  const n = L.waterPlan(MT.nacht, 4); // 14:00 tot 05:30
  assert.equal(n[0], "14:00");
  assert.equal(n.at(-1), "05:30");
  assert.deepEqual(L.waterPlan(MT.vrij, 1), ["08:00"]);
});

test("uitdroging: klachten plus weinig water", () => {
  assert.ok(L.uitdroging({ mis: "2", water: 5 }, set));
  assert.ok(L.uitdroging({ braken: true }, set));
  assert.ok(!L.uitdroging({ braken: true, water: 8 }, set));
  assert.ok(!L.uitdroging({ mis: "1", water: 0 }, set));
});

test("kalenderniveau en goede dagen", () => {
  assert.equal(L.niveau("voortgang", { k: "d-x" }, set, "2026-12-16"), null);
  assert.equal(L.niveau("voortgang", { water: 10 }, set, "2026-12-16"), 1);
  const vol = { vast: 1, bord: 1, kh: 1, suiker: 1, eiwit: 1, water: 10, steps: 9999, med: { a: 1 } };
  assert.equal(L.niveau("voortgang", vol, set, "2026-12-16"), 5);
  assert.equal(L.niveau("water", { water: 5 }, set, "2026-12-16"), 3);
  assert.equal(L.niveau("water", { water: 20 }, set, "2026-12-16"), 5);
  assert.equal(L.niveau("stem", { stem: 4 }, set, "2026-12-16"), 4);
  assert.ok(L.goedeDag(vol, set, "2026-12-16"));
  assert.ok(!L.goedeDag({ water: 10 }, set, "2026-12-16"));
});

test("reeks telt terug en stopt bij een gemiste dag of de start", () => {
  const vol = { vast: 1, bord: 1, kh: 1, suiker: 1, eiwit: 1, water: 10, steps: 9999, med: { a: 1 } };
  const data = { "2026-12-15": vol, "2026-12-16": vol, "2026-12-17": {}, "2026-12-18": vol, "2026-12-19": vol };
  const van = (d) => data[d];
  assert.equal(L.reeks(van, set, "2026-12-19"), 2);
  assert.equal(L.reeks(van, set, "2026-12-20"), 2); // vandaag nog niet ingevuld: reeks blijft staan
  assert.equal(L.reeks(van, set, "2026-12-16"), 2); // stopt bij de start
  assert.equal(L.reeks(van, set, "2026-12-17"), 2);
});

test("csv: één regel per dag, Nederlandse komma's, veilig quoten", () => {
  const mem = { "d-2026-12-16": { k: "d-2026-12-16", kg: 119.4, note: 'zei "hoi"; klaar' }, "i-2026-12-15": { k: "i-2026-12-15", mg: "2.5", site: "Buik links" }, "f-2026-12-16-1": { k: "f-2026-12-16-1", kh: 30 }, set: { k: "set" } };
  const r = L.naarCsv(mem, set).split("\n");
  assert.equal(r.length, 3);
  assert.equal(r[0].split(";").length, L.CSV_KOP.length);
  assert.ok(r[1].startsWith("2026-12-15;vroeg;"));
  assert.ok(r[1].includes(";2,5;Buik links;"));
  assert.ok(r[2].includes(";119,4;"));
  assert.ok(r[2].includes(';30;;;;"zei ""hoi""; klaar"')); // kh, eiwit, mg, plek, notitie
});
