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
  const [inEditor, setInEditor] = useState(false);

  useEffect(() => {
    // 1. Live from the editor (same site only).
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "ccd-preview") return;
      setInEditor(true);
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

  // Inside the editor: hovering a part of the page highlights it, clicking opens
  // that block in the editor (the editor window listens for "ccd-edit").
  useEffect(() => {
    if (!inEditor || !page) return;
    const main = document.querySelector("main#main-content");
    if (!main) return;
    const kids = Array.from(main.children) as HTMLElement[];
    const n = page.sections.length;
    if (kids.length < n + 1) return;
    kids[0].dataset.ccdBlock = "hero";
    page.sections.forEach((sec, i) => {
      const el = kids[kids.length - n + i];
      el.dataset.ccdBlock = String(i);
      el.dataset.ccdType = sec.type;
    });
    const style = document.createElement("style");
    style.textContent =
      "[data-ccd-block]{cursor:pointer}[data-ccd-block]:hover{outline:4px solid #f5b700;outline-offset:-4px}" +
      "#ccd-tip{position:fixed;right:12px;bottom:12px;z-index:99999;background:#1a2b33;color:#fff;font:14px system-ui;padding:8px 14px;border-radius:99px;pointer-events:none}";
    document.head.append(style);
    const tip = document.createElement("div");
    tip.id = "ccd-tip";
    tip.textContent = "Click any part of the page to edit it";
    document.body.append(tip);
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, summary")) e.preventDefault(); // stay on this preview
      const el = target.closest<HTMLElement>("[data-ccd-block]");
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      window.top?.postMessage(
        { type: "ccd-edit", block: el.dataset.ccdBlock, sectionType: el.dataset.ccdType },
        window.location.origin,
      );
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      style.remove();
      tip.remove();
    };
  }, [inEditor, page]);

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
