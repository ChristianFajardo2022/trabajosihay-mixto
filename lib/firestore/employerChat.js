// lib/firestore/employerChat.js
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp";

/* ======================= Colecciones ======================= */
function threadsCol(uid) {
  return collection(db, "employers", uid, "chatThreads");
}
function threadDoc(uid, threadId) {
  return doc(db, "employers", uid, "chatThreads", threadId);
}
function messagesCol(uid, threadId) {
  return collection(db, "employers", uid, "chatThreads", threadId, "messages");
}

/* ======================= Helpers de formato ======================= */
// Limpia fences/espacios raros para evitar que el UI vea "```json ..."
function sanitizeContent(raw) {
  if (raw == null) return "";
  return String(raw)
    .replace(/^\uFEFF/, "") // BOM
    .replace(/\u00A0/g, " ") // NBSP -> espacio
    .replace(/^```json\s*/gi, "")
    .replace(/^```\s*/gi, "")
    .replace(/```$/gi, "")
    .trim();
}

// Intenta extraer un preview humano si es JSON con blocks; si no, corta texto
function extractPreview(content) {
  const clean = sanitizeContent(content);
  try {
    const parsed = JSON.parse(clean);
    const blocks = Array.isArray(parsed?.blocks) ? parsed.blocks : null;
    if (blocks && blocks.length) {
      // 1) Un heading bonito
      const h = blocks.find((b) => b?.type === "heading" && b?.text);
      if (h?.text) return String(h.text).slice(0, 140);
      // 2) Un párrafo
      const p = blocks.find((b) => b?.type === "paragraph" && b?.text);
      if (p?.text) return String(p.text).slice(0, 140);
      // 3) QA list (title o primera fila)
      const qa = blocks.find((b) => b?.type === "qa_list");
      if (qa?.title) return String(qa.title).slice(0, 140);
      if (qa?.items?.length) {
        const it = qa.items[0];
        const txt =
          [it?.who, it?.question, it?.answer].filter(Boolean).join(" · ") ||
          "Resultados de entrevista";
        return String(txt).slice(0, 140);
      }
      // 4) Tabla (title o primera fila)
      const tbl = blocks.find((b) => b?.type === "table");
      if (tbl?.title) return String(tbl.title).slice(0, 140);
      if (Array.isArray(tbl?.rows) && tbl.rows.length) {
        const rowTxt = (tbl.rows[0] || [])
          .map((v) => String(v ?? ""))
          .filter(Boolean)
          .join(" · ");
        if (rowTxt) return rowTxt.slice(0, 140);
      }
      // 5) Último recurso: stringify corto
      return JSON.stringify(parsed).slice(0, 140);
    }
  } catch {
    // no era JSON -> usamos texto plano
  }
  // Fallback: primer renglón legible del texto limpio
  const firstLine = clean.split("\n").find((l) => l.trim().length > 0) || clean;
  return firstLine.slice(0, 140);
}

/* ======================= API ======================= */
export async function createThread({ uid, title, jobId }) {
  const ref = await addDoc(threadsCol(uid), {
    title: title?.slice(0, 80) || "Nuevo chat",
    jobId: jobId ?? null,
    updatedAt: serverTimestamp(),
    lastMessage: "",
  });
  return ref.id;
}

export async function renameThread({ uid, threadId, title }) {
  await updateDoc(threadDoc(uid, threadId), {
    title: title?.slice(0, 80) || "Chat",
  });
}

export async function deleteThread({ uid, threadId }) {
  // Nota: borrar subcolección "messages" requiere función/batch aparte si lo necesitas.
  await deleteDoc(threadDoc(uid, threadId));
}

export async function appendMessage({ uid, threadId, role, content }) {
  // para "ai" debe llegar ya como JSON.stringify({blocks:[...]})
  const cleanContent = sanitizeContent(content);
  const preview = extractPreview(cleanContent);

  // 1) Agregar mensaje
  await addDoc(messagesCol(uid, threadId), {
    role,
    content: cleanContent,
    at: serverTimestamp(),
  });

  // 2) Actualizar hilo con preview y timestamp
  await updateDoc(threadDoc(uid, threadId), {
    updatedAt: serverTimestamp(),
    lastMessage: preview,
  });
}

export function listenThreads({ uid, onChange }) {
  const q = query(threadsCol(uid), orderBy("updatedAt", "desc"));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() || {}),
    }));
    onChange(list);
  });
}

export function listenMessages({ uid, threadId, onChange }) {
  const q = query(messagesCol(uid, threadId), orderBy("at", "asc"));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() || {}),
    }));
    onChange(list);
  });
}
