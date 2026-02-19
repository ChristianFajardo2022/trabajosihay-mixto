"use client";
import { useEffect, useState } from "react";
import { ToogleTheme } from "@/components/change-theme/ToogleTheme";

export default function BtnChangeTheme() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const activeTheme = savedTheme || (prefersDark ? "dark" : "light");

    setTheme(activeTheme);

    document.documentElement.classList.toggle("dark", activeTheme === "dark");

    document.body.classList.remove("light", "dark");
    document.body.classList.add(activeTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);

    document.documentElement.classList.toggle("dark", newTheme === "dark");

    document.body.classList.remove("light", "dark");
    document.body.classList.add(newTheme);
  };

  return (
    <>
      <ToogleTheme handleToggleTheme={toggleTheme} theme={theme} />
    </>
  );
}
