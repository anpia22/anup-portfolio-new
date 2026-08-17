"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Terminal, Sparkles, Zap, Layers } from "lucide-react";

export default function SpatialHero() {
    const cardRef = useRef<HTMLDivElement>(null);

    // Motion values for 3D Cursor Parallax
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    // Smooth springs for spatial tilt effect
    const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [15, -15]), { stiffness: 150, damping: 20 });
    const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-15, 15]), { stiffness: 150, damping: 20 });

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;

        const xPct = (e.clientX - rect.left) / width - 0.5;
        const yPct = (e.clientY - rect.top) / height - 0.5;

        mouseX.set(xPct);
        mouseY.set(yPct);
    };

    const handleMouseLeave = () => {
        mouseX.set(0);
        mouseY.set(0);
    };

    return (
        <section
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative min-h-screen w-full bg-[#0a0a0c] text-white overflow-hidden flex flex-col justify-between p-6 md:p-12 select-none perspective-1000"
        >
            {/* Spatial Ambient Lighting Orbs */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-cyan-500/20 via-electric-lime/30 to-purple-600/20 rounded-full blur-[120px] pointer-events-none animate-pulse" />
            <div className="absolute bottom-10 right-10 w-[350px] h-[350px] bg-punch-red/20 rounded-full blur-[100px] pointer-events-none" />

            {/* Spatial Grid Canvas background */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

            {/* Spatial Glass Header Navigation */}
            <nav className="relative z-30 flex justify-between items-center w-full max-w-7xl mx-auto">
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-2xl border border-white/20 px-5 py-2.5 rounded-full text-xs font-mono shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]">
                    <Terminal className="w-4 h-4 text-electric-lime" />
                    <span className="font-bold tracking-tight">ANUP_ASHTANKAR // SPATIAL_OS</span>
                </div>

                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full font-mono text-xs text-electric-lime shadow-inner">
                    <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-electric-lime opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-electric-lime"></span>
                    </span>
                    AVAILABLE FOR HIGH-IMPACT ROLES
                </div>
            </nav>

            {/* 3D Floating Spatial Stage Container */}
            <motion.div
                ref={cardRef}
                style={{
                    rotateX,
                    rotateY,
                    transformStyle: "preserve-3d",
                }}
                className="relative z-20 max-w-5xl mx-auto my-auto w-full bg-white/[0.03] backdrop-blur-3xl border border-white/20 rounded-[40px] p-8 md:p-16 shadow-[0_20px_80px_rgba(0,0,0,0.8)] border-t-white/30"
            >
                {/* Floating Background Layer within 3D Space */}
                <div
                    style={{ transform: "translateZ(30px)" }}
                    className="flex flex-col items-center text-center space-y-6"
                >
                    {/* Spatial Badge */}
                    <div className="inline-flex items-center gap-2 bg-gradient-to-r from-electric-lime to-green-400 text-black font-black px-4 py-1.5 rounded-full text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(204,255,0,0.4)]">
                        <Sparkles className="w-4 h-4 fill-black" /> Spatial Web Developer
                    </div>

                    {/* Dynamic Headline with Depth */}
                    <h1
                        style={{ transform: "translateZ(50px)" }}
                        className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tight font-sans uppercase leading-none bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-white/40 drop-shadow-2xl"
                    >
                        HI, I'M <span className="text-electric-lime">ANUP</span>.
                        <br />
                        BUILDING BEYOND
                        <br />
                        FLAT SCREENS.
                    </h1>

                    {/* Spatial Paragraph */}
                    <p
                        style={{ transform: "translateZ(30px)" }}
                        className="max-w-xl font-mono text-sm md:text-base text-gray-300 leading-relaxed"
                    >
                        3+ years engineering high-performance web systems (React, Next.js, MERN). Crafting immersive spatial UIs with 97 Core Web Vitals performance[cite: 1].
                    </p>

                    {/* Interactive Floating Spatial Action Controls */}
                    <div
                        style={{ transform: "translateZ(60px)" }}
                        className="flex flex-col sm:flex-row items-center gap-4 pt-4 w-full justify-center"
                    >
                        <a
                            href="#projects"
                            className="group relative inline-flex items-center justify-center gap-3 bg-electric-lime text-black font-extrabold text-base px-8 py-4 rounded-2xl shadow-[0_0_30px_rgba(204,255,0,0.5)] hover:bg-white transition-all duration-300"
                        >
                            <span>EXPLORE SPATIAL WORK</span>
                            <ArrowUpRight className="w-5 h-5 group-hover:rotate-45 transition-transform" />
                        </a>

                        <a
                            href="#contact"
                            className="inline-flex items-center justify-center gap-2 bg-white/10 backdrop-blur-xl border border-white/20 text-white font-bold text-base px-8 py-4 rounded-2xl hover:bg-white/20 transition-all"
                        >
                            INITIALIZE CONTACT
                        </a>
                    </div>
                </div>

                {/* 3D Draggable Floating Spatial Pills floating in front */}
                <motion.div
                    style={{ transform: "translateZ(80px)" }}
                    className="absolute -top-6 -left-6 hidden md:flex items-center gap-2 bg-black/60 border border-electric-lime/50 backdrop-blur-2xl text-electric-lime px-4 py-2 rounded-2xl font-mono text-xs font-bold shadow-2xl"
                >
                    <Zap className="w-4 h-4 text-electric-lime" />
                    <span>97 Core Web Vitals[cite: 1]</span>
                </motion.div>

                <motion.div
                    style={{ transform: "translateZ(90px)" }}
                    className="absolute -bottom-6 -right-6 hidden md:flex items-center gap-2 bg-black/60 border border-punch-red/50 backdrop-blur-2xl text-white px-4 py-2 rounded-2xl font-mono text-xs font-bold shadow-2xl"
                >
                    <Layers className="w-4 h-4 text-punch-red" />
                    <span>16+ Shipped Platforms[cite: 1]</span>
                </motion.div>
            </motion.div>

            {/* Spatial Footer Bar Cue */}
            <div className="relative z-30 flex justify-between items-center w-full max-w-7xl mx-auto font-mono text-xs text-gray-400">
                <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                    <span>SPATIAL CANVAS MATRIX ACTIVE</span>
                </div>
                <div className="hidden md:block">
                    <span>PUNE, MH, INDIA[cite: 1]</span>
                </div>
            </div>
        </section>
    );
}