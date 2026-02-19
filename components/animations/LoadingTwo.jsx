"use client";

import Lottie from "lottie-react";
import React from "react";
import icono from "@/components/assets/lotties/AI-loading.json";

export const LoadingTwo = ({ text }) => {
  return (
    <div className="w-fit h-fit flex flex-col items-center justify-center">
      <span className="inline-block ">
        <Lottie
          loop={true}
          animationData={icono}
          className="w-26 aspect-square opacity-70"
        />
      </span>
      <span>{text}</span>
    </div>
  );
};
