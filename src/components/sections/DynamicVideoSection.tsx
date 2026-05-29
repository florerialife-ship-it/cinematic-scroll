"use client";

import { useCallback, useEffect, useRef } from "react";
import { HudFrame } from "@/components/ui/HudFrame";
import { useCinematic } from "@/lib/CinematicContext";
import { useCinematicSection } from "@/lib/useCinematicSection";
import type { DynamicClip } from "@/components/editor/VideoUploader";
import type { ZoomScene } from "@/types/scenes";

interface DynamicVideoSectionProps {
  clip: DynamicClip;
  index: number;
}

export function DynamicVideoSection({ clip }: DynamicVideoSectionProps) {
  const { config, updateDynamicClipScenes, setActiveSection } = useCinematic();
  const g = config.global;

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardLayerRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const seqReadoutRef = useRef<HTMLSpanElement | null>(null);

  const getFramePath = useCallback((_n: number) => "", []);

  const onEditorCapture = useCallback((point: {
    atFrame: number;
    zoom: { cx: number; cy: number; scale: number };
    hold: number;
    card: { kicker: string; title: string; body: string; cx: number; cy: number; frameWidth: number } | null;
  }) => {
    const scene: ZoomScene = {
      atFrame: point.atFrame,
      zoom: point.zoom,
      hold: point.hold,
      card: point.card,
    };
    updateDynamicClipScenes(clip.id, [...clip.scenes, scene]);
  }, [clip.id, clip.scenes, updateDynamicClipScenes]);

  const onFrame = useCallback(({ frameIndex }: { progress: number; frameIndex: number }) => {
    setActiveSection("hero");
  }, [setActiveSection]);

  const { loaded, loadProgress, editorHud, camRef } = useCinematicSection({
    frameCount: clip.frameCount,
    getFramePath,
    preloadedImages: clip.images,
    sectionRef,
    canvasRef,
    scenes: clip.scenes,
    easing: g.easing,
    cardsAlwaysVisible: g.cardsAlwaysVisible,
    cardLayerRef,
    progressFillRef,
    seqReadoutRef,
    onFrame,
    onEditorCapture,
  });

  // Report section visibility
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let ticking = false;
    const check = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const rect = section.getBoundingClientRect();
        if (rect.right > 0 && rect.left < window.innerWidth) {
          setActiveSection("hero");
        }
      });
    };
    window.addEventListener("lenis-scroll", check);
    check();
    return () => window.removeEventListener("lenis-scroll", check);
  }, [setActiveSection]);

  return (
    <section ref={sectionRef} id={`dynamic-${clip.id}`} className="scroll-animation relative border-t" style={{ borderColor: g.accentColor + "40" }}>
      <div
        className="sticky left-0 h-full overflow-hidden"
        style={{ width: "calc(100dvw - var(--sidebar-width, 0px))", willChange: "transform", transform: "translateZ(0)", background: g.backgroundColor }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ willChange: "contents", transform: "translateZ(0)", cursor: editorHud ? "crosshair" : "default" }} />

        {editorHud && (
          <div className="editor-hud pointer-events-none">
            EDITOR · frame {editorHud.frame} · zoom {editorHud.scale.toFixed(2)}x · cx {editorHud.cx.toFixed(3)} cy {editorHud.cy.toFixed(3)}
            <br />rueda: zoom · arrastrar: mover · , . : frame · Enter: capturar
          </div>
        )}

        <div ref={cardLayerRef} className="pointer-events-none absolute inset-0 z-15" />

        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(120% 80% at 50% 50%, transparent 30%, ${g.backgroundColor}80 70%, ${g.backgroundColor}d9 100%)` }} />

        {/* HUD */}
        {g.hudEnabled && (
          <>
            <div className="pointer-events-none absolute left-6 top-24 md:left-10 md:top-28" style={{ color: g.accentColor }}><HudFrame corner="tl" size={26} /></div>
            <div className="pointer-events-none absolute right-6 top-24 md:right-10 md:top-28" style={{ color: g.accentColor }}><HudFrame corner="tr" size={26} /></div>
            <div className="pointer-events-none absolute bottom-14 left-6 md:bottom-16 md:left-10" style={{ color: g.accentColor }}><HudFrame corner="bl" size={26} /></div>
            <div className="pointer-events-none absolute bottom-14 right-6 md:bottom-16 md:right-10" style={{ color: g.accentColor }}><HudFrame corner="br" size={26} /></div>

            <div className="pointer-events-none absolute left-6 top-20 z-10 flex items-center gap-2 md:left-10 md:top-24">
              <div className="h-px w-8" style={{ backgroundColor: `${g.accentColor}99` }} />
              <span className="font-mono text-[10px] uppercase tracking-[0.32em] text-zinc-400">{clip.name}</span>
            </div>
            <div className="pointer-events-none absolute right-6 top-20 z-10 flex items-center gap-3 md:right-10 md:top-24">
              <span ref={seqReadoutRef} className="font-mono text-[10px] uppercase tracking-[0.28em]" style={{ color: g.accentColor }}>
                SEQ 001 / {clip.frameCount}
              </span>
              <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: g.accentColor, boxShadow: `0 0 10px ${g.accentColor}d9` }} />
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
              <div className="mx-6 mb-3 h-px bg-white/10 md:mx-10">
                <div ref={progressFillRef} className="h-full origin-left" style={{ backgroundColor: g.accentColor, transform: "scaleX(0)", transition: "transform 80ms linear" }} />
              </div>
              <div className="mx-6 flex items-center justify-between pb-4 font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-500 md:mx-10">
                <span>{clip.name.toUpperCase()}</span>
                <span>REPRODUCCIÓN</span>
                <span>Scroll &darr;</span>
              </div>
            </div>
          </>
        )}

        {/* Loading */}
        {!loaded && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 px-6" style={{ background: g.backgroundColor }}>
            <div className="h-px w-60 bg-white/10 md:w-80">
              <div className="h-full transition-[width] duration-150 ease-out" style={{ backgroundColor: g.accentColor, width: `${Math.round(loadProgress * 100)}%` }} />
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">Cargando {clip.name} &nbsp;&middot;&nbsp; {Math.round(loadProgress * 100)}%</p>
          </div>
        )}
      </div>
    </section>
  );
}
