"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, PenLine, Plus, Star, Trash2 } from "lucide-react";
import { StoryExcerpt, StoryPagination, StoryQuestion } from "@/components/EditorialStory";
import { editorialFetch } from "@/utils/editorialFetch";

export default function ManageStories() {
  const [stories, setStories] = useState([]);
  const [editingStory, setEditingStory] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await editorialFetch(`all-stories?page=${page}&limit=5`, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load stories.");
        const data = await response.json();
        setStories(Array.isArray(data.stories) ? data.stories : []);
        setHasMore(Boolean(data.hasMore));
      } catch {
        if (!controller.signal.aborted) {
          setStories([]);
          setHasMore(false);
          setError("Could not load stories.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [page]);

  async function updateStory(id, method, changes) {
    setBusy(id);
    setError("");
    try {
      const response = await editorialFetch(`story/${id}`, {
        method,
        ...(changes && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) }),
      });
      if (!response.ok) throw new Error("The change could not be saved.");
      if (method === "DELETE") {
        setStories((items) => items.filter((item) => item._id !== id));
      } else {
        const updated = await response.json();
        setStories((items) => items.map((item) => item._id === id ? { ...item, ...updated } : item));
        if (changes.content !== undefined) setEditingStory(null);
      }
    } catch {
      setError("The change could not be saved. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  function startEditing(story) {
    setEditingStory(story._id);
    setEditForm({ content: story.content, category: story.category, media: story.media || "" });
  }

  const changeField = ({ target: { name, value } }) => setEditForm((form) => ({ ...form, [name]: value }));

  return (
    <section className="editorial-page">
      <header className="editorial-heading">
        <div><h1>Manage stories</h1><p>Published stories</p></div>
        <Link className="editorial-button editorial-primary" href="/admin/create"><Plus size={17} /> Create story</Link>
      </header>
      {error && <p className="editorial-notice editorial-error" role="alert">{error}</p>}
      {loading ? (
        <p className="editorial-empty" role="status">Loading stories...</p>
      ) : (
        <div className="editorial-list">
          {!stories.length && !error && <p className="editorial-empty">No stories on this page.</p>}
          {stories.map((story) => (
            <article key={story._id} className="editorial-card">
              <header className="editorial-card-meta">
                <span className="editorial-badge"><BookOpen size={14} /> {story.category}</span>
                {story.isFeatured && <span className="editorial-badge editorial-featured"><Star size={13} /> Featured</span>}
              </header>
              <div className="editorial-card-body">
                <StoryQuestion text={story.questionText} />
                {editingStory === story._id ? (
                  <form className="editorial-edit" onSubmit={(event) => {
                    event.preventDefault();
                    updateStory(story._id, "PUT", editForm);
                  }}>
                    <label>Story content<textarea name="content" value={editForm.content} required rows={7} onChange={changeField} /></label>
                    <label>Category<select name="category" value={editForm.category} onChange={changeField}>
                      {["love", "sex", "relationship", "heartbreak", "others"].map((category) => <option key={category} value={category}>{category}</option>)}
                    </select></label>
                    <label>Media URL<input name="media" value={editForm.media} onChange={changeField} /></label>
                    <div className="editorial-actions">
                      <button className="editorial-button editorial-primary" disabled={Boolean(busy)}>Save changes</button>
                      <button className="editorial-button" type="button" onClick={() => setEditingStory(null)}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <StoryExcerpt text={story.content} />
                    {story.media && (/\.(mp4|webm|mov)(?:[?#]|$)/i.test(story.media)
                      ? <video controls preload="metadata" src={story.media} className="editorial-media" />
                      : <img loading="lazy" src={story.media} alt="Story attachment" className="editorial-media" />)}
                  </>
                )}
              </div>
              {editingStory !== story._id && (
                <footer className="editorial-actions editorial-card-footer">
                  <button type="button" className="editorial-button" disabled={Boolean(busy)} onClick={() => startEditing(story)}><PenLine size={15} /> Edit</button>
                  <button type="button" className="editorial-button" disabled={Boolean(busy)} onClick={() => updateStory(story._id, "PUT", { isFeatured: !story.isFeatured })}>
                    <Star size={15} /> {story.isFeatured ? "Unfeature" : "Feature"}
                  </button>
                  <button type="button" className="editorial-button editorial-danger" disabled={Boolean(busy)} onClick={() => {
                    if (window.confirm("Delete this story permanently?")) updateStory(story._id, "DELETE");
                  }}><Trash2 size={15} /> Delete</button>
                </footer>
              )}
            </article>
          ))}
        </div>
      )}
      <StoryPagination page={page} hasMore={hasMore} loading={loading} onChange={(next) => {
        setEditingStory(null);
        setPage(next);
        window.scrollTo(0, 0);
      }} />
    </section>
  );
}
