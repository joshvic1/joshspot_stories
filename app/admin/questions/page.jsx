"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { editorialFetch } from "@/utils/editorialFetch";

export default function QuestionsPage() {
  const [questions, setQuestions] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await editorialFetch("questions", { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load questions.");
        setQuestions(data);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  async function request(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await editorialFetch("questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Question request failed.");
      setQuestions((items) => [data, ...items]);
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(code) {
    setError("");
    try {
      await navigator.clipboard.writeText(new URL(`/submit?q=${code}`, window.location.origin).href);
      setCopied(code);
    } catch {
      setError("Could not copy the link. Open the link and copy it from the address bar.");
    }
  }

  return (
    <section className="mx-auto max-w-3xl py-6">
      <h1 className="mb-6 text-2xl font-bold">Daily Questions</h1>
      {questions === null ? (
        !error && <p role="status">Loading questions...</p>
      ) : (
        <>
          <form className="border-b border-gray-400/40 pb-6" onSubmit={request}>
            <label className="mb-2 block font-medium" htmlFor="daily-question">New question</label>
            <textarea
              id="daily-question" rows={3} maxLength={240} required
              value={text} onChange={(event) => setText(event.target.value)}
              className="w-full rounded-md border border-gray-400 px-3 py-2 text-gray-950"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <button disabled={busy || !text.trim()} className="inline-flex items-center gap-2 rounded-md bg-violet-800 px-4 py-2 text-white disabled:opacity-50">
                <Plus size={18} /> {busy ? "Saving..." : "Create question"}
              </button>
              <span className="text-sm opacity-70">{text.length}/240</span>
            </div>
          </form>
          <h2 className="mt-6 text-lg font-semibold">Saved questions</h2>
          {!questions.length && <p className="mt-3 text-sm opacity-70">No questions yet.</p>}
          <ul className="divide-y divide-gray-400/40">
            {questions.map((question) => (
              <li key={question.code} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="break-words font-medium">{question.text}</p>
                  <a className="text-sm underline" href={`/submit?q=${question.code}`}>Open submission link</a>
                </div>
                <button
                  type="button" onClick={() => copyLink(question.code)}
                  className="inline-flex items-center gap-2 rounded-md border border-gray-400 px-3 py-2 text-sm"
                >
                  {copied === question.code ? <Check size={16} /> : <Copy size={16} />}
                  {copied === question.code ? "Copied" : "Copy link"}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert" className="mt-4 rounded-md bg-red-100 p-3 text-sm text-red-900">{error}</p>}
    </section>
  );
}
