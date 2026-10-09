/** Public share URL helpers: /{code}/{slug} */

const SHARE_ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789";

/** 8-char ids from the share alphabet (matches /api/share). */
export const SHARE_CODE_RE = new RegExp(
  `^[${SHARE_ALPHABET.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}]{8}$`,
);

const RESERVED_TOP_SEGMENTS = new Set([
  "add",
  "api",
  "auth",
  "history",
  "import",
  "kitchen",
  "login",
  "recipe",
  "share",
  "dodaj",
  "dijeli",
  "kuhinja",
  "uvezak",
]);

export function isShareCode(value: string): boolean {
  const clean = value.trim().toLowerCase();
  if (RESERVED_TOP_SEGMENTS.has(clean)) return false;
  return SHARE_CODE_RE.test(clean);
}

export function cleanShareCode(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Kebab slug for vanity URLs; empty titles become "recipe". */
export function slugFromTitle(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "recipe";
}

export function publicSharePath(code: string, title: string): string {
  return `/${cleanShareCode(code)}/${slugFromTitle(title)}`;
}

/** True for /{shareCode}/… paths (public one-pager). */
export function isPublicSharePath(pathname: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 1) return false;
  return isShareCode(parts[0] ?? "");
}
