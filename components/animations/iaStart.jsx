"use client";

import React, { useEffect, useRef } from "react";
import Lottie from "lottie-react";
import icono from "@/components/assets/lotties/Sparkles.json";

export const Stars = ({ speed = 0.4, size }) => {
  const lottieRef = useRef(null);

  useEffect(() => {
    if (lottieRef.current) {
      lottieRef.current.setSpeed(speed); // 1 = normal, 0.5 = más lento
    }
  }, [speed]);

  return (
    <div className={`${size ? size : "w-2"} h-auto flex flex-col items-center justify-center relative`}>
      <div className="inline-block w-full absolute">
        <Lottie
          lottieRef={lottieRef}
          loop
          autoplay
          animationData={icono}
          className="w-full h-full"
        />
      </div>
    </div>
  );
};
