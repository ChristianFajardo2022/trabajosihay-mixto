"use client";
import BtnChangeTheme from "@/components/BtnChangeTheme";
import Link from "next/link";
import { LogueoProvisional } from "./LogueoProvisional";
import { Logo } from "./Logo";
import { useState, useEffect } from "react";

export const NavHead = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Detecta scroll en body (no en window.scrollY)
      const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
      setScrolled(scrollTop > 5);
    };

    // Escucha en body directamente
    document.body.addEventListener("scroll", handleScroll);
    window.addEventListener("scroll", handleScroll);

    return () => {
      document.body.removeEventListener("scroll", handleScroll);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 w-full h-fit py-2 px-6 z-20 transition-all duration-300 ${
        scrolled 
          ? "bg-background shadow-md backdrop-blur-sm" 
          : "bg-transparent"
      }`}
    >
      <div className="w-full h-10">
        <div className="max-w-4xl mx-auto h-full">
          <div className="flex justify-between items-center h-full relative">
            <Link className="w-8 p-0.5 h-full" href={"https://trabajosihay.la"}>
              <Logo />
            </Link>

            <div className="w-fit flex items-center gap-4">
              <LogueoProvisional />
              <div className="relative">
                <BtnChangeTheme />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};