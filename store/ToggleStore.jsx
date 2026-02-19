"use client";
import { create } from "zustand";

export const useToggleStore = create((set, get) => ({
  // === desktop (igual que antes): true = COLAPSADO
  isActive: true,
  toggle: () => set((s) => ({ isActive: !s.isActive })),
  setActive: (v) => set({ isActive: v }),

  // === móvil: overlay a pantalla completa
  mobileOpen: false,
  openMobile: () => set({ mobileOpen: true }),
  closeMobile: () => set({ mobileOpen: false }),
  toggleMobile: () => set((s) => ({ mobileOpen: !s.mobileOpen })),
}));
