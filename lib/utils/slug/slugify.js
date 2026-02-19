export function slugify(input, { maxLen = 64, fallback = "oferta" } = {}) {
  if (!input) return fallback;
  let s = input
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  if (s.length > maxLen) s = s.slice(0, maxLen).replace(/-+$/g, "");
  return s || fallback;
}
export function withSuffix(base, n) {
  return n <= 1 ? base : `${base}-${n}`;
}
