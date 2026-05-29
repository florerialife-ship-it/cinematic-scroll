"use client";

import { useEffect, useState } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import type { ActiveSection } from "@/lib/CinematicContext";

interface Slide {
  id: string;
  label: string;
  number: string;
  isDynamic?: boolean;
}

const staticSlides: Slide[] = [
  { id: "hero", label: "Video 1", number: "01" },
  { id: "cine", label: "Video 2", number: "02" },
];

export function TimelineBar() {
  const { config, activeSection, setActiveSection, dynamicProjects } = useCinematic();
  const [, setTick] = useState(0);

  // Re-render on scroll to update active section detection
  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    window.addEventListener("lenis-scroll", handler);
    return () => window.removeEventListener("lenis-scroll", handler);
  }, []);
  const g = config.global;

  // Build slides including dynamic clips
  const dynamicSlides: Slide[] = dynamicProjects.flatMap((proj, pi) =>
    proj.clips.map((clip, ci) => ({
      id: `dynamic-${proj.id}-${clip.id}`,
      label: proj.clips.length > 1 ? `${proj.name} · ${clip.name}` : proj.name,
      number: String(staticSlides.length + pi + ci + 1).padStart(2, "0"),
      isDynamic: true,
      projectId: proj.id,
      clipId: clip.id,
    }))
  );
  const slides = [...staticSlides, ...dynamicSlides];
  // Determine active section: check if a dynamic section is in view
  let activeId: string = activeSection;
  if (dynamicProjects.length > 0) {
    for (const proj of dynamicProjects) {
      for (const clip of proj.clips) {
        const el = document.getElementById(`dynamic-${proj.id}-${clip.id}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.left <= 100 && rect.right >= window.innerWidth - 100) {
            activeId = `dynamic-${proj.id}-${clip.id}`;
            break;
          }
        }
      }
    }
  }
  const activeIndex = slides.findIndex((s) => s.id === activeId);

  const scrollToSection = (id: string, isDynamic?: boolean, clipId?: string) => {
    const lenis = (window as unknown as Record<string, { scrollTo: (t: number | string, opts?: { duration?: number }) => void }>).__lenis;
    if (isDynamic) {
      const el = document.getElementById(id);
      if (el && lenis) {
        lenis.scrollTo(el.getBoundingClientRect().left + (lenis as unknown as { scroll: number }).scroll, { duration: 1.8 });
      } else if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    } else if (lenis) {
      if (id === "hero") {
        lenis.scrollTo(0, { duration: 1.8 });
      } else {
        lenis.scrollTo("#cinematic", { duration: 1.8 });
      }
    } else if (id === "hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.getElementById("cinematic")?.scrollIntoView({ behavior: "smooth" });
    }
    if (!isDynamic) setActiveSection(id as ActiveSection);
  };

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 pointer-events-none"
      aria-label="Línea de tiempo de secciones"
    >
      <div className="flex items-end justify-center pb-6">
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-zinc-950/80 backdrop-blur-xl px-5 py-3 shadow-2xl shadow-black/50"
          style={{ borderColor: `${g.accentColor}30` }}
        >
          {slides.map((slide, i) => {
            const isActive = slide.id === activeSection;
            const isPast = i < activeIndex;

            return (
              <div key={slide.id} className="flex items-center gap-1">
                {/* Connector line before (except first) */}
                {i > 0 && (
                  <div className="mx-1 h-px w-8 bg-white/10 relative">
                    <div
                      className="absolute inset-0 origin-left transition-transform duration-500"
                      style={{
                        backgroundColor: g.accentColor,
                        transform: isPast || isActive ? "scaleX(1)" : "scaleX(0)",
                        opacity: isPast || isActive ? 1 : 0,
                      }}
                    />
                  </div>
                )}

                {/* Dot + label */}
                <button
                  onClick={() => scrollToSection(slide.id, slide.isDynamic, slide.id)}
                  className="group flex items-center gap-2.5 transition-all duration-300"
                  title={`Ir a ${slide.label}`}
                >
                  {/* Number */}
                  <span
                    className={`font-mono text-[10px] tracking-wider transition-all duration-300 ${
                      isActive ? "text-foreground" : "text-zinc-600 group-hover:text-zinc-400"
                    }`}
                  >
                    {slide.number}
                  </span>

                  {/* Dot */}
                  <span
                    className={`relative flex h-3 w-3 items-center justify-center rounded-full transition-all duration-300 ${
                      isActive ? "scale-125" : "group-hover:scale-110"
                    }`}
                    style={{
                      backgroundColor: isActive || isPast ? g.accentColor : "rgba(255,255,255,0.1)",
                      boxShadow: isActive ? `0 0 12px ${g.accentColor}99` : "none",
                    }}
                  >
                    {isActive && (
                      <span
                        className="absolute inset-0 animate-ping rounded-full opacity-40"
                        style={{ backgroundColor: g.accentColor }}
                      />
                    )}
                  </span>

                  {/* Label - visible on active or hover */}
                  <span
                    className={`font-sans text-xs font-medium transition-all duration-300 whitespace-nowrap ${
                      isActive
                        ? "text-foreground opacity-100 max-w-[80px]"
                        : "text-zinc-500 opacity-0 max-w-0 overflow-hidden group-hover:opacity-100 group-hover:max-w-[80px]"
                    }`}
                  >
                    {slide.label}
                  </span>
                </button>
              </div>
            );
          })}

          {/* Progress indicator */}
          <div className="ml-3 flex items-center gap-2 pl-3 border-l border-white/10">
            <span className="font-mono text-[10px] text-zinc-600">
              {activeIndex + 1}/{slides.length}
            </span>
            <div className="flex gap-1">
              {slides.map((_, i) => (
                <div
                  key={i}
                  className="h-0.5 w-4 rounded-full transition-all duration-500"
                  style={{
                    backgroundColor: i <= activeIndex ? g.accentColor : "rgba(255,255,255,0.1)",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
