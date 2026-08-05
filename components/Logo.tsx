"use client";

import React from "react";
import { motion } from "framer-motion";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

export default function Logo({
  className = "",
  showWordmark = true,
  size = "md",
}: LogoProps) {
  const markSize = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-12 h-12" : "w-10 h-10";
  const textSize = size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <a
      href="#top"
      className={`group inline-flex items-center gap-2.5 ${className}`}
      aria-label="Anup Ashtankar — Home"
    >
      <motion.div
        whileHover={{ rotate: -8, scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        className={`relative ${markSize} shrink-0`}
      >
        {/* Soft offset block */}
        <span
          aria-hidden
          className="absolute inset-0 translate-x-1 translate-y-1 rounded-xl bg-punch-red border-2 border-black"
        />
        <span className="relative flex h-full w-full items-center justify-center rounded-xl bg-electric-lime border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] group-hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] group-hover:translate-x-[1px] group-hover:translate-y-[1px] transition-all">
          <svg
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[70%] h-[70%]"
            aria-hidden
          >
            {/* Stylized A mark */}
            <path
              d="M16 4L26 26H21.2L19.1 20.5H12.9L10.8 26H6L16 4Z"
              fill="#121212"
            />
            <path d="M14.2 17.2H17.8L16 12.6L14.2 17.2Z" fill="#CCFF00" />
            {/* Accent spark */}
            <circle cx="25" cy="7" r="2.2" fill="#FF4D4D" stroke="#121212" strokeWidth="1.2" />
          </svg>
        </span>
      </motion.div>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-black uppercase tracking-tight text-black ${textSize} font-sans`}
          >
            anup<span className="text-punch-red">.</span>dev
          </span>
          <span className="font-mono text-[10px] font-bold text-gray-500 tracking-wider uppercase mt-0.5 hidden sm:block">
            full-stack builder
          </span>
        </div>
      )}
    </a>
  );
}
