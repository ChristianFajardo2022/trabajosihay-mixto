"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Asterisk,
} from "lucide-react";
import { SectionCard } from "@/components/ui/SectionCard";
import { createFormJobController } from "@/lib/jobs/controllers/jobController";

const QUESTION_TYPES = [
  { value: "short_text", label: "Respuesta corta" },
  { value: "paragraph", label: "Parrafo" },
  { value: "multiple_choice", label: "Opcion multiple" },
  { value: "checkbox", label: "Casillas (checkbox)" },
  { value: "dropdown", label: "Lista desplegable" },
  { value: "date", label: "Fecha" },
  { value: "number", label: "Numero" },
  { value: "file", label: "Archivo adjunto" },
];

const OPTIONS_TYPES = new Set(["multiple_choice", "checkbox", "dropdown"]);

function uid(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function defaultSection() {
  return {
    id: uid("sec"),
    nombre: "Seccion 1",
    descripcion: "",
  };
}

function defaultQuestion(sectionId) {
  return {
    id: uid("q"),
    sectionId,
    type: "short_text",
    label: "",
    helpText: "",
    required: false,
    options: [],
  };
}

export function JobFormComposer({ employer, onCreated }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [vigencia, setVigencia] = useState("");

  const [secciones, setSecciones] = useState([defaultSection()]);
  const [preguntas, setPreguntas] = useState([]);

  const sectionIds = useMemo(() => new Set(secciones.map((s) => s.id)), [secciones]);

  const validate = () => {
    if (!titulo.trim()) return "El campo titulo es obligatorio.";
    if (!descripcion.trim()) return "El campo descripcion es obligatorio.";
    if (!vigencia) return "El campo vigencia es obligatorio.";

    for (const p of preguntas) {
      if (!p.label.trim()) return "Todas las preguntas deben tener etiqueta.";
      if (OPTIONS_TYPES.has(p.type)) {
        const opts = (p.options || []).map((o) => o.trim()).filter(Boolean);
        if (opts.length < 2) {
          return `La pregunta "${p.label || "sin etiqueta"}" necesita al menos 2 opciones.`;
        }
      }
    }

    return "";
  };

  const addSection = () => {
    setSecciones((prev) => [
      ...prev,
      {
        ...defaultSection(),
        nombre: `Seccion ${prev.length + 1}`,
      },
    ]);
  };

  const updateSection = (id, patch) => {
    setSecciones((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeSection = (id) => {
    if (secciones.length === 1) {
      setError("Debe existir al menos una seccion.");
      return;
    }
    const fallback = secciones.find((s) => s.id !== id)?.id;
    setSecciones((prev) => prev.filter((s) => s.id !== id));
    setPreguntas((prev) =>
      prev.map((q) => (q.sectionId === id ? { ...q, sectionId: fallback } : q))
    );
  };

  const addQuestion = (sectionId) => {
    setPreguntas((prev) => [...prev, defaultQuestion(sectionId)]);
  };

  const updateQuestion = (id, patch) => {
    setPreguntas((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const next = { ...q, ...patch };
        if (!OPTIONS_TYPES.has(next.type)) next.options = [];
        if (OPTIONS_TYPES.has(next.type) && !Array.isArray(next.options)) {
          next.options = ["", ""];
        }
        return next;
      })
    );
  };

  const removeQuestion = (id) => {
    setPreguntas((prev) => prev.filter((q) => q.id !== id));
  };

  const moveQuestion = (id, dir) => {
    setPreguntas((prev) => {
      const idx = prev.findIndex((q) => q.id === id);
      if (idx < 0) return prev;
      const nextIdx = dir === "up" ? idx - 1 : idx + 1;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const next = [...prev];
      const item = next[idx];
      next[idx] = next[nextIdx];
      next[nextIdx] = item;
      return next;
    });
  };

  const setOption = (questionId, optIndex, value) => {
    setPreguntas((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const options = [...(q.options || [])];
        options[optIndex] = value;
        return { ...q, options };
      })
    );
  };

  const addOption = (questionId) => {
    setPreguntas((prev) =>
      prev.map((q) =>
        q.id === questionId ? { ...q, options: [...(q.options || []), ""] } : q
      )
    );
  };

  const removeOption = (questionId, optIndex) => {
    setPreguntas((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const options = [...(q.options || [])];
        options.splice(optIndex, 1);
        return { ...q, options };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      const res = await createFormJobController({
        employer,
        formState: {
          titulo,
          descripcion,
          vigencia,
          estructuraFormulario: {
            secciones,
            preguntas: preguntas
              .filter((p) => sectionIds.has(p.sectionId))
              .map((p) => ({
                id: p.id,
                sectionId: p.sectionId,
                tipo: p.type,
                etiqueta: p.label,
                ayuda: p.helpText,
                obligatoria: p.required,
                opciones: (p.options || []).filter((o) => o.trim()).map((o) => o.trim()),
              })),
          },
        },
      });
      setSuccess("Oferta creada exitosamente.");
      onCreated?.(res);
    } catch (e2) {
      console.error("[createFormJobController] error:", e2);
      setError(e2?.message || "No se pudo crear la oferta tipo formulario.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <SectionCard title="Campos base del sistema">
        <p className="mb-4 text-sm text-foreground/70">
          Estos campos son obligatorios, no se pueden eliminar ni renombrar.
          El encabezado del formulario se genera automaticamente con estos
          mismos valores.
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          <LockedField label="titulo" />
          <LockedField label="descripcion" />
          <LockedField label="vigencia" />
        </div>

        <div className="mt-5 grid gap-3">
          <Field
            required
            label="Titulo de la vacante"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Coordinador Comercial"
          />
          <TextArea
            required
            label="Descripcion de la vacante"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Describe objetivos y alcance de la posicion."
          />
          <Field
            required
            type="date"
            label="Vigencia"
            value={vigencia}
            onChange={(e) => setVigencia(e.target.value)}
          />
        </div>
      </SectionCard>

      <SectionCard title="Constructor tipo Form">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-foreground/70">
            Agrega secciones y construye preguntas personalizadas.
          </p>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1 rounded-lg border border-foreground/20 px-3 py-1.5 text-sm hover:bg-foreground/5"
          >
            <Plus size={14} /> Seccion
          </button>
        </div>

        <div className="space-y-4">
          {secciones.map((section) => (
            <div
              key={section.id}
              className="rounded-xl border border-foreground/15 bg-background/30 p-4"
            >
              <div className="mb-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                <Field
                  label="Nombre de seccion"
                  value={section.nombre}
                  onChange={(e) =>
                    updateSection(section.id, { nombre: e.target.value })
                  }
                />
                <Field
                  label="Descripcion de seccion"
                  value={section.descripcion}
                  onChange={(e) =>
                    updateSection(section.id, { descripcion: e.target.value })
                  }
                />
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  className="mt-6 inline-flex h-10 items-center justify-center rounded-lg border border-cancelado/40 px-3 text-cancelado hover:bg-cancelado/10"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="space-y-3">
                {preguntas
                  .filter((q) => q.sectionId === section.id)
                  .map((question, idx, arr) => (
                    <div
                      key={question.id}
                      className="rounded-lg border border-foreground/10 bg-backgroundLigth/40 p-3"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wide text-foreground/60">
                          <GripVertical size={14} />
                          Pregunta
                        </div>
                        <div className="flex items-center gap-1">
                          <IconBtn
                            title="Subir"
                            disabled={idx === 0}
                            onClick={() => moveQuestion(question.id, "up")}
                            icon={<ChevronUp size={14} />}
                          />
                          <IconBtn
                            title="Bajar"
                            disabled={idx === arr.length - 1}
                            onClick={() => moveQuestion(question.id, "down")}
                            icon={<ChevronDown size={14} />}
                          />
                          <IconBtn
                            title="Eliminar"
                            onClick={() => removeQuestion(question.id)}
                            icon={<Trash2 size={14} />}
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 md:grid-cols-3">
                        <Field
                          required
                          label="Etiqueta"
                          value={question.label}
                          onChange={(e) =>
                            updateQuestion(question.id, { label: e.target.value })
                          }
                          placeholder="Ej: anos de experiencia"
                        />
                        <div className="space-y-1">
                          <label className="text-sm font-medium text-foreground">
                            Tipo de pregunta
                          </label>
                          <select
                            className="input-dashboard w-full"
                            value={question.type}
                            onChange={(e) =>
                              updateQuestion(question.id, { type: e.target.value })
                            }
                          >
                            {QUESTION_TYPES.map((qt) => (
                              <option key={qt.value} value={qt.value}>
                                {qt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-sm font-medium text-foreground">
                            Opciones
                          </label>
                          <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-foreground/20 px-3 text-sm">
                            <input
                              type="checkbox"
                              checked={question.required}
                              onChange={(e) =>
                                updateQuestion(question.id, {
                                  required: e.target.checked,
                                })
                              }
                            />
                            Obligatoria
                          </label>
                        </div>
                      </div>

                      <div className="mt-3">
                        <Field
                          label="Texto de ayuda"
                          value={question.helpText}
                          onChange={(e) =>
                            updateQuestion(question.id, { helpText: e.target.value })
                          }
                          placeholder="Indicaciones opcionales para el candidato"
                        />
                      </div>

                      {OPTIONS_TYPES.has(question.type) && (
                        <div className="mt-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-foreground">
                              Opciones de respuesta
                            </p>
                            <button
                              type="button"
                              onClick={() => addOption(question.id)}
                              className="rounded-md border border-foreground/20 px-2 py-1 text-xs hover:bg-foreground/5"
                            >
                              + Opcion
                            </button>
                          </div>
                          {(question.options || []).length === 0 && (
                            <p className="text-xs text-advertencia">
                              Agrega minimo 2 opciones.
                            </p>
                          )}
                          {(question.options || []).map((opt, optIdx) => (
                            <div
                              key={`${question.id}_opt_${optIdx}`}
                              className="grid grid-cols-[1fr_auto] gap-2"
                            >
                              <input
                                className="input-dashboard w-full"
                                value={opt}
                                onChange={(e) =>
                                  setOption(question.id, optIdx, e.target.value)
                                }
                                placeholder={`Opcion ${optIdx + 1}`}
                              />
                              <button
                                type="button"
                                onClick={() => removeOption(question.id, optIdx)}
                                className="inline-flex h-10 items-center justify-center rounded-md border border-cancelado/40 px-2 text-cancelado hover:bg-cancelado/10"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
              </div>

              <button
                type="button"
                onClick={() => addQuestion(section.id)}
                className="mt-3 inline-flex items-center gap-1 rounded-lg border border-foreground/20 px-3 py-1.5 text-sm hover:bg-foreground/5"
              >
                <Plus size={14} /> Pregunta
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      {error && (
        <div className="rounded-lg border border-cancelado/40 bg-cancelado/10 px-4 py-3 text-sm text-cancelado">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-confirm/40 bg-confirm/10 px-4 py-3 text-sm text-confirm">
          {success}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-foreground px-6 py-2 text-background transition hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Publicar formulario"}
        </button>
      </div>
    </form>
  );
}

function LockedField({ label }) {
  return (
    <div className="rounded-lg border border-yellowTH/40 bg-yellowTH/10 px-3 py-2 text-sm">
      <div className="inline-flex items-center gap-1 font-medium">
        {label}
        <Asterisk size={12} className="text-cancelado" />
      </div>
      <p className="mt-1 text-xs text-foreground/70">Campo protegido del sistema</p>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, required = false, type = "text" }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="ml-1 text-cancelado">*</span>}
      </label>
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

function TextArea({ label, value, onChange, placeholder, required = false }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="ml-1 text-cancelado">*</span>}
      </label>
      <textarea
        rows={4}
        className="input-dashboard w-full"
        value={value || ""}
        placeholder={placeholder}
        onChange={onChange}
      />
    </div>
  );
}

function IconBtn({ icon, title, onClick, disabled }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-foreground/20 text-foreground/70 hover:bg-foreground/5 disabled:opacity-40"
    >
      {icon}
    </button>
  );
}
