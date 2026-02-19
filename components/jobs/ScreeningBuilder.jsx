"use client";

import { useId } from "react";

const TYPES = [
  { value: "TEXT", label: "Respuesta de texto" },
  { value: "SINGLE", label: "Selección única" },
  { value: "MULTI", label: "Selección múltiple" },
];

export default function ScreeningBuilder({ value, onChange }) {
  const genId = () => Math.random().toString(36).slice(2, 10);
  const cid = useId();

  const addQuestion = () => {
    const next = [
      ...(value ?? []),
      {
        id: genId(),
        type: "TEXT",
        question: "",
        required: true,
        options: [],
        knockout: false,
        expectedAnswer: null,
      },
    ];
    onChange(next);
  };

  const update = (i, patch) => {
    const next = [...(value ?? [])];
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };

  const remove = (i) => {
    const next = [...(value ?? [])];
    next.splice(i, 1);
    onChange(next);
  };

  const addOption = (i) => {
    const q = value[i];
    update(i, { options: [...(q.options ?? []), ""] });
  };

  const setOption = (i, k, v) => {
    const q = value[i];
    const opts = [...(q.options ?? [])];
    opts[k] = v;
    update(i, { options: opts });
  };

  const removeOption = (i, k) => {
    const q = value[i];
    const opts = [...(q.options ?? [])];
    opts.splice(k, 1);
    update(i, { options: opts });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Preguntas de filtro</h3>
        <button
          type="button"
          onClick={addQuestion}
          className="text-sm px-3 py-1 rounded bg-black text-white"
        >
          + Agregar pregunta
        </button>
      </div>

      {(value ?? []).length === 0 && (
        <p className="text-sm text-gray-500">
          Aún no has agregado preguntas. Puedes usar knock-out para descartar
          candidatos automáticamente.
        </p>
      )}

      {(value ?? []).map((q, i) => (
        <div key={`${cid}-${q.id}`} className="border rounded p-3 space-y-2">
          <div className="grid md:grid-cols-3 gap-2">
            <input
              className="border rounded p-2 md:col-span-2"
              placeholder="Escribe la pregunta…"
              value={q.question}
              onChange={(e) => update(i, { question: e.target.value })}
              required
            />
            <select
              className="border rounded p-2"
              value={q.type}
              onChange={(e) =>
                update(i, {
                  type: e.target.value,
                  options:
                    e.target.value === "TEXT" ? [] : q.options ?? [""],
                })
              }
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {q.type !== "TEXT" && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600">Opciones</span>
                <button
                  type="button"
                  onClick={() => addOption(i)}
                  className="text-xs px-2 py-1 rounded border"
                >
                  + Opción
                </button>
              </div>
              <div className="space-y-2">
                {(q.options ?? []).map((opt, k) => (
                  <div key={k} className="flex gap-2">
                    <input
                      className="border rounded p-2 flex-1"
                      value={opt}
                      placeholder={`Opción ${k + 1}`}
                      onChange={(e) => setOption(i, k, e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => removeOption(i, k)}
                      className="text-xs px-2 py-1 rounded border"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {q.type === "TEXT" && (
            <input
              className="border rounded p-2 w-full"
              placeholder="(Opcional) Respuesta esperada para scoring/knockout"
              value={q.expectedAnswer ?? ""}
              onChange={(e) => update(i, { expectedAnswer: e.target.value })}
            />
          )}

          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={!!q.required}
                onChange={(e) => update(i, { required: e.target.checked })}
              />
              Requerida
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={!!q.knockout}
                onChange={(e) => update(i, { knockout: e.target.checked })}
              />
              Knock-out
            </label>
            <button
              type="button"
              onClick={() => remove(i)}
              className="ml-auto text-red-600"
            >
              Eliminar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
