import { create } from "zustand";

export const useModalApplicationStore = create( ( set ) => ( {
  isOpen: false,
  openModal: () => set( { isOpen: true } ),
  closeModal: () => set( { isOpen: false } ),

} ) );