// /lib/search/tokens.js
export const tokens = (s = "") =>
  [
    ...new Set(
      s
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .split(/\s+/)
        .filter(Boolean)
    ),
  ].slice(0, 10);
