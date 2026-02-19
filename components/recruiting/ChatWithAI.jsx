// components/recruiting/ChatWithAI.jsx
"use client";
import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SectionCard } from "@/components/ui/SectionCard";
import dynamic from "next/dynamic";
import { useSearchParams, useRouter } from "next/navigation";


const Stars = dynamic(
  () => import("@/components/animations/LoadingAi").then((mod) => mod.LoadingAi),
  { ssr: false, loading: () => <div className="w-10 h-10" /> }
);

/* ============== Auto-scroll cuando cambian mensajes ============== */
function useAutoScroll(dep, ref) {
  useEffect(() => {
    if (!ref.current) return;
    ref.current.scrollTop = ref.current.scrollHeight;
  }, [dep, ref]);
}

/* ============== Render de mensaje IA: string o JSON (blocks/table) ============== */
/** Util: quita fences y trocea múltiples JSON concatenados */
function splitJsonObjects(raw) {
  if (raw == null) return [];
  const cleaned = String(raw)
    .replace(/^\uFEFF/, "")
    .replace(/\u00A0/g, " ")
    .replace(/^```json\s*/gi, "")
    .replace(/^```\s*/gi, "")
    .replace(/```$/gi, "")
    .trim();

  // Captura objetos JSON contiguos: {...}{...}{...}
  const parts = [];
  const regex = /\{[\s\S]*?\}(?=\s*\{|\s*$)/g;
  let m;
  while ((m = regex.exec(cleaned))) {
    parts.push(m[0]);
  }
  // Si no encontró múltiples, intenta parsear el todo como uno
  if (parts.length === 0) parts.push(cleaned);
  return parts;
}

/** Normaliza cualquier payload a { blocks: [...] } */
function normalizeToBlocks(payload) {
  // ya normalizado
  if (payload && Array.isArray(payload.blocks)) return payload;

  // bloque único
  if (payload && typeof payload === "object" && payload.type) {
    return { blocks: [payload] };
  }

  // tabla suelta
  if (payload && (Array.isArray(payload.columns) || Array.isArray(payload.rows))) {
    return { blocks: [{ type: "table", ...payload }] };
  }

  // arreglo de bloques
  if (Array.isArray(payload)) {
    return { blocks: payload };
  }

  // fallback: todo a párrafo
  return { blocks: [{ type: "paragraph", text: typeof payload === "string" ? payload : JSON.stringify(payload) }] };
}

/** Render de QA list como tabla */
function renderQAListBlock(block, key) {
  const title = block.title ?? null;
  const items = Array.isArray(block.items) ? block.items : [];

  return (
    <div key={key} className="space-y-2">
      {title ? <div className="text-sm font-semibold">{title}</div> : null}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border border-white/15 rounded">
          <thead>
            <tr>
              <th className="border-b px-2 py-1 text-left font-semibold opacity-80">Quién</th>
              <th className="border-b px-2 py-1 text-left font-semibold opacity-80">Pregunta</th>
              <th className="border-b px-2 py-1 text-left font-semibold opacity-80">Respuesta</th>
              <th className="border-b px-2 py-1 text-left font-semibold opacity-80">Score</th>
              <th className="border-b px-2 py-1 text-left font-semibold opacity-80">Feedback</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} className="border-b border-white/10 align-top">
                <td className="px-2 py-1 whitespace-pre-wrap">
                  <span className="inline-block px-2 py-0.5 rounded border border-white/15 text-[10px]">
                    {String(it?.who ?? title ?? "—")}
                  </span>
                </td>
                <td className="px-2 py-1 whitespace-pre-wrap">{String(it?.question ?? "—")}</td>
                <td className="px-2 py-1 whitespace-pre-wrap">
                  {Array.isArray(it?.answer) ? it.answer.join(", ") : String(it?.answer ?? "—")}
                </td>
                <td className="px-2 py-1 whitespace-pre-wrap">
                  {it?.score != null ? (
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/40 text-[10px]">
                      {it.score}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-2 py-1 whitespace-pre-wrap">{String(it?.feedback ?? "—")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Render de mensajes IA con soporte para qa_list y múltiples JSON */
function AIMessage({ content }) {
  if (!content) return null;

  // 1) Texto plano -> puede traer uno o varios JSON concatenados
  if (typeof content === "string") {
    const chunks = splitJsonObjects(content);

    // Intentamos parsear todos los chunks. Si ninguno parsea, mostramos el texto tal cual.
    const parsedChunks = [];
    for (const part of chunks) {
      try {
        parsedChunks.push(JSON.parse(part));
      } catch {
        // si falla y solo había uno, mostramos texto; si hay varios, ignoramos este pedazo inválido
        if (chunks.length === 1) {
          return <div className="whitespace-pre-wrap text-sm">{content}</div>;
        }
      }
    }

    if (parsedChunks.length === 0) {
      return <div className="whitespace-pre-wrap text-sm">{content}</div>;
    }

    // 2) Normalizamos y unimos todos los bloques
    const allBlocks = [];
    for (const obj of parsedChunks) {
      const normalized = normalizeToBlocks(obj);
      allBlocks.push(...normalized.blocks);
    }

    return (
      <div className="space-y-3">
        {allBlocks.map((b, i) => {
          if (!b || !b.type) return null;

          if (b.type === "heading") {
            const L = Number(b.level) || 2;
            const common = "font-semibold leading-tight";
            if (L === 1) return <h1 key={i} className={`text-lg ${common}`}>{b.text ?? ""}</h1>;
            if (L === 2) return <h2 key={i} className={`text-base ${common}`}>{b.text ?? ""}</h2>;
            return <h3 key={i} className={`text-sm ${common}`}>{b.text ?? ""}</h3>;
          }
          if (b.type === "paragraph") {
            return <p key={i} className="text-sm whitespace-pre-wrap">{b.text ?? ""}</p>;
          }
          if (b.type === "bulleted_list") {
            const items = Array.isArray(b.items) ? b.items : [];
            return (
              <ul key={i} className="list-disc pl-5 text-sm space-y-1">
                {items.map((it, j) => <li key={j}>{String(it)}</li>)}
              </ul>
            );
          }
          if (b.type === "table") {
            const title = b.title ?? null;
            const columns = Array.isArray(b.columns) ? b.columns : [];
            const rows = Array.isArray(b.rows) ? b.rows : [];
            return (
              <div key={i} className="space-y-2">
                {title ? <div className="text-sm font-semibold">{title}</div> : null}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border border-white/15 rounded">
                    {columns.length > 0 && (
                      <thead>
                        <tr>
                          {columns.map((c, k) => (
                            <th key={k} className="border-b px-2 py-1 text-left font-semibold opacity-80">
                              {String(c)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody>
                      {rows.map((r, ri) => (
                        <tr key={ri} className="border-b border-white/10">
                          {(Array.isArray(r) ? r : [r]).map((cell, ci) => (
                            <td key={ci} className="px-2 py-1 align-top whitespace-pre-wrap">
                              {String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          }
          if (b.type === "qa_list") {
            return renderQAListBlock(b, i);
          }

          // Fallback
          return (
            <pre key={i} className="text-xs opacity-80 whitespace-pre-wrap">
              {JSON.stringify(b, null, 2)}
            </pre>
          );
        })}
      </div>
    );
  }

  // 3) Si content ya es objeto -> normalizamos y renderizamos
  const normalized = normalizeToBlocks(content);
  return (
    <div className="space-y-3">
      {normalized.blocks.map((b, i) =>
        b?.type === "qa_list" ? (
          renderQAListBlock(b, i)
        ) : b?.type === "heading" ? (
          (() => {
            const L = Number(b.level) || 2;
            const common = "font-semibold leading-tight";
            if (L === 1) return <h1 key={i} className={`text-lg ${common}`}>{b.text ?? ""}</h1>;
            if (L === 2) return <h2 key={i} className={`text-base ${common}`}>{b.text ?? ""}</h2>;
            return <h3 key={i} className={`text-sm ${common}`}>{b.text ?? ""}</h3>;
          })()
        ) : b?.type === "paragraph" ? (
          <p key={i} className="text-sm whitespace-pre-wrap">{b.text ?? ""}</p>
        ) : b?.type === "bulleted_list" ? (
          <ul key={i} className="list-disc pl-5 text-sm space-y-1">
            {(Array.isArray(b.items) ? b.items : []).map((it, j) => <li key={j}>{String(it)}</li>)}
          </ul>
        ) : b?.type === "table" ? (
          (() => {
            const title = b.title ?? null;
            const columns = Array.isArray(b.columns) ? b.columns : [];
            const rows = Array.isArray(b.rows) ? b.rows : [];
            return (
              <div key={i} className="space-y-2">
                {title ? <div className="text-sm font-semibold">{title}</div> : null}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border border-white/15 rounded">
                    {columns.length > 0 && (
                      <thead>
                        <tr>
                          {columns.map((c, k) => (
                            <th key={k} className="border-b px-2 py-1 text-left font-semibold opacity-80">
                              {String(c)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody>
                      {rows.map((r, ri) => (
                        <tr key={ri} className="border-b border-white/10">
                          {(Array.isArray(r) ? r : [r]).map((cell, ci) => (
                            <td key={ci} className="px-2 py-1 align-top whitespace-pre-wrap">
                              {String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()
        ) : (
          <pre key={i} className="text-xs opacity-80 whitespace-pre-wrap">
            {JSON.stringify(b, null, 2)}
          </pre>
        )
      )}
    </div>
  );
}

/* ============== Componente principal ============== */
// Soporta modo CONTROLADO con props `open` y `onOpenChange`.
// Si NO se pasan, usa estado interno (no controlado).
export default function ChatWithAI({
  jobTitle,
  messages = [],
  chatLoading = false,
  chatError = null,
  chatInput,
  setChatInput,
  handleSendChat,
  // NUEVO (opcional)
  open,
  onOpenChange,
}) {
  // si es controlado usamos `open`, si no, estado interno
  const isControlled = typeof open === "boolean";
  const [uncontrolled, setUncontrolled] = useState(false);
  const expanded = isControlled ? open : uncontrolled;
  const setExpanded = (v) => (isControlled ? onOpenChange?.(v) : setUncontrolled(v));

  const [mounted, setMounted] = useState(false);
  const listRef = useRef(null);
  useAutoScroll([messages.length, chatLoading], listRef);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendChat();
    }
  };

  return (
    <>
      {/* -------- Widget (colapsado) -------- */}
      <AnimatePresence>
        {!expanded && (
          <motion.div
            key="chat-widget"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: mounted ? 1 : 0, y: mounted ? 0 : 20, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            onClick={() => setExpanded(true)}
            className="fixed bottom-0 w-full max-w-7xl mx-auto left-1/2 -translate-x-1/2 bg-background/20 backdrop-blur-md h-fit flex justify-center items-center cursor-pointer z-40"
          >
            <div className="flex items-center justify-center cursor-pointer">
              <Stars text="Chatea con la IA" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------- Chat expandido como MODAL -------- */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="chat-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-2xl"
              onClick={() => setExpanded(false)}
              aria-hidden="true"
            />

            {/* Contenido modal (animado) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ type: "tween", duration: 0.16 }}
              className="relative w-full max-w-4xl overflow-hidden p-6"
            >
              <SectionCard className="w-full h-full">
                {/* Header + cerrar */}
                <div className="w-full mb-3 px-1 flex items-center justify-between">
                  <div className="text-sm font-semibold">
                    Asistente de TrabajoSíHay · Vacante:{" "}
                    <span className="opacity-90">{jobTitle}</span>
                  </div>
                  <button
                    type="button"
                    className="text-xs px-3 py-1 rounded border border-foreground hover:bg-white/10"
                    onClick={() => setExpanded(false)}
                    aria-label="Cerrar chat"
                  >
                    Cerrar
                  </button>
                </div>

                {/* Lista de mensajes */}
                <div ref={listRef} className="space-y-2 mb-2 max-h-[55vh] overflow-y-auto px-1">
                  <div className="mb-4 p-3 rounded text-foreground text-sm md:text-base border border-white/15">
                    Hola, ¡un gusto! Soy tu asistente de TrabajoSíHay. ¿En qué puedo
                    ayudarte hoy con la vacante de “{jobTitle}”? Puedo
                    proporcionarte la información que necesites.
                  </div>

                  {messages.length === 0 && !chatLoading && (
                    <div className="text-center text-gray-400 py-6">
                      <span>Escribe tu pregunta para comenzar.</span>
                    </div>
                  )}

                  {messages.map((m) =>
                    m.role === "user" ? (
                      <div key={m.id} className="flex justify-end">
                        <div className="bg-yellow-200 text-yellow-900 px-4 py-2 rounded-lg max-w-[70%] shadow text-sm font-medium">
                          {m.content}
                        </div>
                      </div>
                    ) : (
                      <div key={m.id} className="flex justify-start">
                        <div className="px-4 py-2 rounded-lg max-w-[80%] shadow border border-white/15 text-sm">
                          <AIMessage content={m.content} />
                        </div>
                      </div>
                    )
                  )}

                  {chatLoading && (
                    <div className="flex justify-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellowTH"></div>
                      <span className="ml-2 text-gray-400">Pensando...</span>
                    </div>
                  )}

                  {chatError && (
                    <div className="text-center text-cancelado py-2">
                      <strong>Error:</strong> {chatError}
                    </div>
                  )}
                </div>

                {/* Input */}
                <form
                  className="flex gap-2 mt-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat();
                  }}
                >
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="border rounded px-3 py-2 flex-1 focus:outline-white/15"
                    placeholder="Escribe tu pregunta sobre los postulantes…"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="bg-yellowTH px-4 py-2 rounded text-black font-semibold shadow hover:bg-yellow-400 transition"
                    disabled={chatLoading || !chatInput?.trim()}
                  >
                    Enviar
                  </button>
                </form>
              </SectionCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
