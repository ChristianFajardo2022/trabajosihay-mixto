import { Briefcase, Home } from "lucide-react";
import Link from "next/link";

export const NavMobile = () => {
  return (
    <div className="fixed bottom-2 flex items-center justify-center gap-14">
      <Link
        href={"/"}
        className="flex flex-col items-center justify-center gap-1"
      >
        <Home size={16} />
        <span className="text-xs">Ir al Inicio</span>
      </Link>
      <Link
        href={"/empleos"}
        className="flex flex-col items-center justify-center gap-1"
      >
        <Briefcase size={16} />
        <span className="text-xs">Empleos</span>
      </Link>
    </div>
  );
};
