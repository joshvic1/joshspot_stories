"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { editorialFetch } from "@/utils/editorialFetch";
import {
  ArrowLeft, ChevronDown, CircleAlert, FileText, ImagePlus, LoaderCircle,
  Paperclip, Send, Settings2, Star, X,
} from "lucide-react";
import "../styles/createStory.css";

const categories = [
  ["love", "Love"],
  ["sex", "Sex"],
  ["relationship", "Relationship"],
  ["heartbreak", "Heartbreak"],
  ["others", "Others"],
];

export default function CreateStory() {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("others");
  const [isFeatured, setIsFeatured] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef(null);
  const router = useRouter();
  const words = content.match(/\S+/g)?.length || 0;

  useEffect(() => {
    const url = attachment?.url;
    if (url) return () => URL.revokeObjectURL(url);
  }, [attachment]);

  function selectFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!/^(image|video)\//.test(file.type)) {
      setError("Choose an image or video file.");
      event.target.value = "";
      return;
    }
    setError("");
    setAttachment({ file, url: URL.createObjectURL(file) });
  }

  function removeFile() {
    setAttachment(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function publish(event) {
    event.preventDefault();
    if (!content.trim() || loading) return;
    setLoading(true);
    setError("");
    try {
      let media = "";
      if (attachment) {
        const formData = new FormData();
        formData.append("file", attachment.file);
        const response = await fetch("/api/upload", { method: "POST", body: formData });
        const upload = await response.json().catch(() => null);
        if (!response.ok || !upload?.url) throw new Error(upload?.error || "Media could not be uploaded. Remove it to publish the story without an attachment.");
        media = upload.url;
      }
      const response = await editorialFetch("all-stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), category, isFeatured, media }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "The story could not be published. Please try again.");
      }
      router.push("/admin/manage");
    } catch (err) {
      setError(err.message || "The story could not be published. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="story-compose">
      <header className="story-compose-heading">
        <div>
          <h1>Create story</h1>
          <p>Write and publish a new story to Joshspot.</p>
        </div>
        <Link href="/admin/manage" className="story-secondary">
          <ArrowLeft size={16} /> Manage stories
        </Link>
      </header>

      <form onSubmit={publish} className="story-compose-form">
        <div className="story-editor-column">
          <section className="story-panel" aria-labelledby="story-content-heading">
            <div className="story-panel-heading">
              <FileText size={19} />
              <h2 id="story-content-heading"><label htmlFor="story-content">Story content</label></h2>
              <span className="story-panel-meta">Plain text</span>
            </div>
            <textarea id="story-content" className="story-editor" placeholder="Start writing your story..."
              value={content} onChange={(event) => setContent(event.target.value)} required disabled={loading} />
            <div className="story-editor-footer">
              <span>{words.toLocaleString()} {words === 1 ? "word" : "words"}</span>
              <span>{content.length.toLocaleString()} {content.length === 1 ? "character" : "characters"}</span>
            </div>
          </section>

          <section className="story-panel" aria-labelledby="story-media-heading">
            <div className="story-panel-heading">
              <Paperclip size={19} />
              <h2 id="story-media-heading">Attachment</h2>
              <span className="story-panel-meta">Optional</span>
            </div>
            <div className="story-attachment-area">
              <input ref={fileInput} id="story-media" className="sr-only story-file-input" type="file"
                accept="image/*,video/*" onChange={selectFile} disabled={loading} />
              {attachment ? (
                <div className="story-attachment-preview">
                  {attachment.file.type.startsWith("video/")
                    ? <video controls src={attachment.url} />
                    : <img src={attachment.url} alt="Story attachment preview" />}
                  <div className="story-attachment-filename">
                    <span>{attachment.file.name}</span>
                    <button type="button" className="admin-icon-button" aria-label="Remove attachment"
                      title="Remove attachment" onClick={removeFile} disabled={loading}><X size={17} /></button>
                  </div>
                  <label htmlFor="story-media" className="story-replace-file">Replace file</label>
                </div>
              ) : (
                <label htmlFor="story-media" className="story-file-picker">
                  <span className="story-file-icon"><ImagePlus size={20} /></span>
                  <span><strong>Choose a file</strong><small>Image or video</small></span>
                </label>
              )}
            </div>
          </section>
        </div>

        <section className="story-panel story-settings" aria-labelledby="story-settings-heading">
          <div className="story-panel-heading">
            <Settings2 size={19} />
            <h2 id="story-settings-heading">Publishing settings</h2>
          </div>
          <div className="story-settings-body">
            <label className="story-field-label" htmlFor="story-category">Category</label>
            <div className="story-select">
              <select id="story-category" value={category} onChange={(event) => setCategory(event.target.value)} disabled={loading}>
                {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </div>
            <label className="story-feature">
              <span className="story-feature-icon"><Star size={17} /></span>
              <span><strong>Featured story</strong><small>Show in the featured collection.</small></span>
              <input type="checkbox" className="sr-only" role="switch" checked={isFeatured}
                onChange={(event) => setIsFeatured(event.target.checked)} disabled={loading} />
              <span className="story-switch" aria-hidden="true" />
            </label>
          </div>
          <div className="story-settings-footer">
            {error && <p role="alert" className="story-publish-error"><CircleAlert size={16} />{error}</p>}
            <button type="submit" className="story-publish" disabled={loading || !content.trim()}>
              {loading ? <LoaderCircle className="animate-spin" size={17} /> : <Send size={17} />}
              {loading ? "Publishing..." : "Publish story"}
            </button>
          </div>
        </section>
      </form>
    </section>
  );
}
