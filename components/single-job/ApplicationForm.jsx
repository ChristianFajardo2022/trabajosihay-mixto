"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useModalApplicationStore } from "@/store/applicationStore";
import { ApplicationAi } from "./ApplicationAi";
import { Modal } from "../ui/Modal";

export const ApplicationForm = ({ job }) => {
  const { isOpen, closeModal } = useModalApplicationStore();

  return (
    <Modal isOpen={isOpen} closeModal={closeModal}>
      <ApplicationAi job={job} closeModal={closeModal} />
    </Modal>
  );
};
