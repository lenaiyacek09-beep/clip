"use client";

import { useState } from "react";

type ClipMode = "duration" | "highlight";
type Language = "en" | "id";

interface ProcessingResult {
  status: "idle" | "processing" | "done" | "error";
  message?: string;
  downloadUrl?: string;
  subtitles?: string;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [language, setLanguage] = useState<Language>("id");
  const [clipMode, setClipMode] = useState<ClipMode>("duration");
  const [startTime, setStartTime] = useState("00:00:00");
  const [endTime, setEndTime] = useState("00:01:00");
  const [result, setResult] = useState<ProcessingResult>({ status: "idle" });

  const detectPlatform = (url: string): string => {
    if (url.includes("youtube.com") || url.includes("youtu.be")) return "YouTube";
    if (url.includes("tiktok.com")) return "TikTok";
    return "Unknown";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim()) {
      setResult({ status: "error", message: "Masukkan URL video!" });
      return;
    }

    const platform = detectPlatform(url);
    if (platform === "Unknown") {
      setResult({
        status: "error",
        message: "URL tidak valid. Gunakan link YouTube atau TikTok.",
      });
      return;
    }

    setResult({ status: "processing", message: "Memproses video..." });

    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          language,
          clipMode,
          startTime: clipMode === "duration" ? startTime : undefined,
          endTime: clipMode === "duration" ? endTime : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setResult({ status: "error", message: data.error || "Terjadi kesalahan" });
        return;
      }

      setResult({
        status: "done",
        message: "Video berhasil diproses!",
        downloadUrl: data.downloadUrl,
        subtitles: data.subtitles,
      });
    } catch (error) {
      setResult({
        status: "error",
        message: "Gagal menghubungi server. Coba lagi nanti.",
      });
    }
  };

  return (
    <main className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="py-8 text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-2">
          🎬 AutoClip
        </h1>
        <p className="text-lg text-indigo-200">
          Auto Clip Video YouTube & TikTok + Translate Subtitle
        </p>
      </header>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 pb-12">
        <form onSubmit={handleSubmit} className="card space-y-6">
          {/* URL Input */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              🔗 Link Video (YouTube / TikTok)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... atau https://www.tiktok.com/@..."
              className="input-field"
            />
            {url && (
              <p className="mt-2 text-sm text-indigo-400">
                Platform: {detectPlatform(url)}
              </p>
            )}
          </div>

          {/* Language Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              🌐 Bahasa Translate Subtitle
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLanguage("id")}
                className={`py-3 px-4 rounded-xl font-medium transition-all ${
                  language === "id"
                    ? "bg-indigo-600 text-white ring-2 ring-indigo-400"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                🇮🇩 Indonesia
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`py-3 px-4 rounded-xl font-medium transition-all ${
                  language === "en"
                    ? "bg-indigo-600 text-white ring-2 ring-indigo-400"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                🇺🇸 English
              </button>
            </div>
          </div>

          {/* Clip Mode */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              ✂️ Mode Clip
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setClipMode("duration")}
                className={`py-3 px-4 rounded-xl font-medium transition-all ${
                  clipMode === "duration"
                    ? "bg-indigo-600 text-white ring-2 ring-indigo-400"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                ⏱️ Durasi Tertentu
              </button>
              <button
                type="button"
                onClick={() => setClipMode("highlight")}
                className={`py-3 px-4 rounded-xl font-medium transition-all ${
                  clipMode === "highlight"
                    ? "bg-indigo-600 text-white ring-2 ring-indigo-400"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                }`}
              >
                🔥 Bagian Menarik (AI)
              </button>
            </div>
          </div>

          {/* Duration inputs (only show if mode is duration) */}
          {clipMode === "duration" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Mulai (HH:MM:SS)
                </label>
                <input
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="00:00:00"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Selesai (HH:MM:SS)
                </label>
                <input
                  type="text"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="00:01:00"
                  className="input-field"
                />
              </div>
            </div>
          )}

          {clipMode === "highlight" && (
            <div className="bg-gray-800/50 border border-indigo-900 rounded-xl p-4">
              <p className="text-sm text-indigo-300">
                💡 Mode AI akan menganalisis audio video dan secara otomatis memilih
                bagian paling menarik (berdasarkan volume, kecepatan bicara, dan keyword).
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={result.status === "processing"}
            className="btn-primary w-full text-lg"
          >
            {result.status === "processing" ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin h-5 w-5"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Memproses...
              </span>
            ) : (
              "🚀 Proses Video"
            )}
          </button>
        </form>

        {/* Result Section */}
        {result.status !== "idle" && result.status !== "processing" && (
          <div className="mt-6 card">
            {result.status === "error" && (
              <div className="flex items-center gap-3 text-red-400">
                <span className="text-2xl">❌</span>
                <p>{result.message}</p>
              </div>
            )}

            {result.status === "done" && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-green-400">
                  <span className="text-2xl">✅</span>
                  <p className="font-semibold">{result.message}</p>
                </div>

                {result.subtitles && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-400 mb-2">
                      📝 Subtitle ({language === "id" ? "Indonesia" : "English"}):
                    </h3>
                    <div className="bg-gray-800 rounded-xl p-4 max-h-48 overflow-y-auto">
                      <pre className="text-sm text-gray-300 whitespace-pre-wrap">
                        {result.subtitles}
                      </pre>
                    </div>
                  </div>
                )}

                {result.downloadUrl && (
                  <a
                    href={result.downloadUrl}
                    download
                    className="btn-primary inline-block text-center w-full"
                  >
                    ⬇️ Download Video + Subtitle
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Info Section */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card text-center">
            <div className="text-3xl mb-2">🎥</div>
            <h3 className="font-semibold mb-1">YouTube & TikTok</h3>
            <p className="text-sm text-gray-400">
              Support kedua platform
            </p>
          </div>
          <div className="card text-center">
            <div className="text-3xl mb-2">🌍</div>
            <h3 className="font-semibold mb-1">Auto Translate</h3>
            <p className="text-sm text-gray-400">
              English ↔ Indonesia
            </p>
          </div>
          <div className="card text-center">
            <div className="text-3xl mb-2">✂️</div>
            <h3 className="font-semibold mb-1">Smart Clip</h3>
            <p className="text-sm text-gray-400">
              Manual atau AI auto-detect
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
