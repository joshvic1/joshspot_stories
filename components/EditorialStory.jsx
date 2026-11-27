"use client";

import { useId, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, CircleHelp } from "lucide-react";
import "@/app/admin/styles/editorialStories.css";

export function StoryQuestion({ text }) {
  if (!text) return null;
  return (
    <div className="mb-4 flex items-start gap-2.5 border-l-2 border-violet-500 bg-violet-50 px-3 py-2.5">
      <CircleHelp size={16} className="mt-0.5 shrink-0 text-violet-700" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-violet-800">Daily question</p>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm font-semibold">{text}</p>
      </div>
    </div>
  );
}

export function StoryExcerpt({ text = "", maxWords = 200 }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const words = /\S+/g;
  let nextWord;
  for (let i = 0; i <= maxWords; i++) {
    nextWord = words.exec(text);
    if (!nextWord) break;
  }
  return (
    <>
      <p id={id} className="editorial-story-text">
        {nextWord && !expanded ? `${text.slice(0, nextWord.index).trimEnd()}\u2026` : text}
      </p>
      {nextWord && (
        <button type="button" className="editorial-read-more" aria-expanded={expanded}
          aria-controls={id} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Read less" : "Read more"}
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
      )}
    </>
  );
}

export function StoryPagination({ page, hasMore, loading, onChange }) {
  return (
    <nav className="editorial-pagination" aria-label="Story pages">
      <button type="button" className="editorial-button" disabled={loading || page === 1} onClick={() => onChange(page - 1)}>
        <ArrowLeft size={15} /> Previous
      </button>
      <span aria-live="polite">Page {page}</span>
      <button type="button" className="editorial-button" disabled={loading || !hasMore} onClick={() => onChange(page + 1)}>
        Next <ArrowRight size={15} />
      </button>
    </nav>
  );
}
