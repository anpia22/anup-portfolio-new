"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import { Zap, ArrowUpRight, CheckCircle2, Sparkles, GitBranch } from "lucide-react";
import { trackEvent } from "@/lib/firebase";

interface Project {
  id: number;
  title: string;
  category: string;
  description: string;
  metrics: string[];
  tech: string[];
  liveLink?: string;
  githubLink?: string;
  bgColor: string;
  textColor: string;
  accentBadge: string;
}

export default function Projects() {
  const containerRef = useRef<HTMLDivElement>(null);

  const projects: Project[] = [
    {
      id: 1,
      title: "SambhavPro",
      category: "Solar Lead Platform & CRM",
      description:
        "Multi-app architecture spanning a public marketing site, CRM, and custom CMS. Engineered real-time pipeline tracking, billing, and role-based multi-seat access processing 100+ leads per month.",
      metrics: ["< 3s Load Time", "100+ Monthly Leads", "Multi-Seat RBAC"],
      tech: ["Next.js", "React", "Vite", "Node.js", "Express", "MongoDB"],
      liveLink: "https://sambhavpro.com",
      bgColor: "bg-electric-lime",
      textColor: "text-black",
      accentBadge: "bg-black text-electric-lime",
    },
    {
      id: 2,
      title: "Connect360",
      category: "B2B Business Platform",
      description:
        "Comprehensive B2B platform with CRM/CMS modules supporting sales-pipeline tracking and automated workflows. Handles real-time client record sync and inquiry tracking.",
      metrics: ["130+ Monthly Visitors", "5 Active Businesses", "Real-Time Sync"],
      tech: ["Next.js", "Vite", "Node.js", "Express", "REST APIs"],
      liveLink: "https://connect360.in",
      bgColor: "bg-hyper-blue",
      textColor: "text-white",
      accentBadge: "bg-white text-hyper-blue",
    },
    {
      id: 3,
      title: "Bullseye Pro Solutions",
      category: "Real Estate Listing Platform",
      description:
        "Property-listing platform with developer showcase, blog, and lead-capture flows for 70+ listings. Features a self-managed custom CMS that eliminated developer dependency.",
      metrics: ["70+ Listings", "30+ Inquiries/Mo", "Zero Dev Dependency"],
      tech: ["Next.js", "Node.js", "Express", "Custom CMS"],
      liveLink: "https://bullseyeprosol.com",
      bgColor: "bg-punch-red",
      textColor: "text-white",
      accentBadge: "bg-black text-white",
    },
    {
      id: 4,
      title: "NA Plots Pune",
      category: "Real Estate Marketplace",
      description:
        "Property listing platform with multi-parameter search and filter-based browsing across 13+ listings, coupled with custom API integration.",
      metrics: ["Multi-Filter Search", "Fast Filtering", "Custom CMS"],
      tech: ["Next.js", "Node.js", "Express", "Custom CMS"],
      liveLink: "https://naplotsinpune.com",
      githubLink: "https://github.com/anpia22",
      bgColor: "bg-yellow-400",
      textColor: "text-black",
      accentBadge: "bg-black text-yellow-400",
    },
  ];

  return (
    <section
      ref={containerRef}
      id="projects"
      className="relative w-full bg-cream py-20 px-4 md:px-12 border-b-4 border-black select-none"
    >
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ type: "spring", stiffness: 180, damping: 22 }}
        className="max-w-7xl mx-auto mb-16 text-center md:text-left"
      >
        <motion.div
          whileHover={{ scale: 1.05, rotate: -2 }}
          className="inline-flex items-center gap-2 bg-black text-electric-lime px-4 py-1.5 rounded-full font-mono text-xs font-bold mb-4 shadow-[3px_3px_0px_0px_rgba(255,77,77,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,77,77,1)] transition-all uppercase cursor-default"
        >
          <Sparkles className="w-4 h-4" /> Production Showcase
        </motion.div>
        <h2 className="text-4xl md:text-7xl font-extrabold tracking-tight text-black font-sans uppercase">
          FEATURED{" "}
          <motion.span
            whileHover={{ rotate: 2, scale: 1.04 }}
            className="inline-block bg-punch-red text-white px-3 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          >
            PROJECTS
          </motion.span>
        </h2>
        <p className="mt-4 font-mono text-base md:text-lg text-gray-700 max-w-2xl">
          16+ production-grade digital products delivered. Scroll through selected full-stack systems built for real business impact.
        </p>
      </motion.div>

      <div className="max-w-6xl mx-auto space-y-12 md:space-y-24 pb-12">
        {projects.map((project, index) => (
          <ProjectCard key={project.id} project={project} index={index} total={projects.length} />
        ))}
      </div>
    </section>
  );
}

function ProjectCard({
  project,
  index,
  total,
}: {
  project: Project;
  index: number;
  total: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={cardRef}
      className="sticky top-24 w-full"
      style={{ zIndex: index + 1 }}
    >
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 20, delay: index * 0.08 }}
        viewport={{ once: true }}
        whileHover={{ y: -8 }}
        className={`w-full rounded-3xl border-4 border-black p-6 md:p-12 shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:shadow-[14px_14px_0px_0px_rgba(0,0,0,1)] transition-shadow duration-300 ${project.bgColor} ${project.textColor}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3">
              {/* <span
                className={`px-3 py-1 rounded-full font-mono text-xs font-black uppercase border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${project.accentBadge}`}
              >
                0{index + 1} / 0{total}
              </span> */}
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider bg-black/10 px-3 py-1 rounded-full border border-black/20">
                {project.category}
              </span>
            </div>

            <h3 className="text-3xl md:text-5xl font-black uppercase tracking-tight font-sans">
              {project.title}
            </h3>

            <p className="text-sm md:text-base font-mono leading-relaxed opacity-90">
              {project.description}
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              {project.metrics.map((metric, i) => (
                <motion.div
                  key={i}
                  whileHover={{ scale: 1.08, y: -3, rotate: i % 2 === 0 ? 2 : -2 }}
                  className="flex items-center gap-1.5 bg-black text-white px-3 py-1.5 rounded-lg text-xs font-mono font-bold shadow-[3px_3px_0px_0px_rgba(204,255,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(204,255,0,1)] transition-shadow cursor-default"
                >
                  <Zap className="w-3.5 h-3.5 text-electric-lime" />
                  {metric}
                </motion.div>
              ))}
            </div>

            <div className="pt-2">
              <p className="text-xs font-mono font-bold uppercase mb-2 opacity-75">STACK UTILIZED:</p>
              <div className="flex flex-wrap gap-2">
                {project.tech.map((t, i) => (
                  <motion.span
                    key={i}
                    whileHover={{ scale: 1.1, y: -2, rotate: -3 }}
                    className="bg-white/90 text-black border-2 border-black px-2.5 py-1 rounded-md text-xs font-mono font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-shadow cursor-default inline-block"
                  >
                    {t}
                  </motion.span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              {project.liveLink && (
                <motion.a
                  href={project.liveLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("select_content", {
                      content_type: "portfolio_project",
                      item_id: project.title.toLowerCase().replace(/\s+/g, "_"),
                      project_title: project.title,
                      action: "visit_live_site",
                    })
                  }
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="group inline-flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl font-bold text-sm border-2 border-black shadow-[6px_6px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:bg-white hover:text-black active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all"
                >
                  <span>VISIT LIVE SITE</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:rotate-45 group-hover:scale-110 transition-transform duration-300" />
                </motion.a>
              )}
              {project.githubLink && (
                <motion.a
                  href={project.githubLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("select_content", {
                      content_type: "portfolio_project",
                      item_id: project.title.toLowerCase().replace(/\s+/g, "_"),
                      project_title: project.title,
                      action: "view_source_code",
                    })
                  }
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="group inline-flex items-center gap-2 bg-white text-black px-6 py-3 rounded-xl font-bold text-sm border-2 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-black hover:text-white active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all"
                >
                  <GitBranch className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                  <span>VIEW CODE</span>
                </motion.a>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <motion.div
              whileHover={{ scale: 1.03, rotate: -1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="w-full h-64 md:h-80 bg-black/90 border-4 border-black rounded-2xl p-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between font-mono relative overflow-hidden group transition-shadow"
            >
              <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500 group-hover:scale-110 transition-transform" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500 group-hover:scale-110 transition-transform delay-75" />
                  <div className="w-3 h-3 rounded-full bg-green-500 group-hover:scale-110 transition-transform delay-150" />
                </div>
                <span className="text-[10px] text-gray-400 font-bold uppercase">
                  {project.title.toLowerCase()}.app
                </span>
              </div>

              <div className="space-y-2 text-xs text-green-400 my-auto">
                <p className="text-gray-400">$ status --check</p>
                <p className="flex items-center gap-2 text-white font-bold">
                  <CheckCircle2 className="w-4 h-4 text-electric-lime" /> Deployment Online
                </p>
                <p className="text-gray-300 text-[11px]">
                  &gt; REST APIs mapped & verified
                  <br />
                  &gt; SSL & Custom Domain Connected
                  <br />
                  &gt; Lighthouse Score: 97+
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest group-hover:text-electric-lime transition-colors">
                  ANUP ASHTANKAR ARCHITECTURE
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
