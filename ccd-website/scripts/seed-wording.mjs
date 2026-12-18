// Lists every fixed phrase the site writes in code -- t("...") calls -- into
// content/wording.json so staff can edit them in /admin ("Wording" section).
// Safe to re-run: phrases already in the file keep whatever text was set.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const out = "content/wording.json";
const prev = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")).items : [];
const text = new Map(prev.map((i) => [i.original, i.text]));
const found = new Set();

function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(f)) {
      const src = readFileSync(p, "utf8");
      for (const m of src.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)+)"\s*\)/g)) {
        try { found.add(JSON.parse(`"${m[1]}"`)); } catch {}
      }
    }
  }
}
walk("components");
walk("app");

const items = [...found].filter((s) => s.length > 2).sort((a, b) => a.localeCompare(b))
  .map((original) => ({ original, text: text.get(original) ?? original }));
writeFileSync(out, JSON.stringify({ items }, null, 2) + "\n");
console.log(`${items.length} phrases in ${out}`);
