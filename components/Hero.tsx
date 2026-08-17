"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Sparkles, Terminal, Zap, Download } from "lucide-react";
import { useContactModal } from "@/components/ContactModalContext";

const bootLines = [
  "> boot anup.dev — initializing...",
  "> loading modules: react · next · motion",
  "> core web vitals: locked at 97",
  "> status: READY TO SHIP ⚡",
];

const headlineLines = [
  ["HI,", "I'M", "ANUP."],
  ["I", "BUILD", "WEB", "STUFF"],
  ["THAT", "RUNS", "FAST."],
];

export default function Hero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { openContact } = useContactModal();
  const [booting, setBooting] = useState(true);
  const [bootStep, setBootStep] = useState(0);

  useEffect(() => {
    if (bootStep < bootLines.length) {
      const t = setTimeout(() => setBootStep((s) => s + 1), 380);
      return () => clearTimeout(t);
    }
    const done = setTimeout(() => setBooting(false), 520);
    return () => clearTimeout(done);
  }, [bootStep]);

  const floatingBadges = [
    {
      id: 1,
      text: "⚡ 97 Core Web Vitals",
      color: "bg-electric-lime text-black border-black",
      rotation: -6,
      top: "10%",
      left: "40%",
      floatDelay: 0,
    },
    {
      id: 2,
      text: "🚀 16+ Apps Shipped",
      color: "bg-punch-red text-white border-black",
      rotation: 8,
      top: "18%",
      right: "3%",
      floatDelay: 0.4,
    },
    {
      id: 3,
      text: "⚛️ React & Next.js",
      color: "bg-hyper-blue text-white border-black",
      rotation: -4,
      bottom: "35%",
      left: "1%",
      floatDelay: 0.8,
    },
    {
      id: 4,
      text: "🔥 MERN + Docker",
      color: "bg-yellow-400 text-black border-black",
      rotation: 6,
      bottom: "15%",
      right: "10%",
      floatDelay: 1.2,
    },
  ];

  return (
    <section
      id="top"
      ref={containerRef}
      className="relative min-h-svh w-full bg-cream text-dark overflow-hidden flex flex-col justify-between gap-6 px-4 py-5 sm:p-6 md:p-10 lg:p-12 border-b-4 border-black select-none"
    >
      {/* Boot overlay */}
      <AnimatePresence>
        {booting && (
          <motion.div
            key="boot"
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: 1.04,
              filter: "blur(8px)",
              transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
            }}
            className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center px-6"
          >
            <div className="w-full max-w-lg font-mono">
              <div className="flex items-center gap-2 mb-6">
                <span className="h-3 w-3 rounded-full bg-punch-red" />
                <span className="h-3 w-3 rounded-full bg-yellow-400" />
                <span className="h-3 w-3 rounded-full bg-electric-lime" />
                <span className="text-xs text-gray-500 ml-2">system_boot.sh</span>
              </div>
              <div className="space-y-2 min-h-[140px]">
                {bootLines.slice(0, bootStep).map((line, i) => (
                  <motion.p
                    key={line}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 28 }}
                    className={`text-sm md:text-base ${i === bootLines.length - 1
                      ? "text-electric-lime font-bold"
                      : "text-gray-300"
                      }`}
                  >
                    {line}
                  </motion.p>
                ))}
                {bootStep < bootLines.length && (
                  <motion.span
                    animate={{ opacity: [1, 0] }}
                    transition={{ repeat: Infinity, duration: 0.55 }}
                    className="inline-block w-2.5 h-5 bg-electric-lime align-middle"
                  />
                )}
              </div>
              <motion.div
                className="mt-8 h-2 rounded-full bg-gray-800 overflow-hidden border border-gray-700"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.div
                  className="h-full bg-electric-lime origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: bootStep / bootLines.length }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background Interactive Canvas Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0000000a_1px,transparent_1px),linear-gradient(to_bottom,#0000000a_1px,transparent_1px)] bg-[size:2.5rem_2.5rem] sm:bg-[size:3rem_3rem] pointer-events-none" />

      {/* Soft color blobs for cheer */}
      <motion.div
        aria-hidden
        animate={
          booting
            ? {}
            : {
              x: [0, 30, -20, 0],
              y: [0, -25, 15, 0],
              scale: [1, 1.1, 0.95, 1],
            }
        }
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-24 -right-24 w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-electric-lime/30 blur-3xl pointer-events-none"
      />
      <motion.div
        aria-hidden
        animate={
          booting
            ? {}
            : {
              x: [0, -20, 25, 0],
              y: [0, 20, -15, 0],
            }
        }
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-32 -left-16 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-punch-red/20 blur-3xl pointer-events-none"
      />

      {/* Top Navigation Bar Header */}
      <nav className="relative z-20 flex justify-between items-center gap-3 w-full max-w-7xl mx-auto shrink-0">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={booting ? {} : { y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.05 }}
          className="flex items-center gap-2 bg-black text-white px-3 sm:px-4 py-2 rounded-full font-mono text-xs sm:text-sm tracking-tight shadow-[4px_4px_0px_0px_rgba(204,255,0,1)]"
        >
          <Terminal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-electric-lime shrink-0" />
          <span>anup.dev()</span>
        </motion.div>

        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={booting ? {} : { y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.15 }}
          whileHover={{ scale: 1.05, rotate: -2 }}
          className="flex items-center gap-2 bg-white border-2 border-black px-3 sm:px-4 py-2 rounded-full font-mono text-[10px] sm:text-xs md:text-sm font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] cursor-default whitespace-nowrap"
        >
          <span className="relative flex h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 sm:h-3 sm:w-3 bg-green-500" />
          </span>
          <span className="sm:hidden">AVAILABLE</span>
          <span className="hidden sm:inline">AVAILABLE FOR DEVELOPER ROLES</span>
        </motion.div>
      </nav>

      {/* Draggable Physics Badges — desktop only */}
      <div className="absolute inset-0 pointer-events-none z-10 hidden xl:block">
        {floatingBadges.map((badge) => (
          <motion.div
            key={badge.id}
            drag
            dragConstraints={containerRef}
            dragElastic={0.2}
            whileHover={{ scale: 1.12, rotate: 0, zIndex: 30 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, scale: 0, rotate: badge.rotation * 2 }}
            animate={
              booting
                ? {}
                : {
                  opacity: 1,
                  scale: 1,
                  rotate: badge.rotation,
                  y: [0, -10, 0, 8, 0],
                }
            }
            transition={{
              opacity: { type: "spring", stiffness: 280, damping: 18, delay: 0.35 + badge.id * 0.12 },
              scale: { type: "spring", stiffness: 280, damping: 18, delay: 0.35 + badge.id * 0.12 },
              rotate: { type: "spring", stiffness: 280, damping: 18, delay: 0.35 + badge.id * 0.12 },
              y: {
                duration: 4.5 + badge.floatDelay,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1 + badge.floatDelay,
              },
            }}
            style={{
              position: "absolute",
              top: badge.top,
              left: badge.left,
              right: badge.right,
              bottom: badge.bottom,
            }}
            className={`pointer-events-auto cursor-grab active:cursor-grabbing px-4 py-2 rounded-2xl font-black text-sm border-3 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-shadow ${badge.color}`}
          >
            {badge.text}
          </motion.div>
        ))}
      </div>

      {/* Hero content: text + photo */}
      <div className="relative z-20 flex-1 flex flex-col lg:flex-row items-center justify-center gap-6 sm:gap-8 lg:gap-10 xl:gap-14 w-full max-w-7xl mx-auto my-auto min-h-0">
        {/* Copy */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left w-full lg:flex-1 lg:min-w-0 order-2 lg:order-1">
          <motion.div
            initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
            animate={booting ? {} : { scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.1 }}
            whileHover={{ scale: 1.06, rotate: 2 }}
            className="inline-flex items-center gap-2 bg-electric-lime border-2 border-black px-3 sm:px-4 py-1.5 rounded-full text-[10px] sm:text-xs md:text-sm font-black mb-4 sm:mb-6 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all uppercase tracking-wider cursor-default"
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-black shrink-0" /> Full-Stack Web Developer
          </motion.div>

          <h1 className="text-[clamp(2.15rem,8vw,6.5rem)] font-extrabold tracking-tight leading-[0.9] text-black font-sans uppercase mb-4 sm:mb-6">
            {headlineLines.map((line, lineIdx) => (
              <span key={lineIdx} className="block overflow-hidden">
                {line.map((word, wordIdx) => {
                  const isAnup = word === "ANUP.";
                  const isStuff = word === "STUFF";
                  return (
                    <motion.span
                      key={`${lineIdx}-${word}`}
                      initial={{ y: "110%", opacity: 0, rotate: 4 }}
                      animate={booting ? {} : { y: "0%", opacity: 1, rotate: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 220,
                        damping: 18,
                        delay: 0.2 + lineIdx * 0.18 + wordIdx * 0.07,
                      }}
                      className={`inline-block mr-[0.18em] last:mr-0 ${isAnup
                        ? "underline decoration-punch-red decoration-wavy decoration-2"
                        : ""
                        } ${isStuff
                          ? "bg-electric-lime px-1.5 sm:px-3 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] cursor-default transition-none hover:scale-[1.04] hover:-rotate-2"
                          : ""
                        }`}
                    >
                      {word}
                    </motion.span>
                  );
                })}
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ y: 24, opacity: 0 }}
            animate={booting ? {} : { y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 22, delay: 0.85 }}
            className="max-w-xl text-sm sm:text-base md:text-lg lg:text-xl font-medium text-gray-800 font-mono mb-6 sm:mb-8 px-1 sm:px-0"
          >
            3+ years of turning complex ideas into high-performance web applications.
            Obsessed with Core Web Vitals, dynamic animations, and seamless user experiences.
          </motion.p>

          {/* Mobile / tablet badge strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={booting ? {} : { opacity: 1, y: 0 }}
            transition={{ delay: 0.92, type: "spring", stiffness: 220, damping: 22 }}
            className="flex flex-wrap justify-center lg:justify-start gap-2 mb-6 sm:mb-8 xl:hidden max-w-lg"
          >
            {[
              { text: "97 CWV", color: "bg-electric-lime text-black" },
              { text: "16+ Apps", color: "bg-punch-red text-white" },
              { text: "React / Next", color: "bg-hyper-blue text-white" },
              { text: "MERN", color: "bg-yellow-400 text-black" },
            ].map((chip) => (
              <span
                key={chip.text}
                className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${chip.color}`}
              >
                {chip.text}
              </span>
            ))}
          </motion.div>

          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={booting ? {} : { y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 22, delay: 0.98 }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto flex-wrap"
          >
            <motion.a
              href="#projects"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full sm:w-auto group relative inline-flex items-center justify-center gap-2 sm:gap-3 bg-black text-white font-black text-sm sm:text-base md:text-lg px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border-2 border-black shadow-[5px_5px_0px_0px_rgba(255,77,77,1)] sm:shadow-[6px_6px_0px_0px_rgba(255,77,77,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(255,77,77,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all"
            >
              EXPLORE MY WORK
              <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-45 group-hover:scale-110 transition-transform duration-300" />
            </motion.a>

            {/* <motion.button
              type="button"
              onClick={openContact}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 bg-white text-black font-bold text-sm sm:text-base md:text-lg px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border-2 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] sm:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:bg-electric-lime hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all cursor-pointer"
            >
              LET&apos;S TALK
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
            </motion.button> */}

            <motion.a
              href="/Anup_Ashtankar_MERN_Resume_updated.pdf"
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="w-full sm:w-auto group inline-flex items-center justify-center gap-2 bg-white text-black font-bold text-sm sm:text-base md:text-lg px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border-2 border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] sm:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:bg-[#FCD12A] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all cursor-pointer"
            >
              RESUME
              <Download className="w-4 h-4 sm:w-5 sm:h-5 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
            </motion.a>
          </motion.div>
        </div>

        {/* Portrait */}
        <motion.div
          initial={{ opacity: 0, scale: 0.82, rotate: -6, y: 24 }}
          animate={booting ? {} : { opacity: 1, scale: 1, rotate: 0, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.35 }}
          className="relative order-1 lg:order-2 shrink-0 w-[min(58vw,220px)] sm:w-60 md:w-70 lg:w-80 xl:w-90"
        >
          <motion.div
            animate={
              booting
                ? {}
                : {
                  y: [0, -10, 0],
                  rotate: [0, 1.5, 0, -1.5, 0],
                }
            }
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
            className="relative w-full"
          >
            {/* Offset color block behind photo */}
            <div
              aria-hidden
              className="absolute top-2 left-2 right-0 bottom-0 sm:top-3 sm:left-3 rounded-2xl sm:rounded-3xl bg-punch-red border-2 border-black"
            />
            <div className="relative w-full overflow-hidden rounded-2xl sm:rounded-3xl border-[3px] sm:border-4 border-black bg-[#FCD12A] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] sm:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <Image
                src="/Images/picofme.png"
                alt="Anup — Full-Stack Web Developer"
                width={720}
                height={720}
                priority
                sizes="(max-width: 640px) 58vw, (max-width: 1024px) 280px, 360px"
                className="block w-full h-auto select-none"
              />
            </div>
          </motion.div>

          {/* Floating accent chip on photo */}
          <motion.div
            initial={{ opacity: 0, scale: 0, rotate: 12 }}
            animate={booting ? {} : { opacity: 1, scale: 1, rotate: 8 }}
            transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.9 }}
            className="absolute -bottom-2 -left-2 sm:-bottom-3 sm:-left-4 bg-electric-lime text-black border-2 border-black px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-[10px] sm:text-xs shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -rotate-6"
          >
            THAT&apos;S ME 👋
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll Down Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={booting ? {} : { opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.5 }}
        className="relative z-20 flex justify-between items-end gap-3 w-full max-w-7xl mx-auto font-mono text-[10px] sm:text-xs font-bold shrink-0"
      >
        <motion.div
          animate={{ y: [0, 4, 0] }}
          transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
          className="flex items-center gap-1.5 sm:gap-2 min-w-0"
        >
          <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-punch-red shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">SCROLL</span>
            <span className="hidden sm:inline">SCROLL TO DISCOVER EXPERIENCES</span>
          </span>
        </motion.div>
        <div className="shrink-0 hidden sm:block">
          <span>[ PUNE, MH, INDIA ]</span>
        </div>
      </motion.div>
    </section>
  );
}
