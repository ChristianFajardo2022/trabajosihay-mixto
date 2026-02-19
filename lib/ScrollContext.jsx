// lib/ScrollContext.js
"use client";
import { createContext, useContext, useEffect, useState } from "react";

const ScrollContext = createContext();

export const ScrollProvider = ({ children }) => {
  const [isScrollLocked, setIsScrollLocked] = useState(false);

  useEffect(() => {
    if (isScrollLocked) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
      document.documentElement.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
      document.documentElement.style.overflow = "auto";
    };
  }, [isScrollLocked]);

  return (
    <ScrollContext.Provider value={{ isScrollLocked, setIsScrollLocked }}>
      {children}
    </ScrollContext.Provider>
  );
};

export const useScrollLock = () => {
  const context = useContext(ScrollContext);
  if (!context) {
    throw new Error("useScrollLock debe usarse dentro de ScrollProvider");
  }
  return context;
};