"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Sparkles } from "lucide-react";
import Logo from "@/components/Logo";
import { useContactModal } from "@/components/ContactModalContext";

const navLinks = [
  { href: "#skills", label: "Skills" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#contact", label: "Contact" },
  { href: "/Anup_Ashtankar_MERN_Resume_updated.pdf", label: "Resume", external: true },
];

export default function Navbar() {
  const { openContact } = useContactModal();
  const [visible, setVisible] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      const hero = document.getElementById("top");
      if (!hero) {
        setVisible(window.scrollY > window.innerHeight);
        return;
      }
      // Show navbar only once the hero is fully scrolled out of view
      const heroBottom = hero.getBoundingClientRect().bottom;
      setVisible(heroBottom <= 0);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);
    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!visible && mobileOpen) setMobileOpen(false);
  }, [visible, mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.header
            key="site-navbar"
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className="fixed top-0 left-0 right-0 z-40 py-2 md:py-3"
          >
            <div className="max-w-7xl mx-auto px-4 md:px-8">
              <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-black bg-cream/95 backdrop-blur-md px-3 sm:px-5 py-2.5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <Logo size="sm" />

                <nav className="hidden md:flex items-center gap-1">
                  {navLinks.map((link) => (
                    <motion.a
                      key={link.href}
                      href={link.href}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      whileHover={{ y: -2 }}
                      className="relative px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-black hover:text-punch-red transition-colors group"
                    >
                      {link.label}
                      <span className="absolute left-3 right-3 bottom-1 h-0.5 bg-electric-lime scale-x-0 group-hover:scale-x-100 transition-transform origin-left border border-black/10" />
                    </motion.a>
                  ))}
                </nav>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-1.5 bg-white border-2 border-black px-3 py-1.5 rounded-full font-mono text-[10px] font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                    </span>
                    OPEN TO WORK
                  </div>

                  <motion.button
                    type="button"
                    onClick={openContact}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="hidden md:inline-flex items-center gap-2 bg-black text-white font-black text-xs uppercase tracking-wide px-4 py-2.5 rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(204,255,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(204,255,0,1)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-electric-lime" />
                    Let&apos;s Talk
                  </motion.button>

                  <motion.button
                    type="button"
                    aria-label={mobileOpen ? "Close menu" : "Open menu"}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setMobileOpen((o) => !o)}
                    className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border-2 border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all"
                  >
                    {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {visible && mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 md:hidden"
          >
            <button
              type="button"
              aria-label="Close menu overlay"
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.nav
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -16, opacity: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className="absolute top-20 left-4 right-4 bg-cream border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-2"
            >
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  onClick={() => setMobileOpen(false)}
                  className="block font-black text-2xl uppercase tracking-tight text-black border-2 border-transparent hover:border-black hover:bg-electric-lime px-4 py-3 rounded-xl transition-colors"
                >
                  {link.label}
                </motion.a>
              ))}
              <motion.button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openContact();
                }}
                whileTap={{ scale: 0.97 }}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 bg-black text-white font-black text-base uppercase px-4 py-4 rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(255,77,77,1)] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-electric-lime" />
                Let&apos;s Talk
              </motion.button>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
