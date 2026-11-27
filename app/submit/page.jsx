"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import MainLayout from "@/components/Layout/MainLayout";
import BackButton from "@/components/BackToPrev";
import "./submit.css";

const categories = ["love", "sex", "relationship", "heartbreak", "others"];

export default function SubmitPage() {
  return (
    <Suspense fallback={<p role="status">Loading submission form...</p>}>
      <SubmitForm />
    </Suspense>
  );
}

function SubmitForm() {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("public");
  const [loading, setLoading] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const router = useRouter();

  const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
  const questionCode = useSearchParams().get("q");
  const [prompt, setPrompt] = useState(null);
  const currentPrompt = prompt?.code === questionCode ? prompt : null;
  const waitingForPrompt = questionCode !== null && !currentPrompt;
  const questionText = currentPrompt?.text;
  const selectedCategory = category || (questionText ? "others" : "");

  useEffect(() => {
    if (questionCode === null) return;
    const controller = new AbortController();
    async function loadQuestion() {
      try {
        if (!/^[A-Za-z0-9_-]{12}$/.test(questionCode)) {
          throw new Error("This question link could not be found.");
        }
        const response = await fetch(`${baseUrl}/api/questions/${questionCode}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load the question.");
        setPrompt({ code: questionCode, text: data.text });
      } catch (error) {
        if (!controller.signal.aborted) setPrompt({ code: questionCode, error: error.message });
      }
    }
    loadQuestion();
    return () => controller.abort();
  }, [baseUrl, questionCode]);

  const submitStory = async ({ content, category, type }) => {
    try {
      const response = await fetch(`${baseUrl}/api/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content, category, type, questionCode: questionText ? questionCode : undefined }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit story");
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  useEffect(() => {
    if (popupMessage) {
      setShowPopup(true);
      const timer = setTimeout(() => {
        setShowPopup(false);
        setPopupMessage("");
        if (popupMessage === "Story submitted successfully!") {
          router.push("/");
        }
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [popupMessage, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (questionCode !== null && !questionText) return;

    const linkRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
    if (linkRegex.test(content)) {
      setPopupMessage("Links are not allowed.");
      return;
    }

    if (!selectedCategory) {
      setPopupMessage("Please select a category.");
      return;
    }

    setLoading(true);
    const result = await submitStory({ content, category: selectedCategory, type });
    setLoading(false);

    if (result.success) {
      const existing = JSON.parse(localStorage.getItem("myStories")) || [];
      const newStory = { content, category: selectedCategory, type, time: Date.now() };
      localStorage.setItem(
        "myStories",
        JSON.stringify([...existing, newStory])
      );
      setPopupMessage("Story submitted successfully!");
      setContent("");
      setCategory("");
      setType("public");
    } else {
      setPopupMessage(result.error || "Error submitting story.");
    }
  };

  return (
    <MainLayout>
      <BackButton className="back" />
      <main className="submit-container">
        <div className="submit-form-wrapper">
          <h2 className="submit-title">📨 Submit Anonymous Story</h2>
          {waitingForPrompt && <p role="status">Loading question...</p>}
          {currentPrompt?.error && (
            <div role="alert">
              <p>{currentPrompt.error}</p>
              <Link href="/submit" className="underline">Submit without a question</Link>
            </div>
          )}
          {questionText && (
            <div className="mb-5 rounded-lg border border-violet-400/40 px-4 py-3">
              <p className="text-sm font-semibold">Daily Question</p>
              <h3 id="submit-question" className="mt-1 break-words text-lg font-bold">{questionText}</h3>
            </div>
          )}
          {!waitingForPrompt && !currentPrompt?.error && <form onSubmit={handleSubmit} className="submit-form">
            <textarea
              aria-label={questionText ? "Your anonymous answer" : "Your anonymous story"}
              aria-describedby={questionText ? "submit-question" : undefined}
              placeholder={questionText ? "Write your anonymous answer..." : "Write your anonymous story here..."}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              rows={6}
            />

            <div className="radio-group">
              <label>Select a Category:</label>
              <div className="radio-options emoji-radio">
                {categories.map((cat) => {
                  const emojis = {
                    love: "❤️",
                    sex: "🍑",
                    relationship: "💑",
                    heartbreak: "💔",
                    others: "🌟",
                  };
                  return (
                    <label
                      key={cat}
                      className={`emoji-option ${
                        selectedCategory === cat ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="category"
                        value={cat}
                      checked={selectedCategory === cat}
                        onChange={(e) => setCategory(e.target.value)}
                        required
                      />
                      <span>
                        {emojis[cat]}{" "}
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Submitting..." : "Submit Anonymously"}
            </button>
          </form>}

          {showPopup && (
            <div
              className={`toast-popup ${
                popupMessage.includes("Error") ? "error" : "success"
              }`}
            >
              {popupMessage}
            </div>
          )}
        </div>
      </main>
    </MainLayout>
  );
}
