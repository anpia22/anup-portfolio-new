// Server Component — NO "use client" so Next.js renders real HTML for crawlers
import MarqueeTicker from "@/components/MarqueeTicker";
import SkillsPlayground from "@/components/SkillsPlayground";
import Projects from "@/components/Projects";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import SpeedRunCounter from "@/components/SpeedRunCounter";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ContactModal from "@/components/ContactModal";
import { ContactModalProvider } from "@/components/ContactModalContext";
import Hero from "@/components/Hero";

export default function Home() {
  return (
    <ContactModalProvider>
      <main className="min-h-screen bg-cream font-sans antialiased overflow-x-hidden">
        <Navbar />
        <Hero />
        <MarqueeTicker />
        <SkillsPlayground />
        <Projects />
        <ExperienceTimeline />
        <SpeedRunCounter />
        <Contact />
        <Footer />
        <ContactModal />
      </main>
    </ContactModalProvider>
  );
}
