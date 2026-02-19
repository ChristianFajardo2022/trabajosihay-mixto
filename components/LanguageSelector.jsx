"use client";
// components/ui/LanguagesSelector.jsx

import { useFieldArray } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { PlusCircle, Trash2 } from "lucide-react";

const LANGUAGE_GROUPS = [
  {
    label: "Europeos",
    options: [
      "Inglés",
      "Español",
      "Francés",
      "Alemán",
      "Italiano",
      "Portugués",
      "Holandés",
      "Sueco",
      "Noruego",
      "Danés",
      "Finés",
      "Ruso",
      "Polaco",
      "Checo",
      "Griego",
      "Turco",
      "Ucraniano",
      "Catalán",
      "Euskera",
      "Gallego",
    ],
  },
  {
    label: "Asia",
    options: [
      "Chino (Mandarín)",
      "Chino (Cantonés)",
      "Japonés",
      "Coreano",
      "Hindi",
      "Bengalí",
      "Árabe",
      "Hebreo",
      "Thai",
      "Vietnamita",
      "Malayo",
      "Indonesio",
      "Tagalo (Filipino)",
      "Urdu",
    ],
  },

  {
    label: "Américas",
    options: [
      "Quechua",
      "Guaraní",
      "Mapudungun",
      "Náhuatl",
      "Aimara",
      "Creole Haitiano",
    ],
  },
  { label: "Otros", options: ["Lengua de señas", "Esperanto", "Otro"] },
];

const CEFR_LEVELS = [
  { value: "A1", label: "A1" },
  { value: "A2", label: "A2" },
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "C1", label: "C1" },
  { value: "C2", label: "C2" },
];

export default function LanguagesSelector({
  control,
  register,
  errors,
  name = "languages",
  title = "Idiomas",
}) {
  const { fields, append, remove } = useFieldArray({ control, name });

  const inputCls = (hasErr) => `input-form ${hasErr ? "input-form-error" : ""}`;
  const rowError = (i, field) => Boolean(errors?.[name]?.[i]?.[field]);

  return (
    <div className="space-y-4">
      {fields.length === 0 && (
        <p className="text-sm text-foregroundLigth/60">
          Agrega idiomas y su nivel si lo deseas.
        </p>
      )}

      <div className="space-y-4">
        <AnimatePresence mode="wait">
          {fields.map((f, i) => (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              key={f.id}
              className="w-full px-8 py-10 rounded-lg relative flex justify-between items-center border border-foregroundLigth/20"
            >
              <div className="w-full grid grid-cols-1 md:grid-cols-5 gap-4 m-0">
                <div className="md:col-span-3">
                  <select
                    {...register(`${name}.${i}.language`)}
                    className={inputCls(rowError(i, "language"))}
                    defaultValue={f.language || ""}
                  >
                    <option value="" disabled>
                      Selecciona un idioma…
                    </option>
                    {LANGUAGE_GROUPS.map((g) => (
                      <optgroup key={g.label} label={g.label}>
                        {g.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {errors?.[name]?.[i]?.language && (
                    <p className="error-form">
                      {errors?.[name]?.[i]?.language?.message ||
                        "Selecciona un idioma."}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <select
                    {...register(`${name}.${i}.level`)}
                    className={inputCls(rowError(i, "level"))}
                    defaultValue={f.level || ""}
                  >
                    <option value="" disabled>
                      Selecciona un nivel…
                    </option>
                    {CEFR_LEVELS.map((lv) => (
                      <option key={lv.value} value={lv.value}>
                        {lv.label}
                      </option>
                    ))}
                  </select>
                  {errors?.[name]?.[i]?.level && (
                    <p className="error-form">
                      {errors?.[name]?.[i]?.level?.message ||
                        "Selecciona un nivel."}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="absolute cursor-pointer top-2 right-2 text-cancelado hover:text-cancelado/80"
                  title="Quitar idioma"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={() => append({ language: "", level: "" })}
        className="btn-secondary flex items-center gap-2"
      >
        <PlusCircle className="w-4 h-4" />
        Agregar
      </button>
    </div>
  );
}
