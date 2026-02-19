"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { X, SquarePen } from "lucide-react";

import { db } from "@/lib/firebase/clientApp";
import { useAuthStore } from "@/store/useAuthStore";
import { SectionCard } from "@/components/ui/SectionCard";
import ListEditor from "@/components/ui/ListEditor";
import { ModalProfile } from "./ModalProfile";

/* ========= utils: sanitize para Firestore ========= */
function sanitize(value) {
  if (value === undefined) return null; // Firestore no acepta undefined
  if (value && typeof value === "object") {
    // filtra SyntheticEvent / PointerEvent / MouseEvent de React
    if (
      typeof value.preventDefault === "function" ||
      "nativeEvent" in value ||
      "_reactName" in value
    ) {
      return undefined;
    }
    if (Array.isArray(value)) return value.map((v) => sanitize(v));
    const out = {};
    for (const k of Object.keys(value)) {
      const v = sanitize(value[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (typeof value === "function") return undefined;
  return value;
}

/* ========= UI inputs básicos ========= */
function Field({ value, onChange, placeholder, name, type = "text" }) {
  return (
    <input
      className="input-dashboard"
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      name={name || ""}
      type={type}
    />
  );
}

export default function PrivateProfile() {
  const { user } = useAuthStore();
  const uid = user?.uid;

  const [priv, setPriv] = useState(null); // snapshot visible
  const [savingPriv, setSavingPriv] = useState(false);

  // modal + draft local
  const [activeModal, setActiveModal] = useState(false);
  const [draft, setDraft] = useState(null);

  // refs
  const privRef = uid ? doc(db, "candidatos_privado", uid) : null;

  // ==== cargar privado ====
  useEffect(() => {
    if (!uid) return;
    (async () => {
      const snap = await getDoc(privRef);
      setPriv(snap.exists() ? snap.data() : {});
    })();
  }, [uid]);

  // ==== modal open/close ====
  const openEditor = () => {
    setDraft(JSON.parse(JSON.stringify(priv || {})));
    setActiveModal(true);
  };
  const closeEditor = () => {
    setDraft(null);
    setActiveModal(false);
  };

  // ==== save polimórfico (patch o draft) ====
  // - savePrivate()           -> guarda el DRAFT del modal (address, birthDate, visibility)
  // - savePrivate({ key: v }) -> merge específico (ListEditor)
  const savePrivate = async (maybePatch) => {
    if (!uid) return;

    // por si accidentalmente llega un evento del onClick
    if (
      maybePatch &&
      (typeof maybePatch.preventDefault === "function" ||
        "nativeEvent" in maybePatch ||
        "_reactName" in maybePatch)
    ) {
      maybePatch = undefined;
    }

    setSavingPriv(true);
    try {
      let updateData;
      
      if (maybePatch) {
        // Si viene un patch (desde ListEditor), SOLO actualizar ese campo específico
        updateData = sanitize(maybePatch);
      } else {
        // Si NO viene patch (modal de PERFIL), actualizar campos del draft
        const baseDoc = draft ?? {};
        updateData = sanitize(baseDoc);
      }

      // IMPORTANTE: Eliminar campos que nunca deben modificarse (tanto para patch como draft)
      delete updateData.createdAt;
      delete updateData.uid;
      delete updateData.updatedAt; // También eliminar updatedAt existente

      const batch = writeBatch(db);
      
      // Usar set con merge para actualizar solo los campos enviados sin tocar createdAt
      batch.set(
        privRef,
        { ...updateData, updatedAt: serverTimestamp() },
        { merge: true }
      );
      await batch.commit();

      // refleja en UI - merge solo los datos sin el serverTimestamp
      setPriv((prev) => ({ ...prev, ...updateData }));

      // si llamaste sin patch (desde el modal principal), cierra el modal
      if (!maybePatch) closeEditor();
    } finally {
      setSavingPriv(false);
    }
  };

  if (!priv) return null;

  // helpers draft
  const setDraftField = (k, v) => setDraft((s) => ({ ...s, [k]: v }));
  const address = draft?.address ?? {
    line1: "",
    city: "",
    postalCode: "",
    country: "",
  };
  const setDraftAddress = (k, v) =>
    setDraftField("address", { ...address, [k]: v });

  const birth = draft?.birthDate ?? { day: "", month: "", year: "" };
  const setDraftBirth = (k, v) =>
    setDraftField("birthDate", { ...birth, [k]: v });

  const visibility = draft?.visibility ?? "PUBLIC";

  return (
    <div className="text-foreground">
      <div className="max-w-4xl mx-auto px-0">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6">
          {/* ==== Columna izquierda ==== */}
          <div className="space-y-5 md:space-y-6">
            <SectionCard>
              <div className="relative">
                <button
                  onClick={openEditor}
                  className="absolute opacity-70 right-0 -top-2"
                  title="Editar datos privados"
                >
                  <SquarePen className="  text-ancla" />
                </button>

                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-2">Dirección</h3>
                    <div className="text-sm opacity-90">
                      {priv?.address?.line1 || "—"}
                      <br />
                      {priv?.address?.city || "—"}{" "}
                      {priv?.address?.postalCode
                        ? `(${priv.address.postalCode})`
                        : ""}
                      <br />
                      {priv?.address?.country || "—"}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Fecha de nacimiento</h3>
                    <div className="text-sm opacity-90">
                      {priv?.birthDate
                        ? `${priv.birthDate.day ?? "—"}/${
                            priv.birthDate.month ?? "—"
                          }/${priv.birthDate.year ?? "—"}`
                        : "—"}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Visibilidad</h3>
                    <div className="text-sm opacity-90">
                      {priv?.visibility || "PUBLIC"}
                    </div>
                  </div>
                </div>
              </div>

              {/* MODAL EDICIÓN PRIVADA */}
              <ModalProfile
                active={activeModal}
                saving={savingPriv}
                onClose={closeEditor}
                onSave={() => savePrivate()}
              >
                <div className="space-y-5">
                  <div className="grid md:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Dirección (línea 1)
                      </label>
                      <Field
                        placeholder="Calle, número, apto"
                        value={address.line1}
                        onChange={(v) => setDraftAddress("line1", v)}
                        name="line1"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Ciudad
                      </label>
                      <Field
                        placeholder="Ciudad"
                        value={address.city}
                        onChange={(v) => setDraftAddress("city", v)}
                        name="city"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Código Postal
                      </label>
                      <Field
                        placeholder="Postal Code"
                        value={address.postalCode}
                        onChange={(v) => setDraftAddress("postalCode", v)}
                        name="postalCode"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        País
                      </label>
                      <Field
                        placeholder="País"
                        value={address.country}
                        onChange={(v) => setDraftAddress("country", v)}
                        name="country"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Día
                      </label>
                      <Field
                        type="number"
                        placeholder="Día"
                        value={birth.day}
                        onChange={(v) => setDraftBirth("day", v)}
                        name="birth_day"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Mes
                      </label>
                      <Field
                        type="number"
                        placeholder="Mes"
                        value={birth.month}
                        onChange={(v) => setDraftBirth("month", v)}
                        name="birth_month"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Año
                      </label>
                      <Field
                        type="number"
                        placeholder="Año"
                        value={birth.year}
                        onChange={(v) => setDraftBirth("year", v)}
                        name="birth_year"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Visibilidad
                      </label>
                      <Field
                        placeholder="PUBLIC | PRIVATE"
                        value={visibility}
                        onChange={(v) => setDraftField("visibility", v)}
                        name="visibility"
                      />
                    </div>
                  </div>
                </div>
              </ModalProfile>
            </SectionCard>

            {/* Teléfonos */}
            <SectionCard title="Teléfonos">
              <ListEditor
                patchKey="phoneNumbers"
                savingPub={savingPriv}
                savePublic={(patch) => savePrivate(patch)}
                items={priv.phoneNumbers || []}
                onChange={(arr) =>
                  setPriv((s) => ({ ...s, phoneNumbers: arr }))
                }
                fields={[
                  { name: "label", label: "Etiqueta (p. ej. móvil, casa)" },
                  { name: "number", label: "Número" },
                ]}
                blank={() => ({ label: "", number: "" })}
              />
            </SectionCard>
          </div>

          {/* ==== Columna derecha ==== */}
          <div className="space-y-5 md:space-y-6">
            {/* Documentos */}
            <SectionCard title="Documentos">
              <ListEditor
                patchKey="documents"
                savingPub={savingPriv}
                savePublic={(patch) => savePrivate(patch)}
                items={priv.documents || []}
                onChange={(arr) => setPriv((s) => ({ ...s, documents: arr }))}
                fields={[
                  { name: "type", label: "Nombre del documento" },
                  { name: "url", label: "Ver CV", PDFDoc: true },
                ]}
                blank={() => ({ name: "", url: "" })}
              />
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
}
