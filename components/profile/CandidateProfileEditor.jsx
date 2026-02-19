"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { ExternalLink, FileSymlink, Phone, SquarePen } from "lucide-react";
import { db, auth } from "@/lib/firebase/clientApp";
import { useAuthStore } from "@/store/useAuthStore";
import { AvatarUploader } from "@/lib/storage/UploadAvatar";
import { toVanity } from "@/lib/utils/vanity";
import { savePhotoImmediately } from "@/lib/firestore/jobs";
import { displayLinkedInPath } from "@/lib/utils/helpers/helpers";
import { SectionCard } from "@/components/ui/SectionCard";
import ChipInput from "@/components/ui/ChipInput";
import ListEditor from "@/components/ui/ListEditor";
import { Avatar } from "@/components/ui/Avatar";
import { ModalProfile } from "./ModalProfile";

/** Sanea valores no soportados por Firestore (events, funciones, Date ok) */
function sanitize(value) {
  if (value === undefined) return null; // evita undefined
  if (value && typeof value === "object") {
    // ignora eventos SyntheticEvent / PointerEvent / MouseEvent
    if (
      typeof value.preventDefault === "function" ||
      "nativeEvent" in value ||
      "_reactName" in value
    ) {
      return undefined; // señal para no mezclar esto
    }
    if (Array.isArray(value)) {
      return value.map((v) => sanitize(v));
    }
    // objeto plano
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

export default function CandidateProfileEditor() {
  const { user, setProfile } = useAuthStore();
  const uid = user?.uid;

  const [activeModal, setActiveModal] = useState(false);
  const pubRef = uid ? doc(db, "candidatos_publico", uid) : null;
  const usrRef = uid ? doc(db, "users", uid) : null;

  const [pub, setPub] = useState(null);
  const [savingPub, setSavingPub] = useState(false);

  // draft del modal de PERFIL (no de list editor)
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    if (!uid) return;
    (async () => {
      const a = await getDoc(pubRef);
      setPub(a.exists() ? a.data() : {});
    })();
  }, [uid]);

  // NO regenerar vanityName - usar el que viene de la base de datos
  // Los useEffect anteriores sobrescribían el vanityName de la BD

  const fullName = (p) => {
    const fn = (p?.firstName || "").trim();
    const ln = (p?.lastName || "").trim();
    const merged = `${fn} ${ln}`.trim();
    return merged || p?.vanityName || null;
  };

  const openEditor = () => {
    setDraft(JSON.parse(JSON.stringify(pub || {})));
    setActiveModal(true);
  };
  const closeEditor = () => {
    setDraft(null);
    setActiveModal(false);
  };

  // ===== Guardar genérico (polimórfico) =====
  // Puede venir:
  // - sin argumentos => guardar modal PERFIL (usa draft)
  // - con patch { educations: [...]} / { languages: [...] } / { positions: [...] }
  const savePublic = async (maybePatch) => {
    if (!uid) return;

    // Ignora si accidentalmente llega un evento
    if (
      maybePatch &&
      (typeof maybePatch.preventDefault === "function" ||
        "nativeEvent" in maybePatch ||
        "_reactName" in maybePatch)
    ) {
      maybePatch = undefined;
    }

    setSavingPub(true);
    try {
      let updateData;

      if (maybePatch) {
        // Si viene un patch (desde ListEditor), SOLO actualizar ese campo específico
        updateData = sanitize(maybePatch);
      } else {
        // Si NO viene patch (modal de PERFIL), actualizar campos del draft
        const baseDoc = draft ?? {};
        updateData = sanitize(baseDoc);

        // IMPORTANTE: Eliminar campos que nunca deben modificarse
        delete updateData.createdAt;
        delete updateData.uid;
      }

      const displayName = fullName(
        maybePatch ? { ...pub, ...maybePatch } : draft
      );
      const photoURL = (maybePatch ? pub : draft)?.profilePictureUrl ?? null;

      const batch = writeBatch(db);

      // Usar set con merge para actualizar solo los campos enviados sin tocar createdAt
      batch.set(
        pubRef,
        { ...updateData, updatedAt: serverTimestamp() },
        { merge: true }
      );

      // Solo actualizar users si cambiaron displayName o photoURL
      const userUpdates = { updatedAt: serverTimestamp() };
      if (displayName) userUpdates.displayName = displayName;
      if (photoURL !== undefined) userUpdates.photoURL = photoURL;
      batch.set(usrRef, userUpdates, { merge: true });

      await batch.commit();

      // Sync con Auth (opcional)
      try {
        if (auth.currentUser) {
          const toUpdate = {};
          if (displayName && auth.currentUser.displayName !== displayName)
            toUpdate.displayName = displayName;
          if (photoURL && auth.currentUser.photoURL !== photoURL)
            toUpdate.photoURL = photoURL;
          if (Object.keys(toUpdate).length)
            await updateProfile(auth.currentUser, toUpdate);
        }
      } catch {}

      // reflejar en estado/UI - merge solo los datos sin el serverTimestamp
      setProfile((prev) => ({ ...prev, displayName, photoURL }));
      setPub((prev) => ({ ...prev, ...updateData }));

      // si fue llamado SIN patch, es el modal de PERFIL → ciérralo
      if (!maybePatch) closeEditor();
    } finally {
      setSavingPub(false);
    }
  };

  if (!pub) return null;

  const nameDisplay = fullName(pub) || "—";
  const loc = pub.location ?? { city: "", geographicArea: "", country: "" };
  const setDraftField = (k, v) => setDraft((s) => ({ ...s, [k]: v }));
  const draftLoc = draft?.location ?? {
    city: "",
    geographicArea: "",
    country: "",
  };
  const setDraftLoc = (k, v) =>
    setDraftField("location", { ...draftLoc, [k]: v });

  return (
    <div className="text-foreground">
      <div className="max-w-4xl mx-auto p-0">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6 lg:items-stretch">
          {/* ==== IZQUIERDA ==== */}
          <div className="space-y-5 md:space-y-6 flex flex-col">
            <SectionCard hFull headeContent={true}>
              <div className="flex flex-col items-start gap-4 ">
                <AvatarUploader
                  uid={uid}
                  onUploaded={(url) =>
                    savePhotoImmediately(
                      url,
                      usrRef,
                      pubRef,
                      uid,
                      (k, v) => setPub((s) => ({ ...s, [k]: v })),
                      setProfile
                    )
                  }
                  Avatar={
                    <Avatar profile={pub.profilePictureUrl} user={user} />
                  }
                  size={"md:size-38 size-20"}
                />

                <div className="min-w-0 w-full relative">
                  <button
                    onClick={openEditor}
                    className="absolute opacity-70 right-0 -top-4"
                  >
                    <SquarePen className="text-ancla" />
                  </button>

                  <div className="w-full flex flex-col justify-between items-start gap-2">
                    <div className="flex flex-col items-start justify-start">
                      <h1 className="text-xl md:text-3xl font-semibold text-foregroundLigth">
                        {nameDisplay}
                      </h1>
                      <p className="text-md font-semibold text-foreground">
                        {pub.localizedHeadline}
                      </p>
                      <div className="">
                        <p>
                          {loc.city} | {loc.geographicArea} | {loc.country}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl p-4 w-full flex items-end justify-between">
                      <Link
                        className="text-xs w-fit flex flex-col justify-center items-center"
                        href={`/${pub?.vanityName || "#"}`}
                      >
                        <FileSymlink className="w-7 h-7 text-foregroundLigth mr-2" />
                        Ir a perfil
                      </Link>

                      <Link
                        className="text-xs w-fit flex flex-col justify-center items-center"
                        target="_blank"
                        href={pub.linkedinUrl || "#"}
                      >
                        <i className="w-5 h-5 inline-block invert dark:invert-0 mr-2">
                          <img src="/iconos/linkedin.svg" alt="" />
                        </i>
                        {displayLinkedInPath(pub.linkedinUrl)}
                      </Link>

                      <div className="w-fit flex flex-col justify-center items-center">
                        <Phone className="w-7 h-7 text-foregroundLigth mr-2" />
                        <p className="text-xs">{pub?.phone}</p>
                      </div>
                    </div>
                  </div>

                  {/* MODAL PERFIL */}
                  <ModalProfile
                    active={activeModal}
                    saving={savingPub}
                    onClose={closeEditor}
                    onSave={() => savePublic()} // 👈 evita pasar el evento
                  >
                    <div className="w-full">
                      <h2 className="text-2xl text-foregroundLigth">
                        Ingresa tus datos Para mejorar la vista de tu perfil
                      </h2>
                      <p>
                        Mejora tu perfil con texto interesante para que lso
                        reclutadores se animen
                      </p>
                    </div>
                    <div className="flex md:flex-row flex-col justify-between items-center gap-2">
                      <div className="w-full flex flex-col gap-2">
                        <label className="px-1 text-xs text-foregroundLigth">
                          Nombre
                        </label>
                        <Field
                          placeholder="Nombre"
                          value={draft?.firstName || ""}
                          onChange={(v) => setDraftField("firstName", v)}
                          name="nombre"
                        />
                      </div>
                      <div className="w-full flex flex-col gap-2">
                        <label className="px-1 text-xs text-foregroundLigth">
                          Apellido
                        </label>
                        <Field
                          placeholder="Apellido"
                          value={draft?.lastName || ""}
                          onChange={(v) => setDraftField("lastName", v)}
                          name="apellido"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Titular
                      </label>
                      <Field
                        placeholder="Headline"
                        value={draft?.localizedHeadline || ""}
                        onChange={(v) => setDraftField("localizedHeadline", v)}
                        name="headline"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Número de Celular
                      </label>
                      <Field
                        placeholder="Celular"
                        value={draft?.phone || ""}
                        onChange={(v) => setDraftField("phone", v)}
                        name="Celular"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        URL de LinkedIn
                      </label>
                      <Field
                        placeholder="LinkedIn URL"
                        value={draft?.linkedinUrl || ""}
                        onChange={(v) => setDraftField("linkedinUrl", v)}
                        name="LinkedIn"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="px-1 text-xs text-foregroundLigth">
                        Acerca de mi
                      </label>
                      <TextArea
                        placeholder="about"
                        value={draft?.summary || ""}
                        onChange={(v) => setDraftField("summary", v)}
                        name="LinkedIn"
                      />
                    </div>

                    <div className="flex md:flex-row flex-col justify-between items-center gap-2">
                      <div className="w-full flex flex-col gap-2">
                        <label className="px-1 text-xs text-foregroundLigth">
                          Ciudad
                        </label>
                        <Field
                          placeholder="Ciudad"
                          value={draftLoc.city || ""}
                          onChange={(v) => setDraftLoc("city", v)}
                          name="ciudad"
                        />
                      </div>
                      <div className="w-full flex flex-col gap-2">
                        <label className="px-1 text-xs text-foregroundLigth">
                          Departamento/Región
                        </label>
                        <Field
                          placeholder="Departamento/Región"
                          value={draftLoc.geographicArea || ""}
                          onChange={(v) => setDraftLoc("geographicArea", v)}
                          name="Departamento/Región"
                        />
                      </div>
                      <div className="w-full flex flex-col gap-2">
                        <label className="px-1 text-xs text-foregroundLigth">
                          País
                        </label>
                        <Field
                          placeholder="País"
                          value={draftLoc.country || ""}
                          onChange={(v) => setDraftLoc("country", v)}
                          name="pais"
                        />
                      </div>
                    </div>
                  </ModalProfile>
                </div>
              </div>
            </SectionCard>
          </div>
          {/* ==== DERECHA ==== */}
          {/* Idiomas y Documentos */}
          <div className="space-y-5 md:space-y-6 flex flex-col">
            <SectionCard hFull title="Hoja de vida">
              <ListEditor
                patchKey="documents"
                savingPub={savingPub}
                savePublic={(patch) => savePublic(patch)}
                items={[{ CV: pub.cvUrl, type: "Descargar" }]}
                onChange={(arr) => setPub((s) => ({ ...s, documents: arr }))}
                fields={[
                  { name: "type", label: "" },
                  { name: "CV", label: "", PDFDoc: true },
                ]}
                blank={() => ({ name: "", url: "" })}
              />
            </SectionCard>

            <SectionCard hFull title="Idiomas">
              <ListEditor
                patchKey="languages"
                savePublic={(patch) => savePublic(patch)} // explícito
                savingPub={savingPub}
                items={pub.languages || []}
                onChange={(arr) => setPub((s) => ({ ...s, languages: arr }))}
                fields={[
                  { name: "language", label: "Idioma" },
                  { name: "level", label: "Nivel" },
                ]}
                blank={() => ({ language: "", level: "" })}
              />
            </SectionCard>
          </div>
        </div>
        {/* Acerca de mí */}
        <div className="w-full my-6">
          <SectionCard title="Acerca de mí">
            <div className="space-y-3">
              <div className="absolute right-4 top-2">
                <button
                  type="button"
                  onClick={openEditor}
                  className="text-sm opacity-70 hover:opacity-100"
                  title="Editar"
                >
                  <SquarePen className="text-ancla" />
                </button>
              </div>

              {pub.summary && typeof pub.summary === "string" ? (
                <div className="bg-yellowTH/2 rounded-xl border-yellowTH/20 p-4">
                  <p className="whitespace-pre-wrap">{pub.summary}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-foreground/10 bg-background/40 p-4 text-sm opacity-70">
                  Sin información.
                </div>
              )}
            </div>
            <hr className="border-yellowTH/20 my-4" />

            <h2 className="text-lg md:text-lg mb-4">Aptitudes</h2>
            <ChipInput
              uid={uid}
              value={pub?.skills || []}
              placeholder="Añadir skill y Enter"
            />
          </SectionCard>
        </div>
        {/* Educación */}
        <div className="w-full my-6">
          <SectionCard title="Educación">
            <ListEditor
              patchKey="educations"
              savePublic={(patch) => savePublic(patch)}
              savingPub={savingPub}
              items={pub.educations || []}
              onChange={(arr) => setPub((s) => ({ ...s, educations: arr }))}
              fields={[
                { name: "schoolName", label: "Institución" },
                { name: "degreeName", label: "Grado/Título" },
                { name: "fieldOfStudy", label: "Área de estudio" },
                { name: "startYear", label: "Inicio" },
                { name: "endYear", label: "Fin" },
              ]}
              blank={() => ({
                schoolName: "",
                degreeName: "",
                fieldOfStudy: "",
                startYear: "",
                endYear: "",
              })}
            />
          </SectionCard>
        </div>
        {/* Certificaciones */}
        <div className="w-full my-6">
          <SectionCard title="Certificaciones">
            <ListEditor
              patchKey="certifications"
              savePublic={(patch) => savePublic(patch)}
              savingPub={savingPub}
              items={pub.certifications || []}
              onChange={(arr) => setPub((s) => ({ ...s, certifications: arr }))}
              fields={[
                { name: "authority", label: "Plataforma" },
                { name: "name", label: "Nombre" },
                {
                  name: "url",
                  label: "Url de certificación",
                  PDFDoc: true,
                  componentIcon: ExternalLink,
                },
              ]}
              blank={() => ({
                authority: "",
                name: "",
                url: "",
              })}
            />
          </SectionCard>
        </div>
        {/* Experiencia */}
        <div className="w-full my-6">
          <SectionCard title="Experiencia">
            <ListEditor
              patchKey="positions"
              savePublic={(patch) => savePublic(patch)}
              savingPub={savingPub}
              items={pub.positions || []}
              onChange={(arr) => setPub((s) => ({ ...s, positions: arr }))}
              fields={[
                { name: "title", label: "Título" },
                { name: "companyName", label: "Empresa" },

                { name: "location", label: "Ubicación" },
                { name: "startYear", label: "Inicio" },
                { name: "endYear", label: "Fin" },
                {
                  name: "description",
                  label: "Descripción",
                  type: "textarea",
                  colTwo: true,
                },
              ]}
              blank={() => ({
                title: "",
                companyName: "",
                location: "",
                startYear: "",
                endYear: "",
                description: "",
              })}
            />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

/* =================== UI =================== */

function Field({ value, onChange, placeholder, name }) {
  return (
    <input
      className="input-dashboard"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      name={name || ""}
    />
  );
}

function TextArea({ value, onChange, placeholder }) {
  return (
    <textarea
      rows={5}
      className="input-dashboard"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
