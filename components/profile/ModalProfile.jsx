"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export function ModalProfile({ active, saving, onClose, onSave, children }) {
  return (
    <AnimatePresence mode="wait">
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed w-full h-dvh customGlass left-0 top-0 z-10 flex justify-center items-center flex-col"
        >
          <div
            className="absolute inset-0 "
            onClick={() => {
              if (!saving) onClose();
            }}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ type: "tween", duration: 0.16 }}
            className="md:min-w-150 w-full md:max-w-4xl max-h-[75dvh] h-fit border border-foregroundLigth/20 bg-backgroundLigth/70 md:rounded-lg relative flex flex-col justify-between"
          >
            <div className="w-full flex justify-end p-6 ">
              <button
                onClick={onClose}
                type="button"
                disabled={saving}
                title="Cerrar"
              >
                <X />
              </button>
            </div>

            <div className="flex flex-col gap-4 h-full overflow-auto p-6">
              {children}
            </div>

            <div className="text-end self-end p-6">
              <button
                onClick={() => onSave()}
                className="btn-primary"
                disabled={saving}
              >
                {saving ? "Guardando..." : "Guardar privado"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
