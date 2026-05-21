"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EyebrowBadge } from "@/components/ui/EyebrowBadge";
import { HudFrame } from "@/components/ui/HudFrame";
import { useCinematic, titleSizeMap, textPositionClasses } from "@/lib/CinematicContext";
import { FRAME_COUNT, HERO_TEXT_FADE_END, framePath } from "@/lib/hero";

export function Hero() {
  const { config, setActiveSection } = useCinematic();
  const g = config.global;
  const h = config.hero;

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroTextRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const seqReadoutRef = useRef<HTMLSpanElement | null>(null);

  const framesRef = useRef<HTMLImageElement[]>([]);
  const tickingRef = useRef(false);
  const loadedRef = useRef(false);
  const lastFrameRef = useRef(-1);
  const prevVisibleIdsRef = useRef("");
  const drawParamsRef = useRef({ drawW: 0, drawH: 0, drawX: 0, drawY: 0, isPortrait: false });

  const [loadProgress, setLoadProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [visibleCards, setVisibleCards] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    let loadedCount = 0;
    const imgs: HTMLImageElement[] = [];

    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      img.src = framePath(i);
      img.onload = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(loadedCount / FRAME_COUNT);
        if (loadedCount === FRAME_COUNT) {
          loadedRef.current = true;
          setLoaded(true);
        }
      };
      img.onerror = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(loadedCount / FRAME_COUNT);
        if (loadedCount === FRAME_COUNT) {
          loadedRef.current = true;
          setLoaded(true);
        }
      };
      imgs.push(img);
    }
    framesRef.current = imgs;

    return () => {
      cancelled = true;
    };
  }, []);

  const computeDrawParams = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cw = canvas.width / (window.devicePixelRatio || 1);
    const ch = canvas.height / (window.devicePixelRatio || 1);
    if (cw === 0 || ch === 0) return;
    const isPortrait = ch > cw * 1.2;
    const mobile = window.innerWidth <= 768;
    const scale = isPortrait ? (ch / (mobile ? 1.2 : 1)) : (cw / (mobile ? 0.6 : 0.75));
    const refImg = framesRef.current[0];
    if (!refImg || !refImg.naturalWidth) return;
    const imgRatio = refImg.naturalWidth / refImg.naturalHeight;
    let drawW: number, drawH: number;
    if (isPortrait) {
      drawH = scale;
      drawW = scale * imgRatio;
    } else {
      drawW = scale;
      drawH = scale / imgRatio;
    }
    if (mobile) { drawW *= 1.3; drawH *= 1.3; }
    drawParamsRef.current = {
      drawW,
      drawH,
      drawX: (cw - drawW) / 2,
      drawY: (ch - drawH) / 2,
      isPortrait,
    };
  }, []);

  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    const img = framesRef.current[index];
    if (!canvas || !img || !img.complete || !img.naturalWidth) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const p = drawParamsRef.current;
    if (p.drawW === 0) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, p.drawX, p.drawY, p.drawW, p.drawH);
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w === 0 || h === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    computeDrawParams();
    drawFrame(lastFrameRef.current >= 0 ? lastFrameRef.current : 0);
  }, [drawFrame, computeDrawParams]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    // ResizeObserver on parent to catch sidebar open/close
    const parent = canvasRef.current?.parentElement;
    let ro: ResizeObserver | null = null;
    if (parent) {
      ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(parent);
    }
    return () => {
      window.removeEventListener("resize", resizeCanvas);
      ro?.disconnect();
    };
  }, [resizeCanvas]);

  useEffect(() => {
    if (!loaded) return;
    computeDrawParams();
    drawFrame(0);
    lastFrameRef.current = 0;
  }, [loaded, drawFrame, computeDrawParams]);

  useEffect(() => {
    const handleScroll = () => {
      if (tickingRef.current) return;
      tickingRef.current = true;

      requestAnimationFrame(() => {
        tickingRef.current = false;
        const section = sectionRef.current;
        if (!section || !loadedRef.current) return;

        const rect = section.getBoundingClientRect();
        const scrollable = section.offsetWidth - (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
        const progress = scrollable <= 0 ? 0 : Math.min(1, Math.max(0, -rect.left / scrollable));

        const frameIndex = Math.min(FRAME_COUNT - 1, Math.floor(progress * FRAME_COUNT));
        if (frameIndex !== lastFrameRef.current) {
          lastFrameRef.current = frameIndex;
          drawFrame(frameIndex);
        }

        if (heroTextRef.current) {
          const opacity = Math.max(0, 1 - progress / HERO_TEXT_FADE_END);
          heroTextRef.current.style.opacity = String(opacity);
          heroTextRef.current.style.transform = `translateY(${(1 - opacity) * 12}px)`;
        }

        if (progressFillRef.current) {
          progressFillRef.current.style.transform = `scaleX(${progress})`;
        }

        if (seqReadoutRef.current) {
          const n = Math.min(FRAME_COUNT, frameIndex + 1);
          seqReadoutRef.current.textContent = `SEQ ${String(n).padStart(3, "0")} / ${FRAME_COUNT}`;
        }

        const newVisible = new Set<string>();
        for (const d of h.dialogues) {
          if (progress >= d.show && progress <= d.hide) newVisible.add(d.id);
        }
        const newIds = [...newVisible].sort().join(",");
        if (newIds !== prevVisibleIdsRef.current) {
          prevVisibleIdsRef.current = newIds;
          setVisibleCards(newVisible);
        }
      });
    };

    // Listen to Lenis scroll via custom event on window
    window.addEventListener("lenis-scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("lenis-scroll", handleScroll);
  }, [drawFrame, h.dialogues]);

  // Report when this section is in view by checking bounds on each scroll
  useEffect(() => {
    const heroSection = sectionRef.current;
    if (!heroSection) return;

    let ticking = false;
    const check = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const rect = heroSection.getBoundingClientRect();
        const visible = rect.right > 0 && rect.left < window.innerWidth;
        if (visible) setActiveSection("hero");
      });
    };

    window.addEventListener("lenis-scroll", check);
    check();
    return () => window.removeEventListener("lenis-scroll", check);
  }, [setActiveSection]);

  return (
    <section ref={sectionRef} className="scroll-animation relative">
      <div
        className="sticky left-0 h-full overflow-hidden"
        style={{
          width: "calc(100dvw - var(--sidebar-width, 0px))",
          willChange: "transform",
          transform: "translateZ(0)",
          background: g.backgroundColor,
        }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ willChange: "contents", transform: "translateZ(0)" }}
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(120% 80% at 50% 10%, transparent 30%, ${g.backgroundColor}80 70%, ${g.backgroundColor}d9 100%)`,
          }}
        />

        {/* HUD */}
        {g.hudEnabled && (
          <>
            <div className="pointer-events-none absolute left-6 top-24 md:left-10 md:top-28" style={{ color: g.accentColor }}>
              <HudFrame corner="tl" size={26} />
            </div>
            <div className="pointer-events-none absolute right-6 top-24 md:right-10 md:top-28" style={{ color: g.accentColor }}>
              <HudFrame corner="tr" size={26} />
            </div>
            <div className="pointer-events-none absolute bottom-14 left-6 md:bottom-16 md:left-10" style={{ color: g.accentColor }}>
              <HudFrame corner="bl" size={26} />
            </div>
            <div className="pointer-events-none absolute bottom-14 right-6 md:bottom-16 md:right-10" style={{ color: g.accentColor }}>
              <HudFrame corner="br" size={26} />
            </div>

            <div className="pointer-events-none absolute left-6 top-20 z-10 flex items-center gap-2 md:left-10 md:top-24">
              <div className="h-px w-8" style={{ backgroundColor: `${g.accentColor}99` }} />
              <span className="font-mono text-[10px] uppercase tracking-[0.32em] text-zinc-400">Secuencia &mdash; En vivo</span>
            </div>

            <div className="pointer-events-none absolute right-6 top-20 z-10 flex items-center gap-3 md:right-10 md:top-24">
              <span ref={seqReadoutRef} className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: g.accentColor }}>
                SEQ 001 / {FRAME_COUNT}
              </span>
              <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: g.accentColor, boxShadow: `0 0 10px ${g.accentColor}d9` }} />
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
              <div className="mx-6 mb-3 h-px bg-white/10 md:mx-10">
                <div ref={progressFillRef} className="h-full origin-left" style={{ backgroundColor: g.accentColor, transform: "scaleX(0)", transition: "transform 80ms linear" }} />
              </div>
              <div className="mx-6 flex items-center justify-between pb-4 font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-500 md:mx-10">
                <span>SEQ 001 / {FRAME_COUNT}</span>
                <span>REPRODUCCIÓN</span>
                <span>Scroll &darr;</span>
              </div>
            </div>
          </>
        )}

        {/* Hero text */}
        <div
          ref={heroTextRef}
          className={`absolute z-10 flex flex-col gap-5 ${textPositionClasses[h.textPosition]}`}
          style={{ transition: "opacity 80ms linear", color: g.foregroundColor }}
        >
          <EyebrowBadge>{h.badge}</EyebrowBadge>
          <h1
            className={`${titleSizeMap[h.titleSize]} ${h.titleWeight} max-w-[16ch] leading-[0.95] tracking-tighter`}
            style={{ fontFamily: g.fontFamily === "geist" ? "var(--font-geist-sans)" : g.fontFamily }}
          >
            {h.title}
            <br />
            <span style={{ color: g.accentColor }}>{h.titleHighlight}</span>
          </h1>
          <p className="max-w-[42ch] font-sans text-sm leading-relaxed text-zinc-400 md:text-base">{h.description}</p>
        </div>

        {/* Dialogue cards - desktop */}
        {h.dialogues.map((d, i) => {
          const visible = visibleCards.has(d.id);
          const position =
            i === 0 ? "top-[22%] right-6 md:right-12"
            : i === 1 ? "top-1/2 -translate-y-1/2 right-6 md:right-12"
            : "bottom-24 right-6 md:bottom-28 md:right-12";
          return (
            <div key={d.id} className={`pointer-events-none absolute ${position} z-20 hidden w-[420px] max-w-[90vw] md:block`}>
              <figure
                className={`card-surface pointer-events-auto p-6 transition-all duration-400 ease-out ${visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}
              >
                <blockquote className="font-sans text-xl font-medium leading-snug tracking-tight" style={{ color: g.foregroundColor }}>
                  &ldquo;{d.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-4 flex items-center justify-between">
                  <span className="font-sans text-sm text-zinc-300">{d.speaker}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.24em]" style={{ color: g.accentColor }}>{d.film}</span>
                </figcaption>
              </figure>
            </div>
          );
        })}

        {/* Dialogue cards - mobile */}
        <div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex flex-col gap-3 px-6 md:hidden">
          {h.dialogues.map((d) => {
            const visible = visibleCards.has(d.id);
            return (
              <figure
                key={d.id}
                className={`card-surface pointer-events-auto p-5 transition-all duration-400 ease-out ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
              >
                <blockquote className="font-sans text-base font-medium leading-snug" style={{ color: g.foregroundColor }}>
                  &ldquo;{d.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-3 flex items-center justify-between">
                  <span className="font-sans text-xs text-zinc-300">{d.speaker}</span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: g.accentColor }}>{d.film}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>

        {/* Loading */}
        {!loaded && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 px-6" style={{ background: g.backgroundColor }}>
            <EyebrowBadge>CARGANDO // SECUENCIA</EyebrowBadge>
            <div className="h-px w-60 bg-white/10 md:w-80">
              <div className="h-full transition-[width] duration-150 ease-out" style={{ backgroundColor: g.accentColor, width: `${Math.round(loadProgress * 100)}%` }} />
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              Cargando frames &nbsp;&middot;&nbsp; {Math.round(loadProgress * 100)}%
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
