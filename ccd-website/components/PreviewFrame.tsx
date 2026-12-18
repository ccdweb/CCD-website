"use client";

import { useEffect, useState } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { PageView } from "@/components/PageView";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { resolve } from "@/lib/content";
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
    window.parent?.postMessage({ type: "ccd-preview-ready" }, window.location.origin);

    // 2. A saved draft, straight from its branch: /preview?slug=about&branch=cms/pages/about
    const q = new URLSearchParams(window.location.search);
    const slug = q.get("slug");
    const branch = q.get("branch") || "main";
    if (slug && /^[a-z0-9-]+$/.test(slug) && /^[\w./-]+$/.test(branch)) {
      fetch(`https://raw.githubusercontent.com/${REPO}/${branch}/ccd-website/content/pages/${slug}.json`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((json) => setPage(resolve(json) as SitePage))
        .catch(() => setNote("Could not find that draft."));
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
