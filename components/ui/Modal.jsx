"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { useScrollLock } from "@/lib/ScrollContext";

const backdropVariants = {
  hidden: { opacity: 0, y: 100 },
  visible: { opacity: 1, y: 0 },
};

const modalVariants = {
  hidden: { opacity: 0, scale: 0.9, y: 100 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 25 },
  },
  exit: { opacity: 0, scale: 0.9, y: 100, transition: { duration: 0.2 } },
};

export const Modal = ({ children, isOpen, closeModal, iconClose = false }) => {
  const { setIsScrollLocked } = useScrollLock();

  useEffect(() => {
    setIsScrollLocked(isOpen);
  }, [isOpen, setIsScrollLocked]);

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/40 backdrop-blur-3xl"
          variants={backdropVariants}
          transition={{ ease: "easeInOut" }}
          initial="hidden"
          animate="visible"
          exit="hidden"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            {iconClose && (
              <i
                onClick={closeModal}
                className="cursor-pointer w-6 h-6 absolute right-4 top-2"
              >
                <X />
              </i>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};