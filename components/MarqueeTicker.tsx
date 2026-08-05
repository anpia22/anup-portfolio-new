"use client";

import React from "react";
import { motion } from "framer-motion";

export default function MarqueeTicker() {
  const tickerItems = [
    "MERN STACK DEVELOPER",
    "⚡ 97 CORE WEB VITALS",
    "🚀 60% ORGANIC TRAFFIC BOOST",
    "📦 16+ SHIPPED APPS",
    "⚛️ NEXT.JS & REACT.JS",
    "🐳 DOCKER & REST APIs",
    "🔥 JWT & RBAC AUTH",
  ];

  const loop = [...tickerItems, ...tickerItems, ...tickerItems];

  return (
    <section className="relative w-full bg-black py-12 overflow-hidden border-b-4 border-black select-none">
      <div className="group/marquee flex whitespace-nowrap overflow-hidden bg-electric-lime py-3 transform -rotate-1 border-y-4 border-black shadow-[0px_4px_0px_0px_rgba(0,0,0,1)] cursor-default">
        <motion.div
          animate={{ x: [0, -1000] }}
          transition={{
            repeat: Infinity,
            ease: "linear",
            duration: 15,
          }}
          className="flex items-center gap-8 font-extrabold text-2xl md:text-3xl text-black tracking-wider uppercase font-sans group-hover/marquee:[animation-play-state:paused]"
          whileHover={{ scale: 1.01 }}
        >
          {loop.map((text, idx) => (
            <motion.div
              key={`top-${idx}`}
              whileHover={{ scale: 1.12, y: -4, rotate: -2 }}
              className="flex items-center gap-8"
            >
              <span>{text}</span>
              <motion.span
                animate={{ rotate: [0, 20, -20, 0], scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2.4, delay: idx * 0.15 }}
                className="text-xl inline-block"
              >
                ★
              </motion.span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <div className="group/marquee2 flex whitespace-nowrap overflow-hidden bg-punch-red py-3 transform rotate-1 border-b-4 border-black mt-2 shadow-[0px_4px_0px_0px_rgba(0,0,0,1)] cursor-default">
        <motion.div
          animate={{ x: [-1000, 0] }}
          transition={{
            repeat: Infinity,
            ease: "linear",
            duration: 18,
          }}
          className="flex items-center gap-8 font-extrabold text-2xl md:text-3xl text-white tracking-wider uppercase font-sans"
          whileHover={{ scale: 1.01 }}
        >
          {loop.map((text, idx) => (
            <motion.div
              key={`bot-${idx}`}
              whileHover={{ scale: 1.12, y: -4, rotate: 2 }}
              className="flex items-center gap-8"
            >
              <span>{text}</span>
              <motion.span
                animate={{ y: [0, -4, 0] }}
                transition={{ repeat: Infinity, duration: 1.2, delay: idx * 0.1 }}
                className="text-xl inline-block"
              >
                ⚡
              </motion.span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
