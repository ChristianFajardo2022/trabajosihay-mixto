import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loading } from "../loaders/Loading";
import {
  BadgePlus,
  CheckCheck,
  Goal,
  ScanSearch,
  ShieldUser,
} from "lucide-react";

export const CheckingStatus = () => {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  const messages = [
    {
      text: "Analizando tu linkedin",
      icon: <CheckCheck size={48} className="text-foregroundLigth" />,
      duration: 4000, // 1.5 segundos
    },
    {
      text: "Sumando tu experiencia laboral",
      icon: <BadgePlus size={48} className="text-foregroundLigth" />,
      duration: 3000, // 1.5 segundos
    },
    {
      text: "Revisando Social Selling Index (SSI)",
      icon: <ShieldUser size={48} className="text-foregroundLigth" />,
      duration: 3000, // 1.5 segundos
    },
    {
      text: "Depurando los datos de tu CV.",
      icon: <ScanSearch size={48} className="text-foregroundLigth" />,
      duration: 2000, // 1.5 segundos
    },
    {
      text: "Analizando compatibilidad con el puesto",
      icon: <Goal size={48} className="text-foregroundLigth" />,
      duration: 2000, // 1.5 segundos
    },
  ];

  useEffect(() => {
    if (currentMessageIndex < messages.length - 1) {
      const timer = setTimeout(() => {
        setCurrentMessageIndex((prev) => prev + 1);
      }, messages[currentMessageIndex].duration);

      return () => clearTimeout(timer);
    }
  }, [currentMessageIndex]);

  return (
    <div className="w-full h-full flex flex-col gap-6 text-center justify-center items-center min-h-96 px-6">
      <Loading />
      <AnimatePresence mode="wait">
        <motion.div
          key={currentMessageIndex}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center gap-3"
        >
          {messages[currentMessageIndex].icon}
          <p className="text-foreground font-medium text-lg">
            {messages[currentMessageIndex].text}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Barra de progreso */}
      <div className="w-full max-w-md">
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
          <motion.div
            initial={{ width: "0%" }}
            animate={{
              width: `${((currentMessageIndex + 1) / messages.length) * 100}%`,
            }}
            transition={{ duration: 0.5 }}
            className="bg-yellowTH h-2 rounded-full"
          />
        </div>
        <p className="text-xs text-foregroundLigth/60 mt-2">
          No cierres esta ventana.
        </p>
      </div>
    </div>
  );
};
