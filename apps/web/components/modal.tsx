"use client";

import { X } from "lucide-react";
import { motion } from "framer-motion";

export function Modal({
  open,
  title,
  children,
  onClose
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-4 backdrop-blur-sm sm:items-center">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        className="glass-panel w-full max-w-lg"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="font-semibold text-ink">{title}</div>
          <button className="focus-ring ghost-button inline-flex h-8 w-8 items-center justify-center" onClick={onClose}>
            <X size={15} aria-hidden />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </motion.div>
    </div>
  );
}
