"use client";

import { useCallback, useEffect, useState } from "react";

interface SectionInfo {
  sectionRef: React.RefObject<HTMLElement | null>;
  stopPoints: number[];
  label: string;
}

interface CardNavigatorProps {
  sections: SectionInfo[];
  visible?: boolean;
}

export function CardNavigator({ sections, visible = true }: CardNavigatorProps) {
  const [currentIndex, setCurrentIndex] = useState(-1);

  // Flatten all stop points with section info
  const allStops = sections.flatMap((sec, si) =>
    sec.stopPoints.map((progress) => ({ sectionIndex: si, progress }))
  );
  const totalStops = allStops.length;

  // Update current index based on scroll position
  useEffect(() => {
    const handler = () => {
      // Find which stop we're closest to
      let bestIdx = -1;
      let bestDist = Infinity;

      for (let i = 0; i < allStops.length; i++) {
        const stop = allStops[i];
        const sec = sections[stop.sectionIndex];
        const section = sec.sectionRef.current;
        if (!section) continue;

        const rect = section.getBoundingClientRect();
        const parentWidth = (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
        const scrollable = section.offsetWidth - parentWidth;
        if (scrollable <= 0) continue;

        const currentProgress = Math.min(1, Math.max(0, -rect.left / scrollable));
        const dist = Math.abs(currentProgress - stop.progress);

        // Only consider stops in sections that are reasonably visible
        const sectionVisible = rect.right > -200 && rect.left < window.innerWidth + 200;
        if (sectionVisible && dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== currentIndex && bestDist < 0.15) {
        setCurrentIndex(bestIdx);
      }
    };

    window.addEventListener("lenis-scroll", handler);
    handler();
    return () => window.removeEventListener("lenis-scroll", handler);
  }, [allStops, sections, currentIndex]);

  const goTo = useCallback((index: number) => {
    if (index < 0 || index >= totalStops) return;
    const lenis = (window as any).__lenis;
    if (!lenis) return;

    const stop = allStops[index];
    const sec = sections[stop.sectionIndex];
    const section = sec.sectionRef.current;
    if (!section) return;

    const parentWidth = (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
    const scrollable = section.offsetWidth - parentWidth;
    const rect = section.getBoundingClientRect();
    const currentScroll = lenis.scroll || 0;
    const sectionStart = currentScroll + rect.left;
    const targetScroll = sectionStart + stop.progress * scrollable;

    lenis.scrollTo(targetScroll, { duration: 7.0 });
  }, [allStops, sections, totalStops]);

  if (!visible || totalStops === 0) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < totalStops - 1;

  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4">
      <button
        onClick={() => goTo(currentIndex - 1)}
        disabled={!hasPrev}
        className={`pointer-events-auto rounded-full border border-white/15 bg-zinc-900/80 backdrop-blur-md px-5 py-2.5 font-mono text-xs uppercase tracking-wider transition-all ${
          hasPrev ? "text-foreground hover:bg-white/10 hover:border-white/30 cursor-pointer" : "text-zinc-700 cursor-default"
        }`}
      >
        ← Anterior
      </button>

      <span className="font-mono text-[10px] text-zinc-500 min-w-[50px] text-center">
        {currentIndex >= 0 ? `${currentIndex + 1} / ${totalStops}` : `${totalStops} stops`}
      </span>

      <button
        onClick={() => goTo(currentIndex + 1)}
        disabled={!hasNext}
        className={`pointer-events-auto rounded-full border border-white/15 bg-zinc-900/80 backdrop-blur-md px-5 py-2.5 font-mono text-xs uppercase tracking-wider transition-all ${
          hasNext ? "text-foreground hover:bg-white/10 hover:border-white/30 cursor-pointer" : "text-zinc-700 cursor-default"
        }`}
      >
        Siguiente →
      </button>
    </div>
  );
}
