import Image from "next/image";
import Link from "next/link";

// Brand assets live in public/brand/. The source artwork (white "GUMA", for dark surfaces) is
// gumazeus-logo-on-dark.png; gumazeus-logo.png is the same art with "GUMA" in the emblem's near-black.
const WORDMARK = { w: 1271, h: 240 };

/** The Gumazeus wordmark (public/brand/gumazeus-logo.png, transparent). Use on light surfaces. */
export function BrandLogo({ href = "/", size = "md", priority = true }: { href?: string; size?: "md" | "lg"; priority?: boolean }) {
  const height = size === "lg" ? 36 : 28;
  return (
    <Link href={href} aria-label="Gumazeus home" className="inline-flex shrink-0 items-center rounded-md">
      <Image
        src="/brand/gumazeus-logo.png"
        alt="Gumazeus"
        width={Math.round((height * WORDMARK.w) / WORDMARK.h)}
        height={height}
        priority={priority}
        className="block"
        style={{ height, width: "auto" }}
      />
    </Link>
  );
}

/** Compact mark plus name, used by the staff console. */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <Image src="/brand/gumazeus-mark.png" alt="" width={24} height={24} className="size-6" aria-hidden="true" />
      Gumazeus
    </Link>
  );
}
