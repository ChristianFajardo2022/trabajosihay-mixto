"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

const emailSchema = z.object({
  email: z
    .string()
    .email("Correo no válido.")
    .refine((email) => !email.includes(".test.com"), {
      message: "Correo con dominio no permitido.",
    }),
});

const customZodResolver = (schema) => async (values, _ctx, options) => {
  const parsed = await schema.safeParseAsync(values);
  if (parsed.success) {
    return { values: parsed.data, errors: {} };
  }
  const names = Array.isArray(options?.names) ? options.names : null;
  const byPath = new Map();
  for (const issue of parsed.error.issues) {
    const pstr = issue.path.join(".");
    if (names && !names.includes(pstr)) continue;
    if (!byPath.has(pstr)) byPath.set(pstr, issue.message || "Campo inválido");
  }
  const errors = {};
  for (const [path, message] of byPath.entries()) {
    errors[path] = { message };
  }
  return { values: {}, errors };
};

export const PasswordReset = ({ onBack, registro = false }) => {
  const {
    handlePasswordReset,
    resetSent,
    loading,
    lastAuthError,
    clearAuthError,
  } = useAuthStore();
  const [emailSent, setEmailSent] = useState(false);

  const {
    handleSubmit,
    register,
    formState: { errors },
    watch,
  } = useForm({
    resolver: customZodResolver(emailSchema),
  });

  const handleResetSubmit = async (data) => {
    try {
      clearAuthError();
      await handlePasswordReset(data.email);
      setEmailSent(true);
    } catch (err) {
      console.error("Error al enviar email de restablecimiento:", err);
    }
  };

  if (emailSent || resetSent) {
    return (
      <div className="w-full lg:w-96 mx-auto text-center p-4">
        <div className="space-y-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foregroundLigth mb-2">
              Correo enviado
            </h2>
            <p className="text-sm opacity-60">
              Revisa tu bandeja de entrada y sigue las instrucciones para
              restablecer tu contraseña.
            </p>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <p className="text-green-700 dark:text-green-300 text-sm">
              ✓ El correo de restablecimiento ha sido enviado exitosamente.
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-full flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al inicio de sesión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full lg:w-96 mx-auto text-center p-4">
      <div className="space-y-5">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foregroundLigth mb-2">
            Restablecer contraseña
          </h2>
          <p className="text-lg opacity-60">
            Ingresa tu correo electrónico y te enviaremos un enlace para
            restablecer tu contraseña.
          </p>
        </div>

        <form onSubmit={handleSubmit(handleResetSubmit)} className="space-y-5">
          <div>
            <input
              type="email"
              {...register("email")}
              placeholder="Correo electrónico"
              className="w-full border border-foreground/70 bg-backgroundLigth p-2 rounded focus:outline-none focus:ring-2 focus:ring-foreground/70 focus:border-transparent"
              disabled={loading}
              autoFocus
            />
            {errors.email && (
              <p className="text-cancelado text-sm mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          {lastAuthError && (
            <p className="text-cancelado text-sm">{lastAuthError}</p>
          )}

          <button
            type="submit"
            disabled={loading || errors.email}
            className={`btn-primary w-full ${
              loading || errors.email
                ? "opacity-30 cursor-not-allowed"
                : "cursor-pointer opacity-100"
            }`}
          >
            {loading ? "Enviando..." : "Enviar correo de restablecimiento"}
          </button>

          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-full flex items-center justify-center gap-2"
            disabled={loading}
          >
            <ArrowLeft className="w-4 h-4" />
            Volver {registro ? "para registrarme" : "al inicio de sesión"}
          </button>
        </form>
      </div>
    </div>
  );
};
