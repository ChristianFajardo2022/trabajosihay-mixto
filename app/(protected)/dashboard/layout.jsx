"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { Loading } from "@/components/loaders/Loading";
import { NavLateral } from "@/components/header/NavLateral";
import { NavHead } from "@/components/header/NavHead";
import RoleSelector from "@/components/RoleSelector/roleSelector";
import { NavHeadDashboard } from "@/components/header/NavHeadDashboard";

export default function DashboardLayout({ children }) {
  const { user, loading, profile, opInProgress } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  // 1) Guardia de autenticación
  useEffect(() => {
    if (loading || opInProgress) return;
    if (!user) router.replace("/auth/login");
  }, [user, loading, opInProgress, router]);

  // Estado de carga
  const isBusy = loading || opInProgress;
  const hasUser = !!user;
  const hasProf = !!profile;
  const hasRole = !!profile?.role;

  // Rutas raíz por rol
  const roleRoot =
    profile?.role === "empleador"
      ? "/dashboard/empresa"
      : profile?.role === "candidato"
      ? "/dashboard/persona"
      : profile?.role === "super-admin"
      ? "/dashboard/super-admin"
      : null;

  // Detecciones de ubicación
  const atDashboardRoot =
    pathname === "/dashboard" || pathname === "/dashboard/";
  const inEmpresa = pathname.startsWith("/dashboard/empresa");
  const inPersona = pathname.startsWith("/dashboard/persona");
  const inSuperAdmin = pathname.startsWith("/dashboard/super-admin");

  // 2) Calcular si se debe redirigir y a dónde:
  let redirectTo = null;

  if (hasUser && hasProf && hasRole && roleRoot) {
    if (atDashboardRoot) {
      // Desde /dashboard llévalo a su home por rol
      redirectTo = roleRoot;
    } else if (profile.role === "empleador" && inPersona) {
      // Empleador intentando ver el subárbol de persona → a empresa
      redirectTo = "/dashboard/empresa";
    } else if (profile.role === "candidato" && inEmpresa) {
      // Candidato intentando ver el subárbol de empresa → a persona
      redirectTo = "/dashboard/persona";
    } else if (profile.role === "super-admin" && (inEmpresa || inPersona)) {
      // Super-admin intentando ver otros subárboles → a super-admin
      redirectTo = "/dashboard/super-admin";
    } else if (
      (profile.role === "empleador" || profile.role === "candidato") &&
      inSuperAdmin
    ) {
      // Roles normales intentando acceder a super-admin → a su área correspondiente
      redirectTo = roleRoot;
    }
    // Importante: si ya estás dentro de tu propio subárbol (/empresa/* o /persona/*), NO redirigimos.
  }

  // 3) Ejecutar redirección cuando aplique
  useEffect(() => {
    if (redirectTo && pathname !== redirectTo) {
      router.replace(redirectTo);
    }
  }, [redirectTo, pathname, router]);

  // Mientras resolvemos auth/rol o redirigimos, evita parpadeos
  if (isBusy || !hasUser || !hasProf) {
    return (
      <div className="size-full flex justify-center items-center text-foregroundLigth">
        <Loading />
      </div>
    );
  }
  if (redirectTo) {
    return (
      <div className="size-full flex justify-center items-center text-foregroundLigth">
        <Loading />
      </div>
    );
  }

  // 5) Rol correcto + ruta válida → render normal (permite /empresa/empleos/nuevo, etc.)
  return (
    <div className="flex">
      <NavLateral />
      <main className="h-screen flex-1 relative overflow-hidden flex flex-col">
        <div className="w-full h-fit py-2 px-6">
          <NavHeadDashboard />
        </div>
        <div className="flex-1 overflow-auto w-full pt-6 px-6 md:px-0">
          {children}
        </div>
      </main>
    </div>
  );
}
