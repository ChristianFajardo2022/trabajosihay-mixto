"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useRef, useState, Fragment } from "react";
import Link from "next/link";
import { LogOut, PanelLeftOpen, X } from "lucide-react";
import { listenThreads } from "@/lib/firestore/employerChat";
import { candidateLinks, employerLinks } from "@/lib/utils/Links/Links";
import { useToggleStore } from "@/store/ToggleStore";
import { Logo } from "@/components/header/Logo";
import { BtnHideBar } from "@/components/BtnHideBar";
import { useAuthStore } from "@/store/useAuthStore";

/** Lateral Desktop + Overlay Mobile */
export const NavLateral = () => {
  const { isActive, toggle, mobileOpen, closeMobile } = useToggleStore();
  const { user, profile, logout } = useAuthStore();

  const [threads, setThreads] = useState([]);
  const [hovered, setHovered] = useState(false);

  // Forzar estado inicial colapsado (tu lógica)
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    if (!isActive) toggle(); // si venía expandido, colapsa
  }, [isActive, toggle]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = listenThreads({ uid: user.uid, onChange: setThreads });
    return () => unsub?.();
  }, [user?.uid]);

  const items = useMemo(() => threads.slice(0, 50), [threads]);

  const widthCollapsed = "5rem";
  const widthExpanded = "16rem";
  const isVisuallyExpanded = hovered || !isActive;
  const targetWidth = isVisuallyExpanded ? widthExpanded : widthCollapsed;

  const handleLogoClick = () => {
    if (isActive) toggle(); // dejarlo expandido permanente
  };
  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.error(e);
    }
  };

  /** NAV de links: usa `compact` para decidir si oculta texto */
  const RoleAnchors = ({ onNavigate, compact }) => {
    const links =
      profile?.role === "empleador" || profile?.role === "empelador"
        ? employerLinks
        : candidateLinks;

    return (
      <nav className="flex flex-col gap-1 mt-2">
        {links.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 px-3 py-2 rounded hover:bg-white/10 transition text-sm"
            title={label}
            aria-label={label}
            onClick={onNavigate}
          >
            <figure className="w-8 h-8 flex items-center justify-center shrink-0">
              <Icon />
            </figure>

            {/* Si compact = true (colapsado), oculta; si false, siempre muestra */}
            {compact ? (
              <p className="group-hover:block hidden whitespace-nowrap">
                {label}
              </p>
            ) : (
              <p className="whitespace-nowrap">{label}</p>
            )}
          </Link>
        ))}
      </nav>
    );
  };

  /* ===================== DESKTOP ===================== */
  const DesktopAside = (
    <motion.div
      initial={{ width: widthCollapsed }}
      animate={{ width: targetWidth }}
      transition={{ type: "tween", duration: 0.2 }}
      className="relative bg-backgroundLigth h-screen overflow-hidden group hidden md:block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="size-full flex flex-col py-2 px-3 justify-between">
        {/* Header */}
        <div className="h-10 flex items-center justify-between px-3">
          <Link className="w-8 p-0.5 h-full" href={"https://trabajosihay.la"}>
            <Logo />
          </Link>

          {isActive && (
            <button
              onClick={handleLogoClick}
              className="cursor-pointer left-0 w-auto h-full p-1.5 group-hover:block hidden"
              aria-label="Expandir"
              title="Expandir"
            >
              <figure className="w-auto h-full inline-block">
                <PanelLeftOpen />
              </figure>
            </button>
          )}
          {!isActive && <BtnHideBar isActive={isActive} />}
        </div>

        {/* Historial (solo empleador) */}
        {(profile?.role === "empleador" || profile?.role === "empelador") && (
          <div className="mt-4 overflow-y-auto">
            {isVisuallyExpanded && (
              <div className="px-3 text-xs uppercase tracking-wide opacity-60 mb-2">
                Historial
              </div>
            )}

            <ul className="space-y-1 pr-1">
              {items.length === 0 ? (
                <li className="px-3 py-2 text-xs opacity-60">
                  Sin chats todavía
                </li>
              ) : (
                items.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={
                        t.jobId
                          ? `/dashboard/empresa/empleos/${t.jobId}?chat=${t.id}`
                          : `?chat=${t.id}`
                      }
                      className="block px-3 py-2 rounded hover:bg-white/10 transition text-sm truncate"
                      title={t.title}
                    >
                      {isVisuallyExpanded ? t.title : ""}
                      {isVisuallyExpanded && t.lastMessage ? (
                        <div className="text-[10px] opacity-60 truncate">
                          {t.lastMessage}
                        </div>
                      ) : null}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        {/* Anclas + logout */}
        <div className="mt-2">
          {/* Desktop: compact= isActive (misma UX) */}
          <RoleAnchors compact={isActive} />
          <div className="mt-6">
            <button
              onClick={handleLogout}
              className="group flex items-center gap-4 px-3 py-2 rounded hover:bg-white/10 transition text-sm"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <figure className="w-8 h-8 flex items-center justify-center shrink-0">
                <LogOut className="text-cancelado" />
              </figure>
              {isActive ? (
                <p className="group-hover:block hidden whitespace-nowrap">
                  Cerrar sesión
                </p>
              ) : (
                <p className="whitespace-nowrap">Cerrar sesión</p>
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );

  /* ===================== MÓVIL ===================== */
  const MobileOverlay = (
    <AnimatePresence>
      {mobileOpen && (
        <Fragment>
          {/* backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 md:hidden"
            onClick={closeMobile}
          />
          {/* panel 100% ancho */}
          <motion.aside
            key="panel"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "tween", duration: 0.22 }}
            className="fixed inset-0 z-50 bg-backgroundLigth md:hidden flex flex-col"
          >
            {/* header móvil */}
            <div className="h-12 flex items-center justify-between px-4 border-b border-white/10">
              <Link
                className="w-8 p-0.5 h-full"
                href={"https://trabajosihay.la"}
              >
                <Logo />
              </Link>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={closeMobile}
                className="inline-flex p-2"
              >
                <X />
              </button>
            </div>

            {/* contenido (SIEMPRE expandido en móvil) */}
            <div className="flex-1 overflow-y-auto p-3">
              {(profile?.role === "empleador" ||
                profile?.role === "empelador") && (
                <>
                  <div className="px-1 text-xs uppercase tracking-wide opacity-60 mb-2">
                    Historial
                  </div>
                  <ul className="space-y-1 mb-4">
                    {items.length === 0 ? (
                      <li className="px-2 py-2 text-xs opacity-60">
                        Sin chats todavía
                      </li>
                    ) : (
                      items.map((t) => (
                        <li key={t.id}>
                          <Link
                            href={
                              t.jobId
                                ? `/dashboard/empresa/empleos/${t.jobId}?chat=${t.id}`
                                : `?chat=${t.id}`
                            }
                            className="block px-3 py-2 rounded hover:bg-white/10 transition text-sm"
                            title={t.title}
                            onClick={closeMobile}
                          >
                            <div className="font-medium">{t.title}</div>
                            {t.lastMessage ? (
                              <div className="text-[11px] opacity-60 truncate">
                                {t.lastMessage}
                              </div>
                            ) : null}
                          </Link>
                        </li>
                      ))
                    )}
                  </ul>
                </>
              )}

              {/* Móvil: compact = false para mostrar SIEMPRE el label */}
              <RoleAnchors compact={false} onNavigate={closeMobile} />

              <div className="mt-6">
                <button
                  onClick={async () => {
                    await handleLogout();
                    closeMobile();
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded hover:bg-white/10 transition text-sm w-full"
                >
                  <LogOut className="text-cancelado" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </Fragment>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* Desktop */}
      {DesktopAside}
      {/* Mobile */}
      {MobileOverlay}
    </>
  );
};
