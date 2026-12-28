import {
  ArrowDownToLine,
  BadgeCheck,
  CheckCircle2,
  CircleHelp,
  ChevronDown,
  Facebook,
  FileVideo2,
  Link2,
  Mail,
  MessageCircle,
  LockKeyhole,
  MonitorSmartphone,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { Downloader } from "@/components/downloader";
import { ThemeToggle } from "@/components/theme-toggle";

const faqs = [
  {
    question: "Can I download any Facebook video?",
    answer:
      "SaveFB is intended for public videos that you own or have permission to save. Private or restricted videos cannot be accessed, and we do not bypass Facebook’s privacy settings.",
  },
  {
    question: "Why are some video qualities missing?",
    answer:
      "The options shown come from the formats Facebook makes available for that video at the time you request it. Some videos have only one quality or may not provide a direct format with audio.",
  },
  {
    question: "Do I need to sign in or provide my Facebook account?",
    answer:
      "No. SaveFB does not ask for Facebook credentials or session cookies. As a result, private videos and content requiring a login are not supported.",
  },
  {
    question: "Are videos stored on SaveFB?",
    answer:
      "No. The service retrieves available metadata and sends you to the video host’s temporary direct link. It does not keep a permanent copy of the video.",
  },
];

const features = [
  {
    icon: LockKeyhole,
    title: "No registration",
    body: "No account, sign-in, or Facebook credentials required.",
  },
  {
    icon: MonitorSmartphone,
    title: "Works on mobile",
    body: "A responsive interface for phones, tablets, and desktops.",
  },
  {
    icon: FileVideo2,
    title: "Available video quality",
    body: "Choose only from formats returned for the specific video.",
  },
  {
    icon: ShieldCheck,
    title: "No permanent storage",
    body: "Video files are served directly by the original host.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200/80 bg-white/90 dark:border-slate-800 dark:bg-slate-950/90">
        <nav className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8" aria-label="Main navigation">
          <Link href="/" className="flex items-center gap-2.5" aria-label="SaveFB home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
              <ArrowDownToLine size={19} strokeWidth={2.4} />
            </span>
            <span className="text-[17px] font-bold tracking-tight text-slate-950 dark:text-white">SaveFB</span>
          </Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <a href="#how-it-works" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-blue-700 sm:inline-flex dark:text-slate-300 dark:hover:text-blue-300">
              How it works
            </a>
            <a href="#faq" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-blue-700 sm:inline-flex dark:text-slate-300 dark:hover:text-blue-300">
              FAQ
            </a>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <section className="px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-900 dark:bg-blue-950/70 dark:text-blue-200">
            <BadgeCheck size={15} />
            For videos you have permission to save
          </div>
          <h1 className="text-balance text-4xl font-bold tracking-[-0.04em] text-slate-950 sm:text-5xl md:text-[56px] md:leading-[1.08] dark:text-white">
            Facebook Video Downloader
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
            Find available video formats from a Facebook link, then download content you own or are authorized to keep.
          </p>

          <div className="mt-10 sm:mt-12">
            <Downloader />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" /> Reels, Watch & shared links</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" /> No login or cookies</span>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 border-y border-slate-200/80 bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Simple by design</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">How it works</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">Three straightforward steps, with no account required.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { number: "01", icon: Facebook, title: "Copy a video link", body: "Open a public Facebook video or Reel and copy its link." },
              { number: "02", icon: Link2, title: "Paste it in SaveFB", body: "Add the link above. We check that it’s a supported Facebook URL." },
              { number: "03", icon: ArrowDownToLine, title: "Choose and download", body: "Review available formats and choose the one that works for you." },
            ].map(({ number, icon: Icon, title, body }) => (
              <article key={number} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Icon size={19} /></span>
                  <span className="text-xs font-semibold tracking-widest text-slate-400">{number}</span>
                </div>
                <h3 className="mt-5 font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Lightweight and respectful</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Made for the essentials</h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, body }) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><Icon size={19} /></span>
                <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-8 border-t border-slate-200/80 bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div className="text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><CircleHelp size={20} /></span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Frequently asked questions</h2>
          </div>
          <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="cursor-pointer list-none pr-6 text-left text-sm font-semibold text-slate-900 marker:hidden hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-300">
                  <span className="flex items-center justify-between gap-4">
                    {faq.question}
                    <ChevronDown size={16} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                  </span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-700 text-white"><ArrowDownToLine size={15} /></span>
            SaveFB
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-slate-600 dark:text-slate-400">
            <Link className="hover:text-blue-700 dark:hover:text-blue-300" href="/privacy">Privacy Policy</Link>
            <Link className="hover:text-blue-700 dark:hover:text-blue-300" href="/terms">Terms of Use</Link>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-slate-600 dark:text-slate-400">
            <a className="inline-flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-blue-300" href="mailto:colethirteen9@gmail.com">
              <Mail size={14} /> Email support
            </a>
            <a
              className="inline-flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-blue-300"
              href="https://wa.me/265881230240"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={14} /> WhatsApp
            </a>
          </div>
          <p className="max-w-sm text-xs leading-5 text-slate-500 dark:text-slate-500">
            © {new Date().getFullYear()} SaveFB. Independent service; not affiliated with Meta or Facebook. Use only with permission.
          </p>
        </div>
      </footer>
    </main>
  );
}
