"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Terminal } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import { useContactModal } from "@/components/ContactModalContext";

export default function ContactModal() {
  const { isOpen, closeContact } = useContactModal();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="contact-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          <motion.button
            type="button"
            aria-label="Close contact form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeContact}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm cursor-default"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            initial={{ opacity: 0, scale: 0.88, y: 32, rotate: -2 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-cream border-4 border-black rounded-3xl p-5 sm:p-7 shadow-[12px_12px_0px_0px_rgba(204,255,0,1)]"
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <div className="inline-flex items-center gap-2 bg-black text-electric-lime px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase mb-3 shadow-[2px_2px_0px_0px_rgba(255,77,77,1)]">
                  <Terminal className="w-3 h-3" /> new_message.sh
                </div>
                <h2
                  id="contact-modal-title"
                  className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-black leading-none"
                >
                  Let&apos;s{" "}
                  <span className="bg-electric-lime px-1.5 border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] inline-block -rotate-1">
                    talk
                  </span>
                </h2>
                <p className="mt-2 font-mono text-xs sm:text-sm text-gray-600">
                  Got a project or role? Drop the details — I&apos;ll reply fast.
                </p>
              </div>

              <motion.button
                type="button"
                aria-label="Close"
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={closeContact}
                className="shrink-0 w-10 h-10 flex items-center justify-center rounded-xl bg-white border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <ContactForm variant="modal" onSuccess={closeContact} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
