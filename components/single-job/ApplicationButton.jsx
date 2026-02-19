"use client";

import { useModalApplicationStore } from "@/store/applicationStore";
import dynamic from "next/dynamic";

// Cargamos el componente 'Stars' dinámicamente aquí, dentro de un componente de cliente.
const Stars = dynamic(
  () => import("@/components/animations/iaStart").then((mod) => mod.Stars),
  {
    ssr: false,
    loading: () => <div className="w-6 h-6" />,
  }
);

export const ApplicationButton = () => {
  const activeModal = useModalApplicationStore((state) => state.openModal);

  return (
    <button
      onClick={activeModal}
      className="text-xl cursor-pointer bg-yellowTHLight hover:bg-yellowTH px-4 py-1 rounded-lg text-black relative flex justify-between items-center"
    >
      Aplicar
      <figure className="absolute top-4 -right-4 w-10 h-10">
        <Stars size={"w-full"} />
      </figure>
    </button>
  );
};
