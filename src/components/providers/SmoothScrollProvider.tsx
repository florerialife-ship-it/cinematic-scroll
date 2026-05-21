"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";

type Props = { children: React.ReactNode };

export function SmoothScrollProvider({ children }: Props) {
  const lenisRef = useRef<Lenis | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const content = wrapper.querySelector<HTMLElement>("[data-lenis-content]");
    if (!content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      orientation: "horizontal",
      gestureOrientation: "vertical",
      lerp: 0.05,
      duration: 0.5,
      smoothWheel: true,
      syncTouch: true,
      touchMultiplier: 1.2,
      wheelMultiplier: 1.3,
    });
    lenisRef.current = lenis;
    (window as unknown as Record<string, unknown>).__lenis = lenis;

    // Dispatch custom event so components can react to Lenis scroll
    lenis.on("scroll", () => {
      window.dispatchEvent(new CustomEvent("lenis-scroll"));
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    // Ensure Lenis picks up correct content dimensions after mount
    setTimeout(() => lenis.resize(), 100);

    // Recalculate on sidebar open/close (CSS variable change)
    const sidebarObserver = new MutationObserver(() => lenis.resize());
    sidebarObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style"],
    });

    return () => {
      cancelAnimationFrame(rafId);
      sidebarObserver.disconnect();
      lenis.destroy();
      lenisRef.current = null;
      delete (window as unknown as Record<string, unknown>).__lenis;
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="fixed top-0 bottom-0 left-0 overflow-hidden"
      style={{ right: "var(--sidebar-width, 0px)" }}
    >
      <div data-lenis-content className="flex h-full">
        {children}
      </div>
    </div>
  );
}
