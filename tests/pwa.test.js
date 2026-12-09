import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("manifest is installeerbaar", () => {
  const m = JSON.parse(readFileSync("manifest.webmanifest", "utf8"));
  assert.equal(m.display, "standalone");
  assert.ok(m.name && m.start_url);
  for (const s of ["192x192", "512x512"]) {
    const i = m.icons.find((x) => x.sizes === s);
    assert.ok(i && existsSync(i.src), s);
  }
  const h = readFileSync("index.html", "utf8");
  assert.match(h, /rel="manifest"/);
  assert.match(h, /serviceWorker\.register\("sw\.js"\)/);
  assert.match(readFileSync("sw.js", "utf8"), /addEventListener\("fetch"/);
});
