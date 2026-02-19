import Link from "next/link";
import { Logo } from "@/components/header/Logo";

export const Proximamente = () => {
  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <div className="text-center flex flex-col justify-center items-center">
        <h1 className="text-2xl md:text-4xl font-semibold text-foreground/90">
          Próximamente grandes vacantes <br />
          impulsadas por IA serán publicadas aquí
        </h1>
        <p className="mt-3 text-sm md:text-base text-foreground/60">
          Estamos trabajando para traerte oportunidades increíbles.
        </p>
        <div className="w-24 mt-12">
          <Link
            className="w-8 p-0.5 h-full"
            href={"https://trabajosihay.la"}
          >
            <Logo />
          </Link>
        </div>
      </div>
    </main>
  );
};
