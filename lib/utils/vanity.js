// lib/utils/vanity.js
// Une nombre y apellido, quita tildes/espacios y separa con "-"
export function toVanity(...parts) {
  const text = parts
    .filter(Boolean)
    .map((s) => String(s).trim())
    .filter(Boolean)
    .join(" ");

  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Nueva función para crear vanity con identificador único de 4 dígitos
export function toVanityWithId(...parts) {
  const text = parts
    .filter(Boolean)
    .map((s) => String(s).trim())
    .filter(Boolean)
    .join(" ");

  const baseVanity = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  // Generar identificador único de 4 caracteres alfanuméricos
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let uniqueId = '';
  for (let i = 0; i < 4; i++) {
    uniqueId += characters.charAt(Math.floor(Math.random() * characters.length));
  }

  return baseVanity ? `${baseVanity}-${uniqueId}` : uniqueId;
}
