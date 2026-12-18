"use client";

import { useEffect, useState } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { PageView } from "@/components/PageView";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { resolve } from "@/lib/content";
import { applyPreviewWording } from "@/lib/i18n";
import { applyPreviewSettings } from "@/lib/siteConfig";
import { applyPreviewDraft } from "@/lib/siteData";
import type { SitePage } from "@/lib/types";

const REPO = "ccdweb/CCD-website";

export function PreviewFrame() {
  const [page, setPage] = useState<SitePage | null>(null);
  const [note, setNote] = useState("Waiting for the editor...");

  useEffect(() => {
    // 1. Live from the editor (same site only).
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "ccd-preview") return;
      try {
        setPage(resolve(e.data.page) as SitePage);
      } catch {
        setNote("This page cannot be shown yet. Fill in the required boxes.");
      }
    };
    window.addEventListener("message", onMessage);
    window.top?.postMessage({ type: "ccd-preview-ready" }, window.location.origin);

    // 2. A saved draft, straight from its branch, as if it were live:
    //    /preview?slug=events&branch=cms/news-events/events&draft=content/collections/events.json
    const q = new URLSearchParams(window.location.search);
    const slug = q.get("slug");
    const dir = q.get("dir") === "projects" ? "projects" : "pages";
    const branch = q.get("branch") || "main";
    if (slug && /^[a-z0-9-]+$/.test(slug) && /^[\w./-]+$/.test(branch)) {
      const raw = (path: string) =>
        fetch(`https://raw.githubusercontent.com/${REPO}/${branch}/ccd-website/${path}`).then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(path)),
        );
      (async () => {
        // Load the draft's other content (events, people, settings...) into the site first.
        for (const file of q.getAll("draft")) {
          if (!/^content\/(collections\/[a-z-]+|navigation|settings|wording)\.json$/.test(file)) continue;
          const json = await raw(file);
          if (file === "content/settings.json") applyPreviewSettings(json);
          else if (file === "content/wording.json") applyPreviewWording(json.items);
          else applyPreviewDraft(file, json);
        }
        setPage(resolve(await raw(`content/${dir}/${slug}.json`)) as SitePage);
      })().catch(() => setNote("Could not find that draft."));
    }
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!page) return <p style={{ padding: "2rem", fontFamily: "sans-serif" }}>{note}</p>;
  return (
    <LocaleProvider locale="en" dict={undefined}>
      <div className="site-root">
        <SiteHeader activeMap={{}} />
        <PageView page={page} locale="en" dict={undefined} />
        <SiteFooter />
      </div>
    </LocaleProvider>
  );
}
