"use client";

import { useEffect, useState } from "react";
import { X, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { db } from "@/lib/firebase/clientApp";
import {
  doc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";

/**
 * Escribe directamente en Firestore:
 *   Doc: candidatos_publico/{uid}
 *   Campo: skills (array<string>)
 *
 * Props:
 * - uid: string (requerido)
 * - value: string[] (opcional, solo para pintar inicial / hidratar)
 * - placeholder: string (opcional)
 * - collectionName: string (opcional, por defecto "candidatos_publico")
 */
export default function ChipInput({
  uid,
  value = [],
  placeholder = "Añadir y Enter",
  collectionName = "candidatos_publico",
}) {
  const [input, setInput] = useState("");
  const [local, setLocal] = useState(value);
  const [busyKey, setBusyKey] = useState(null); // clave en curso (add/remove)
  const [isExpanded, setIsExpanded] = useState(false); // Estado para expandir/contraer

  useEffect(() => {
    setLocal(value || []);
  }, [value]);

  const ref = uid ? doc(db, collectionName, uid) : null;

  const add = async () => {
    const v = input.trim();
    if (!v || !ref) return;

    if (local.includes(v)) {
      setInput("");
      return;
    }

    try {
      setBusyKey(`add:${v}`);
      // Crea/mezcla el documento si no existe y añade el valor al array
      await setDoc(ref, { skills: arrayUnion(v) }, { merge: true });
      // Optimista en UI
      setLocal((prev) => [...prev, v]);
      setInput("");
    } catch (e) {
      console.error(e);
      alert("Error al añadir la skill en Firestore.");
    } finally {
      setBusyKey(null);
    }
  };

  const remove = async (item) => {
    if (!ref) return;
    try {
      setBusyKey(`del:${item}`);
      await updateDoc(ref, { skills: arrayRemove(item) });
      // Optimista en UI
      setLocal((prev) => prev.filter((i) => i !== item));
    } catch (e) {
      console.error(e);
      alert("Error al eliminar la skill en Firestore.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className="input-dashboard"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) =>
            e.key === "Enter" ? (e.preventDefault(), add()) : null
          }
          disabled={!uid || !!busyKey}
        />
        <motion.button
          type="button"
          onClick={add}
          disabled={!uid || !!busyKey}
          whileHover={{ scale: input ? 1.02 : 1 }}
          whileTap={{ scale: input ? 0.98 : 1 }}
          className={`${
            input === "" ? "opacity-20 !cursor-not-allowed" : ""
          } px-3 py-1 rounded border border-ancla/50 text-ancla hover:border-foreground/40 transition disabled:opacity-50`}
        >
          {busyKey?.startsWith("add:") ? "Añadiendo..." : "Añadir"}
        </motion.button>
      </div>

      <div className="relative">
        <motion.div
          className="flex flex-wrap gap-2"
          style={{
            overflow: "hidden",
          }}
          animate={{
            maxHeight: isExpanded ? "3000px" : "36px",
          }}
          transition={{
            duration: 0.4,
            ease: [0.4, 0, 0.2, 1],
          }}
        >
          <AnimatePresence mode="popLayout">
            {(local || []).map((item) => {
              const removing = busyKey === `del:${item}`;
              return (
                <motion.span
                  key={item}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center gap-2 px-3 py-1 text-sm rounded-full bg-background/50 border border-foreground/10 h-fit"
                >
                  <span className="normal-case first-letter:uppercase">
                    {item.toLowerCase()}
                  </span>
                  <motion.button
                    type="button"
                    onClick={() => remove(item)}
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    className="opacity-70 hover:opacity-100 w-4 disabled:opacity-50"
                    aria-label={`Eliminar ${item}`}
                    disabled={!uid || removing}
                  >
                    <X className="w-full h-full text-cancelado" />
                  </motion.button>
                </motion.span>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {/* Botón para expandir/contraer */}
        {local.length > 7 && (
          <motion.button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="mt-3 flex items-center gap-1 text-sm text-ancla hover:underline"
          >
            {isExpanded ? (
              <>
                Ver menos <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                Ver más <ChevronDown className="w-4 h-4" />
              </>
            )}
          </motion.button>
        )}
      </div>
    </div>
  );
}
