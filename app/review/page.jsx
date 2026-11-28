"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CircleHelp, Copy, Download, LoaderCircle, PenLine, Sparkles, SpellCheck, Undo2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { StoryExcerpt, StoryPagination, StoryQuestion } from "@/components/EditorialStory";
import EditStoryOverlay from "@/components/EditStoryOverlay";
import { renderStoryNotes } from "@/utils/storyNoteExport";
import { editorialFetch } from "@/utils/editorialFetch";
const PAGE_LIMIT = 10;
const PNG_DOWNLOAD_INTERVAL_MS = 250;
let lastPngDownloadAt = -Infinity;

async function clickPngDownload(link) {
  // Share the interval across stories in case two exports run at once.
  let remaining = lastPngDownloadAt + PNG_DOWNLOAD_INTERVAL_MS - performance.now();
  while (remaining > 0) {
    await new Promise((resolve) => setTimeout(resolve, Math.ceil(remaining)));
    remaining = lastPngDownloadAt + PNG_DOWNLOAD_INTERVAL_MS - performance.now();
  }
  link.click();
  lastPngDownloadAt = performance.now();
}

export default function ReviewPage() {
  // ---------- ALL HOOKS AT TOP ----------

  // Data
  const [stories, setStories] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // UI
  const [titleMap, setTitleMap] = useState({});
  const [busyIds, setBusyIds] = useState({});
  const [feedback, setFeedback] = useState({});

  // Edit State
  const [editingStory, setEditingStory] = useState(null);

  async function onEditStory(story) {
    setEditingStory(story);
  }

  async function onSaveEditedStory(newText) {
    if (!editingStory) return;

    try {
      setBusyIds((prev) => ({ ...prev, [editingStory._id]: true }));

      const res = await editorialFetch(`story/${editingStory._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newText }),
      });

      const updated = await res.json();
      if (!res.ok) throw new Error(updated?.error || "Failed");

      // Update UI immediately
      setStories((arr) =>
        arr.map((s) =>
          s._id === editingStory._id ? { ...s, content: newText } : s
        )
      );

      setEditingStory(null); // Close modal
      showInline(editingStory._id, "edited"); // Feedback message
      return true;
    } catch {
      showInline(editingStory._id, "edited", "Failed");
      return false;
    } finally {
      setBusyIds((prev) => ({ ...prev, [editingStory._id]: false }));
    }
  }

  // ---------- FETCH STORIES ----------
  async function fetchStories(pageNum) {
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await editorialFetch(
        `admin-stories?page=${pageNum}&limit=${PAGE_LIMIT}`,
        { cache: "no-store" }
      );

      if (!res.ok) throw new Error("Failed to fetch stories");

      const data = await res.json();
      setStories(Array.isArray(data.stories) ? data.stories : []);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setErrorMsg(err?.message || "Failed to fetch stories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchStories(page);
  }, [page]);
  // ---------- INLINE FEEDBACK ----------
  const showInline = (id, key, value = true, ttl = 1500) => {
    setFeedback((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [key]: value },
    }));

    setTimeout(() => {
      setFeedback((prev) => ({
        ...prev,
        [id]: { ...(prev[id] || {}), [key]: false },
      }));
    }, ttl);
  };

  // ---------- ACTIONS ----------
  async function onTogglePublic(story) {
    setBusyIds((prev) => ({ ...prev, [story._id]: true }));

    try {
      const res = await editorialFetch(`story/${story._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: !story.isPublic }),
      });

      const updated = await res.json();
      if (!res.ok) throw new Error(updated?.error || "Failed");

      setStories((arr) => arr.map((s) => (s._id === story._id ? updated : s)));
      showInline(
        story._id,
        "toggled",
        updated.isPublic ? "Approved ✓" : "Unapproved ✓"
      );
    } catch {
      showInline(story._id, "toggled", "Failed");
    } finally {
      setBusyIds((prev) => ({ ...prev, [story._id]: false }));
    }
  }

  async function onGenerateTitle(story) {
    setBusyIds((prev) => ({ ...prev, [story._id]: true }));

    try {
      const res = await editorialFetch("generate-title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: story.content }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed");

      const title = (data.title || "").trim();
      setTitleMap((prev) => ({ ...prev, [story._id]: title }));
      showInline(story._id, "titled");
    } catch {
      showInline(story._id, "titled", "Failed");
    } finally {
      setBusyIds((prev) => ({ ...prev, [story._id]: false }));
    }
  }

  async function onCorrectErrors(story) {
    setBusyIds((prev) => ({ ...prev, [story._id]: true }));
    showInline(story._id, "corrected", "Correcting...", 120000);

    try {
      const res = await editorialFetch(`story/${story._id}/correct-errors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const updated = await res.json();
      if (!res.ok) throw new Error(updated?.error || "Failed");

      setStories((arr) =>
        arr.map((item) => (item._id === story._id ? updated : item))
      );
      showInline(story._id, "corrected", true);
    } catch (error) {
      console.error("Correction failed:", error);
      showInline(story._id, "corrected", "Failed");
    } finally {
      setBusyIds((prev) => ({ ...prev, [story._id]: false }));
    }
  }

  async function copyText(text, id, key = "copied") {
    try {
      await navigator.clipboard.writeText(text || "");
      showInline(id, key);
    } catch {
      showInline(id, key, "Failed");
    }
  }

  async function onGenerateImages(story) {
    setBusyIds((prev) => ({ ...prev, [story._id]: true }));

    try {
      const notes = await renderStoryNotes(story);
      if (!notes.length) throw new Error("The story has no text to export.");
      for (let i = 0; i < notes.length; i++) {
        const url = URL.createObjectURL(await notes.draw(i));
        const link = document.createElement("a");
        link.download = `story-${story._id}-page-${i + 1}.png`;
        link.href = url;
        await clickPngDownload(link);
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
      showInline(story._id, "images", true);
    } catch (err) {
      console.error("Export failed:", err);
      showInline(story._id, "images", "Failed");
    } finally {
      setBusyIds((prev) => ({ ...prev, [story._id]: false }));
    }
  }

  return (
    <AdminShell>
      <section className="editorial-page review-page">
        <header className="editorial-heading">
          <div><h1>Review & approvals</h1><p>Anonymous story submissions</p></div>
          <Link href="/admin/questions" className="editorial-button"><CircleHelp size={17} /> Daily questions</Link>
        </header>

        {errorMsg && (
          <div className="editorial-notice editorial-error editorial-actions" role="alert">
            <span>{errorMsg}</span>
            <button type="button" className="editorial-button" onClick={() => fetchStories(page)}>Try again</button>
          </div>
        )}
        {loading && <p className="editorial-empty" role="status">Loading submissions...</p>}
        {!loading && !errorMsg && !stories.length && <p className="editorial-empty">No submissions on this page.</p>}

        {!loading && !errorMsg && (
          <div className="editorial-list">
            {stories.map((story) => {
              const title = titleMap[story._id];
              const busy = Boolean(busyIds[story._id]);
              const status = feedback[story._id] || {};
              const messages = [
                ["copied", "Story copied", "Could not copy story"],
                ["titleCopied", "Title copied", "Could not copy title"],
                ["titled", "Title generated", "Could not generate title"],
                ["corrected", "Story corrected", "Could not correct story"],
                ["edited", "Changes saved", "Could not save changes"],
                ["images", "Downloads sent", "Could not export images"],
                ["toggled", "Approval updated", "Could not update approval"],
              ];
              return (
                <article key={story._id} className="editorial-card review-story">
                  <header className="editorial-card-meta">
                    <span className={`editorial-badge ${story.isPublic ? "editorial-public" : "editorial-pending"}`}>
                      <span className="review-status-dot" aria-hidden="true" />
                      {story.isPublic ? "Published" : "Pending review"}
                    </span>
                    <span className="editorial-badge">{story.category}</span>
                    {story.createdAt && (
                      <time dateTime={story.createdAt}>
                        {new Date(story.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                      </time>
                    )}
                  </header>

                  <div className="review-story-grid">
                    <div className="editorial-card-body">
                      <StoryQuestion text={story.questionText} />
                      {title && (
                        <div className="review-generated-title">
                          <div><span>Generated title</span><h2>{title}</h2></div>
                          <button type="button" className="admin-icon-button" title="Copy title" aria-label="Copy title"
                            onClick={() => copyText(title, story._id, "titleCopied")}><Copy size={16} /></button>
                        </div>
                      )}
                      <StoryExcerpt text={story.content} maxWords={80} />
                    </div>

                    <footer className="review-story-tools">
                      <div className="editorial-actions review-primary-actions">
                        <button type="button" disabled={busy} className={`editorial-button ${story.isPublic ? "" : "editorial-primary"}`}
                          onClick={() => onTogglePublic(story)}>
                          {story.isPublic ? <Undo2 size={15} /> : <Check size={16} />}
                          {story.isPublic ? "Unapprove" : "Approve story"}
                        </button>
                        <button type="button" disabled={busy} className="editorial-button" onClick={() => onGenerateImages(story)}>
                          <Download size={16} /> Export PNGs
                        </button>
                      </div>
                      <div className="review-edit-actions">
                        <button type="button" className="review-tool" disabled={busy} onClick={() => onEditStory(story)}><PenLine size={16} /> Edit story</button>
                        <button type="button" className="review-tool" onClick={() => copyText(story.content, story._id)}><Copy size={16} /> Copy story</button>
                        <button type="button" className="review-tool" disabled={busy} onClick={() => onGenerateTitle(story)}><Sparkles size={16} /> Generate title</button>
                        <button type="button" className="review-tool" disabled={busy} onClick={() => onCorrectErrors(story)}><SpellCheck size={16} /> Correct errors</button>
                      </div>
                      <div className="review-feedback" role="status">
                        {busy && <span><LoaderCircle size={14} className="animate-spin" /> {status.corrected === "Correcting..." ? "Correcting story..." : "Working..."}</span>}
                        {messages.map(([key, success, failure]) => status[key] && status[key] !== "Correcting..." && (
                          <span key={key} className={status[key] === "Failed" ? "editorial-error" : "review-success"}>
                            {status[key] === "Failed" ? failure : success}
                          </span>
                        ))}
                      </div>
                    </footer>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <StoryPagination page={page} hasMore={hasMore} loading={loading} onChange={(nextPage) => {
          setPage(nextPage);
          window.scrollTo(0, 0);
        }} />
      </section>

      {editingStory && (
        <EditStoryOverlay
          key={editingStory._id}
          initialText={editingStory.content}
          onClose={() => setEditingStory(null)}
          onSave={onSaveEditedStory}
        />
      )}
    </AdminShell>
  );
}
