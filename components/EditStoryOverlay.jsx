import { useEffect, useRef, useState } from "react";

export default function EditStoryOverlay({ initialText, onClose, onSave }) {
  const dialog = useRef(null);
  const [text, setText] = useState(initialText || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const node = dialog.current;
    if (!node.open) node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    if (!await onSave(text)) setError("Could not save the story. Please try again.");
    setSaving(false);
  }

  return (
    <dialog ref={dialog} className="editorial-edit-dialog" aria-labelledby="edit-story-title"
      onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
      <h2 id="edit-story-title">Edit story</h2>
      <form onSubmit={submit} className="editorial-edit">
        <label>Story content
          <textarea rows={11} value={text} autoFocus required disabled={saving}
            onChange={(event) => setText(event.target.value)} />
        </label>
        {error && <p role="alert" className="editorial-error text-sm">{error}</p>}
        <div className="editorial-actions">
          <button type="button" className="editorial-button" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="editorial-button editorial-primary" disabled={saving || !text.trim()}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
