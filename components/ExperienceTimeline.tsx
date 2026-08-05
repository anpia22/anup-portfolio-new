"use client";

import React, { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Briefcase, Calendar, MapPin, Sparkles, CheckCircle2 } from "lucide-react";

interface TimelineItem {
  company: string;
  role: string;
  period: string;
  location: string;
  type: string;
  badgeColor: string;
  highlights: string[];
}

export default function ExperienceTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end end"],
  });

  const scaleY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const experiences: TimelineItem[] = [
    {
      company: "Digitalize The Globe",
      role: "Full-Stack Web Developer",
      period: "Nov 2025 – Present",
      location: "Pune, India",
      type: "Full-time",
      badgeColor: "bg-electric-lime text-black",
      highlights: [
        "Shipped full-stack web applications end-to-end across real estate, solar, EdTech, and B2B SaaS clients, owning 5 concurrent projects.",
        "Architected CRM and CMS platforms (SambhavPro & Bullseye Pro Solutions) with RBAC, lead management, and billing dashboards for 20+ active users.",
        "Achieved a 97 Core Web Vitals score and a 60% increase in organic traffic using Next.js App Router.",
        "Accelerated feature delivery by 50% using AI-assisted workflows (Cursor, GitHub Copilot).",
      ],
    },
    {
      company: "ILA for Placements",
      role: "Junior Software Developer",
      period: "Feb 2025 – Nov 2025",
      location: "Remote",
      type: "Full-time",
      badgeColor: "bg-punch-red text-white",
      highlights: [
        "Developed responsive React.js front-ends and Node.js backend features for 2 client web applications.",
        "Integrated REST APIs and JWT authentication, converting Figma designs into pixel-perfect UI and cutting turnaround time by 20%.",
        "Collaborated in an agile team of 5 developers across 3-week sprints.",
      ],
    },
    {
      company: "Self-Employed",
      role: "Full-Stack Developer (Freelance)",
      period: "Jan 2022 – Feb 2025",
      location: "Remote",
      type: "Full-time",
      badgeColor: "bg-hyper-blue text-white",
      highlights: [
        "Built and deployed 4+ full-stack web applications for clients in property, renewable-energy, and education sectors using React & Node.js.",
        "Shipped an interactive portfolio website for independent artists, increasing inquiry and visibility rates by 50%.",
        "Owned the complete product lifecycle from initial scoping to cloud server deployment and client handoff.",
      ],
    },
  ];

  return (
    <section
      id="experience"
      ref={containerRef}
      className="relative w-full bg-black text-white py-24 px-6 md:px-12 border-b-4 border-black select-none overflow-hidden"
    >
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
          className="mb-20 text-center md:text-left"
        >
          <motion.div
            whileHover={{ scale: 1.05, rotate: -2 }}
            className="inline-flex items-center gap-2 bg-electric-lime text-black px-4 py-1.5 rounded-full font-mono text-xs font-bold mb-4 shadow-[3px_3px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,255,255,1)] transition-all uppercase cursor-default"
          >
            <Sparkles className="w-4 h-4" /> Career Progress
          </motion.div>
          <h2 className="text-4xl md:text-7xl font-extrabold tracking-tight font-sans uppercase">
            PROOF OF{" "}
            <motion.span
              whileHover={{ rotate: 2, scale: 1.04 }}
              className="inline-block bg-electric-lime text-black px-3 border-2 border-white shadow-[4px_4px_0px_0px_rgba(255,255,255,1)]"
            >
              WORK
            </motion.span>
          </h2>
          <p className="mt-4 font-mono text-base md:text-lg text-gray-400 max-w-2xl">
            A chronological timeline of building production systems, scaling traffic, and shipping code.
          </p>
        </motion.div>

        <div className="relative">
          <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-1 bg-gray-800 -translate-x-1/2 rounded-full hidden sm:block">
            <motion.div
              style={{ scaleY, transformOrigin: "top" }}
              className="w-full bg-electric-lime h-full shadow-[0_0_15px_#CCFF00]"
            />
          </div>

          <div className="space-y-16">
            {experiences.map((exp, idx) => {
              const isEven = idx % 2 === 0;
              return (
                <motion.div
                  key={exp.company}
                  initial={{ opacity: 0, y: 40, x: isEven ? 20 : -20 }}
                  whileInView={{ opacity: 1, y: 0, x: 0 }}
                  transition={{ type: "spring", stiffness: 160, damping: 20, delay: idx * 0.08 }}
                  viewport={{ once: true, margin: "-40px" }}
                  className={`relative flex flex-col md:flex-row items-center ${
                    isEven ? "md:flex-row-reverse" : ""
                  }`}
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 8 }}
                    className="absolute left-4 md:left-1/2 -translate-x-1/2 z-20 hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-black border-4 border-electric-lime shadow-[0_0_10px_#CCFF00] cursor-default"
                  >
                    <Briefcase className="w-4 h-4 text-electric-lime" />
                  </motion.div>

                  <div className="w-full md:w-[45%] pl-8 md:pl-0">
                    <motion.div
                      whileHover={{ y: -6, rotate: isEven ? 1 : -1 }}
                      transition={{ type: "spring", stiffness: 280, damping: 18 }}
                      className="bg-gray-900 border-4 border-white rounded-3xl p-6 md:p-8 shadow-[8px_8px_0px_0px_rgba(204,255,0,1)] hover:shadow-[12px_12px_0px_0px_rgba(204,255,0,1)] transition-shadow"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 font-mono text-xs">
                        <motion.span
                          whileHover={{ scale: 1.06 }}
                          className={`px-3 py-1 rounded-full font-black uppercase border border-black shadow-[2px_2px_0px_0px_rgba(255,255,255,0.3)] ${exp.badgeColor}`}
                        >
                          {exp.company}
                        </motion.span>
                        <div className="flex items-center gap-1 text-gray-400">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{exp.period}</span>
                        </div>
                      </div>

                      <h3 className="text-2xl font-black font-sans uppercase mb-1 text-white">
                        {exp.role}
                      </h3>
                      <div className="flex items-center gap-1 font-mono text-xs text-electric-lime mb-6">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>
                          {exp.location} • {exp.type}
                        </span>
                      </div>

                      <ul className="space-y-3 font-mono text-xs md:text-sm text-gray-300">
                        {exp.highlights.map((h, i) => (
                          <motion.li
                            key={i}
                            initial={{ opacity: 0, x: -8 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.1 + i * 0.06 }}
                            className="flex items-start gap-2.5"
                          >
                            <CheckCircle2 className="w-4 h-4 text-electric-lime shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </motion.li>
                        ))}
                      </ul>
                    </motion.div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
