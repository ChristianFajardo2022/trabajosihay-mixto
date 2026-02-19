"use client";

import { useAuthStore } from "@/store/useAuthStore";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { User2 } from "lucide-react";
import UserProfileDropdown from "@/components/ui/UserProfileDropdown";

export const LogueoProvisional = () => {
  const router = useRouter();
  const pathname = usePathname();

  const { user, profile, loading, logout } = useAuthStore();
  const role = profile?.role ?? null;

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <nav className="flex gap-2 items-center">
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
          {/* Links a login y registro */}
          <Link
            className="flex gap-1 items-center justify-center"
            href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}
          >
            <User2 size={16} /> Acceder
          </Link>
          <span className="text-xs opacity-55">|</span>

          <Link
            className="items-center justify-center hidden md:flex"
            href={`/auth/registro`}
          >
            Regístrate
          </Link>
        </>
      )}
    </nav>
  );
};
