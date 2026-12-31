"use client";
import { useEffect } from "react";
import { paletteHue } from "./palettes";
export function useAppearance(mode: string, palette = "Ocean") {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function apply() {
      document.documentElement.style.setProperty("--palette-hue", String(paletteHue(palette)));
      const dark = mode === "Dark" || (mode === "System" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    }
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [mode, palette]);
}
