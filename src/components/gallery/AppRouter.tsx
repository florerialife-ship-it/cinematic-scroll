"use client";

import { useState, useCallback, useEffect } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import { Gallery } from "@/components/gallery/Gallery";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { EditorSidebar } from "@/components/editor/EditorSidebar";
import { TimelineBar } from "@/components/ui/TimelineBar";
import { Navbar } from "@/components/ui/Navbar";
import { Hero } from "@/components/sections/Hero";
import { CinematicReveal } from "@/components/sections/CinematicReveal";
import { DynamicVideoSection } from "@/components/sections/DynamicVideoSection";

export function AppRouter() {
  const [mode, setMode] = useState<"gallery" | "viewer">("gallery");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const { dynamicProjects, updateProjectClipScenes, updateProjectClipCards } = useCinematic();

  const handleOpenProject = useCallback((projectId: string) => {
    setActiveProjectId(projectId);
    setMode("viewer");
  }, []);

  const handleBackToGallery = useCallback(() => {
    setMode("gallery");
    setActiveProjectId(null);
  }, []);

  // Force Lenis resize whenever total clip count changes
  const totalClips = dynamicProjects.reduce((s, p) => s + p.clips.length, 0);
  useEffect(() => {
    const lenis = (window as any).__lenis;
    if (lenis && mode === "viewer") {
      requestAnimationFrame(() => lenis.resize());
      setTimeout(() => lenis.resize(), 300);
    }
  }, [totalClips, mode]);

  const isBuiltin = activeProjectId === "hero" || activeProjectId === "cine" || !activeProjectId;
  const activeProject = activeProjectId?.startsWith("dynamic-")
    ? dynamicProjects.find((p) => `dynamic-${p.id}` === activeProjectId)
    : null;

  return (
    <>
      {mode === "gallery" ? (
        <Gallery onOpenProject={handleOpenProject} />
      ) : (
        <>
          <SmoothScrollProvider>
            {isBuiltin ? (
              <>
                <Hero />
                <CinematicReveal />
                <DynamicProjectsRenderer />
              </>
            ) : activeProject ? (
              <>
                {activeProject.clips.map((clip, i) => (
                  <DynamicVideoSection
                    key={clip.id}
                    clip={clip}
                    index={i}
                    projectId={activeProject.id}
                    onUpdateScenes={updateProjectClipScenes}
                    onUpdateCards={updateProjectClipCards}
                  />
                ))}
              </>
            ) : null}
            <footer
              id="footer"
              className="flex w-[60vw] flex-shrink-0 items-center justify-between border-t border-white/5 px-6 py-12 font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-600"
            >
              <span>Cinematic Scroll &mdash; Hecho con Next.js</span>
              <button
                onClick={handleBackToGallery}
                className="rounded-full border border-white/15 px-4 py-2 text-zinc-400 hover:text-foreground hover:border-white/30 transition-colors"
              >
                ← Galería
              </button>
            </footer>
          </SmoothScrollProvider>

          <Navbar />
          <EditorSidebar />
          <TimelineBar />
        </>
      )}
    </>
  );
}

function DynamicProjectsRenderer() {
  const { dynamicProjects, updateProjectClipScenes, updateProjectClipCards } = useCinematic();
  if (dynamicProjects.length === 0) return null;

  useEffect(() => {
    const lenis = (window as any).__lenis;
    if (lenis) requestAnimationFrame(() => lenis.resize());
  }, [dynamicProjects.length]);

  return (
    <>
      {dynamicProjects.map((project) => (
        project.clips.map((clip, i) => (
          <DynamicVideoSection
            key={clip.id}
            clip={clip}
            index={i}
            projectId={project.id}
            onUpdateScenes={updateProjectClipScenes}
            onUpdateCards={updateProjectClipCards}
          />
        ))
      ))}
    </>
  );
}
