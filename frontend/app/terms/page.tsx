import Link from "next/link";

export const metadata = { title: "Terms of Use — SaveFB" };

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <article className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        <Link href="/" className="text-sm font-semibold text-blue-700 dark:text-blue-300">← SaveFB</Link>
        <h1 className="mt-7 text-3xl font-bold">Terms of Use</h1>
        <p className="mt-3 text-sm text-slate-500">Last updated: December 2026</p>
        <div className="mt-7 space-y-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
          <p>Use SaveFB only to retrieve public video content that you own or have permission to download. You are responsible for respecting copyright, privacy, and the terms that apply to the content and platform.</p>
          <p>SaveFB does not bypass login requirements, privacy controls, or other access restrictions. Private, restricted, unsupported, or unavailable videos cannot be retrieved.</p>
          <p>The service is provided as available. Video formats and direct links are supplied by the original host, can change or expire, and are not guaranteed.</p>
          <p>SaveFB is an independent service and is not affiliated with, endorsed by, or sponsored by Meta Platforms, Inc. or Facebook.</p>
        </div>
      </article>
    </main>
  );
}
