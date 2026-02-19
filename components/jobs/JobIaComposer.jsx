"use client";

import { useState } from "react";
import { SectionCard } from "@/components/ui/SectionCard";
import ScreeningBuilder from "@/components/jobs/ScreeningBuilder";
import { createIaJobController } from "@/lib/jobs/controllers/jobController";

const ET = [
  ["FULL_TIME", "Tiempo completo"],
  ["PART_TIME", "Medio tiempo"],
  ["CONTRACT", "Contrato"],
  ["TEMPORARY", "Temporal"],
  ["INTERNSHIP", "Practicas"],
  ["VOLUNTEER", "Voluntariado"],
];

const WT = [
  ["ON_SITE", "Presencial"],
  ["HYBRID", "Hibrido"],
  ["REMOTE", "Remoto"],
];

const SL = [
  ["INTERN", "Practicas"],
  ["ENTRY", "Junior"],
  ["MID_SENIOR", "Semi-Senior"],
  ["SENIOR", "Senior"],
  ["DIRECTOR", "Director"],
  ["EXECUTIVE", "Ejecutivo"],
];

export function JobIaComposer({ employer, onCreated }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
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
  const [salaryPeriod, setSalaryPeriod] = useState("YEAR");

  const [validThrough, setValidThrough] = useState("");
  const [screening, setScreening] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Titulo es requerido.");
      return;
    }

    try {
      setSaving(true);
      const res = await createIaJobController({
        employer,
        formState: {
          title,
          description,
          employmentType,
          workplaceType,
          seniorityLevel,
          location,
          skills,
          jobFunctions,
          industries,
          benefits,
          salaryCurrency,
          salaryMin,
          salaryMax,
          salaryPeriod,
          validThrough,
          screeningQuestions: screening,
        },
      });
      onCreated?.(res);
    } catch (e2) {
      console.error("[createIaJobController] error:", e2);
      setError(e2?.message || "Error al crear la oferta.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <SectionCard title="Informacion basica">
        <div className="space-y-4">
          <Field
            label="Titulo del empleo"
            placeholder="Software Engineer, Product Manager..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
              label="Seniority"
              value={seniorityLevel}
              onChange={(e) => setSeniorityLevel(e.target.value)}
              options={SL}
            />
          </div>
          <TextArea
            label="Descripcion del puesto"
            placeholder="Describe responsabilidades y requisitos..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </SectionCard>

      <SectionCard title="Ubicacion">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Field
            label="Ciudad"
            value={location.city}
            onChange={(e) =>
              setLocation((s) => ({ ...s, city: e.target.value }))
            }
          />
          <Field
            label="Region"
            value={location.region}
            onChange={(e) =>
              setLocation((s) => ({ ...s, region: e.target.value }))
            }
          />
          <Field
            label="Pais (ISO-2)"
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

      <SectionCard title="Detalles del puesto">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Field
            label="Skills"
            placeholder="React, Node, SQL..."
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <Field
            label="Funciones"
            placeholder="Gestion comercial, supervision..."
            value={jobFunctions}
            onChange={(e) => setJobFunctions(e.target.value)}
          />
          <Field
            label="Industrias"
            placeholder="Tech, Finance..."
            value={industries}
            onChange={(e) => setIndustries(e.target.value)}
          />
          <Field
            label="Beneficios"
            placeholder="Seguro, home office..."
            value={benefits}
            onChange={(e) => setBenefits(e.target.value)}
          />
        </div>
      </SectionCard>

      <SectionCard title="Compensacion">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Field
            label="Moneda"
            value={salaryCurrency}
            onChange={(e) => setSalaryCurrency(e.target.value.toUpperCase())}
          />
          <NumberField
            label="Salario minimo"
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
          />
          <NumberField
            label="Salario maximo"
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
          />
          <Select
            label="Periodo"
            value={salaryPeriod}
            onChange={(e) => setSalaryPeriod(e.target.value)}
            options={[
              ["HOUR", "Hora"],
              ["MONTH", "Mes"],
              ["YEAR", "Ano"],
            ]}
          />
        </div>
      </SectionCard>

      <SectionCard title="Vigencia">
        <Field
          type="date"
          label="Valida hasta"
          value={validThrough}
          onChange={(e) => setValidThrough(e.target.value)}
        />
      </SectionCard>

      <SectionCard title="Preguntas de seleccion">
        <ScreeningBuilder value={screening} onChange={setScreening} />
      </SectionCard>

      {error && (
        <div className="rounded-lg border border-cancelado/40 bg-cancelado/10 px-4 py-3 text-sm text-cancelado">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-foreground px-6 py-2 text-background transition hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Publicando..." : "Publicar con IA"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }) {
  return (
    <div className="space-y-1">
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
    <div className="space-y-1">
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
    <div className="space-y-1">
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
    <div className="space-y-1">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <select className="input-dashboard w-full" value={value || ""} onChange={onChange}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

