"use client";

import React from "react";
import { motion } from "framer-motion";
import { ExternalLink, Zap, Sparkles, Layers } from "lucide-react";

export default function SpatialProjects() {
    const projects = [
        {
            title: "SambhavPro",
            category: "Solar Lead Platform & CRM",
            description: "Multi-app architecture with marketing site, CRM, and custom CMS supporting 100+ monthly leads with role-based access[cite: 1].",
            metrics: ["<3s Load Speed", "100+ Leads/Mo", "RBAC Auth"],
            tech: ["Next.js", "React", "Node.js", "MongoDB"],
            link: "https://sambhavpro.com",
            accent: "from-electric-lime to-emerald-400",
        },
        {
            title: "Connect360",
            category: "B2B Business Platform",
            description: "B2B ecosystem supporting sales pipeline tracking and automated business updates for 130+ monthly visitors[cite: 1].",
            metrics: ["130+ Monthly Visitors", "Workflow Automation"],
            tech: ["Next.js", "Express", "REST APIs"],
            link: "https://connect360.in",
            accent: "from-cyan-400 to-hyper-blue",
        },
        {
            title: "Bullseye Pro Solutions",
            category: "Real Estate Marketplace",
            description: "Property-listing platform with developer showcase and self-managed custom CMS eliminating dev dependency[cite: 1].",
            metrics: ["70+ Listings", "30+ Inquiries/Mo"],
            tech: ["Next.js", "Node.js", "Custom CMS"],
            link: "https://bullseyeprosol.com",
            accent: "from-punch-red to-pink-500",
        },
    ];

    return (
        <section className="relative w-full bg-[#0d0d11] text-white py-24 px-6 md:px-12 border-b border-white/10 select-none overflow-hidden">

            <div className="max-w-7xl mx-auto mb-16 text-center md:text-left">
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-xl border border-white/20 px-4 py-1.5 rounded-full font-mono text-xs font-bold text-electric-lime mb-4">
                    <Sparkles className="w-4 h-4" /> Volumetric Interfaces
                </div>
                <h2 className="text-4xl md:text-7xl font-extrabold tracking-tight font-sans uppercase">
                    SPATIAL <span className="text-transparent bg-clip-text bg-gradient-to-r from-electric-lime to-cyan-400">PROJECT DECK</span>
                </h2>
            </div>

            {/* Spatial Glass Windows Stack */}
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
                {projects.map((p, idx) => (
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        whileHover={{ y: -10, scale: 1.02 }}
                        transition={{ duration: 0.4, delay: idx * 0.1 }}
                        viewport={{ once: true }}
                        className="group relative bg-white/[0.04] backdrop-blur-2xl border border-white/15 rounded-3xl p-8 flex flex-col justify-between shadow-[0_15px_40px_rgba(0,0,0,0.6)] hover:border-white/40 transition-all"
                    >
                        {/* Top Bar Glass Visual */}
                        <div className="flex justify-between items-center mb-6">
                            <span className="font-mono text-xs font-bold text-gray-400">VISION_OS_WIN_0{idx + 1}</span>
                            <div className="flex gap-1.5">
                                <span className="w-3 h-3 rounded-full bg-white/20" />
                                <span className="w-3 h-3 rounded-full bg-white/20" />
                                <span className="w-3 h-3 rounded-full bg-electric-lime" />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <span className={`text-xs font-mono font-bold uppercase tracking-wider bg-gradient-to-r ${p.accent} text-black px-3 py-1 rounded-full inline-block`}>
                                {p.category}
                            </span>

                            <h3 className="text-3xl font-black font-sans uppercase text-white group-hover:text-electric-lime transition-colors">
                                {p.title}
                            </h3>

                            <p className="font-mono text-xs text-gray-300 leading-relaxed">
                                {p.description}
                            </p>

                            <div className="flex flex-wrap gap-2 pt-2">
                                {p.metrics.map((m, i) => (
                                    <span key={i} className="bg-black/60 border border-white/20 px-2.5 py-1 rounded-lg text-[10px] font-mono text-electric-lime font-bold">
                                        ⚡ {m}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="pt-8 border-t border-white/10 mt-6 flex justify-between items-center">
                            <div className="flex gap-1">
                                {p.tech.map((t, i) => (
                                    <span key={i} className="text-[10px] font-mono text-gray-400 bg-white/5 px-2 py-0.5 rounded">
                                        {t}
                                    </span>
                                ))}
                            </div>

                            <a
                                href={p.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-3 bg-white/10 rounded-xl hover:bg-electric-lime hover:text-black transition-colors"
                            >
                                <ExternalLink className="w-4 h-4" />
                            </a>
                        </div>
                    </motion.div>
                ))}
            </div>
        </section>
    );
}