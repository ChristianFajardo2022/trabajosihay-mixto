"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuthStore } from "@/store/useAuthStore";
import { ButtonGoogle } from "../ui/ButtonGoogle";
import Link from "next/link";
import { Logo } from "../header/Logo";
import { Briefcase, Home } from "lucide-react";
import { NavMobile } from "../header/NavMobile";
import { PasswordReset } from "./PasswordReset";

export const styles = {
  input: `w-full border border-foreground/70 bg-backgroundLigth p-2 rounded focus:outline-none focus:ring-2 focus:ring-foreground/70 focus:border-transparent`,
};

const loginSchema = z.object({
  email: z
    .string()
    .email("Correo no válido.")
    .refine((email) => !email.includes(".test.com"), {
      message: "Correo con dominio no permitido.",
    }),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(20, "La contraseña no puede tener más de 20 caracteres."),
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

export const Login = ({
  headTitle = "#TrabajoSíHay",
  headText = "Accede a tu cuenta para aplicar a ofertas laborales.",
  links = true,
  navMobile = true,
}) => {
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  
  const {
    login,
    signInWithGoogle,
    loading,
    lastAuthError,
    handlePasswordReset,
    resetSent,
    clearAuthError, // ⭐ Usar esta función para limpiar errores
  } = useAuthStore();

  const {
    handleSubmit,
    register,
    formState: { errors },
    reset,
    watch,
  } = useForm({
    resolver: customZodResolver(loginSchema),
  });

  // Limpiar el error después de 5 segundos (opcional)
  useEffect(() => {
    if (lastAuthError) {
      const timer = setTimeout(() => {
        // El error se muestra pero NO limpiamos automáticamente
        // Solo lo limpiamos cuando el usuario intenta de nuevo
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [lastAuthError]);

  const handleLogin = async (data) => {
    try {
      clearAuthError(); // ⭐ Limpiar error anterior
      const { email, password } = data;
      const result = await login(email, password);

       
    } catch (err) {
      console.error("Error:", err);
    }
  };

  const handleGoogle = async () => {
    if (loading) return;
    try {
      clearAuthError(); // ⭐ Limpiar error anterior
      const result = await signInWithGoogle();

      if (!result.ok) {
        // El error ya está guardado en lastAuthError
        console.error("Error en Google login:", result.error);
        // No hacer nada más, el componente mostrará el error
      }
    } catch (err) {
      console.error("Error al iniciar sesión con Google", err);
    }
  };

  const handlePasswordResetClick = () => {
    clearAuthError(); // ⭐ Limpiar error anterior
    setShowPasswordReset(true);
  };

  const handleBackToLogin = () => {
    setShowPasswordReset(false);
    clearAuthError();
  };

  // Si está en modo reset de contraseña, mostrar el componente de reset
  if (showPasswordReset) {
    return (
      <div className="size-full flex flex-col justify-center items-center">
        {headTitle && (
          <div className="w-full flex flex-col items-center justify-center space-x-2 mb-10 max-w-sm gap-2">
            <h1 className="text-4xl font-extrabold text-foregroundLigth">
              {headTitle}
            </h1>
          </div>
        )}
        <PasswordReset onBack={handleBackToLogin} />
        {navMobile && <NavMobile />}
      </div>
    );
  }

  return (
    <div className="size-full flex flex-col justify-center items-center">
      {headTitle && (
        <div className="w-full flex flex-col items-center justify-center space-x-2 mb-10 max-w-sm gap-2">
          <h1 className="text-4xl font-extrabold text-foregroundLigth">
            {headTitle}
          </h1>
          <h2 className="text-sm opacity-60 text-center">{headText}</h2>
        </div>
      )}

      <div className="w-full lg:w-96 mx-auto text-center p-4">
        <form onSubmit={handleSubmit(handleLogin)} className="space-y-5">
          <input
            type="email"
            {...register("email")}
            placeholder="Correo"
            className={styles.input}
            disabled={loading}
          />
          {errors.email && (
            <p className="text-cancelado text-sm">{errors.email.message}</p>
          )}

          <input
            type="password"
            {...register("password")}
            placeholder="Contraseña"
            className={styles.input}
            disabled={loading}
          />
          {errors.password && (
            <p className="text-cancelado text-sm">{errors.password.message}</p>
          )}

          <div className="flex justify-between items-center mb-3 text-sm">
            <button
              type="button"
              onClick={handlePasswordResetClick}
              className="text-ancla hover:underline"
              disabled={loading}
            >
              ¿Olvidaste tu contraseña?
            </button>
            {links && (
              <a href="/auth/registro" className="text-ancla hover:underline">
                Registrarse
              </a>
            )}
          </div>

          {/* ⭐ MOSTRAR ERROR DEL STORE */}
          {lastAuthError && (
            <>
              <p className="text-cancelado text-sm">{lastAuthError}</p>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`btn-primary w-full ${
              loading || errors.email || errors.password
                ? "opacity-30 cursor-not-allowed"
                : "cursor-pointer opacity-100"
            }`}
          >
            {loading ? "Iniciando..." : "Ingresar"}
          </button>

          <div className="w-full justify-between flex items-center my-4 text-foregroundLigth/40 text-sm">
            <hr className="w-2/5" />
            <span className="text-2xl">o</span>
            <hr className="w-2/5" />
          </div>

          <ButtonGoogle ligth handleGoogle={handleGoogle} loading={loading} />
        </form>
      </div>
      {navMobile && <NavMobile />}
    </div>
  );
};
