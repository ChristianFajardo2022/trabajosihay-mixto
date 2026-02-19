"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loading } from "@/components/loaders/Loading";
import { useAuthStore } from "@/store/useAuthStore";

function RedirectWatcher() {
  const { user, loading, opInProgress, lastAuthError } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // 🔴 NO redirigir si:
    // 1. Aún está cargando
    // 2. Hay una operación en progreso
    // 3. Hay un error de autenticación mostrándose
    // 4. No hay usuario

    if (loading || opInProgress || lastAuthError || !user) {
      return;
    }

    // ✅ Solo redirigir si TODO está listo y sin errores
    const redirectPath = searchParams.get("redirect");
    router.replace(redirectPath || "/dashboard/persona");
  }, [loading, opInProgress, user, lastAuthError, router, searchParams]);

  return null;
}

export default function AuthLayout({ children }) {
  const { user, loading, opInProgress, lastAuthError } = useAuthStore();

  // Mantener un estado de que la página se ha montado en el cliente
  const [mounted, setMounted] = useState(false);

  // Cambiar el estado a true después de que el componente se haya montado en el cliente
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  // 🔍 Lógica de renderización:
  // - Si está cargando → Loading
  // - Si hay operación en progreso → Loading
  // - Si no hay usuario → mostrar el formulario (children)
  // - Si hay usuario y no hay error → Loading (mientras se redirige)
  // - Si hay usuario pero con error → mostrar el formulario con el error

  const shouldShowLoading = loading || opInProgress || (user && !lastAuthError);

  return (
    <main className="size-full relative flex justify-center items-center flex-col">
      <Suspense fallback={null}>
        <RedirectWatcher />
      </Suspense>

      {shouldShowLoading ? <Loading /> : children}
    </main>
  );
}
