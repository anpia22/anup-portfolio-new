"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Send, CheckCircle2, Sparkles, User, Mail, MessageSquare } from "lucide-react";
import { trackEvent, saveContactMessage } from "@/lib/firebase";

const projectTypes = [
  "Full-stack web app",
  "Landing / marketing site",
  "CRM / dashboard",
  "API / backend",
  "Freelance gig",
  "Full-time role",
  "Just saying hi",
];

interface ContactFormProps {
  variant?: "section" | "modal";
  onSuccess?: () => void;
}

export default function ContactForm({ variant = "section", onSuccess }: ContactFormProps) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    type: projectTypes[0],
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [serverError, setServerError] = useState<string | null>(null);

  const isModal = variant === "modal";

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Who should I call you?";
    if (!form.email.trim()) next.email = "Drop an email so I can reply.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      next.email = "That email looks off.";
    if (!form.message.trim() || form.message.trim().length < 10)
      next.message = "Give me a little more detail (10+ chars).";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus("sending");
    setServerError(null);

    const result = await saveContactMessage({
      name: form.name.trim(),
      email: form.email.trim(),
      type: form.type,
      message: form.message.trim(),
    });

    if (result.success) {
      setStatus("sent");
      trackEvent("generate_lead", {
        event_category: "contact",
        service_type: form.type,
        form_variant: variant,
      });

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.65 },
        colors: ["#CCFF00", "#FF4D4D", "#2563EB", "#FFFFFF", "#FACC15"],
      });

      setTimeout(() => {
        setForm({ name: "", email: "", type: projectTypes[0], message: "" });
        setStatus("idle");
        onSuccess?.();
      }, 2400);
    } else {
      setStatus("idle");
      setServerError("Something went wrong saving your message. Please try again or email directly.");
    }
  };

  const fieldClass =
    "w-full bg-white text-black font-mono text-sm border-2 border-black rounded-xl px-4 py-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all placeholder:text-gray-400";

  return (
    <form onSubmit={handleSubmit} className="relative space-y-5" noValidate>
      <AnimatePresence mode="wait">
        {status === "sent" ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`flex flex-col items-center justify-center text-center gap-3 py-10 px-4 rounded-2xl border-4 border-black ${isModal
              ? "bg-electric-lime text-black shadow-[6px_6px_0px_0px_rgba(255,77,77,1)]"
              : "bg-electric-lime text-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
              }`}
          >
            <CheckCircle2 className="w-12 h-12" />
            <p className="font-black text-2xl uppercase tracking-tight">Message locked in!</p>
            <p className="font-mono text-sm max-w-sm">
              Thanks for reaching out — I&apos;ll get back ASAP. Talk soon!
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="fields"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
                  <User className="w-3.5 h-3.5" /> Name
                </span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Jane Doe"
                  className={fieldClass}
                />
                {errors.name && (
                  <span className="text-punch-red font-mono text-xs font-bold">{errors.name}</span>
                )}
              </label>

              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
                  <Mail className="w-3.5 h-3.5" /> Email
                </span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="jane@company.com"
                  className={fieldClass}
                />
                {errors.email && (
                  <span className="text-punch-red font-mono text-xs font-bold">{errors.email}</span>
                )}
              </label>
            </div>

            <fieldset className="space-y-2">
              <legend className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" /> What&apos;s this about?
              </legend>
              <div className="flex flex-wrap gap-2">
                {projectTypes.map((type) => {
                  const active = form.type === type;
                  return (
                    <motion.button
                      key={type}
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setForm((f) => ({ ...f, type }))}
                      className={`px-3 py-1.5 rounded-lg border-2 border-black font-mono text-xs font-bold transition-all cursor-pointer ${active
                        ? "bg-electric-lime text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                        : "bg-white text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                        }`}
                    >
                      {type}
                    </motion.button>
                  );
                })}
              </div>
            </fieldset>

            <label className="block space-y-1.5">
              <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
                <MessageSquare className="w-3.5 h-3.5" /> Message
              </span>
              <textarea
                name="message"
                rows={isModal ? 4 : 5}
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Tell me about the project, timeline, or role..."
                className={`${fieldClass} resize-none`}
              />
              {errors.message && (
                <span className="text-punch-red font-mono text-xs font-bold">{errors.message}</span>
              )}
            </label>

            {serverError && (
              <div className="p-3 bg-punch-red/10 border-2 border-punch-red rounded-xl text-punch-red font-mono text-xs font-bold">
                {serverError}
              </div>
            )}

            <motion.button
              type="submit"
              disabled={status === "sending"}
              whileHover={{ scale: status === "sending" ? 1 : 1.03 }}
              whileTap={{ scale: status === "sending" ? 1 : 0.97 }}
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-black text-white font-black text-base px-8 py-4 rounded-xl border-2 border-black shadow-[6px_6px_0px_0px_rgba(255,77,77,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(255,77,77,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none disabled:opacity-70 disabled:pointer-events-none transition-all cursor-pointer"
            >
              {status === "sending" ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                    className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                  />
                  SENDING...
                </>
              ) : (
                <>
                  FIRE MESSAGE
                  <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </>
              )}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
