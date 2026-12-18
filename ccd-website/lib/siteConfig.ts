// =============================================================================
// CCD SITE CONFIG
//
// The values now live in `content/settings.json` and are edited in the CMS at
// /admin -> Settings. This file only loads them and keeps the helper functions,
// so every consumer keeps importing `siteConfig` exactly as before.
//
// Editors never touch this file. If you are looking for the phone number or the
// donate link, they are in Settings.
// =============================================================================

import settings from "@/content/settings.json";

type Settings = {
  org: { name: string; shortName: string; legalName: string; tagline: string; founded: number };
  contact: {
    email: string;
    cleanGreenEmail: string;
    facilitiesEmail: string;
    phone: string;
    phoneHref: string;
    addressLine1: string;
    addressLine2: string;
    mapQuery: string;
  };
  social: { facebook: string; instagram: string; linkedin: string; youtube: string };
  links: Record<string, string>;
  analytics: { ga4: string };
  donation?: { amounts?: number[] };
  events?: { hidePast?: boolean; keepDays?: number };
  forms?: {
    recipients?: Record<string, string>;
    teamEmails?: string;
    autoReply?: { enabled?: boolean; subject?: string; message?: string };
  };
};

const data = settings as Settings;

/** Preset donation buttons. Falls back if the list is empty or malformed. */
const validAmounts = (data.donation?.amounts ?? []).filter((n) => Number.isFinite(n) && n > 0).slice(0, 6);
export const donationAmounts: number[] = validAmounts.length ? validAmounts : [25, 50, 100, 500];

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
/** Split "a@x.org, b@y.org" into valid addresses. Bad entries are dropped. */
export const parseEmails = (s?: string): string[] =>
  (s ?? "").split(/[,;\s]+/).filter((e) => EMAIL.test(e));

/** Who gets each form. Empty or invalid list -> the main contact email. */
export function formRecipients(type: string): string[] {
  const own = parseEmails(data.forms?.recipients?.[type]);
  return own.length ? own : parseEmails(process.env.FORM_EMAIL_TO || data.contact.email);
}

/** Staff list used by "Send an update" (/send). */
export const teamEmails = parseEmails(data.forms?.teamEmails);

export const autoReply = {
  enabled: data.forms?.autoReply?.enabled ?? false,
  subject: data.forms?.autoReply?.subject || "We got your message",
  message:
    data.forms?.autoReply?.message ||
    "Thank you for contacting Cooperative Community Development. We received your message and will reply soon.",
};

/** Event expiry. Default: hide events the day after their calendar date. */
export const eventRules = {
  hidePast: data.events?.hidePast ?? true,
  keepDays: Math.max(0, Math.floor(Number(data.events?.keepDays) || 0)),
};

export const siteConfig = {
  ...data,
  contact: {
    ...data.contact,
    // Derived, never stored — otherwise the two address lines and the combined
    // string could drift apart when an editor updates only one of them.
    // The dial link is worked out from the phone number, so editors only
    // type the number once. A typed link still wins if one is set.
    get phoneHref() {
      const typed = data.contact.phoneHref?.trim();
      if (typed) return typed;
      const digits = data.contact.phone.replace(/\D/g, "");
      return digits ? `tel:+${digits.length === 10 ? "1" : ""}${digits}` : "";
    },
    get address() {
      return `${data.contact.addressLine1}, ${data.contact.addressLine2}`;
    },
  },
};

/** Draft preview only: load a draft settings.json into the live config objects. */
export function applyPreviewSettings(json: Settings): void {
  const d = data as unknown as Record<string, Record<string, unknown>>;
  const sc = siteConfig as unknown as Record<string, Record<string, unknown>>;
  for (const [section, value] of Object.entries(json)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    Object.assign(d[section] ??= {}, value);
    if (section === "contact") {
      for (const [k, v] of Object.entries(value)) {
        try { sc.contact[k] = v; } catch { /* derived field (read-only getter) */ }
      }
    }
  }
  if (json.events) {
    eventRules.hidePast = json.events.hidePast ?? true;
    eventRules.keepDays = Math.max(0, Math.floor(Number(json.events.keepDays) || 0));
  }
  const amounts = (json.donation?.amounts ?? []).filter((n) => Number.isFinite(n) && n > 0).slice(0, 6);
  donationAmounts.splice(0, donationAmounts.length, ...(amounts.length ? amounts : [25, 50, 100, 500]));
}

// Return the first non-empty, non-placeholder link from the candidates.
export function firstLink(...candidates: (string | undefined | null)[]): string {
  for (const c of candidates) {
    if (c && c.trim() && !c.trim().toUpperCase().startsWith("TODO")) return c.trim();
  }
  return "";
}

// A safe email fallback so an unset action link still does something useful.
export function mailtoFallback(subject: string, to: string = siteConfig.contact.email): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}`;
}

// Resolve an action link with a graceful email fallback.
export function actionLink(url: string, fallbackSubject: string, to?: string): string {
  return firstLink(url) || mailtoFallback(fallbackSubject, to);
}

export type SocialLink = { key: string; label: string; href: string };

// Only the social profiles that actually have a URL — used by header/footer.
export function activeSocials(): SocialLink[] {
  const out: SocialLink[] = [];
  const s = siteConfig.social;
  if (firstLink(s.facebook)) out.push({ key: "facebook", label: "Facebook", href: s.facebook });
  if (firstLink(s.instagram)) out.push({ key: "instagram", label: "Instagram", href: s.instagram });
  if (firstLink(s.linkedin)) out.push({ key: "linkedin", label: "LinkedIn", href: s.linkedin });
  if (firstLink(s.youtube)) out.push({ key: "youtube", label: "YouTube", href: s.youtube });
  return out;
}
