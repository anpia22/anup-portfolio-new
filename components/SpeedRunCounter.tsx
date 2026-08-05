"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Gauge, Zap, Flame, Rocket, Cpu } from "lucide-react";

function AnimatedValue({
  value,
  inView,
}: {
  value: string;
  inView: boolean;
}) {
  const numeric = parseInt(value.replace(/[^0-9]/g, ""), 10);
  const prefix = value.startsWith("+") ? "+" : "";
  const suffix = value.replace(/[0-9+]/g, "");
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || Number.isNaN(numeric)) return;
    let frame = 0;
    const frames = 28;
    const id = setInterval(() => {
      frame += 1;
      const progress = Math.min(frame / frames, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numeric * eased));
      if (frame >= frames) clearInterval(id);
    }, 28);
    return () => clearInterval(id);
  }, [inView, numeric]);

  if (Number.isNaN(numeric)) return <>{value}</>;
  return (
    <>
      {prefix}
      {display}
      {suffix}
    </>
  );
}

export default function SpeedRunCounter() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: "-80px" });

  const stats = [
    { label: "Core Web Vitals", value: "97", icon: Gauge, color: "text-electric-lime" },
    { label: "Organic Traffic Growth", value: "+60%", icon: Zap, color: "text-punch-red" },
    { label: "Production Apps Built", value: "16+", icon: Rocket, color: "text-hyper-blue" },
    { label: "Feature Delivery Speed", value: "+50%", icon: Cpu, color: "text-yellow-400" },
  ];

  return (
    <section
      ref={sectionRef}
      className="relative w-full bg-cream py-20 px-6 md:px-12 border-b-4 border-black select-none"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", stiffness: 160, damping: 20 }}
          className="bg-black text-white border-4 border-black rounded-3xl p-8 md:p-16 shadow-[12px_12px_0px_0px_rgba(204,255,0,1)] relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(#333_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none opacity-50" />

          <motion.div
            aria-hidden
            animate={{ rotate: [0, 8, -6, 0], scale: [1, 1.08, 0.96, 1] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-electric-lime/20 blur-2xl pointer-events-none"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <motion.div
                whileHover={{ scale: 1.05, rotate: -2 }}
                className="inline-flex items-center gap-2 bg-electric-lime text-black px-4 py-1 rounded-full font-mono text-xs font-bold uppercase shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_0px_rgba(255,255,255,1)] transition-all cursor-default"
              >
                <Flame className="w-4 h-4 fill-black" /> Speed Obsessed
              </motion.div>

              <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight font-sans uppercase leading-none">
                BUILT FOR{" "}
                <span className="text-electric-lime underline underline-offset-4 decoration-punch-red">
                  MAXIMUM
                </span>{" "}
                SPEED.
              </h2>

              <p className="font-mono text-sm md:text-base text-gray-300 leading-relaxed">
                Slow sites kill conversions. I design and optimize every application using Next.js App Router, clean asset delivery, and lightweight REST APIs to guarantee smooth experiences.
              </p>

              <motion.div
                whileHover={{ scale: 1.02, x: 4 }}
                className="p-4 bg-gray-900 border-2 border-electric-lime rounded-2xl font-mono text-xs text-electric-lime"
              >
                <p>&gt; Lighthouse Audit: Performance [97/100]</p>
                <p>&gt; First Contentful Paint: &lt; 0.8s</p>
                <p>&gt; Clean Architecture: Dockerized & Production Ready</p>
              </motion.div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              {stats.map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, scale: 0.85, y: 20 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 18,
                      delay: idx * 0.1,
                    }}
                    viewport={{ once: true }}
                    whileHover={{
                      scale: 1.05,
                      y: -6,
                      rotate: idx % 2 === 0 ? 2 : -2,
                    }}
                    className="bg-gray-900 border-2 border-white rounded-2xl p-6 flex flex-col justify-between shadow-[5px_5px_0px_0px_rgba(255,255,255,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(255,255,255,1)] hover:border-electric-lime transition-colors group cursor-default"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <Icon
                        className={`w-6 h-6 ${stat.color} group-hover:scale-125 group-hover:rotate-12 transition-transform`}
                      />
                      <span className="font-mono text-[10px] text-gray-500 font-black">
                        METRIC_0{idx + 1}
                      </span>
                    </div>

                    <div>
                      <div
                        className={`text-4xl md:text-5xl font-black font-sans tracking-tight mb-1 ${stat.color}`}
                      >
                        <AnimatedValue value={stat.value} inView={inView} />
                      </div>
                      <div className="font-mono text-xs font-bold text-gray-300 uppercase">
                        {stat.label}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
