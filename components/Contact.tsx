"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles, Mail, MapPin, Clock } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import { useContactModal } from "@/components/ContactModalContext";

export default function Contact() {
  const { openContact } = useContactModal();

  return (
    <section
      id="contact"
      className="relative w-full bg-cream py-20 px-6 md:px-12 border-b-4 border-black select-none overflow-hidden"
    >
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none" />
      <motion.div
        aria-hidden
        animate={{ x: [0, 25, -15, 0], y: [0, -20, 10, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-20 right-0 w-72 h-72 rounded-full bg-electric-lime/25 blur-3xl pointer-events-none"
      />

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
          className="mb-12 text-center md:text-left"
        >
          <motion.div
            whileHover={{ scale: 1.05, rotate: -2 }}
            className="inline-flex items-center gap-2 bg-black text-electric-lime px-4 py-1.5 rounded-full font-mono text-xs font-bold mb-4 shadow-[3px_3px_0px_0px_rgba(255,77,77,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,77,77,1)] transition-all uppercase cursor-default"
          >
            <Sparkles className="w-4 h-4" /> Get in touch
          </motion.div>
          <h2 className="text-4xl md:text-7xl font-extrabold tracking-tight text-black font-sans uppercase">
            START A{" "}
            <motion.span
              whileHover={{ rotate: 2, scale: 1.04 }}
              className="inline-block bg-hyper-blue text-white px-3 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            >
              CONVERSATION
            </motion.span>
          </h2>
          <p className="mt-4 font-mono text-base md:text-lg text-gray-700 max-w-2xl">
            Tell me about your idea, product, or open role. Prefer a quick popup?{" "}
            <button
              type="button"
              onClick={openContact}
              className="underline decoration-punch-red decoration-2 underline-offset-2 font-bold hover:text-punch-red transition-colors cursor-pointer"
            >
              Open the modal form
            </button>
            .
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 180, damping: 22 }}
            className="lg:col-span-4 space-y-4"
          >
            {[
              {
                icon: Mail,
                label: "Email",
                value: "anupashtankar@outlook.com",
                color: "bg-electric-lime",
              },
              {
                icon: MapPin,
                label: "Based in",
                value: "Pune, MH, India",
                color: "bg-punch-red text-white",
              },
              {
                icon: Clock,
                label: "Response time",
                value: "Usually within 24 hours",
                color: "bg-yellow-400",
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  whileHover={{ y: -4, rotate: i % 2 === 0 ? 1 : -1 }}
                  className="bg-white border-4 border-black rounded-2xl p-5 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-shadow"
                >
                  <div
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border-2 border-black mb-3 ${item.color}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="font-mono text-[10px] font-bold uppercase text-gray-500 tracking-wider">
                    {item.label}
                  </p>
                  <p className="font-black text-base sm:text-lg text-black mt-1 break-all">
                    {item.value}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.08 }}
            className="lg:col-span-8 bg-white border-4 border-black rounded-3xl p-6 md:p-10 shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]"
          >
            <div className="flex items-center gap-2 mb-6 font-mono text-xs text-gray-500">
              <span className="h-3 w-3 rounded-full bg-red-500" />
              <span className="h-3 w-3 rounded-full bg-yellow-400" />
              <span className="h-3 w-3 rounded-full bg-green-500" />
              <span className="ml-2">contact_form.tsx</span>
            </div>
            <ContactForm variant="section" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
