import { CinematicProvider } from "@/lib/CinematicContext";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { EditorSidebar } from "@/components/editor/EditorSidebar";
import { TimelineBar } from "@/components/ui/TimelineBar";
import { Navbar } from "@/components/ui/Navbar";
import { Hero } from "@/components/sections/Hero";
import { CinematicReveal } from "@/components/sections/CinematicReveal";
import { DynamicSectionsRenderer } from "@/components/sections/DynamicSectionsRenderer";

export default function Home() {
  return (
    <CinematicProvider>
      {/* Horizontal scroll container */}
      <SmoothScrollProvider>
        <Hero />
        <CinematicReveal />
        <DynamicSectionsRenderer />
        <footer
          id="footer"
          className="flex w-[60vw] flex-shrink-0 items-center justify-center border-t border-white/5 px-6 py-12 font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-600"
        >
          Cinematic Scroll &mdash; Hecho con Next.js
        </footer>
      </SmoothScrollProvider>

      {/* Fixed overlays — outside scrollable area */}
      <Navbar />
      <EditorSidebar />
      <TimelineBar />
    </CinematicProvider>
  );
}
