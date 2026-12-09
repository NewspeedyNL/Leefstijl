import { test } from "node:test";
import assert from "node:assert/strict";
import { naarBackup, leesBackup } from "../logic.js";
import { DEF } from "../config.js";

test("config bevat geen persoonsgegevens", () => {
  assert.deepEqual(DEF.meds, []);
  assert.equal(DEF.kg0, "");
  assert.equal(DEF.len, "");
});

test("back-up heen en terug", () => {
  const mem = { set: { k: "set", kg0: 90 }, "d-2026-12-15": { k: "d-2026-12-15", water: 5 }, weg: { k: "weg", del: 1 } };
  const r = leesBackup(naarBackup(mem));
  assert.deepEqual(r, { set: { k: "set", kg0: 90 }, "d-2026-12-15": { k: "d-2026-12-15", water: 5 } });
});

test("instellingencode in vormen", () => {
  assert.deepEqual(leesBackup('{"set":{"kg0":80,"meds":[]}}'), { set: { kg0: 80, meds: [], k: "set" } });
  assert.deepEqual(leesBackup('{"kg0":80}'), { set: { kg0: 80, k: "set" } });
});

test("ongeldige invoer geeft null", () => {
  for (const t of ["", "x", "[]", "null", '{"a":1}', '{"app":"leefstijl","data":{"set":[1]}}']) assert.equal(leesBackup(t), null, t);
});
