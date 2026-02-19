"use client";
import { FileDown, PlusCircle, SquarePen, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";

/**
 * ListEditor con edición en modal (borrador) y persistencia por patch.
 *
 * Props:
 * - items: any[]
 * - onChange(nextArr): se llama SOLO al Guardar (para pintar en el padre)
 * - fields: [{name,label,type}]  // type: 'text'|'textarea'|'number'|'date'
 * - blank: () => object
 * - savePublic(patch?: object): Promise|void  // el padre guarda con merge
 * - savingPub?: boolean
 * - patchKey: string  // p.ej. "educations" | "languages" | "positions"
 */
export default function ListEditor({
  items = [],
  onChange,
  fields = [],
  blank,
  savePublic,
  savingPub,
  patchKey,
}) {
  const [local, setLocal] = useState(items);

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(items);

  const baseRef = useRef(items);
  const [dirty, setDirty] = useState(false);
  const [savingLocal, setSavingLocal] = useState(false);

  useEffect(() => {
    if (!isOpen) setLocal(items);
  }, [items, isOpen]);

  const deepEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  const isFieldEmpty = (val) => {
    if (val === null || val === undefined) return true;
    if (typeof val === "string" && val.trim() === "") return true;
    return false;
  };
  const isItemEmpty = (item) => {
    if (!fields?.length) return false;
    return fields.every((f) => isFieldEmpty(item?.[f.name]));
  };
  const anyEmptyItem = useMemo(
    () => (draft || []).some((it) => isItemEmpty(it)),
    [draft, fields]
  );

  const setField = (idx, name, val) => {
    setDraft((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [name]: val } : it))
    );
    setDirty(true);
  };

  const add = () => {
    if (draft?.length) {
      const last = draft[draft.length - 1];
      if (isItemEmpty(last)) {
        alert("Completa el elemento actual antes de añadir otro.");
        return;
      }
    }
    const base = typeof blank === "function" ? blank() : blank || {};
    setDraft((prev) => [...(prev || []), base]);
    setDirty(true);
  };

  const remove = (idx) => {
    setDraft((prev) => (prev || []).filter((_, i) => i !== idx));
    setDirty(true);
  };

  const openModal = () => {
    const snapshot = JSON.parse(JSON.stringify(items || []));
    baseRef.current = snapshot;
    setDraft(snapshot);
    setDirty(false);
    setIsOpen(true);
  };
  const closeModal = () => {
    setDraft(baseRef.current);
    setDirty(false);
    setSavingLocal(false);
    setIsOpen(false);
  };

  const showSave = dirty && !anyEmptyItem && !deepEqual(draft, baseRef.current);

  const handleSave = async () => {
    if (!showSave || savingLocal) return;
    setSavingLocal(true);
    try {
      // 1) refleja optimista en UI
      onChange?.(draft);
      setLocal(draft);

      // 2) tick para permitir que el padre setee estado antes del persist
      await new Promise((r) => setTimeout(r, 0));

      // 3) persistir con PATCH explícito
      const patch = patchKey ? { [patchKey]: draft } : undefined;
      const maybe = savePublic?.(patch);
      if (maybe && typeof maybe.then === "function") {
        await maybe;
      }

      // 4) cerrar
      closeModal();
    } catch (err) {
      console.error("Error al guardar:", err);
      alert("Ocurrió un error al guardar. Intenta nuevamente.");
      setSavingLocal(false);
    }
  };

  return (
    <>
      <div className="space-y-3">
        {/* Edit button */}
        <div className="absolute right-4 top-2">
          <button
            type="button"
            onClick={openModal}
            className="text-sm opacity-70 hover:opacity-100"
            title="Editar"
          >
            <SquarePen className="text-ancla" />
          </button>
        </div>

        {/* Readonly list */}
        {(local || []).length === 0 ? (
          <div className="rounded-xl border border-foreground/10 bg-background/40 p-4 text-sm opacity-70">
            Sin elementos.
          </div>
        ) : (
          (local || []).map((item, idx) => (
            <div
              key={idx}
              className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4 space-y-3"
            >
              <div className="grid md:grid-cols-2 gap-3">
                {fields.map((f) => (
                  <div
                    key={f.name}
                    className={`${f.colTwo ? "col-span-2" : ""}`} // ← Aquí el cambio
                  >
                    <div className="text-xs opacity-60">{f.label}</div>
                    {f.PDFDoc ? (
                      <Link href={item?.[f.name] ?? "#"} target="_blank">
                        {f.componentIcon ? (
                          <f.componentIcon className="inline-block mr-2" />
                        ) : (
                          <FileDown className="inline-block mr-2" />
                        )}
                      </Link>
                    ) : (
                      <div className="mt-0.5">{item?.[f.name] ?? "—"}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

        {/* Modal */}
      </div>
      <AnimatePresence mode="wait">
        {isOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed w-full h-dvh customGlass left-0 top-0 z-10 flex justify-center items-center flex-col"
          >
            <div
              className="absolute inset-0 "
              onClick={() => {
                if (!savingLocal && !savingPub) closeModal();
              }}
            />
            <motion.div
              key="content"
              initial={{ opacity: 0, scale: 0.98, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 6 }}
              transition={{ type: "tween", duration: 0.16 }}
              className="md:min-w-150 w-full md:max-w-4xl h-fit max-h-[80vh] border border-foregroundLigth/20 bg-backgroundLigth/70 md:rounded-lg relative flex flex-col justify-between"
            >
              <div className="w-full flex justify-end p-6 ">
                <button
                  onClick={() => {
                    if (!savingLocal && !savingPub) closeModal();
                  }}
                  type="button"
                  className="absolute right-4 top-3"
                  title="Cerrar"
                  disabled={savingLocal || !!savingPub}
                >
                  <X />
                </button>
              </div>

              <div className="flex flex-col gap-4 h-fit overflow-auto p-6">
                {itemsContent.map((item, inx) => (
                  <div className="w-full" key={inx}>
                    {item.title === patchKey ? item.content : ""}
                  </div>
                ))}

                {(draft || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="border-b border-foreground/10 space-y-3"
                  >
                    <div className="grid md:grid-cols-2 gap-3">
                      {fields.map((f) => (
                        <div
                          className={`w-full flex flex-col gap-2 ${
                            f.colTwo ? "col-span-2" : ""
                          }`} // ← Aquí también
                          key={f.name}
                        >
                          <div className="text-xs opacity-60 mb-1">
                            {f.label}
                          </div>
                          {f.type === "textarea" ? (
                            <textarea
                              rows={4}
                              className="input-dashboard"
                              value={item?.[f.name] ?? ""}
                              placeholder={f.label}
                              onChange={(e) =>
                                setField(idx, f.name, e.target.value)
                              }
                              disabled={savingLocal || !!savingPub}
                            />
                          ) : (
                            <input
                              type={f.type || "text"}
                              className="input-dashboard"
                              value={item?.[f.name] ?? ""}
                              placeholder={f.label}
                              onChange={(e) =>
                                setField(idx, f.name, e.target.value)
                              }
                              disabled={savingLocal || !!savingPub}
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="text-right pb-4">
                      <button
                        type="button"
                        onClick={() => remove(idx)}
                        className="text-sm opacity-70 hover:opacity-100"
                        title="Eliminar"
                        disabled={savingLocal || !!savingPub}
                      >
                        <Trash2 className="text-cancelado inline-block" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="w-full flex justify-between p-6">
                <button
                  type="button"
                  onClick={add}
                  className="btn-secondary"
                  disabled={savingLocal || !!savingPub}
                >
                  <PlusCircle className="w-4 h-4 mr-1" />
                  Añadir
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="btn-ghost"
                    disabled={savingLocal || !!savingPub}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSave}
                    className={`btn-primary ${
                      !showSave ? "opacity-60 cursor-not-allowed" : ""
                    }`}
                    disabled={!showSave || savingLocal || !!savingPub}
                  >
                    {savingLocal || savingPub ? "Guardando..." : "Guardar"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const itemsContent = [
  {
    title: "languages",
    content: (
      <>
        <h2 className="text-2xl text-foregroundLigth">
          Información de Idiomas
        </h2>
        <p>Agrega todos los campos para tener mas chance</p>
      </>
    ),
  },
  {
    title: "educations",
    content: (
      <>
        <h2 className="text-2xl text-foregroundLigth">
          Información de Educación
        </h2>
        <p>Agrega todos los campos para tener mas chance</p>
      </>
    ),
  },
  {
    title: "positions",
    content: (
      <>
        <h2 className="text-2xl text-foregroundLigth">
          Información de Experiencia
        </h2>
        <p>Agrega todos los campos para tener mas chance</p>
      </>
    ),
  },
];
