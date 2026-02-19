"use client";

import { useToggleStore } from "@/store/ToggleStore";
import { PanelLeftClose } from "lucide-react";

export const BtnHideBar = ( ) => {
  const { toggle } = useToggleStore();

  return (
    <button
      onClick={toggle}
      className={`cursor-pointer left-0 w-auto h-full p-1.5  `}
    >
      <figure className="w-auto h-full inline-block">
        <PanelLeftClose />
      </figure>
    </button>
  );
};
