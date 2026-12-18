import type { Metadata } from "next";
import { PreviewFrame } from "@/components/PreviewFrame";

// Staff-only look at a page as it will appear BEFORE it is published. The CMS
// editor shows this inside its preview pane and sends it the unsaved page; it
// can also open a saved draft with ?slug=about&branch=cms/pages/about.
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default function PreviewPage() {
  return <PreviewFrame />;
}
