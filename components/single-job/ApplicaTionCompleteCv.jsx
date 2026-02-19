// components/single-job/ApplicationCompleteCv.jsx
"use client";

import { useState } from "react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useFieldArray, useForm, useFormState } from "react-hook-form";
import { app, db } from "@/lib/firebase/clientApp";
import { useAuthStore } from "@/store/useAuthStore";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CircleCheckBig,
  ContactRound,
  FileUser,
  GraduationCap,
} from "lucide-react";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { customZodResolver, cvSchema } from "@/lib/utils/helpers/zodResolver";
import { sleep } from "@/lib/utils/helpers/helpers";
import { StepProfile } from "./Steps/StepProfile";
import { StepEducation } from "./Steps/StepEducation";
import { StepExperience } from "./Steps/StepExperience";
import { StepUploadCv } from "./Steps/StepUploadCv";
import { toVanity } from "@/lib/utils/vanity";

// recolector recursivo de mensajes desde formState.errors
const collectMsgs = (node) => {
  if (!node) return [];
  if (typeof node?.message === "string") return [node.message];
  if (Array.isArray(node)) return node.flatMap((n) => collectMsgs(n));
  if (typeof node === "object")
    return Object.values(node).flatMap((n) => collectMsgs(n));
  return [];
};

// ---------- Steps ----------
const steps = [
  {
    id: "perfil",
    name: "Tu perfil",
    fields: ["firstName", "lastName", "headline", "summary", "city", "country"],
    icon: <ContactRound className="w-5 h-5 md:w-7 md:h-7" />,
  },
  {
    id: "educacion",
    name: "Educación",
    fields: ["educations", "certifications"],
    icon: <GraduationCap className="w-5 h-5 md:w-7 md:h-7" />,
  },
  {
    id: "experiencia",
    name: "Experiencia",
    fields: ["positions", "skills", "languages"],
    icon: <BriefcaseBusiness className="w-5 h-5 md:w-7 md:h-7" />,
  },
  {
    id: "cv",
    name: "Contacto",
    fields: ["phone", "linkedinUrl", "cvFile"],
    icon: <FileUser className="w-5 h-5 md:w-7 md:h-7" />,
  },
];

// util: encuentra el primer nombre de campo con error dentro del paso actual
const firstErrorPathInStep = (errors, stepFields) => {
  for (const root of stepFields) {
    const e = errors?.[root];
    if (!e) continue;
    if (e?.message) return root;
    if (Array.isArray(e)) {
      for (let i = 0; i < e.length; i++) {
        const item = e[i];
        if (!item) continue;
        if (item?.message) return `${root}.${i}`;
        if (typeof item === "object") {
          for (const [k, v] of Object.entries(item)) {
            if (v?.message) return `${root}.${i}.${k}`;
          }
        }
      }
    }
    if (typeof e === "object") {
      for (const [k, v] of Object.entries(e)) {
        if (v?.message) return `${root}.${k}`;
      }
    }
  }
  return null;
};

export const ApplicationCompleteCv = ({ onCvUpdateSuccess }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [activeDropDown, setActiveDropDown] = useState(null);
  // CV
  const [cvFile, setCvFile] = useState(null);
  const [cvStatusMsg, setCvStatusMsg] = useState("");
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const { user } = useAuthStore();

  const {
    register,
    handleSubmit,
    trigger,
    setFocus,
    control,
    setError,
    clearErrors,
    setValue,
  } = useForm({
    resolver: customZodResolver(cvSchema),
    defaultValues: {
      educations: [{}],
      positions: [{}],
      certifications: [{}],
      languages: [],
      cvFile: "",
    },
    mode: "onChange",
    reValidateMode: "onChange",
    shouldUnregister: false,
  });

  // Suscripción a errores reactiva
  const { errors } = useFormState({ control });

  const {
    fields: educationFields,
    append: appendEducation,
    remove: removeEducation,
  } = useFieldArray({ control, name: "educations" });

  const {
    fields: positionFields,
    append: appendPosition,
    remove: removePosition,
  } = useFieldArray({ control, name: "positions" });

  const {
    fields: certificationFields,
    append: appendCert,
    remove: removeCert,
  } = useFieldArray({ control, name: "certifications" });

  // Resumen de errores del paso actual
  const stepErrorSummary = (() => {
    const fields = steps[currentStep]?.fields ?? [];
    const allMsgs = fields.flatMap((f) => collectMsgs(errors?.[f]));
    return [...new Set(allMsgs)].join(", ");
  })();

  // Construye los nombres "leaf" a validar en cada paso (clave para arrays)
  const leafNamesForStep = (step) => {
    const s = steps[step];
    if (s.id === "perfil") {
      return [
        "firstName",
        "lastName",
        "headline",
        "summary",
        "city",
        "country",
      ];
    }
    if (s.id === "educacion") {
      return [
        ...educationFields.flatMap((_, i) => [
          `educations.${i}.schoolName`,
          `educations.${i}.degreeName`,
          `educations.${i}.fieldOfStudy`,
          `educations.${i}.startYear`,
          `educations.${i}.endYear`,
        ]),
        ...certificationFields.flatMap((_, i) => [
          `certifications.${i}.name`,
          `certifications.${i}.authority`,
          `certifications.${i}.url`,
        ]),
      ];
    }
    if (s.id === "experiencia") {
      return [
        ...positionFields.flatMap((_, i) => [
          `positions.${i}.title`,
          `positions.${i}.companyName`,
          `positions.${i}.description`,
          `positions.${i}.startYear`,
          `positions.${i}.endYear`,
        ]),
        "skills",
        "languages",
      ];
    }
    if (s.id === "cv") return ["phone", "linkedinUrl", "cvFile"];
    return s.fields ?? [];
  };

  // ---------- Guardado ----------
  const processForm = async (data) => {
    if (!user) return;

    // Validación de PDF requerida ANTES del loading
    if (!cvFile) {
      setError("cvFile", { type: "manual", message: "Debes subir tu PDF." });
      return; // no loading, no submit
    }

    setIsSubmitting(true);
    setServerError(null);

    try {
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        localizedHeadline: data.headline,
        headline: data.headline,
        vanityName: toVanity(data.firstName, data.lastName),
        summary: data.summary,
        location: { city: data.city, country: data.country },
        phone: data.phone || null,
        linkedinUrl: data.linkedinUrl || null,
        skills: (data.skills || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        educations: data.educations.map((ed) => ({
          schoolName: ed.schoolName,
          degreeName: ed.degreeName,
          fieldOfStudy: ed.fieldOfStudy || null,
          startYear: ed.startYear || null,
          endYear: ed.endYear || null,
        })),
        positions: data.positions.map((p) => ({
          title: p.title,
          companyName: p.companyName,
          description: p.description || null,
          startYear: p.startYear || null,
          endYear: p.endYear || null,
        })),
        certifications: data.certifications.map((c) => ({
          name: c.name || null,
          authority: c.authority || null,
          url: c.url || null,
        })),
        languages: (data.languages || [])
          .filter((l) => l?.language && l?.level)
          .map((l) => ({ language: l.language, level: l.level })),
        profilePictureUrl: user?.photoURL ?? null,
        updatedAt: serverTimestamp(),
      };

      // 1) Guarda datos
      await setDoc(doc(db, "candidatos_publico", user.uid), payload, {
        merge: true,
      });

      // 2) Subir CV
      setIsUploadingCv(true);
      setCvStatusMsg("Subiendo CV…");

      const storage = getStorage(app);
      const path = `pending_cvs/${user.uid}/${Date.now()}-${cvFile.name}`;
      const storageRef = ref(storage, path);

      await uploadBytes(storageRef, cvFile, { contentType: "application/pdf" });

      let cvUrl = null;
      try {
        cvUrl = await getDownloadURL(storageRef);
      } catch {
        cvUrl = null;
      }

      await setDoc(
        doc(db, "candidatos_publico", user.uid),
        { cvUrl, cvPath: path, cvUploadedAt: serverTimestamp() },
        { merge: true }
      );

      await sleep(700);

      setCvStatusMsg("✅ CV subido correctamente.");
      setIsUploadingCv(false);

      // 3) Notifica al padre
      await onCvUpdateSuccess?.();
    } catch (err) {
      console.error(err);
      setServerError(err?.message || "Ocurrió un error al guardar tus datos.");
      setIsUploadingCv(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------- Navegación ----------
  const handleNext = async () => {
    // Validar *hojas* para que el resolver personalizado no descarte paths
    const names = leafNamesForStep(currentStep);
    const ok = names.length
      ? await trigger(names, { shouldFocus: true })
      : true;

    if (ok) {
      setCurrentStep((s) => Math.min(s + 1, steps.length - 1));
      return;
    }

    // Si hay errores: enfoca el primero y abre el acordeón correcto
    const fields = steps[currentStep].fields;
    const name = firstErrorPathInStep(errors, fields);
    if (name) {
      try {
        setFocus(name);
      } catch {}
    }

    if (currentStep === 1) {
      if (errors?.educations) setActiveDropDown("Educación");
      else if (errors?.certifications) setActiveDropDown("Certificaciones");
    } else if (currentStep === 2) {
      if (errors?.positions) setActiveDropDown("Experiencia");
      else if (errors?.skills) setActiveDropDown("Habilidades");
    }
  };

  const handlePrevious = () => setCurrentStep((s) => Math.max(0, s - 1));

  return (
    <>
      {/* Tabs */}
      <div className="w-full mx-auto">
        <div className="flex items-center justify-between border-b border-foregroundLigth/20">
          {steps.map((st, i) => (
            <div
              key={st.id}
              className={`py-2 px-1 text-center w-full ${
                i === currentStep
                  ? "text-yellowTH border-b-2 border-yellowTH"
                  : i < currentStep
                  ? "text-foregroundLigth"
                  : "text-foreground"
              }`}
            >
              <div className="flex flex-col justify-center items-center">
                <span className="">{st.icon} </span>
                <span className="text-xs">{st.name} </span>
              </div>
              {i < currentStep && (
                <CircleCheckBig className="text-confirm w-4 inline-block" />
              )}
            </div>
          ))}
        </div>
      </div>

      <form
        className="w-full h-full overflow-hidden flex flex-col justify-between"
        onSubmit={handleSubmit(processForm, (formErrors) => {
          // Usa los errores frescos del submit
          const fields = steps[currentStep].fields;
          const name = firstErrorPathInStep(formErrors, fields);
          if (name) {
            try {
              setFocus(name);
            } catch {}
          }
          if (currentStep === 1) {
            if (formErrors?.educations) setActiveDropDown("Educación");
            else if (formErrors?.certifications)
              setActiveDropDown("Certificaciones");
          } else if (currentStep === 2) {
            if (formErrors?.positions) setActiveDropDown("Experiencia");
            else if (formErrors?.skills) setActiveDropDown("Habilidades");
          }
        })}
      >
        <div className="px-6 py-10 w-full h-full overflow-auto">
          {/* Paso 0: Perfil */}
          {currentStep === 0 && (
            <StepProfile errors={errors} register={register} />
          )}

          {/* Paso 1: Educación y certificaciones */}
          {currentStep === 1 && (
            <StepEducation
              register={register}
              educationFields={educationFields}
              appendEducation={appendEducation}
              removeEducation={removeEducation}
              certificationFields={certificationFields}
              appendCert={appendCert}
              removeCert={removeCert}
              errors={errors}
              setActiveDropDown={setActiveDropDown}
              activeDropDown={activeDropDown}
            />
          )}

          {/* Paso 2: Experiencia / Skills */}
          {currentStep === 2 && (
            <StepExperience
              register={register}
              positionFields={positionFields}
              removePosition={removePosition}
              errors={errors}
              control={control}
              appendPosition={appendPosition}
              setActiveDropDown={setActiveDropDown}
              activeDropDown={activeDropDown}
            />
          )}

          {/* Paso 3: Contacto + CV */}
          {currentStep === 3 && (
            <StepUploadCv
              register={register}
              setValue={setValue}
              setError={setError}
              errors={errors}
              setServerError={setServerError}
              setCvStatusMsg={setCvStatusMsg}
              cvStatusMsg={cvStatusMsg}
              setCvFile={setCvFile}
              cvFile={cvFile}
              clearErrors={clearErrors}
            />
          )}
        </div>

        {/* Navegación */}
        <div className="flex justify-between items-center gap-3 flex-wrap md:p-4 px-4">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentStep === 0 || isSubmitting || isUploadingCv}
            className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft size={18} className="mr-2" /> Atrás
          </button>

          {/* Resumen de errores del paso actual */}
          <div
            className={`md:max-w-96 hidden lg:block max-w-24 text-sm ${
              stepErrorSummary ? "text-cancelado" : "text-foregroundLigth/50"
            }`}
          >
            {stepErrorSummary ? stepErrorSummary : ""}

            {serverError && (
              <p className="error-form mt-4 text-center">{serverError}</p>
            )}
          </div>

          {currentStep < steps.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary"
              disabled={isSubmitting || isUploadingCv}
            >
              Siguiente <ArrowRight size={18} className="ml-2" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting || isUploadingCv || !cvFile}
              className="btn-primary disabled:opacity-50"
            >
              {isSubmitting || isUploadingCv ? (
                <>
                  <LoadingIndicator /> <>Cargando...</>
                </>
              ) : (
                "Finalizar y Guardar"
              )}
            </button>
          )}
        </div>
      </form>
    </>
  );
};
