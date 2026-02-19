"use client";

import Lottie from "lottie-react";
import React from "react";
import icono from "@/components/assets/lotties/ai-loader.json";

export const LoadingAi = ({ text }) => {
  return (
    <div className="w-fit aspect-square flex flex-col items-center justify-center">
      <span className="inline-block ">
        <Lottie
          loop={true}
          animationData={icono}
          className="w-20 aspect-square opacity-70"
        />
      </span>
      <span>{text}</span>
    </div>
  );
};
