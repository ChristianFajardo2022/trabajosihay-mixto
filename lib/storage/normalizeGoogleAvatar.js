// /lib/normalizeGoogleAvatar.js
export function normalizeGoogleAvatar(url, size = 256) {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (!u.hostname.endsWith("googleusercontent.com")) return url;

    if (u.searchParams.has("sz")) {
      u.searchParams.set("sz", String(size));
      return u.toString();
    }
    if (/=s\d+-[a-z]$/i.test(u.pathname)) {
      u.pathname = u.pathname.replace(/=s\d+-[a-z]$/i, `=s${size}-c`);
      return u.toString();
    }
    u.searchParams.set("sz", String(size));
    return u.toString();
  } catch {
    return url;
  }
}
