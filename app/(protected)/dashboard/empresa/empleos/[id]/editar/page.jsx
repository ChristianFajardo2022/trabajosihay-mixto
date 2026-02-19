"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { SectionCard } from "@/components/ui/SectionCard";
import ScreeningBuilder from "@/components/jobs/ScreeningBuilder";
import { db } from "@/lib/firebase/clientApp";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";

const ET = [
  ["FULL_TIME", "Tiempo completo"],
  ["PART_TIME", "Medio tiempo"],
  ["CONTRACT", "Contrato"],
  ["TEMPORARY", "Temporal"],
  ["INTERNSHIP", "Prácticas"],
  ["VOLUNTEER", "Voluntariado"],
];

const WT = [
  ["ON_SITE", "Presencial"],
  ["HYBRID", "Híbrido"],
  ["REMOTE", "Remoto"],
];

const SL = [
  ["INTERN", "Intern"],
  ["ENTRY", "Entry"],
  ["ASSOCIATE", "Associate"],
  ["MID_SENIOR", "Mid-Senior"],
  ["DIRECTOR", "Director"],
  ["EXECUTIVE", "Executive"],
];

function tsToDateInput(v) {
  // soporta string "YYYY-MM-DD", Date, Firestore Timestamp
  try {
    if (!v) return "";
    if (typeof v === "string") {
      // ya viene como "YYYY-MM-DD" o ISO -> devuelvo YYYY-MM-DD
      const d = new Date(v);
      if (!isNaN(d)) {
        return d.toISOString().slice(0, 10);
      }
      // si es "YYYY-MM-DD" puro
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
      return "";
    }
    if (typeof v.toDate === "function") {
      return v.toDate().toISOString().slice(0, 10);
    }
    if (v instanceof Date) {
      return v.toISOString().slice(0, 10);
    }
  } catch {}
  return "";
}

function toArr(s) {
  return (s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export default function EditarOfertaPage() {
  const router = useRouter();
  const params = useParams(); // { id }
  const jobId = params?.id;

  const { user, profile, loading: authLoading } = useAuthStore();

  const [pageLoading, setPageLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Campos
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [employmentType, setEmploymentType] = useState("FULL_TIME");
  const [workplaceType, setWorkplaceType] = useState("ON_SITE");
  const [seniorityLevel, setSeniorityLevel] = useState("ASSOCIATE");
  const [location, setLocation] = useState({
    city: "",
    region: "",
    countryCode: "",
  });

  const [skills, setSkills] = useState("");
  const [jobFunctions, setJobFunctions] = useState("");
  const [industries, setIndustries] = useState("");
  const [benefits, setBenefits] = useState("");

  const [salaryCurrency, setSalaryCurrency] = useState("COP");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  // si necesitas periodo, agrega un select. Por ahora reusamos tu estructura:
  const salaryPeriod = "YEAR";

  const [validThrough, setValidThrough] = useState("");
  const [screening, setScreening] = useState([]);

  // Load guard + job fetch
  useEffect(() => {
    // protección de ruta
    if (!authLoading) {
      if (!user) {
        router.replace("/auth/login");
        return;
      }
      if (profile?.role !== "empleador") {
        router.replace("/dashboard");
        return;
      }
      // cargar oferta
      if (jobId) {
        (async () => {
          try {
            setPageLoading(true);
            const snap = await getDoc(doc(db, "jobs", jobId));
            if (!snap.exists()) {
              setError("La oferta no existe o fue eliminada.");
              setPageLoading(false);
              return;
            }
            const j = snap.data();

            // Prefill
            setTitle(j.title ?? "");
            setDescription(j.description ?? "");
            setEmploymentType(j.employmentType ?? "FULL_TIME");
            setWorkplaceType(j.workplaceType ?? "ON_SITE");
            setSeniorityLevel(j.seniorityLevel ?? "ASSOCIATE");

            setLocation({
              city: j.location?.city ?? "",
              region: j.location?.region ?? "",
              countryCode: j.location?.countryCode ?? "",
            });

            setSkills((j.skills ?? []).join(", "));
            setJobFunctions((j.jobFunctions ?? []).join(", "));
            setIndustries((j.industries ?? []).join(", "));
            setBenefits((j.benefits ?? []).join(", "));

            setSalaryCurrency(j.salary?.currency ?? "COP");
            setSalaryMin(j.salary?.min ?? "");
            setSalaryMax(j.salary?.max ?? "");
            setSlug(j.slug || "");
            setValidThrough(tsToDateInput(j.validThrough));
            setScreening(
              Array.isArray(j.screeningQuestions) ? j.screeningQuestions : []
            );
          } catch (e) {
            console.error("[fetch job] error:", e);
            setError(e?.message || "Error al cargar la oferta.");
          } finally {
            setPageLoading(false);
          }
        })();
      }
    }
  }, [authLoading, user, profile, jobId, router]);

  const isInvalid = useMemo(() => !title.trim(), [title]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (isInvalid) {
      setError("Título es requerido.");
      return;
    }

    try {
      setSaving(true);

      // Normalización
      const data = {
        title,
        description,
        employmentType,
        workplaceType,
        seniorityLevel,
        location: {
          city: location.city || null,
          region: location.region || null,
          countryCode: (location.countryCode || "").toUpperCase() || null,
        },
        skills: toArr(skills),
        jobFunctions: toArr(jobFunctions),
        industries: toArr(industries),
        benefits: toArr(benefits),
        salary: {
          currency: (salaryCurrency || "COP").toUpperCase(),
          min: salaryMin !== "" ? Number(salaryMin) : null,
          max: salaryMax !== "" ? Number(salaryMax) : null,
          period: salaryPeriod, // si luego agregas UI para esto, actualiza aquí
        },
        // guardamos como string "YYYY-MM-DD" o null
        validThrough: validThrough || null,
        screeningQuestions: screening,
        updatedAt: serverTimestamp(),
      };

      // Update Firestore
      await updateDoc(doc(db, "jobs", jobId), data);

      // Redirige a la vista pública del empleo (o a la lista del empleador)
      router.replace(`/dashboard/empresa/empleos`);
    } catch (e2) {
      console.error("[updateJob] error:", e2);
      setError(e2?.message || "Error al guardar los cambios.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || pageLoading || !user || profile?.role !== "empleador") {
    return <div className="p-6">Cargando…</div>;
  }

  return (
    <main className="text-foreground">
      <div className="max-w-4xl mx-auto p-0">
        <h1 className="text-2xl md:text-3xl font-semibold mb-6">Editar oferta de empleo</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ==== INFORMACIÓN BÁSICA ==== */}
          <SectionCard title="Información básica">
            <div className="space-y-4">
              <Field
                label="Título del empleo"
                placeholder="Software Engineer, Product Manager, etc."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                <Select
                  label="Tipo de empleo"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  options={ET}
                />

                <Select
                  label="Tipo de trabajo"
                  value={workplaceType}
                  onChange={(e) => setWorkplaceType(e.target.value)}
                  options={WT}
                />

                <Select
                  label="Nivel de seniority"
                  value={seniorityLevel}
                  onChange={(e) => setSeniorityLevel(e.target.value)}
                  options={SL}
                />
              </div>

              <TextArea
                label="Descripción del puesto"
                placeholder="Describe las responsabilidades, requisitos y más detalles del puesto"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </SectionCard>

          {/* ==== UBICACIÓN ==== */}
          <SectionCard title="Ubicación">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
              <Field
                label="Ciudad"
                placeholder="Ej. Bogotá"
                value={location.city}
                onChange={(e) => setLocation((s) => ({ ...s, city: e.target.value }))}
              />
              <Field
                label="Región/Departamento"
                placeholder="Ej. Cundinamarca"
                value={location.region}
                onChange={(e) => setLocation((s) => ({ ...s, region: e.target.value }))}
              />
              <Field
                label="País (ISO-2)"
                placeholder="Ej. CO, US"
                value={location.countryCode}
                onChange={(e) =>
                  setLocation((s) => ({
                    ...s,
                    countryCode: e.target.value.toUpperCase(),
                  }))
                }
              />
            </div>
          </SectionCard>

          {/* ==== DETALLES DEL PUESTO ==== */}
          <SectionCard title="Detalles del puesto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
              <Field
                label="Skills requeridas"
                placeholder="React, TypeScript, etc. (separadas por comas)"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
              <Field
                label="Funciones del trabajo"
                placeholder="Backend, Frontend, etc. (separadas por comas)"
                value={jobFunctions}
                onChange={(e) => setJobFunctions(e.target.value)}
              />
              <Field
                label="Industrias"
                placeholder="Tech, Finance, etc. (separadas por comas)"
                value={industries}
                onChange={(e) => setIndustries(e.target.value)}
              />
              <Field
                label="Beneficios"
                placeholder="Seguros, home office, etc. (separadas por comas)"
                value={benefits}
                onChange={(e) => setBenefits(e.target.value)}
              />
            </div>
          </SectionCard>

          {/* ==== COMPENSACIÓN ==== */}
          <SectionCard title="Compensación">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 w-full">
              <Field
                label="Moneda"
                placeholder="USD, COP, EUR, etc."
                value={salaryCurrency}
                onChange={(e) => setSalaryCurrency(e.target.value.toUpperCase())}
              />
              <NumberField
                label="Salario mínimo"
                placeholder="0"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
              />
              <NumberField
                label="Salario máximo"
                placeholder="0"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
              />
            </div>
          </SectionCard>

          {/* ==== VIGENCIA ==== */}
          <SectionCard title="Vigencia">
            <Field
              label="Válida hasta (opcional)"
              type="date"
              value={validThrough}
              onChange={(e) => setValidThrough(e.target.value)}
            />
          </SectionCard>

          {/* ==== PREGUNTAS DE SCREENING ==== */}
          <SectionCard title="Preguntas de selección">
            <ScreeningBuilder value={screening} onChange={setScreening} />
          </SectionCard>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="flex gap-4 justify-end">
            <button
              type="button"
              className="px-6 py-2 rounded border border-foreground/30 hover:bg-foreground/5 transition disabled:opacity-50"
              onClick={() => router.back()}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || isInvalid}
              className="px-6 py-2 rounded bg-foreground text-background hover:opacity-90 transition disabled:opacity-50"
            >
              {saving ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

/* =================== UI =================== */

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <input
        type={type}
        className="input-dashboard w-full"
        value={value || ""}
        placeholder={placeholder}
        onChange={onChange}
      />
    </div>
  );
}

function NumberField({ label, value, onChange, placeholder }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <input
        type="number"
        className="input-dashboard w-full"
        value={value || ""}
        placeholder={placeholder}
        onChange={onChange}
      />
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <textarea
        rows={5}
        className="input-dashboard w-full"
        value={value || ""}
        placeholder={placeholder}
        onChange={onChange}
      />
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div className="space-y-1 w-full">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <select
        className="input-dashboard w-full"
        value={value || ""}
        onChange={onChange}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}
