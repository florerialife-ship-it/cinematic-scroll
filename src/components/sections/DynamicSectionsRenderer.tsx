"use client";

import { useEffect } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import { DynamicVideoSection } from "@/components/sections/DynamicVideoSection";

export function DynamicSectionsRenderer() {
  const { dynamicProjects, updateProjectClipScenes, updateProjectClipCards } = useCinematic();

  useEffect(() => {
    const lenis = (window as any).__lenis;
    if (lenis && dynamicProjects.length > 0) {
      requestAnimationFrame(() => lenis.resize());
    }
  }, [dynamicProjects.length]);

  if (dynamicProjects.length === 0) return null;

  return (
    <>
      {dynamicProjects.map((project) =>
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
      )}
    </>
  );
}
