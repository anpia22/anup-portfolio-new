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
} from "lucide-react";
import { useContactModal } from "@/components/ContactModalContext";
import { trackEvent } from "@/lib/firebase";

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

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

function TerminalIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

export default function Footer() {
  const [copied, setCopied] = useState(false);
  const { openContact } = useContactModal();
  const email = "anupashtankar@outlook.com";

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(email);
    setCopied(true);

    trackEvent("copy_email", {
      email_address: email,
      source: "footer",
    });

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
                href: "https://www.linkedin.com/in/anup-ashtankar/",
                label: "LinkedIn",
                hover: "hover:border-hyper-blue hover:text-hyper-blue",
                Icon: LinkedInIcon,
              },
              {
                href: "https://wa.me/919767524432",
                label: "WhatsApp",
                hover: "hover:border-green-400 hover:text-green-400",
                Icon: WhatsAppIcon,
              },
              {
                href: "https://www.instagram.com/aspire__01",
                label: "Instagram",
                hover: "hover:border-pink-400 hover:text-pink-400",
                Icon: InstagramIcon,
              },
              {
                href: "https://anup-portfolio-01.web.app",
                label: "Old Web Portfolio",
                hover: "hover:border-punch-red hover:text-punch-red",
                Icon: TerminalIcon,
              },
            ].map((link) => (
              <motion.a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("outbound_click", {
                    destination: link.label,
                    url: link.href,
                  })
                }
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
