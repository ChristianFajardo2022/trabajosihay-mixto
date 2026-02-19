"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import { Avatar } from "../ui/Avatar";
import { Briefcase } from "lucide-react";
import UserProfileDropdown from "../ui/UserProfileDropdown";

function cx(...cls) {
  return cls.filter(Boolean).join(" ");
}

export default function Logueo() {
  const pathname = usePathname();

  const { user, profile, loading, logout } = useAuthStore();
  const role = profile?.role ?? null;
  const isActive = (href) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");

  const linkCls = (href) =>
    cx(
      "cursor-pointer hover:underline flex justify-center items-center gap-2",
      isActive(href) ? "font-semibold underline underline-offset-4" : ""
    );

  // ---- Navegación por rol ----
  const publicLinks = [{ href: "/empleos", label: "Empleos" }];
  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.error(e);
    }
  };
  return (
    <div className="w-fit mr-6 flex gap-6 items-center">
      {/* Enlaces públicos */}
      {publicLinks.map((l) => (
        <Link key={l.href} href={l.href} className={linkCls(l.href)}>
          <Briefcase size={16} /> {l.label}
        </Link>
      ))}

      {/* Estado de carga */}
      {loading ? (
        <span className="text-sm opacity-70">Cargando…</span>
      ) : user ? (
        <>
          <UserProfileDropdown
            user={user}
            profile={profile}
            role={role}
            handleLogout={handleLogout}
          />
        </>
      ) : (
        <>
          {/* Auth con redirect a la ruta actual */}
          <Link
            href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}
            className={linkCls("/auth/login")}
          >
            Iniciar sesión
          </Link>
          <Link
            href={`/auth/registro?redirect=${encodeURIComponent(pathname)}`}
            className={linkCls("/auth/registro")}
          >
            Regístrate
          </Link>
        </>
      )}
    </div>
  );
}
