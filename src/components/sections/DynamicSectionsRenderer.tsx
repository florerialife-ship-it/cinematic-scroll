"use client";

import { useEffect } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import { DynamicVideoSection } from "@/components/sections/DynamicVideoSection";

export function DynamicSectionsRenderer() {
  const { dynamicClips } = useCinematic();

  // Notify Lenis to recalculate when content changes
  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: { resize: () => void } }).__lenis;
    if (lenis) {
      // Small delay to let DOM update first
      requestAnimationFrame(() => lenis.resize());
    }
  }, [dynamicClips.length]);

  if (dynamicClips.length === 0) return null;

  return (
    <>
      {dynamicClips.map((clip, i) => (
        <DynamicVideoSection key={clip.id} clip={clip} index={i} />
      ))}
    </>
  );
}
