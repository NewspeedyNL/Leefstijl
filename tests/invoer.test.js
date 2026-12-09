import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as L from "../logic.js";

test("parseKh leest ook eiwit, en laat het weg als het ontbreekt of onzin is", () => {
  assert.equal(L.parseKh('{"gerecht":"Omelet","kh":"3","eiwit":"24,6"}').eiwit, 25);
  assert.equal("eiwit" in L.parseKh('{"kh":3}'), false);
  assert.equal("eiwit" in L.parseKh('{"kh":3,"eiwit":"veel"}'), false);
  assert.equal(L.eiwitTotaal([{ eiwit: 20 }, { eiwit: "" }, { eiwit: "15" }, {}]), 35);
  assert.match(L.KH_PROMPT("Lunch"), /"eiwit"/);
});

test("csv heeft een eiwitkolom", () => {
  const mem = { "f-2026-12-16-1": { k: "f-2026-12-16-1", kh: 10, eiwit: 30 } };
  const [kop, rij] = L.naarCsv(mem, { start: "2026-12-15", water: 10, steps0: 4000, kracht: [], meds: [] }).split("\n");
  const i = kop.split(";").indexOf("eiwit_g");
  assert.equal(rij.split(";")[i], "30");
  assert.equal(rij.split(";")[i - 1], "10");
});

test("gewichtvoortgang: kilo's, procent, mijlpaal en streefgewicht", () => {
  assert.deepEqual(L.gewichtVoortgang(120, 114, 90), { af: 6, pct: 5, mijlpaal: 5, rest: 24, doelPct: 20 });
  assert.equal(L.gewichtVoortgang(120, 121, "").mijlpaal, 0);
  assert.equal(L.gewichtVoortgang(120, 121, "").af, -1);
  assert.equal(L.gewichtVoortgang("", 110, 90), null);
  assert.equal(L.gewichtVoortgang(120, 85, 90).doelPct, 100);
  assert.equal(L.gewichtVoortgang(120, 85, 90).rest, 0);
  assert.equal("rest" in L.gewichtVoortgang(120, 110, 130), false);
});

test("gemiddeld verlies per week", () => {
  assert.equal(L.perWeek([{ d: "2026-12-15", kg: 120 }, { d: "2026-12-29", kg: 118 }]), 1);
  assert.equal(L.perWeek([{ d: "2026-12-15", kg: 120 }, { d: "2026-12-18", kg: 119 }]), null);
  assert.equal(L.perWeek([]), null);
});

test("bloedsuikerlabel", () => {
  assert.equal(L.bgLabel(3.6), "laag");
  assert.equal(L.bgLabel(6.2), "goed");
  assert.equal(L.bgLabel(9), "hoog");
  assert.equal(L.bgLabel(14), "te hoog");
  assert.equal(L.bgLabel(""), null);
});

test("agenda: wekelijkse injectie met melding", () => {
  const t = L.injectieIcs("2026-12-15", "19:30", new Date("2026-12-09T10:00:00Z"));
  assert.match(t, /DTSTART:20261215T193000\r\n/);
  assert.match(t, /RRULE:FREQ=WEEKLY/);
  assert.match(t, /BEGIN:VALARM/);
  assert.match(t, /DTSTAMP:20261209T100000Z/);
  assert.ok(t.startsWith("BEGIN:VCALENDAR") && t.endsWith("END:VCALENDAR"));
  assert.match(L.injectieIcs("2026-12-15"), /T090000/);
});

test("app: elke invoer heeft een prullenbak en er is een opslaanknop met ongedaan maken", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8"), html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(!/data-n="[a-z]+" value=/.test(app), "getalvelden lopen via veld() met prullenbak");
  for (const k of ["steps", "walk", "bg", "kg", "taille", "uren"]) assert.match(app, new RegExp("veld\\([^;]*'" + k + "'"));
  assert.match(app, /veld\('Notitie','note'/);
  assert.match(html, /id="save"/);
  assert.match(html, /id="toast"/);
  assert.match(app, /Ongedaan maken/);
  assert.match(app, /data-mw=/);
});
