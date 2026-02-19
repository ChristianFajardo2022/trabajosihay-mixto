// app/auth/Registro.jsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { styles } from "./Login";
import { StepUploadCv } from "../single-job/Steps/StepUploadCv";
import { ButtonGoogle } from "../ui/ButtonGoogle";
import { url } from "zod";
import { NavMobile } from "../header/NavMobile";
import { PasswordReset } from "./PasswordReset";

const STEP = { INFO: 1, CONTACT: 2, FINAL: 3 };

export const Registro = ({
  headTitle = true,
  headText = "Registra tus datos, adjunta tu CV y aplica a ofertas laborales.",
  links = true,
  navMobile = true,
  spaceBottom = false,
  onPasswordResetClick,
}) => {
  const { signup, signupWithGoogle, loading, lastAuthError } = useAuthStore();

  const [step, setStep] = useState(STEP.INFO);
  const [cvFile, setCvFile] = useState(null);
  const [serverError, setServerError] = useState("");
  const [texthead, setTexthead] = useState(headText);
  // Modo de registro: "google" | "password"
  const [mode, setMode] = useState("google");
  const [showPasswordReset, setShowPasswordReset] = useState(false);

  // Mostrar/Ocultar contraseñas
  const [showPass, setShowPass] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

  const {
    register,
    handleSubmit,
    trigger,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
    getValues,
  } = useForm({
    mode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      headline: "",
      email: "",
      phone: "",
      linkedinUrl: "",
      cvFile: "", // virtual (lo controla StepUploadCv + hidden)
      pass: "",
      pass2: "",
    },
  });

  const validateStep = async (fields) => trigger(fields, { shouldFocus: true });

  const nextFromInfo = async () => {
    setServerError("");
    const ok = await validateStep(["firstName", "lastName", "headline"]);
    if (ok) setStep(STEP.CONTACT);
  };

  const nextFromContact = async () => {
    setServerError("");
    const ok = await validateStep(["email", "phone"]);
    if (ok) setStep(STEP.FINAL);
  };

  const prev = () => {
    setServerError("");
    setStep((s) => Math.max(STEP.INFO, s - 1));
  };

  const buildProfileDraft = () => {
    const v = getValues();
    const fullName = `${v.firstName?.trim() || ""} ${
      v.lastName?.trim() || ""
    }`.trim();
    return {
      firstName: v.firstName?.trim(),
      lastName: v.lastName?.trim(),
      fullName,
      headline: v.headline?.trim(),
      email: v.email?.trim(),
      phone: v.phone?.trim(),
      linkedinUrl: v.linkedinUrl?.trim(),
    };
  };

  const onGoogle = async () => {
    setServerError("");
    const okStep = await validateStep(["linkedinUrl", "cvFile"]);
    if (!okStep) return;

    const profileDraft = buildProfileDraft();
    const res = await signupWithGoogle("candidato", profileDraft, { cvFile });

    if (!res.ok) {
      setServerError(res.error || "Error al registrarse con Google.");
      return;
    }
    // success → redirige si quieres
  };

  const onSubmitEmail = async (data) => {
    setServerError("");
    const okStep = await validateStep([
      "linkedinUrl",
      "cvFile",
      "pass",
      "pass2",
    ]);
    if (!okStep) return;

    const profileDraft = buildProfileDraft();
    const res = await signup(data.email, data.pass, "candidato", profileDraft, {
      cvFile,
    });

    if (!res.ok) {
      setServerError(res.error || "Error al registrarse.");
      return;
    }
  };

  // Reglas
  const emailRules = {
    required: "El correo es obligatorio.",
    pattern: {
      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      message: "Correo inválido.",
    },
  };
  const phoneRules = {
    required: "El teléfono es obligatorio.",
    validate: (v) =>
      (v && v.replace(/\D/g, "").length >= 7) ||
      "Teléfono inválido (mín. 7 dígitos).",
  };
  const linkedinRules = {
    required: "El perfil de LinkedIn es obligatorio.",
    validate: (v) => {
      const raw = String(v || "").trim();
      if (!raw) return "El perfil de LinkedIn es obligatorio.";

      // Permitir que el usuario no escriba el protocolo
      const candidate = /^[a-zA-Z]+:\/\//.test(raw) ? raw : `https://${raw}`;

      try {
        const u = new URL(candidate);
        const isHttp = u.protocol === "http:" || u.protocol === "https:";
        if (!isHttp) return "Debe empezar por http:// o https://";

        const hostOk = u.hostname.toLowerCase().endsWith("linkedin.com");
        if (!hostOk) return "Debe ser una URL de linkedin.com";

        // Opcional: validar que sea una ruta típica de LinkedIn
        const pathOk = /^\/(in|company|school|pub)\//i.test(u.pathname);
        if (!pathOk) {
          return "Usa un enlace de perfil o empresa (p. ej. linkedin.com/in/tu-usuario).";
        }

        return true;
      } catch {
        return "URL inválida.";
      }
    },
  };

  const passRules = {
    required: "La contraseña es obligatoria.",
    minLength: { value: 6, message: "Mínimo 6 caracteres." },
  };
  const pass2Rules = {
    required: "Confirma tu contraseña.",
    validate: (v) => v === getValues("pass") || "Las contraseñas no coinciden.",
  };

  useEffect(() => {
    if (step === STEP.INFO) setTexthead(headText);
    else if (step === STEP.CONTACT)
      setTexthead("¿Cómo podemos contactarte si te seleccionan?");
    else
      setTexthead(
        "Casi listo, solo falta tu perfil de LinkedIn y tu CV en PDF."
      );
  }, [step, headText]);

  // Sincronizar estado del CV con la validación
  useEffect(() => {
    setValue("cvFile", cvFile ? "ok" : "", { shouldValidate: true });
  }, [cvFile, setValue]);

  // Título del CTA principal según modo
  const primaryCta = useMemo(
    () => (mode === "google" ? "Acceder con" : "Registrarme"),
    [mode]
  );

  const steps = React.useMemo(
    () => Object.values(STEP).sort((a, b) => a - b),
    []
  );

  const variants = {
    hidden: { opacity: 0, y: 10 },
    enter: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  };
  return (
    <div className="h-full lg:w-96 mx-auto w-full flex flex-col justify-start items-center gap-4 p-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        {steps.map((n, i) => (
          <span
            key={i}
            aria-label={`Paso ${i + 1}`}
            className={`inline-block size-2 rounded-full transition-colors
                  ${n <= step ? "bg-yellowTH" : "bg-neutral-300"}`}
          />
        ))}
      </div>
      <div className="flex flex-col items-center justify-center gap-6 w-full">
        {headTitle && (
          <>
            {step === STEP.INFO && (
              <div className="flex flex-col items-center justify-center w-full gap-2 ">
                <h1 className="text-4xl font-extrabold text-foregroundLigth">
                  {headTitle === true ? "#TrabajoSíHay" : headTitle}
                </h1>
              </div>
            )}
          </>
        )}

        <div className="w-full text-left">
          <AnimatePresence mode="wait">
            {/* PASO 1: Nombres + titular */}
            {step === STEP.INFO && (
              <motion.div
                key="step-info"
                initial="hidden"
                animate="enter"
                exit="exit"
                variants={variants}
                transition={{ type: "tween", duration: 0.2 }}
                className="space-y-4"
              >
                <h2 className="text-lg  text-center">{texthead}</h2>
                <input
                  placeholder="Nombres"
                  className={styles.input}
                  disabled={loading}
                  {...register("firstName", {
                    required: "Tus nombres son obligatorios.",
                    minLength: { value: 2, message: "Mínimo 2 caracteres." },
                  })}
                />
                {errors.firstName && (
                  <p className="text-cancelado text-sm">
                    {errors.firstName.message}
                  </p>
                )}

                <input
                  placeholder="Apellidos"
                  className={styles.input}
                  disabled={loading}
                  {...register("lastName", {
                    required: "Tus apellidos son obligatorios.",
                    minLength: { value: 2, message: "Mínimo 2 caracteres." },
                  })}
                />
                {errors.lastName && (
                  <p className="text-cancelado text-sm">
                    {errors.lastName.message}
                  </p>
                )}

                <button
                  type="button"
                  onClick={nextFromInfo}
                  className="btn-primary w-full"
                  disabled={loading}
                >
                  Siguiente
                </button>
              </motion.div>
            )}

            {/* PASO 2: Contacto */}
            {step === STEP.CONTACT && (
              <motion.div
                key="step-contact"
                initial="hidden"
                animate="enter"
                exit="exit"
                variants={variants}
                transition={{ type: "tween", duration: 0.2 }}
                className="space-y-4"
              >
                <h2 className="text-lg  text-center">{texthead}</h2>
                <input
                  placeholder="Cargo actual (ej. Desarrollador Frontend)"
                  className={styles.input}
                  disabled={loading}
                  {...register("headline", {
                    required: "El cargo actual es obligatorio.",
                    minLength: { value: 4, message: "Mínimo 4 caracteres." },
                  })}
                />
                {errors.headline && (
                  <p className="text-cancelado text-sm">
                    {errors.headline.message}
                  </p>
                )}

                <input
                  placeholder="Teléfono (ej. +57 300 123 4567)"
                  className={styles.input}
                  disabled={loading}
                  {...register("phone", phoneRules)}
                />
                {errors.phone && (
                  <p className="text-cancelado text-sm">
                    {errors.phone.message}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={prev}
                    className="btn-secondary w-1/2"
                    disabled={loading}
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    onClick={nextFromContact}
                    className="btn-primary w-1/2"
                    disabled={loading}
                  >
                    Siguiente
                  </button>
                </div>
              </motion.div>
            )}

            {/* PASO 3: LinkedIn + CV + modo de registro + contraseñas */}
            {step === STEP.FINAL && (
              <motion.form
                key="step-final"
                initial="hidden"
                animate="enter"
                exit="exit"
                variants={variants}
                transition={{ type: "tween", duration: 0.2 }}
                onSubmit={handleSubmit(onSubmitEmail)}
                className="space-y-4"
              >
                <h2 className="text-lg text-center">{texthead}</h2>
                <input
                  placeholder="Perfil de LinkedIn (obligatorio)"
                  className={styles.input}
                  disabled={loading}
                  {...register("linkedinUrl", linkedinRules)}
                />
                {errors.linkedinUrl && (
                  <p className="text-cancelado text-sm">
                    {errors.linkedinUrl.message}
                  </p>
                )}
                <StepUploadCv
                  register={register}
                  setValue={setValue}
                  setError={setError}
                  clearErrors={clearErrors}
                  errors={errors}
                  setServerError={setServerError}
                  setCvStatusMsg={() => {}}
                  cvStatusMsg={""}
                  setCvFile={setCvFile}
                  cvFile={cvFile}
                />
                {errors.cvFile && (
                  <p className="text-cancelado text-sm">
                    {errors.cvFile.message}
                  </p>
                )}

                {/* Campo virtual para reflejar el PDF (obligatorio) */}
                <input
                  type="hidden"
                  {...register("cvFile", {
                    required: "Debes subir tu PDF.",
                    validate: () => (cvFile ? true : "Debes subir tu PDF."),
                  })}
                  value={cvFile ? "ok" : ""}
                />

                {/* ====== Selector de Modo ====== */}
                <div className="flex items-center justify-center gap-2">
                  {mode === "google" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setServerError("");
                        setMode("password");
                      }}
                      className="text-ancla underline"
                      disabled={loading}
                    >
                      Registrarse con contraseña
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setServerError("");
                        setMode("google");
                      }}
                      className="text-ancla underline"
                      disabled={loading}
                    >
                      Registrarse con Google
                    </button>
                  )}
                </div>

                {/* ====== Contenido según modo ====== */}
                {mode === "google" ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={prev}
                      className="btn-secondary w-1/2"
                      disabled={loading}
                    >
                      Atrás
                    </button>
                    <ButtonGoogle
                      title={primaryCta}
                      handleGoogle={onGoogle}
                      loading={loading}
                      size={"w-1/2"}
                    />
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <input
                        type="email"
                        placeholder="Correo electrónico"
                        className={styles.input}
                        disabled={loading}
                        {...register("email", emailRules)}
                      />
                      {errors.email && (
                        <p className="text-cancelado text-sm">
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPass ? "text" : "password"}
                        placeholder="Contraseña"
                        className={styles.input + " pr-20"}
                        disabled={loading}
                        {...register("pass", passRules)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-xs underline"
                        tabIndex={-1}
                      >
                        {showPass ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                    </div>
                    {errors.pass && (
                      <p className="text-cancelado text-sm">
                        {errors.pass.message}
                      </p>
                    )}

                    <div className="relative">
                      <input
                        type={showPass2 ? "text" : "password"}
                        placeholder="Confirmar contraseña"
                        className={styles.input + " pr-20"}
                        disabled={loading}
                        {...register("pass2", pass2Rules)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass2((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-xs underline"
                        tabIndex={-1}
                      >
                        {showPass2 ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                    </div>
                    {errors.pass2 && (
                      <p className="text-cancelado text-sm">
                        {errors.pass2.message}
                      </p>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={prev}
                        className="btn-secondary w-1/2"
                        disabled={loading}
                      >
                        Atrás
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-1/2"
                      >
                        {loading ? "Creando cuenta..." : primaryCta}
                      </button>
                    </div>
                  </>
                )}

                {/* Error de servidor/auth */}
              </motion.form>
            )}
          </AnimatePresence>
        </div>
        {spaceBottom && <div className="h-6" />}
      </div>
      <div className="flex flex-col gap-2 items-center ">
        {(lastAuthError || serverError) && (
          <p className="text-cancelado text-sm mt-1">
            {lastAuthError || serverError}
          </p>
        )}

        {links && (
          <div className="text-sm text-center space-y-2 pb-12">
            <p>
              ¿Ya tienes cuenta?{" "}
              <Link href="/auth/login" className="text-ancla hover:underline">
                Inicia sesión
              </Link>
            </p>
            <p>
              <button
                type="button"
                onClick={onPasswordResetClick}
                className="text-ancla hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </p>
          </div>
        )}
      </div>
      {navMobile && <NavMobile />}
    </div>
  );
};

// Componente para mostrar el PasswordReset en el registro
export const RegistroWithPasswordReset = (props) => {
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const { clearAuthError } = useAuthStore();

  const handlePasswordResetClick = () => {
    clearAuthError();
    setShowPasswordReset(true);
  };

  const handleBackToRegister = () => {
    setShowPasswordReset(false);
    clearAuthError();
  };

  if (showPasswordReset) {
    return (
      <div className="size-full flex flex-col justify-center items-center">
        <div className="w-full flex flex-col items-center justify-center space-x-2 mb-10 max-w-sm gap-2">
          <h1 className="text-4xl font-extrabold text-foregroundLigth">
            #TrabajoSíHay
          </h1>
        </div>
        <PasswordReset registro onBack={handleBackToRegister} />
        {props.navMobile && <NavMobile />}
      </div>
    );
  }

  return (
    <Registro {...props} onPasswordResetClick={handlePasswordResetClick} />
  );
};

export default RegistroWithPasswordReset;
