export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// manejo de errores en UI
export const errInput = (has) => `input-form ${has ? "input-form-error" : ""}`;
export const errBox = (has) =>
  `md:px-8 px-1 py-10 rounded-lg relative space-y-4 md:border border-foregroundLigth/20 ${
    has ? "box-error" : ""
  }`;
// helper

export const removeInterviewFlags = (jobId, userId) => {
  if (typeof window === "undefined") return;

  const jid = String(jobId ?? "");
  const uid = String(userId ?? "");
  const directKeys = [
    `aiInterview:${jid}:${uid}`,
    `aiInterview:${jid}`,
    `aiInterview:${uid}`,
  ];

  // Intenta las claves directas conocidas
  for (const k of directKeys) {
    const exists = localStorage.getItem(k);
    if (exists !== null) {
      console.debug("[cleanup] removing", k);
      localStorage.removeItem(k);
    }
  }

  // Limpia cualquier otra variante que empiece por el prefijo y contenga jobId o userId
  const prefix = "aiInterview:";
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (!key.startsWith(prefix)) continue;

    const belongsToJob = jid && key.includes(`:${jid}`);
    const belongsToUser = uid && key.includes(`:${uid}`);

    if (belongsToJob || belongsToUser) {
      console.debug("[cleanup] removing (wildcard)", key);
      localStorage.removeItem(key);
      // ojo: al remover, cambia localStorage.length; reinicia el loop
      i = -1;
    }
  }

  // Si alguna vez guardaste todo en una sola clave base (objeto JSON)
  const bagKey = "aiInterview";
  try {
    const raw = localStorage.getItem(bagKey);
    if (raw) {
      const obj = JSON.parse(raw);
      let changed = false;

      // ejemplos de estructuras posibles
      if (obj?.[jid]?.[uid]) {
        delete obj[jid][uid];
        if (Object.keys(obj[jid]).length === 0) delete obj[jid];
        changed = true;
      }
      if (obj?.[uid]?.[jid]) {
        delete obj[uid][jid];
        if (Object.keys(obj[uid]).length === 0) delete obj[uid];
        changed = true;
      }

      if (changed) {
        if (Object.keys(obj).length === 0) {
          localStorage.removeItem(bagKey);
          console.debug("[cleanup] removed bag key", bagKey);
        } else {
          localStorage.setItem(bagKey, JSON.stringify(obj));
          console.debug("[cleanup] updated bag key", bagKey);
        }
      }
    }
  } catch (e) {
    console.warn("[cleanup] bag parse failed", e);
  }
};

export const getDisplayName = (profile, user) => {
  const composedName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    profile?.displayName ??
    (composedName || undefined) ?? // si no hay displayName, usa first+last si existen
    user?.displayName ??
    profile?.email ??
    user?.email ??
    "Usuario"
  );
};

export function getInitial(profile, user) {
  const name = getDisplayName(profile, user);
  return (name.charAt(0) || "?").toUpperCase();
}

// utils/getBaseUrl.js
export function getBaseUrl() {
  if (typeof window !== "undefined") return window.location.origin; // p.ej. https://url.com
  // SSR fallback (cuando se importa en server por error)
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_URL &&
      `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`) ||
    "http://localhost:3000"
  );
}


// utils/formatLinkedIn.js
export function displayLinkedInPath(raw = "") {
  if (!raw) return "";
  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    // Solo normalizamos si es linkedin.com
    if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) {
      return url.hostname + url.pathname;
    }
    // Si el path es /in/usuario → queremos /usuario/
    let p = url.pathname || "/";
    if (p.toLowerCase().startsWith("/in/")) p = "/" + p.slice(4);
    // Asegura slash final opcionalmente (quítalo si no lo quieres)
    if (!p.endsWith("/")) p += "/";
    return p;
  } catch {
    return raw;
  }
}
