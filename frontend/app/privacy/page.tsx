import Link from "next/link";

export const metadata = { title: "Privacy Policy — SaveFB" };

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <article className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        <Link href="/" className="text-sm font-semibold text-blue-700 dark:text-blue-300">← SaveFB</Link>
        <h1 className="mt-7 text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-3 text-sm text-slate-500">Last updated: December 2026</p>
        <div className="mt-7 space-y-5 text-sm leading-7 text-slate-600 dark:text-slate-300">
          <p>SaveFB does not request or store Facebook passwords, session cookies, or account credentials. Do not submit credentials or private information.</p>
          <p>When you submit a link, the service processes it to retrieve available video metadata and temporary format links. It does not permanently store video files. Request logs may contain technical error information needed to operate the service.</p>
          <p>Temporary download links are provided by the original video host and may expire. External sites and hosts have their own privacy policies and practices.</p>
          <p>Use SaveFB only for content you own or are authorized to download, and in compliance with applicable laws and platform terms.</p>
          <p>For privacy questions or feedback, email <a className="font-medium text-blue-700 hover:underline dark:text-blue-300" href="mailto:colethirteen9@gmail.com">colethirteen9@gmail.com</a>.</p>
        </div>
      </article>
    </main>
  );
}
