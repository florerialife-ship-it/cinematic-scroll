"use client";

import { useCallback, useEffect, useState } from "react";

interface CardNavigatorProps {
  getProgress: () => number;
  stopPoints: number[];
  sectionRef: React.RefObject<HTMLElement | null>;
  visible?: boolean;
}

export function CardNavigator({ getProgress, stopPoints, sectionRef, visible = true }: CardNavigatorProps) {
  const [currentIndex, setCurrentIndex] = useState(-1);

  // Update current index based on scroll position
  useEffect(() => {
    const handler = () => {
      const progress = getProgress();
      let idx = -1;
      for (let i = stopPoints.length - 1; i >= 0; i--) {
        if (progress >= stopPoints[i] - 0.01) {
          idx = i;
          break;
        }
      }
      setCurrentIndex(idx);
    };
    window.addEventListener("lenis-scroll", handler);
    handler();
    return () => window.removeEventListener("lenis-scroll", handler);
  }, [getProgress, stopPoints]);

  const goTo = useCallback((index: number) => {
    if (index < 0 || index >= stopPoints.length) return;
    const lenis = (window as any).__lenis;
    if (!lenis) return;
    const section = sectionRef.current;
    if (!section) return;
    // Use same formula as the hook for consistent progress
    const parentWidth = (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
    const scrollable = section.offsetWidth - parentWidth;
    const rect = section.getBoundingClientRect();
    const currentScroll = lenis.scroll || 0;
    const sectionStart = currentScroll + rect.left;
    const targetScroll = sectionStart + stopPoints[index] * scrollable;
    lenis.scrollTo(targetScroll, { duration: 5.0 });
  }, [stopPoints, sectionRef]);

  if (!visible || stopPoints.length === 0) return null;

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < stopPoints.length - 1;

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

      <span className="font-mono text-[10px] text-zinc-500">
        {currentIndex + 1} / {stopPoints.length}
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
