// components/auth/AuthListener.jsx

"use client";

import { useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';

export const AuthListener = () => {
  useEffect( () => {
    // Llama a la función 'listen' del store una sola vez cuando la app se carga
    const unsubscribe = useAuthStore.getState().listen();

    // Devuelve la función de limpieza para dejar de escuchar si es necesario
    return () => {
      if ( unsubscribe ) {
        unsubscribe();
      }
    };
  }, [] ); // El array vacío asegura que esto solo se ejecute una vez

  return null; // Este componente no renderiza nada en la pantalla
};