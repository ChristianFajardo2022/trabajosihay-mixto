"use client";
import BtnChangeTheme from "@/components/BtnChangeTheme";
import { Logo } from "./Logo";
import Link from "next/link";
import { Briefcase } from "lucide-react";

export const NavHeadAcceso = () => {
  return (
    <div className="w-full h-10 backdrop-blur-xl">
      <div className="full max-w-4xl mx-auto h-full">
        <div className={`flex justify-between items-center h-full relative  `}>
          <Link className="w-8 p-0.5 h-full" href={"https://trabajosihay.la"}>
            <Logo />
          </Link>
          <div className="w-fit h-full flex items-center gap-4">
            <Link
              className="flex gap-2 items-center cursor-pointer"
              href={"/empleos"}
            >
              <Briefcase size={16}/>
              Empleos
            </Link>
            <div className="div">
              <BtnChangeTheme />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
