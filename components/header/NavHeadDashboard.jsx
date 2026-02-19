"use client";
import BtnChangeTheme from "@/components/BtnChangeTheme";
import Logueo from "./Logueo";
import { Menu } from "lucide-react";
import { Logo } from "./Logo";
import Link from "next/link";
import { useToggleStore } from "@/store/ToggleStore";

export const NavHeadDashboard = () => {
  const openMobile = useToggleStore((s) => s.openMobile);

  return (
    <div className="w-full h-10 max-w-4xl mx-auto">
      <div className="flex justify-end items-center h-full relative">
        {/* Izquierda solo móvil */}
        <div className="flex gap-2 flex-1 md:hidden">
          <Link
            className="w-8 p-0.5 inline-block"
            href={"https://trabajosihay.la"}
          >
            <Logo />
          </Link>
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={openMobile}
            className="inline-flex items-center justify-center"
          >
            <Menu />
          </button>
        </div>

        {/* Derecha */}
        <Logueo />
        <BtnChangeTheme />
      </div>
    </div>
  );
};
