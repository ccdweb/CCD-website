import type { FeedEntry } from "./types";
import { eventRules } from "./siteConfig";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

// Parse YYYY-MM-DD as a plain calendar day (UTC) so time zones cannot shift it.
const parse = (iso?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};

/** Fill `date`/`day` from `isoDate` when the editor left them empty. */
export function withDisplayDate(e: FeedEntry): FeedEntry {
  const d = parse(e.isoDate);
  if (!d) return e;
  return {
    ...e,
    date: e.date || `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`,
    day: e.day || DAYS[d.getUTCDay()],
  };
}

/** Events with no calendar date, or whose day has not passed (plus keepDays). */
export function visibleEvents(list: FeedEntry[], now: Date = new Date()): FeedEntry[] {
  if (!eventRules.hidePast) return list;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return list.filter((e) => {
    const d = parse(e.isoDate);
    return !d || today <= d.getTime() + eventRules.keepDays * 864e5;
  });
}
