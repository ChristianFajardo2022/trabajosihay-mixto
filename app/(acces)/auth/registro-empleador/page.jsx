"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { CardComun } from "@/components/ui/CardComun";
import { useAuthStore } from "@/store/useAuthStore";

const employerSchema = z
  .object({
    companyName: z.string().min(2, "Nombre de empresa obligatorio."),
    email: z.string().email("Email invalido."),
    password: z
      .string()
      .min(8, "Minimo 8 caracteres.")
      .max(64, "Maximo 64 caracteres."),
    confirmPassword: z.string().min(8, "Confirma tu contrasena."),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contrasenas no coinciden.",
  });

export default function RegistroEmpleadorPage() {
  const router = useRouter();
  const { signup, loading, clearAuthError } = useAuthStore();
  const [form, setForm] = useState({
    companyName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(() => {
    return (
      form.companyName.trim() &&
      form.email.trim() &&
      form.password &&
      form.confirmPassword &&
      !submitting &&
      !loading
    );
  }, [form, submitting, loading]);

  const onChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: null }));
    setServerError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    clearAuthError?.();

    const parsed = employerSchema.safeParse(form);
    if (!parsed.success) {
      const next = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (!next[key]) next[key] = issue.message;
      });
      setFieldErrors(next);
      return;
    }

    try {
      setSubmitting(true);
      const result = await signup(
        form.email.trim(),
        form.password,
        "empleador",
        {
          fullName: form.companyName.trim(),
          headline: "Empresa",
          companyName: form.companyName.trim(),
        }
      );

      if (!result?.ok) {
        setServerError(result?.error || "No se pudo crear la cuenta.");
        return;
      }

      router.replace("/dashboard/empresa");
    } catch (err) {
      setServerError(err?.message || "Error inesperado en el registro.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CardComun>
      <div className="w-full max-w-md p-4">
        <h1 className="mb-2 text-center text-3xl font-bold text-foregroundLigth">
          Registro empleador
        </h1>
        <p className="mb-6 text-center text-sm text-foreground/70">
          Crea una cuenta para publicar vacantes y gestionar candidatos.
        </p>

        <form onSubmit={onSubmit} className="space-y-4">
          <FormField
            label="Nombre de la empresa"
            value={form.companyName}
            onChange={(v) => onChange("companyName", v)}
            error={fieldErrors.companyName}
          />
          <FormField
            label="Email"
            type="email"
            value={form.email}
            onChange={(v) => onChange("email", v)}
            error={fieldErrors.email}
          />
          <FormField
            label="Contrasena"
            type="password"
            value={form.password}
            onChange={(v) => onChange("password", v)}
            error={fieldErrors.password}
          />
          <FormField
            label="Confirmar contrasena"
            type="password"
            value={form.confirmPassword}
            onChange={(v) => onChange("confirmPassword", v)}
            error={fieldErrors.confirmPassword}
          />

          {serverError && (
            <div className="rounded-lg border border-cancelado/40 bg-cancelado/10 px-3 py-2 text-sm text-cancelado">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="btn-primary w-full disabled:opacity-50"
          >
            {submitting ? "Creando cuenta..." : "Crear cuenta de empleador"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-foreground/70">
          Ya tienes cuenta?{" "}
          <Link className="text-ancla underline" href="/auth/login">
            Inicia sesion
          </Link>
        </p>
      </div>
    </CardComun>
  );
}

function FormField({ label, value, onChange, error, type = "text" }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`input-form ${error ? "input-form-error" : ""}`}
      />
      {error && <p className="text-sm text-cancelado">{error}</p>}
    </div>
  );
}

