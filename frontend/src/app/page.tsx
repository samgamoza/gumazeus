"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";
import { display } from "@/components/landing-font";
import { BrandLogo } from "@/components/logo";
import { Button, cx } from "@/components/ui";
import { api, money } from "@/lib/api";
import type { Plan } from "@/lib/types";

// The sites shown here are real Gumazeus output, rendered by the site generator for the sample listings
// in database/seeds. They're labelled as samples on the page; never present them as customers.
const SAMPLES = [
  {
    slug: "kusina-ni-aling-rosa",
    name: "Kusina ni Aling Rosa",
    trade: "Carinderia",
    place: "San Fernando, Pampanga",
    board: "bg-[#3a2014] text-[#fbe7cf]",
  },
  {
    slug: "dela-cruz-auto-repair",
    name: "Dela Cruz Auto Repair",
    trade: "Auto repair shop",
    place: "Angeles City, Pampanga",
    board: "bg-[#b91c1c] text-white",
  },
  {
    slug: "sunrise-dental-care",
    name: "Sunrise Dental Care",
    trade: "Dental clinic",
    place: "Malolos, Bulacan",
    board: "bg-[#115e59] text-[#e6f6f3]",
  },
];

const STEPS = [
  { title: "We find you", body: "We look for local businesses that customers can't find online yet." },
  { title: "We build your site", body: "A mobile-friendly website with your name, services, town and contact details." },
  { title: "You claim it", body: "Confirm it's your business by email or SMS. Claiming is free." },
  { title: "You grow", body: "Edit your content, receive inquiries, and add your own domain when you're ready." },
];

const QUESTIONS = [
  {
    q: "Why did you make a website for my business?",
    a: "Gumazeus makes websites for local businesses that customers can't find online yet. We put yours together from public business listings and directories.",
  },
  {
    q: "Is it really free?",
    a: "Claiming your website is free. Your own domain, bookings and other extras are optional paid plans that you can choose later, or never.",
  },
  {
    q: "Who can see it before I claim it?",
    a: "If we sent you a private link, only people with that link can see your preview, and it goes live only when you claim it.",
  },
  {
    q: "What if I'm not interested?",
    a: "You don't need to do anything. To stop our emails, use the unsubscribe link at the bottom of any email we sent you.",
  },
];

function toSlug(value: string) {
  return value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\.gumazeus\.io.*$/, "").replace(/\/.*$/, "");
}

/** The real primary action: look up a site by its gumazeus.io address. */
function FindForm({ tone = "light" }: { tone?: "light" | "dark" }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  const [hint, setHint] = useState("");
  const dark = tone === "dark";

  return (
    <form
      className="w-full max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        const slug = toSlug(value);
        if (!slug) { setHint("Type your business name as it appears in the address we sent you."); return; }
        router.push(`/claim/${encodeURIComponent(slug)}`);
      }}
    >
      <label htmlFor={id} className={cx("mb-2 block text-sm font-medium", dark ? "text-cream-100" : "text-cocoa-700")}>
        Your website address
      </label>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className={cx(
          "flex h-14 w-full items-center sm:flex-1 rounded-xl border-2 bg-white pl-4 pr-4 transition-colors",
          dark ? "border-transparent focus-within:border-coral-500" : "border-cream-200 focus-within:border-brand-600",
        )}>
          <input
            id={id}
            value={value}
            onChange={(e) => { setValue(e.target.value); setHint(""); }}
            placeholder="your-business"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={hint ? `${id}-hint` : undefined}
            className="h-full min-w-0 flex-1 bg-transparent text-base text-cocoa-900 placeholder:text-cocoa-600 focus:outline-none"
          />
          <span className="shrink-0 text-base text-cocoa-600">.gumazeus.io</span>
        </div>
        <button
          type="submit"
          className={cx(
            "h-14 shrink-0 rounded-xl px-6 text-base font-semibold transition-colors active:translate-y-px",
            dark ? "bg-coral-500 text-cocoa-900 hover:bg-coral-400" : "bg-brand-600 text-white hover:bg-brand-700",
          )}
        >
          Find my website
        </button>
      </div>
      {hint && <p id={`${id}-hint`} role="alert" className={cx("mt-2 text-sm", dark ? "text-mango-300" : "text-cocoa-700")}>{hint}</p>}
    </form>
  );
}

function BrowserFrame({ slug, alt, priority, className }: { slug: string; alt: string; priority?: boolean; className?: string }) {
  return (
    <div className={cx("overflow-hidden rounded-xl bg-white shadow-[0_24px_48px_-20px_rgba(34,25,15,0.45)] ring-1 ring-cocoa-900/10", className)}>
      <div className="flex items-center gap-3 border-b border-cream-200 bg-cream-50 px-3 py-2">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-cream-200" />
          <span className="size-2.5 rounded-full bg-cream-200" />
          <span className="size-2.5 rounded-full bg-cream-200" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-white px-2.5 py-1 text-xs text-cocoa-700 ring-1 ring-cream-200">
          {slug}.gumazeus.io
        </span>
      </div>
      <Image
        src={`/examples/${slug}-desktop.png`}
        alt={alt}
        width={1920}
        height={1200}
        priority={priority}
        sizes="(min-width: 1024px) 40rem, 100vw"
        className="block h-auto w-full"
      />
    </div>
  );
}

export default function Home() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [plansFailed, setPlansFailed] = useState(false);

  const loadPlans = useCallback(() => {
    setPlansFailed(false);
    api<Plan[]>("/billing/plans", { auth: false, timeoutMs: 15_000 })
      .then(setPlans)
      .catch(() => setPlansFailed(true));
  }, []);

  useEffect(loadPlans, [loadPlans]);

  return (
    <div id="top" className={cx(display.variable, "theme-gz min-h-dvh bg-cream-50 text-cocoa-900 selection:bg-mango-300 selection:text-cocoa-900")}>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <BrandLogo />
        <Link href="/login" className="-mr-3 inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-cocoa-700 hover:bg-cream-100 hover:text-cocoa-900">
          Sign in
        </Link>
      </header>

      <main>
        {/* Hero: the offer, the real lookup control, and the product itself. */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10 lg:pb-28">
          <div>
            <h1 className="font-display text-[2.75rem] font-extrabold leading-[0.98] tracking-[-0.03em] text-balance sm:text-6xl lg:text-[4.25rem]">
              We already built your website.{" "}
              <span className="relative whitespace-nowrap text-brand-700">
                Claim it.
                <svg viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-2 left-0 h-3 w-full text-mango-400">
                  <path d="M2 9.5C52 3.5 120 2.5 218 7" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-cocoa-700">
              Gumazeus makes websites for the carinderias, auto shops, clinics and salons that customers can&apos;t find
              online yet. If we&apos;ve made one for your business, it&apos;s free to claim and yours to manage.
            </p>
            <div id="find" className="mt-9 scroll-mt-8">
              <FindForm />
              <p className="mt-3 text-sm text-cocoa-600">The address is in the email or message we sent you. Claiming is free.</p>
              <p className="mt-5 text-base text-cocoa-700">
                Didn&apos;t hear from us?{" "}
                <Link href="/get-started" className="font-semibold text-brand-700 underline decoration-2 underline-offset-4 hover:decoration-mango-400">
                  Get your free website
                </Link>
              </p>
            </div>
          </div>

          <figure className="mx-auto w-full max-w-xl lg:max-w-none">
            {/* The phone hangs off the lower right of the browser, over the empty part of the sample hero,
                so it never covers the sample site's headline. */}
            <div className="relative mr-[12%] sm:mr-[10%]">
              <BrowserFrame slug="kusina-ni-aling-rosa" priority alt="The homepage Gumazeus generated for Kusina ni Aling Rosa, a sample carinderia listing in San Fernando, Pampanga" />
              <div className="absolute left-[78%] top-[56%] w-[30%] max-w-[11rem] overflow-hidden rounded-[1.6rem] border-[5px] border-cocoa-900 bg-cocoa-900 shadow-[0_20px_40px_-16px_rgba(34,25,15,0.55)]">
                <Image
                  src="/examples/sunrise-dental-care-phone.png"
                  alt="The same kind of site on a phone: Sunrise Dental Care, a sample dental clinic listing in Malolos, Bulacan"
                  width={780}
                  height={1688}
                  sizes="11rem"
                  className="block h-auto w-full rounded-[1.2rem]"
                />
              </div>
            </div>
            <figcaption className="mt-4 max-w-[58%] text-xs leading-relaxed text-cocoa-600">
              Real Gumazeus output, made for sample listings.
            </figcaption>
          </figure>
        </section>

        {/* The street: one site per business, in its own colours. */}
        <section className="border-t border-cream-200 bg-cream-100 py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
              <h2 className="font-display text-4xl font-bold leading-[1.05] tracking-[-0.025em] text-balance sm:text-5xl">
                Made for one business at a time
              </h2>
              <p className="max-w-md text-base leading-relaxed text-cocoa-700 lg:justify-self-end">
                Each site is built around the business&apos;s own name, services and town, with a call button, a page
                for its services, answers to common questions and a way to get in touch.
              </p>
            </div>
          </div>

          <ul className="mx-auto mt-12 flex max-w-6xl snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0" aria-label="Sample websites">
            {SAMPLES.map((s) => (
              <li key={s.slug} className="w-[82%] max-w-sm shrink-0 snap-start sm:w-[60%] lg:w-auto lg:max-w-none">
                <figure>
                  <div className={cx("rounded-t-xl px-4 pb-3 pt-3.5", s.board)}>
                    <div className="font-display text-xl font-bold leading-tight tracking-[-0.01em]">{s.name}</div>
                    <div className="mt-0.5 text-sm opacity-90">{s.trade} · {s.place}</div>
                  </div>
                  <div className="overflow-hidden rounded-b-xl bg-white ring-1 ring-cocoa-900/10">
                    <Image
                      src={`/examples/${s.slug}-desktop.png`}
                      alt={`The homepage Gumazeus generated for ${s.name}`}
                      width={1920}
                      height={1200}
                      sizes="(min-width: 1024px) 22rem, 80vw"
                      className="block h-auto w-full"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-cocoa-700">{s.slug}.gumazeus.io</span>
                    <span className="shrink-0 rounded-full bg-cream-50 px-2.5 py-0.5 text-xs font-medium text-cocoa-700 ring-1 ring-cream-200">Sample</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works, on the mango band: a real sequence, so the order is shown. */}
        <section id="how-it-works" className="scroll-mt-4 bg-mango-400 py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-display text-4xl font-bold tracking-[-0.025em] sm:text-5xl">How it works</h2>
            <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {STEPS.map((step, i) => (
                <li key={step.title} className="relative border-t-2 border-cocoa-900 pt-5">
                  <span className="font-display text-sm font-bold tabular-nums">Step {i + 1}</span>
                  <h3 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.015em]">{step.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-cocoa-900/85">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The owner's questions, answered with what the platform actually does. */}
        <section id="questions" className="mx-auto grid max-w-6xl scroll-mt-4 gap-10 px-5 py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-24">
          <div>
            <h2 className="font-display text-4xl font-bold leading-[1.05] tracking-[-0.025em] text-balance sm:text-5xl">
              Got an email from us?
            </h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-cocoa-700">
              Here&apos;s what business owners usually ask before they claim.
            </p>
          </div>
          <div className="divide-y divide-cream-200 border-y border-cream-200">
            {QUESTIONS.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5 shrink-0 text-cocoa-600 transition-transform group-open:rotate-45">
                    <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                </summary>
                <p className="max-w-xl pb-5 text-base leading-relaxed text-cocoa-700">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {plansFailed && (
          <section className="mx-auto max-w-6xl px-5 pb-20">
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">Start free. Upgrade when it pays off.</h2>
            <div role="alert" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 text-base text-cocoa-700">
              <span>We couldn&apos;t load our plans just now. Claiming your website is free.</span>
              <Button variant="secondary" onClick={loadPlans}>Try again</Button>
            </div>
          </section>
        )}

        {plans.length > 0 && (
          <section className="mx-auto max-w-6xl px-5 pb-20 lg:pb-24">
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">Start free. Upgrade when it pays off.</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
              {plans.map((p) => (
                <div key={p.code} className="rounded-xl bg-white p-5 ring-1 ring-cream-200">
                  <div className="text-sm font-semibold text-cocoa-700">{p.name}</div>
                  <div className="mt-2 font-display text-3xl font-bold tabular-nums tracking-[-0.02em]">
                    {p.price_monthly_cents ? money(p.price_monthly_cents, p.currency) : p.name.toLowerCase() === "free" ? money(0, p.currency) : "Free"}
                    {p.price_monthly_cents > 0 && <span className="ml-0.5 font-sans text-sm font-normal text-cocoa-600">/mo</span>}
                  </div>
                  {p.description && <p className="mt-2 text-sm leading-relaxed text-cocoa-700">{p.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Close with the same real action. */}
        <section className="bg-cocoa-900 text-cream-50">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:py-24">
            <h2 className="font-display text-4xl font-bold leading-[1.02] tracking-[-0.03em] text-balance sm:text-5xl">
              Is your business already on Gumazeus?
            </h2>
            <FindForm tone="dark" />
          </div>
        </section>
      </main>

      <footer className="border-t-4 border-mango-400 bg-cream-100">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-10 pt-14 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)] md:gap-10 lg:pt-16">
          <div>
            <BrandLogo size="lg" priority={false} />
            <p className="mt-4 max-w-xs text-base leading-relaxed text-cocoa-700">
              Websites for the local businesses that customers can&apos;t find online yet.
            </p>
          </div>

          <nav aria-labelledby="footer-owners">
            <h2 id="footer-owners" className="text-sm font-semibold text-cocoa-900">For business owners</h2>
            <ul className="mt-2 grid">
              {[
                ["#find", "Find your website"],
                ["/get-started", "Get a free website"],
                ["#how-it-works", "How it works"],
                ["#questions", "Questions owners ask"],
                ["/login", "Sign in to manage your site"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} className="-mx-2 inline-flex min-h-11 items-center rounded-md px-2 text-base text-cocoa-700 underline-offset-4 hover:text-cocoa-900 hover:underline">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="self-start rounded-xl bg-cream-50 p-5 ring-1 ring-cream-200">
            <h2 className="text-sm font-semibold text-cocoa-900">Not interested?</h2>
            <p className="mt-2 text-sm leading-relaxed text-cocoa-700">
              You don&apos;t need to do anything. To stop our emails, use the unsubscribe link at the bottom of any
              email we sent you.
            </p>
          </div>
        </div>

        <div className="border-t border-cream-200">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-sm text-cocoa-600">
            <p>© {new Date().getFullYear()} Gumazeus · Part of Guma One</p>
            <a href="#top" className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium text-cocoa-700 hover:text-cocoa-900">
              Back to top
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
