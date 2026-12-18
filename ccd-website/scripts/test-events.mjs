// Quick check of event expiry logic (mirrors lib/events.ts rules).
import assert from "node:assert";
const parse = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? ""); return m ? Date.UTC(+m[1], +m[2]-1, +m[3]) : null; };
const vis = (e, now, keep = 0) => { const d = parse(e.isoDate); const t = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); return !d || t <= d + keep * 864e5; };
assert(vis({}, new Date(2030, 0, 1)), "undated always shows");
assert(vis({ isoDate: "2026-07-18" }, new Date(2026, 6, 18)), "same day shows");
assert(!vis({ isoDate: "2026-07-18" }, new Date(2026, 6, 19)), "next day hides");
assert(vis({ isoDate: "2026-07-18" }, new Date(2026, 6, 20), 2), "keepDays holds");
console.log("events ok");
