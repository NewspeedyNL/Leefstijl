import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as F from "../voeding.js";

test("voedingsgids: geldige gegevens, unieke namen", () => {
  const namen = new Set();
  for (const [naam, groep, portie, kh, eiwit, kleur] of F.VOEDING) {
    assert.ok(naam && groep && portie, naam);
    assert.ok(Number.isFinite(kh) && kh >= 0 && kh <= 80, naam);
    assert.ok(Number.isFinite(eiwit) && eiwit >= 0 && eiwit <= 40, naam);
    assert.ok(kleur in F.KLEUREN, naam);
    assert.ok(!namen.has(naam), "dubbel: " + naam); namen.add(naam);
  }
  // afspraken zorgverlener: zoet en zoetstoffen rood, groente groen
  const k = (n) => F.VOEDING.find((v) => v[0] === n)[5];
  assert.equal(k("Light / zero frisdrank"), "r");
  assert.equal(k("Frisdrank"), "r");
  assert.equal(k("Witte rijst (gekookt)"), "r");
  assert.equal(k("Broccoli"), "g");
  assert.equal(k("Volkorenbrood"), "o");
});

test("zoeken negeert hoofdletters en accenten, filtert op kleur", () => {
  assert.ok(F.zoekVoeding("HUTTENKASE").some((v) => v[0] === "Hüttenkäse"));
  assert.ok(F.zoekVoeding("rijst").length >= 2);
  assert.ok(F.zoekVoeding("rijst", "r").every((v) => v[5] === "r"));
  assert.equal(F.zoekVoeding("").length, F.VOEDING.length);
  assert.equal(F.zoekVoeding("xyzqq").length, 0);
});

test("recepten: compleet, hooguit 30 minuten, met variant voor jou en de kids", () => {
  const ids = new Set();
  for (const r of F.RECEPTEN) {
    assert.ok(!ids.has(r.id)); ids.add(r.id);
    assert.ok(r.min <= 30 && r.kh >= 0 && r.jij && r.kids && r.stappen, r.id);
    for (const [naam, n, e, afd] of r.ingr) assert.ok(naam && n > 0 && e && ["Groente en fruit", "Vlees en vis", "Zuivel en eieren", "Brood", "Houdbaar"].includes(afd), r.id + " " + naam);
  }
  assert.ok(F.RECEPTEN.filter((r) => !r.tags.includes("vis")).length >= 7, "genoeg voor een week zonder vis");
});

test("weekmenu: 7 verschillende gerechten, mijdt vis, vaste dagen blijven", () => {
  const w = F.planWeek("2026-12-14", { mijd: ["vis"] });
  assert.equal(w.length, 7);
  assert.equal(new Set(w).size, 7);
  assert.ok(w.every((id) => !F.recept(id).tags.includes("vis")));
  assert.deepEqual(F.planWeek("2026-12-14", { mijd: ["vis"] }), w, "zelfde invoer geeft zelfde menu");
  const v = F.planWeek("2026-12-14", { vast: { 2: "chili" } });
  assert.equal(v[2], "chili");
  assert.equal(v.filter((x) => x === "chili").length, 1);
});

test("weekmenu: vorige week zoveel mogelijk niet herhalen, snel op werkdagen", () => {
  const a = F.planWeek("2026-12-14", { mijd: ["vis"] });
  const b = F.planWeek("2026-12-21", { mijd: ["vis"], vorige: a });
  const pool = F.RECEPTEN.filter((r) => !r.tags.includes("vis")).length;
  assert.ok(b.filter((id) => a.includes(id)).length <= Math.max(0, 14 - pool));
  const d = F.planWeek("2026-12-14", { diensten: ["vroeg", "laat", "nacht", "vrij", "vrij", "vroeg", "laat"] });
  [0, 1, 2, 5, 6].forEach((i) => assert.ok(F.recept(d[i]).min <= 25, "dag " + i));
});

test("wisselen kiest iets wat nog niet in de week staat", () => {
  const w = F.planWeek("2026-12-14", { mijd: ["vis"] });
  const n = F.wissel(w[0], w, ["vis"]);
  assert.notEqual(n, w[0]);
  assert.ok(!w.includes(n));
  assert.ok(!F.recept(n).tags.includes("vis"));
});

test("boodschappen: optellen, schalen, afronden en tekst", () => {
  const g = F.boodschappen(["balletjes", "chili"], 4, false);
  const alles = Object.fromEntries(g.flatMap(([, l]) => l).map((o) => [o.naam, o]));
  assert.equal(alles["rundergehakt"].n, 900);
  assert.equal(alles["tomatenblokjes"].n, 4);
  assert.equal(F.hoeveel(alles["rundergehakt"]), "900 g");
  const g2 = Object.fromEntries(F.boodschappen(["balletjes"], 2, false).flatMap(([, l]) => l).map((o) => [o.naam, o]));
  assert.equal(g2["rundergehakt"].n, 250);
  assert.equal(g2["tomatenblokjes"].n, 1);
  assert.equal(F.hoeveel({ n: 1200, e: "g" }), "1,2 kg");
  assert.ok(F.boodschappen([], 4).length > 0, "basis voor ontbijt en lunch");
  const t = F.lijstTekst(g, { rundergehakt: true });
  assert.ok(t.includes("Houdbaar:\n- kidneybonen (1 blik)\n- tomatenblokjes (4 blik)"));
  assert.ok(!t.includes("rundergehakt"));
});

test("maandag van de week", () => {
  assert.equal(F.maandag("2026-12-09"), "2026-12-07");
  assert.equal(F.maandag("2026-12-13"), "2026-12-07");
  assert.equal(F.maandag("2026-12-14"), "2026-12-14");
});

test("app: menu-tab, gids en service worker kennen voeding.js", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8"), app = readFileSync(new URL("../app.js", import.meta.url), "utf8"), sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(html, /href="#menu"/);
  assert.match(html, /<section id="menu"/);
  assert.match(app, /menu:vMenu/);
  assert.match(sw, /voeding\.js/);
});
