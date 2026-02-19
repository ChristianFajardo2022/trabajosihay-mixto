"use client";

import { useState } from "react";
import { Registro } from "@/components/auth/Registro";
import { Login } from "@/components/auth/Login";
import { CardComun } from "../ui/CardComun";
import { ArrowLeft } from "lucide-react";

export const AccessApplication = () => {
  const [thanksOut, setThanksOut] = useState(true);
  const [authTab, setAuthTab] = useState(null);

  return (
    <>
      <div className="size-full py-12 relative">
        {authTab !== null && (
          <i
            onClick={() => setAuthTab(null)}
            className="cursor-pointer absolute left-2 top-14 left"
          >
            <ArrowLeft />
          </i>
        )}
        {authTab === null && (
          <div className="size-full flex flex-col justify-center">
            <div className="w-full flex flex-col items-center justify-center mb-14">
              <h1 className="text-4xl font-extrabold text-foregroundLigth mb-4 text-center">
                ¡Queremos <br /> conocerte!
              </h1>
              <h2 className="opacity-60 text-center max-w-sm">
                Crearemos tu cuenta durante el proceso de postulación, o si ya
                tienes cuenta inicia sesión para continuar.
              </h2>
            </div>
            <div className="flex flex-col gap-4 items-center w-full">
              <button
                onClick={() => setAuthTab("register")}
                className={`w-1/2 btn-primary`}
              >
                Continuar
              </button>
              <button
                onClick={() => setAuthTab("login")}
                className={`text-ancla underline w-1/2`}
              >
                Ingresar si ya tengo cuenta
              </button>
            </div>
          </div>
        )}

        {/* Renderiza tus componentes de Login y Registro */}
        {authTab === "register" && (
          <>
            <Registro
              headTitle={"¡Empecemos!"}
              headText=""
              links={false}
              navMobile={false}
              spaceBottom={true}
            />
          </>
        )}

        {authTab === "login" && (
          <div className="size-full flex flex-col justify-center items-center">
            <Login
              headTitle="Inicia sesión"
              headText="Accede a tu cuenta y continua la aplicación"
              links={false}
              navMobile={false}
            />
          </div>
        )}
      </div>
    </>
  );
};
