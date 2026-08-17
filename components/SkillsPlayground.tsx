"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Code2, Server, Database, Wrench, X, Sparkles, CheckCircle2 } from "lucide-react";

interface Skill {
  name: string;
  category: "frontend" | "backend" | "database" | "tools";
  highlight: string;
  color: string;
}

const categoryMeta = [
  { label: "Frontend", icon: Code2, iconClass: "text-blue-600" },
  { label: "Backend", icon: Server, iconClass: "text-green-600" },
  { label: "Database", icon: Database, iconClass: "text-emerald-600" },
  { label: "Tools & DevOps", icon: Wrench, iconClass: "text-purple-600" },
];

export default function SkillsPlayground() {
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);

  const skills: Skill[] = [
    { name: "React.js", category: "frontend", highlight: "Built 16+ production web applications and responsive interfaces cut Figma turnaround by 20%.", color: "bg-cyan-300 text-black" },
    { name: "Next.js (App Router)", category: "frontend", highlight: "Achieved 97 Core Web Vitals score & 60% organic traffic growth on client marketing sites.", color: "bg-black text-white" },
    { name: "TypeScript", category: "frontend", highlight: "Engineered type-safe codebases for scalable CRM and B2B SaaS platforms.", color: "bg-blue-600 text-white" },
    { name: "Tailwind CSS", category: "frontend", highlight: "Crafted pixel-perfect design systems with zero bloat and high responsiveness.", color: "bg-teal-400 text-black" },
    { name: "Redux & Vite", category: "frontend", highlight: "Managed complex front-end state across multi-seat enterprise dynamic dashboards.", color: "bg-purple-500 text-white" },
    { name: "Node.js", category: "backend", highlight: "Architected RESTful APIs with JWT authentication and role-based access controls.", color: "bg-green-500 text-black" },
    { name: "Express.js", category: "backend", highlight: "Designed performant backends handling 100+ monthly leads and multi-tenant workflows.", color: "bg-gray-800 text-white" },
    { name: "REST API Design", category: "backend", highlight: "Engineered endpoints connecting multi-app systems spanning CRM, CMS & client dashboards.", color: "bg-orange-400 text-black" },
    { name: "JWT Auth & RBAC", category: "backend", highlight: "Implemented secure multi-seat access for platform admins, sales reps, and users.", color: "bg-red-500 text-white" },
    { name: "MongoDB", category: "database", highlight: "Designed scalable NoSQL schemas for solar lead tracking and real estate CRMs.", color: "bg-emerald-400 text-black" },
    { name: "PostgreSQL & MySQL", category: "database", highlight: "Wrote optimized relational queries & managed complex data schema syncs.", color: "bg-indigo-400 text-white" },
    { name: "Prisma ORM", category: "database", highlight: "Streamlined database migrations and type-safe backend queries.", color: "bg-sky-300 text-black" },
    { name: "Firebase", category: "database", highlight: "Utilized for rapid deployment, auth integrations, and hosting production portfolios.", color: "bg-yellow-400 text-black" },
    { name: "Docker", category: "tools", highlight: "Containerized MERN stack applications for seamless Linux cloud server deployments.", color: "bg-blue-500 text-white" },
    { name: "Linux Server Admin", category: "tools", highlight: "Basic server management, custom domain configuration, and SSL provisioning.", color: "bg-yellow-500 text-black" },
    { name: "Git & GitHub", category: "tools", highlight: "Managed version control across agile 5-developer teams using 3-week sprint cadences.", color: "bg-pink-500 text-white" },
    { name: "AI Workflows (Cursor/Copilot)", category: "tools", highlight: "Accelerated feature delivery by 50% while strictly enforcing high code standards.", color: "bg-electric-lime text-black" },
  ];

  return (
    <section id="skills" className="relative min-h-screen w-full bg-cream py-20 px-6 md:px-12 border-b-4 border-black select-none">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
          className="mb-12 text-center md:text-left"
        >
          <motion.div
            whileHover={{ scale: 1.05, rotate: -2 }}
            className="inline-flex items-center gap-2 bg-black text-electric-lime px-4 py-1.5 rounded-full font-mono text-xs font-bold mb-4 shadow-[3px_3px_0px_0px_rgba(255,77,77,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,77,77,1)] transition-all uppercase cursor-default"
          >
            <Sparkles className="w-4 h-4" /> Technical Toolkit
          </motion.div>
          <h2 className="text-4xl md:text-7xl font-extrabold tracking-tight text-black font-sans uppercase">
            THE TECH I{" "}
            <motion.span
              whileHover={{ rotate: -2, scale: 1.04 }}
              className="inline-block bg-electric-lime px-3 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            >
              BREAK & BUILD
            </motion.span>{" "}
            WITH.
          </h2>
          <p className="mt-4 font-mono text-base md:text-lg text-gray-700 max-w-2xl">
            Drag skills around or click any pill to inspect real-world metrics from my production builds.
          </p>
        </motion.div>

        <div className="flex flex-wrap gap-4 mb-8 font-mono text-xs font-bold">
          {categoryMeta.map((cat) => {
            const Icon = cat.icon;
            return (
              <motion.div
                key={cat.label}
                whileHover={{
                  scale: 1.06,
                  y: -2,
                  transition: { type: "spring", stiffness: 400, damping: 18 },
                }}
                className="flex items-center gap-1.5 bg-white border-2 border-black px-3 py-1.5 rounded-lg shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all cursor-default"
              >
                <Icon className={`w-4 h-4 ${cat.iconClass}`} /> {cat.label}
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", stiffness: 160, damping: 20 }}
          className="relative min-h-[420px] bg-white border-4 border-black rounded-3xl p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-wrap content-start gap-4 overflow-hidden bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]"
        >
          {skills.map((skill, idx) => (
            <motion.button
              key={skill.name}
              drag
              dragSnapToOrigin={false}
              dragElastic={0.15}
              initial={{ opacity: 0, scale: 0.5, y: 20 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 18,
                delay: idx * 0.03,
              }}
              whileHover={{
                scale: 1.08,
                rotate: idx % 2 === 0 ? 3 : -3,
                zIndex: 10,
              }}
              whileTap={{ scale: 0.94, rotate: 0 }}
              onClick={() => setSelectedSkill(skill)}
              className={`px-5 py-3 rounded-2xl border-3 border-black font-black text-sm md:text-base shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none cursor-grab active:cursor-grabbing transition-shadow ${skill.color}`}
            >
              {skill.name}
            </motion.button>
          ))}
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedSkill && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedSkill(null)}
          >
            <motion.div
              initial={{ scale: 0.7, y: 40, rotate: -3 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              exit={{ scale: 0.8, y: 20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-black text-white border-4 border-electric-lime rounded-2xl p-6 shadow-[10px_10px_0px_0px_rgba(204,255,0,1)] font-mono"
            >
              <div className="flex justify-between items-center border-b-2 border-gray-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-red-500 inline-block" />
                  <span className="h-3 w-3 rounded-full bg-yellow-500 inline-block" />
                  <span className="h-3 w-3 rounded-full bg-green-500 inline-block" />
                  <span className="text-xs text-gray-400 ml-2">skill_inspector.sh</span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.15, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setSelectedSkill(null)}
                  className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-electric-lime text-lg font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{selectedSkill.name}</span>
                </div>
                <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl text-sm leading-relaxed text-gray-200">
                  <p className="text-gray-400 text-xs mb-2">$ cat production_impact.log</p>
                  &quot;{selectedSkill.highlight}&quot;
                </div>
                <div className="text-right">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedSkill(null)}
                    className="bg-electric-lime text-black font-extrabold px-5 py-2.5 rounded-lg text-xs uppercase border-2 border-black shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,255,255,1)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
                  >
                    CLOSE TERMINAL
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
