"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Copy,
  Check,
  Mail,
  ArrowUpRight,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useContactModal } from "@/components/ContactModalContext";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.04-.02-2.04-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 3-.4c1.02.01 2.05.14 3 .4 2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.89-.01 3.29 0 .32.22.7.83.58C20.56 21.8 24 17.3 24 12 24 5.37 18.63 0 12 0z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0z" />
    </svg>
  );
}

export default function Footer() {
  const [copied, setCopied] = useState(false);
  const { openContact } = useContactModal();
  const email = "anupashtankar2@gmail.com";

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);

    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.75 },
      colors: ["#CCFF00", "#FF4D4D", "#2563EB", "#FFFFFF", "#FACC15"],
    });

    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <footer className="relative w-full bg-black text-white py-20 px-6 md:px-12 select-none overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none" />

      <motion.div
        aria-hidden
        animate={{ x: [0, 40, -20, 0], y: [0, -20, 30, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-20 right-10 w-64 h-64 rounded-full bg-electric-lime/15 blur-3xl pointer-events-none"
      />

      <div className="max-w-7xl mx-auto relative z-10 flex flex-col justify-between min-h-[80vh]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b-2 border-gray-800 pb-12"
        >
          <motion.div
            whileHover={{ scale: 1.05, rotate: -2 }}
            className="inline-flex items-center gap-2 bg-electric-lime text-black px-4 py-2 rounded-full font-mono text-xs font-black shadow-[3px_3px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,255,255,1)] transition-all uppercase cursor-default"
          >
            <Sparkles className="w-4 h-4" /> Ready for the next challenge
          </motion.div>

          <div className="flex items-center gap-3 bg-gray-900 border-2 border-gray-700 px-5 py-2.5 rounded-full font-mono text-xs md:text-sm">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
            </span>
            <span className="text-gray-200 font-bold">
              Available for high-impact roles & full-stack builds
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", stiffness: 150, damping: 20 }}
          className="my-16 text-center md:text-left space-y-8"
        >
          <h2 className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold tracking-tight font-sans uppercase leading-[0.9]">
            GOT AN IDEA? <br />
            LET&apos;S{" "}
            <motion.span
              whileHover={{ rotate: -3, scale: 1.05 }}
              className="bg-electric-lime text-black px-3 border-4 border-white shadow-[8px_8px_0px_0px_rgba(255,77,77,1)] inline-block -rotate-1"
            >
              SHIFT
            </motion.span>{" "}
            THE CODEBASE.
          </h2>

          <p className="font-mono text-gray-400 text-base md:text-xl max-w-2xl">
            Whether you need a developer to build scalable REST APIs, launch a fast Next.js app, or engineer a complex CRM—let&apos;s bring it to life.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-4">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleCopyEmail}
              className="group relative inline-flex items-center justify-center gap-3 bg-electric-lime text-black font-black text-lg px-8 py-5 rounded-2xl border-2 border-black shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all cursor-pointer"
            >
              <Mail className="w-6 h-6" />
              <span>{email}</span>
              {copied ? (
                <Check className="w-5 h-5 text-green-700" />
              ) : (
                <Copy className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              )}

              {copied && (
                <motion.span
                  initial={{ opacity: 0, y: 10, scale: 0.8 }}
                  animate={{ opacity: 1, y: -45, scale: 1 }}
                  className="absolute bg-white text-black font-mono text-xs px-3 py-1 rounded-md border border-black shadow-md font-bold"
                >
                  COPIED TO CLIPBOARD! 🎉
                </motion.span>
              )}
            </motion.button>

            <motion.button
              type="button"
              onClick={openContact}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="group inline-flex items-center justify-center gap-2 bg-white text-black font-black text-lg px-8 py-5 rounded-2xl border-2 border-black shadow-[6px_6px_0px_0px_rgba(204,255,0,1)] hover:bg-punch-red hover:text-white hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(204,255,0,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all cursor-pointer"
            >
              <span>OPEN CONTACT FORM</span>
              <ArrowUpRight className="w-6 h-6 group-hover:rotate-45 group-hover:scale-110 transition-transform duration-300" />
            </motion.button>
          </div>
        </motion.div>

        <div className="pt-12 border-t-2 border-gray-800 flex flex-col md:flex-row justify-between items-center gap-6 font-mono text-xs text-gray-400">
          <div className="flex items-center gap-4 flex-wrap justify-center">
            {[
              {
                href: "https://github.com/anpia22",
                label: "GitHub",
                hover: "hover:border-electric-lime hover:text-electric-lime",
                Icon: GitHubIcon,
              },
              {
                href: "https://linkedin.com/in/anup-ashtankar",
                label: "LinkedIn",
                hover: "hover:border-hyper-blue hover:text-hyper-blue",
                Icon: LinkedInIcon,
              },
              {
                href: "https://anup-portfolio-01.web.app",
                label: "Old Web Portfolio",
                hover: "hover:border-punch-red hover:text-punch-red",
                Icon: Terminal,
              },
            ].map((link) => (
              <motion.a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.06, y: -2 }}
                whileTap={{ scale: 0.96 }}
                className={`flex items-center gap-2 bg-gray-900 border-2 border-gray-700 text-white px-4 py-2 rounded-xl shadow-[3px_3px_0px_0px_rgba(0,0,0,0)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,255,255,0.4)] transition-all ${link.hover}`}
              >
                <link.Icon className="w-4 h-4" />
                <span>{link.label}</span>
              </motion.a>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-center md:text-right">
            <span>DESIGNED & CODED BY</span>
            <span className="text-white font-bold">ANUP ASHTANKAR</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
