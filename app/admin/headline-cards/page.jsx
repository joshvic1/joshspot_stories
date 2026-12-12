"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, LoaderCircle } from "lucide-react";
import { downloadHeadlineCard, HEADLINE_LIMIT, renderHeadlineCard } from "@/utils/headlineCardExport";
import HeadlineNewsTools from "./HeadlineNewsTools";
import "../styles/editorialStories.css";
import "../styles/headlineCards.css";

export default function HeadlineCards() {
  const [photo, setPhoto] = useState(null);
  const [headline, setHeadline] = useState("");
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [ready, setReady] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const preview = useRef(null);
  const selection = useRef(0);
  const hasInputs = Boolean(photo && headline.trim());

  function changeHeadline(value) {
    setHeadline(value);
    setError("");
    setStatus("");
    setPreviewError("");
  }

  async function choosePhoto(event) {
    const input = event.currentTarget;
    const id = ++selection.current;
    const file = input.files?.[0];
    setError("");
    setStatus("");
    setPhoto(null);
    setReady(false);
    setLoadingPhoto(false);
    if (!file) return;
    if ((file.type && !file.type.startsWith("image/")) || file.size > 20 * 1024 * 1024) {
      input.value = "";
      setError("Choose an image under 20 MB.");
      return;
    }

    const image = new Image();
    const url = URL.createObjectURL(file);
    setLoadingPhoto(true);
    try {
      image.src = url;
      await image.decode();
      if (selection.current === id) setPhoto(image);
    } catch {
      if (selection.current === id) {
        input.value = "";
        setError("This image could not be opened. Try a JPG, PNG, or WebP.");
      }
    } finally {
      URL.revokeObjectURL(url);
      if (selection.current === id) setLoadingPhoto(false);
    }
  }

  useEffect(() => {
    if (!hasInputs) return;
    let current = true;
    renderHeadlineCard(photo, headline).then((card) => {
      if (!current || !preview.current) return;
      const target = preview.current;
      target.width = card.width;
      target.height = card.height;
      target.getContext("2d").drawImage(card, 0, 0);
      setReady(true);
      setPreviewError("");
    }).catch((err) => {
      if (current) {
        setReady(false);
        setPreviewError(err.message || "Could not render the preview.");
      }
    });
    return () => { current = false; };
  }, [photo, headline, hasInputs]);

  async function generate(event) {
    event.preventDefault();
    if (!hasInputs || generating) return;
    setGenerating(true);
    setError("");
    setStatus("");
    try {
      await downloadHeadlineCard(photo, headline);
      setStatus("PNG download sent.");
    } catch (err) {
      setError(err.message || "Could not generate the image card.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <section className="editorial-page">
      <header className="editorial-heading"><h1>Headline cards</h1></header>
      <div className="headline-card-workspace">
        <form onSubmit={generate} className="editorial-edit headline-card-form">
          <label htmlFor="headline-photo">Photo
            <input id="headline-photo" type="file" accept="image/*" onChange={choosePhoto} disabled={generating} required />
          </label>
          <label htmlFor="headline-text">Headline
            <textarea id="headline-text" value={headline} onChange={(event) => changeHeadline(event.target.value)}
              rows={4} maxLength={HEADLINE_LIMIT} placeholder="Enter headline" required disabled={generating} />
          </label>
          <button className="editorial-button editorial-primary headline-card-generate" formNoValidate
            disabled={!hasInputs || loadingPhoto || generating}>
            {generating ? <LoaderCircle size={18} className="animate-spin" /> : <Download size={18} />}
            {generating ? "Generating..." : "Generate image card"}
          </button>
          {error && <p className="editorial-error text-sm" role="alert">{error}</p>}
          {status && <p className="text-sm" role="status">{status}</p>}
          <HeadlineNewsTools headline={headline} onApply={changeHeadline} />
        </form>

        <section className="headline-card-preview" aria-labelledby="headline-preview-heading">
          <h2 id="headline-preview-heading">Preview <span>1080 × 1350</span></h2>
          <div className="headline-card-preview-frame">
            <canvas ref={preview} hidden={!hasInputs || !ready} role="img" aria-label="Headline card preview" />
            {(!hasInputs || !ready) && (
              <div className="headline-card-empty">
                <ImagePlus size={28} aria-hidden="true" />
                <span>{previewError || (loadingPhoto ? "Opening photo..." : hasInputs ? "Generating preview..." : "No preview yet")}</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}
