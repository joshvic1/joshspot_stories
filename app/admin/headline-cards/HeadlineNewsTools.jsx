"use client";

import { useState } from "react";
import { Check, Copy, LoaderCircle, PenLine, Sparkles } from "lucide-react";
import { editorialFetch } from "@/utils/editorialFetch";

function DraftSources({ sources }) {
  return sources.map(({ url, title }, index) => (
    <a key={url} className="headline-card-source" href={url} target="_blank" rel="noreferrer"
      aria-label={`Source ${index + 1}: ${title}`} title={title}>[{index + 1}]</a>
  ));
}

export default function HeadlineNewsTools({ headline, onApply }) {
  const [target, setTarget] = useState("60");
  const [busy, setBusy] = useState("");
  const [drafts, setDrafts] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [copied, setCopied] = useState(false);
  const lead = headline.trim();
  const words = Number(target);
  const validCount = Number.isInteger(words) && words >= 15 && words <= 300;
  const refined = drafts.headline?.lead === lead || drafts.headline?.draft === lead ? drafts.headline : null;
  const caption = drafts.caption?.lead === lead ? drafts.caption : null;

  async function research(kind) {
    if (!lead || busy || (kind === "caption" && !validCount)) return;
    setBusy(kind);
    setCopied(false);
    setFeedback(null);
    try {
      const response = await editorialFetch("news-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, headline: lead, ...(kind === "caption" && { wordCount: words }) }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.draft) throw new Error(result?.error || "Could not research this story.");
      setDrafts((previous) => ({ ...previous, [kind]: { ...result, lead } }));
    } catch (error) {
      setFeedback({ lead, message: error.message });
    } finally {
      setBusy("");
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption.draft);
      setCopied(true);
      setFeedback(null);
    } catch {
      setFeedback({ lead, message: "Clipboard access was blocked. You can select and copy the caption text." });
    }
  }

  return (
    <section className="headline-news-tools" aria-labelledby="headline-news-heading">
      <h2 id="headline-news-heading">AI news tools</h2>
      <button type="button" className="editorial-button" disabled={!lead || Boolean(busy)}
        onClick={() => research("headline")}>
        {busy === "headline" ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={16} />}
        {busy === "headline" ? "Researching..." : refined ? "Regenerate headline" : "Refine headline"}
      </button>
      {refined && (
        <div className="headline-news-result" aria-live="polite">
          <h3>Suggested headline</h3>
          <p>{refined.draft} <DraftSources sources={refined.sources} /></p>
          {headline !== refined.draft && (
            <button type="button" className="editorial-button" onClick={() => onApply(refined.draft)}>
              <PenLine size={15} /> Use headline
            </button>
          )}
        </div>
      )}
      <div className="headline-news-caption-controls">
        <label htmlFor="headline-caption-words">Caption words
          <input id="headline-caption-words" type="number" inputMode="numeric" min="15" max="300" step="1"
            value={target} onChange={(event) => setTarget(event.target.value)} disabled={busy === "caption"} />
        </label>
        <button type="button" className="editorial-button" disabled={!lead || !validCount || Boolean(busy)}
          onClick={() => research("caption")}>
          {busy === "caption" ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {busy === "caption" ? "Researching..." : "Generate caption"}
        </button>
      </div>
      {!validCount && <p className="text-sm editorial-error">Enter 15 to 300 words.</p>}
      {caption && (
        <div className="headline-news-result" aria-live="polite">
          <h3>Suggested caption <span>{caption.wordCount} words{caption.targetWords !== caption.wordCount ? ` (target: ${caption.targetWords})` : ""}</span></h3>
          <p>{caption.draft} <DraftSources sources={caption.sources} /></p>
          <button type="button" className="editorial-button" onClick={copyCaption}>
            {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy caption"}
          </button>
        </div>
      )}
      {feedback?.lead === lead && <p className="text-sm editorial-error" role="alert">{feedback.message}</p>}
    </section>
  );
}
