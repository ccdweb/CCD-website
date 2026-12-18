// Plain-English guard that runs before every build. If an edit in /admin would
// break the site, the build stops here with a message a person can act on, and
// the host keeps serving the previous working version.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const errors = [];
const warnings = [];
const RESERVED = new Set(["en", "es", "fr", "ht", "am", "ar", "zh", "ko", "vi", "api", "admin", "media", "preview", "review", "send", "_next"]);

function files(dir) {
  const d = join(ROOT, dir);
  return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")) : [];
}

const slugs = new Map();
let hasHome = false;
for (const f of files("content/pages")) {
  let page;
  try { page = read(`content/pages/${f}`); } catch (e) { errors.push(`Page file ${f} is not valid JSON (${e.message}). Undo the last save of this page.`); continue; }
  const slug = page.slug ?? "";
  if (f === "home.json" || page.key === "home") hasHome = true;
  if (slug === "") continue;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push(`Page "${f}" has web address "${slug}". Use only lowercase letters, numbers and dashes, e.g. summer-market.`);
  if (RESERVED.has(slug)) errors.push(`Page "${f}" uses the web address "${slug}", which the site reserves. Choose another.`);
  if (slugs.has(slug)) errors.push(`Pages "${slugs.get(slug)}" and "${f}" share the web address "${slug}". Each page needs its own.`);
  slugs.set(slug, f);
}
if (!hasHome) errors.push("The Home page is missing. The site cannot build without it. Restore content/pages/home.json.");

for (const f of files("content/projects")) {
  try { read(`content/projects/${f}`); } catch (e) { errors.push(`Project file ${f} is not valid JSON (${e.message}).`); }
}

// News and events share an id space (the site finds an item by id across both).
const ids = new Map();
for (const f of ["news", "events"]) {
  for (const item of read(`content/collections/${f}.json`).items ?? []) {
    if (item.isoDate && !/^\d{4}-\d{2}-\d{2}$/.test(item.isoDate)) errors.push(`Event "${item.title}" has a calendar date "${item.isoDate}" that is not a real date. Pick it again in the editor.`);
    if (!item.id) { errors.push(`An item in ${f} has no id. Every news article and event needs one.`); continue; }
    if (ids.has(item.id)) errors.push(`News/events share the id "${item.id}" ("${ids.get(item.id)}" and "${item.title}"). Give one a different id.`);
    ids.set(item.id, item.title);
  }
}

// Menu links to pages that do not exist are a warning, not a stop: some routes
// (projects, news) are not in the pages list.
const known = new Set(["", "projects", "news", "events", ...slugs.keys()]);
for (const g of read("content/navigation.json").groups ?? []) {
  for (const l of [g, ...(g.items ?? [])]) {
    const m = /^\/([^/#?]*)/.exec(l.href ?? "");
    if (m && !known.has(m[1])) warnings.push(`Menu link "${l.label}" goes to ${l.href}, but no page has that address.`);
  }
}

// Internal links anywhere in page content (href fields starting with "/").
function scanLinks(value, where) {
  if (Array.isArray(value)) value.forEach((v) => scanLinks(v, where));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === "href" && typeof v === "string") {
        const m = /^\/([^/#?]*)/.exec(v);
        if (m && !known.has(m[1]) && !v.startsWith("//")) warnings.push(`${where} links to ${v}, but no page has that address.`);
      } else scanLinks(v, where);
    }
  }
}
for (const f of files("content/pages")) scanLinks(read(`content/pages/${f}`), `Page ${f}`);

for (const w of warnings) console.warn(`validate-content: warning: ${w}`);
if (errors.length) {
  console.error("\nvalidate-content: this edit would break the website:\n");
  for (const e of errors) console.error(`  - ${e}`);
  console.error("\nFix the item above in /admin (or undo the last save). The live site is unchanged.\n");
  process.exit(1);
}
console.log(`validate-content: ok (${slugs.size} pages, ${ids.size} news/events)`);
