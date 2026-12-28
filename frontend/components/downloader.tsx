"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Clipboard,
  Download,
  Film,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";

type VideoFormat = {
  format_id: string;
  quality: string;
  extension: string;
  filesize: number | null;
  url: string;
};

type VideoInfo = {
  success: true;
  title: string;
  thumbnail: string | null;
  duration: number | null;
  formats: VideoFormat[];
};

const facebookHosts = new Set([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "web.facebook.com",
  "fb.watch",
  "www.fb.watch",
]);

function isValidFacebookUrl(value: string) {
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === "https:" &&
      facebookHosts.has(parsed.hostname.toLowerCase()) &&
      !parsed.username &&
      !parsed.password &&
      (parsed.port === "" || parsed.port === "443")
    );
  } catch {
    return false;
  }
}

function formatDuration(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds)) return "Duration unavailable";
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;
  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

function formatFileSize(bytes: number | null) {
  if (!bytes || bytes <= 0) return "Size not provided";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex > 0 && value < 10 ? 1 : 0)} ${units[unitIndex]}`;
}

function messageForStatus(status: number, detail?: string) {
  if (status === 422) return detail || "That Facebook link is private, restricted, or unsupported.";
  if (status === 429) return "You’ve made several requests. Please wait a minute and try again.";
  if (status === 504) return "The request timed out. Please try again in a moment.";
  if (status >= 500) return detail || "We couldn’t retrieve this video. Please try again.";
  return detail || "Something went wrong. Check the link and try again.";
}

export function Downloader() {
  const [url, setUrl] = useState("");
  const [video, setVideo] = useState<VideoInfo | null>(null);
  const [selectedFormatId, setSelectedFormatId] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pasteNote, setPasteNote] = useState("");
  const [downloadNotice, setDownloadNotice] = useState("");

  const selectedFormat =
    video?.formats.find((item) => item.format_id === selectedFormatId) ??
    video?.formats[0];

  async function pasteFromClipboard() {
    setPasteNote("");
    try {
      const clipboardText = await navigator.clipboard.readText();
      if (!clipboardText) {
        setPasteNote("Your clipboard is empty.");
        return;
      }
      setUrl(clipboardText.trim());
      setError("");
    } catch {
      setPasteNote("Clipboard access isn’t available. Paste the link into the field.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPasteNote("");
    setDownloadNotice("");
    setVideo(null);

    if (!isValidFacebookUrl(url)) {
      setError("Enter a valid HTTPS link from Facebook or fb.watch.");
      return;
    }

    const downloadTab = window.open("about:blank", "_blank");
    if (downloadTab) {
      downloadTab.opener = null;
      downloadTab.document.title = "Preparing video | SaveFB";
      const message = downloadTab.document.createElement("p");
      message.textContent =
        "SaveFB is finding the best available quality. This tab will open the video when ready.";
      downloadTab.document.body.replaceChildren(message);
    }

    setIsLoading(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 28_000);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
      const response = await fetch(`${apiBase}/api/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
        signal: controller.signal,
      });
      const payload = (await response.json().catch(() => ({}))) as {
        detail?: string;
        formats?: VideoFormat[];
      } & Partial<VideoInfo>;

      if (!response.ok) {
        throw new Error(messageForStatus(response.status, payload.detail));
      }
      if (!payload.title || !Array.isArray(payload.formats) || payload.formats.length === 0) {
        throw new Error("No downloadable video formats were returned for this link.");
      }

      const result = payload as VideoInfo;
      const bestFormat = result.formats[0];
      setVideo(result);
      setSelectedFormatId(bestFormat.format_id);
      if (downloadTab && !downloadTab.closed) {
        downloadTab.location.replace(bestFormat.url);
        setDownloadNotice(
          `Opening ${bestFormat.quality} ${bestFormat.extension.toUpperCase()} in a new tab. If it plays inline, use your browser’s download control.`,
        );
      } else {
        setDownloadNotice(
          "Your browser blocked the automatic download tab. Choose a format below to open it.",
        );
      }
    } catch (requestError) {
      if (downloadTab && !downloadTab.closed) {
        downloadTab.close();
      }
      if (requestError instanceof DOMException && requestError.name === "AbortError") {
        setError("The request timed out. Please try again in a moment.");
      } else if (requestError instanceof TypeError) {
        setError("Could not reach the service. Check your connection and try again.");
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not retrieve this video. Please try again.",
        );
      }
    } finally {
      window.clearTimeout(timeout);
      setIsLoading(false);
    }
  }

  function clearForm() {
    setUrl("");
    setVideo(null);
    setError("");
    setPasteNote("");
    setDownloadNotice("");
    setSelectedFormatId("");
  }

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
        <label htmlFor="facebook-url" className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200">
          Facebook video link
        </label>
        <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_32px_-18px_rgba(15,35,75,0.28)] transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50 sm:flex-row dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-blue-800 dark:focus-within:ring-blue-950">
          <div className="flex min-w-0 flex-1 items-center px-3">
            <input
              id="facebook-url"
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://www.facebook.com/reel/..."
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setError("");
                setDownloadNotice("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "url-error" : "url-help"}
              className="h-12 w-full min-w-0 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
            />
            {url && (
              <button
                type="button"
                onClick={clearForm}
                aria-label="Clear link"
                className="ml-1 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X size={17} />
              </button>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={pasteFromClipboard}
            className="h-12 px-4 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Clipboard size={16} />
            Paste
          </Button>
          <Button type="submit" size="lg" disabled={isLoading} className="h-12 px-6">
            {isLoading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Checking link
              </>
            ) : (
              <>
                <Download size={18} />
                Find & download
              </>
            )}
          </Button>
        </div>
        {error ? (
          <p id="url-error" role="alert" className="mt-3 flex items-start gap-2 text-left text-sm text-red-700 dark:text-red-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {error}
          </p>
        ) : (
          <p id="url-help" className="mt-3 text-left text-xs leading-5 text-slate-500 dark:text-slate-400">
            Find & download opens the best available quality. Only use public videos you own or have permission to save.
          </p>
        )}
        {pasteNote && <p role="status" className="mt-2 text-left text-xs text-slate-500 dark:text-slate-400">{pasteNote}</p>}
        {downloadNotice && <p role="status" className="mt-2 text-left text-xs text-slate-600 dark:text-slate-400">{downloadNotice}</p>}
      </form>

      <AnimatePresence mode="wait">
        {isLoading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-8 flex max-w-3xl items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-5 py-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-100"
            role="status"
          >
            <LoaderCircle size={18} className="shrink-0 animate-spin" />
            Retrieving available video formats. This may take a few seconds.
          </motion.div>
        )}
        {video && !isLoading && selectedFormat && (
          <motion.section
            key="result"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-8 max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_16px_48px_-36px_rgba(15,35,75,0.5)] dark:border-slate-700 dark:bg-slate-900"
            aria-label="Video download options"
          >
            <div className="grid md:grid-cols-[240px_1fr]">
              <div className="relative min-h-48 bg-slate-100 dark:bg-slate-800">
                {video.thumbnail ? (
                  // External thumbnail URLs are provided by the video extractor.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={video.thumbnail}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                    <Film size={42} strokeWidth={1.4} />
                  </div>
                )}
                {video.duration !== null && (
                  <span className="absolute bottom-3 right-3 rounded-md bg-slate-950/80 px-2 py-1 text-xs font-medium text-white">
                    {formatDuration(video.duration)}
                  </span>
                )}
              </div>
              <div className="p-5 sm:p-6">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      <Check size={14} /> Video found
                    </p>
                    <h2 className="line-clamp-2 text-lg font-semibold leading-6 text-slate-950 dark:text-white">
                      {video.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {video.duration === null ? "Duration unavailable" : formatDuration(video.duration)}
                    </p>
                  </div>
                  <Film size={19} className="mt-1 shrink-0 text-slate-400" />
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]">
                  <label>
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Available quality
                    </span>
                    <select
                      value={selectedFormat.format_id}
                      onChange={(event) => setSelectedFormatId(event.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-700 dark:focus:ring-blue-950"
                    >
                      {video.formats.map((format) => (
                        <option key={format.format_id} value={format.format_id}>
                          {format.quality} · {format.extension.toUpperCase()} · {formatFileSize(format.filesize)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-end">
                    <a
                      href={selectedFormat.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 sm:w-auto"
                    >
                      <Download size={17} />
                      Download
                    </a>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  The video is served directly from Facebook. Download links may expire; retrieve the link again if needed.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><ShieldCheck size={15} /> No permanent video storage</span>
              <button
                type="button"
                onClick={clearForm}
                className="inline-flex items-center gap-1.5 self-start font-semibold text-blue-700 hover:text-blue-900 sm:self-auto dark:text-blue-300 dark:hover:text-blue-200"
              >
                <RotateCcw size={14} /> Download another video
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
