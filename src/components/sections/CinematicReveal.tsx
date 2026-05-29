"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { EyebrowBadge } from "@/components/ui/EyebrowBadge";
import { HudFrame } from "@/components/ui/HudFrame";
import { useCinematic, titleSizeMap } from "@/lib/CinematicContext";
import { useCinematicSection } from "@/lib/useCinematicSection";
import { useCanvasContextMenu } from "@/components/ui/CanvasContextMenu";
import { CardNavigator } from "@/components/ui/CardNavigator";
import { buildTimeline } from "@/lib/zoomCamera";
import type { ZoomScene } from "@/types/scenes";
import { CINE_FRAME_COUNT, cineFramePath } from "@/lib/cinematic";

export function CinematicReveal() {
  const { config, setActiveSection, setEditorState, updateCineScenes, updateCine } = useCinematic();
  const onDeleteScene = useCallback((index: number) => {
    updateCineScenes(config.cine.scenes.filter((_, i) => i !== index));
  }, [config.cine.scenes, updateCineScenes]);

  // Right-click context menu for adding clean text cards
  const onAddCard = useCallback((data: { title: string; description: string; show: number; hide: number; fontSize?: number; color?: string }) => {
    const newCard = {
      id: "rc_" + Date.now(),
      show: data.show,
      hide: data.hide,
      label: "",
      quote: data.title,
      speaker: "",
      film: data.description || "",
      fontSize: data.fontSize,
      color: data.color,
    };
    updateCine({ beats: [...config.cine.beats, newCard] });
  }, [config.cine.beats, updateCine]);

  const onDeleteTextCard = useCallback((cardId: string) => {
    updateCine({ beats: config.cine.beats.filter((b) => b.id !== cardId) });
  }, [config.cine.beats, updateCine]);
  const g = config.global;
  const c = config.cine;

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardLayerRef = useRef<HTMLDivElement | null>(null);
  const h2FirstRef = useRef<HTMLHeadingElement | null>(null);
  const h2SecondRef = useRef<HTMLHeadingElement | null>(null);
  const outroRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const seqReadoutRef = useRef<HTMLSpanElement | null>(null);

  const onFrame = useCallback(({ progress, frameIndex }: { progress: number; frameIndex: number }) => {
    if (h2FirstRef.current) {
      h2FirstRef.current.style.opacity = String(Math.min(1, Math.max(0, (0.52 - progress) / 0.1)));
    }
    if (h2SecondRef.current) {
      h2SecondRef.current.style.opacity = String(Math.min(1, Math.max(0, (progress - 0.48) / 0.1)));
    }
    if (outroRef.current) {
      const op = Math.min(1, Math.max(0, (progress - 0.86) / 0.06));
      outroRef.current.style.opacity = String(op);
      outroRef.current.style.transform = `translateY(${(1 - op) * 14}px)`;
    }
    setEditorState({ activeCamera: camRef.current, activeFrameIndex: frameIndex });
  }, [setEditorState]);

  const onAddVideo = useCallback(async (file: File, camState: { cx: number; cy: number; scale: number; frame: number }) => {
    const blobUrl = URL.createObjectURL(file);
    const scene: ZoomScene = {
      atFrame: camState.frame,
      zoom: { cx: camState.cx, cy: camState.cy, scale: Math.max(2, camState.scale) },
      hold: 90, card: null, videoBlobUrl: blobUrl,
    };
    updateCineScenes([...config.cine.scenes, scene]);
  }, [config.cine.scenes, updateCineScenes]);

  const onEditorCapture = useCallback((point: {
    atFrame: number;
    zoom: { cx: number; cy: number; scale: number };
    hold: number;
    card: { kicker: string; title: string; body: string; cx: number; cy: number; frameWidth: number } | null;
  }) => {
    updateCineScenes([...c.scenes, point]);
  }, [c.scenes, updateCineScenes]);

  const { loaded, loadProgress, visibleIds, camRef, editorHud, getEditorState } = useCinematicSection({
    frameCount: CINE_FRAME_COUNT,
    getFramePath: cineFramePath,
    sectionRef,
    canvasRef,
    scenes: c.scenes,
    easing: g.easing,
    cardsAlwaysVisible: g.cardsAlwaysVisible,
    cardLayerRef,
    progressFillRef,
    seqReadoutRef,
    onFrame,
    visibilityItems: c.beats,
    onEditorCapture,
    onDeleteScene,
  });

  const { renderMenu, renderEditor, renderFileInput } = useCanvasContextMenu({
    canvasRef, sectionRef, onAddCard, onAddVideo,
    getCamState: getEditorState,
  });

  const stopPoints = useMemo(() => {
    const points: number[] = [];
    if (c.scenes.length > 0) {
      const tl = buildTimeline(c.scenes, CINE_FRAME_COUNT);
      for (const seg of tl.segments) {
        if (seg.type === "zoom") {
          points.push((seg.startUnit + seg.hold! / 2) / tl.totalUnits);
        }
      }
    }
    c.beats.forEach((b) => points.push((b.show + b.hide) / 2));
    return points.sort((a, b) => a - b);
  }, [c.scenes, c.beats]);

  const getProgress = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return 0;
    const rect = section.getBoundingClientRect();
    const parentWidth = (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
    const scrollable = section.offsetWidth - parentWidth;
    return scrollable <= 0 ? 0 : Math.min(1, Math.max(0, -rect.left / scrollable));
  }, []);

  // Report when this section is in view
  useEffect(() => {
    const cineSection = sectionRef.current;
    if (!cineSection) return;

    let ticking = false;
    const check = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const rect = cineSection.getBoundingClientRect();
        const visible = rect.right > 0 && rect.left < window.innerWidth;
        if (visible) setActiveSection("cine");
      });
    };

    window.addEventListener("lenis-scroll", check);
    check();
    return () => window.removeEventListener("lenis-scroll", check);
  }, [setActiveSection]);

  const textPos = c.textPosition;
  const isRight = textPos === "top-right" || textPos === "bottom-right";
  const alignClass = isRight ? "items-end text-right right-6 md:right-12" : "items-start text-left left-6 md:left-12";
  const topOrBottom = textPos.startsWith("top") ? "top-28 md:top-32" : "bottom-24 md:bottom-28";

  return (
    <section ref={sectionRef} id="cinematic" className="scroll-animation relative border-t border-white/5">
      <div
        className="sticky left-0 h-full overflow-hidden"
        style={{ width: "calc(100dvw - var(--sidebar-width, 0px))", willChange: "transform", transform: "translateZ(0)", background: g.backgroundColor }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ willChange: "contents", transform: "translateZ(0)", cursor: editorHud ? "crosshair" : "default" }} />

        {/* Editor HUD */}
        {editorHud && (
          <div className="editor-hud pointer-events-none">
            EDITOR · frame {editorHud.frame} · zoom {editorHud.scale.toFixed(2)}x · cx {editorHud.cx.toFixed(3)} cy {editorHud.cy.toFixed(3)}
            <br />
            rueda: zoom · arrastrar: mover · , . : frame · Enter: capturar
          </div>
        )}

        {/* Zoom cards layer — anchored to frame, scales with camera */}
        <div ref={cardLayerRef} className="pointer-events-none absolute inset-0 z-15" />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(120% 80% at 50% 90%, transparent 30%, ${g.backgroundColor}80 70%, ${g.backgroundColor}d9 100%)`,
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
              <span className="font-mono text-[10px] uppercase tracking-[0.32em] text-zinc-400">Archivo &mdash; Secuencia 2</span>
            </div>
            <div className="pointer-events-none absolute right-6 top-20 z-10 flex items-center gap-3 md:right-10 md:top-24">
              <span ref={seqReadoutRef} className="font-mono text-[10px] uppercase tracking-[0.28em]" style={{ color: g.accentColor }}>
                SEQ 001 / {CINE_FRAME_COUNT}
              </span>
              <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: g.accentColor, boxShadow: `0 0 10px ${g.accentColor}d9` }} />
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
              <div className="mx-6 mb-3 h-px bg-white/10 md:mx-10">
                <div ref={progressFillRef} className="h-full origin-left" style={{ backgroundColor: g.accentColor, transform: "scaleX(0)", transition: "transform 80ms linear" }} />
              </div>
              <div className="mx-6 flex items-center justify-between pb-4 font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-500 md:mx-10">
                <span>ARCHIVO // SEC 2</span>
                <span>REPRODUCCIÓN</span>
                <span>Scroll &darr;</span>
              </div>
            </div>
          </>
        )}

        {/* Title overlay */}
        <div className={`pointer-events-none absolute ${topOrBottom} ${alignClass} z-10 flex max-w-[46ch] flex-col gap-5`} style={{ color: g.foregroundColor }}>
          <EyebrowBadge>{c.badge}</EyebrowBadge>
          <div className="relative self-stretch">
            <h2
              ref={h2FirstRef}
              className={`${titleSizeMap[c.titleSize]} ${c.titleWeight} leading-[0.98] tracking-tighter`}
              style={{ fontFamily: g.fontFamily === "geist" ? "var(--font-geist-sans)" : g.fontFamily, transition: "opacity 240ms ease-out" }}
            >
              {c.titleFirst}
              <br />
              <span style={{ color: g.accentColor }}>{c.titleFirstHighlight}</span>
            </h2>
            <h2
              ref={h2SecondRef}
              className={`${titleSizeMap[c.titleSize]} ${c.titleWeight} absolute inset-0 leading-[0.98] tracking-tighter`}
              style={{ fontFamily: g.fontFamily === "geist" ? "var(--font-geist-sans)" : g.fontFamily, opacity: 0, transition: "opacity 240ms ease-out" }}
            >
              {c.titleSecond}
              <br />
              <span style={{ color: g.accentColor }}>{c.titleSecondHighlight}</span>
            </h2>
          </div>
          <p className="max-w-[42ch] font-sans text-sm leading-relaxed text-zinc-400 md:text-base">{c.description}</p>
        </div>

        {/* Beat cards - desktop */}
        {c.beats.map((b, i) => {
          const visible = visibleIds.has(b.id);
          const isClean = !b.speaker;
          const position =
            i === 0 ? "top-[24%] left-6 md:left-12"
            : i === 1 ? "top-1/2 -translate-y-1/2 left-6 md:left-12"
            : "bottom-24 left-6 md:bottom-28 md:left-12";
          return (
            <div key={b.id} className={`pointer-events-none absolute ${position} z-20 hidden w-[420px] max-w-[90vw] md:block`}>
              <figure className={`pointer-events-auto p-6 transition-all duration-400 ease-out group relative ${visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"} ${isClean ? "card-clean" : "card-surface"}`}>
                {isClean && (
                  <button onClick={(e) => { e.stopPropagation(); onDeleteTextCard(b.id); }} className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500/80 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10">×</button>
                )}
                {b.label && <span className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: g.accentColor }}>{b.label}</span>}
                <blockquote className={`font-sans font-semibold leading-snug tracking-tight ${b.label ? "mt-3" : ""}`} style={{ color: (isClean && b.color) ? b.color : g.foregroundColor, fontSize: (isClean && b.fontSize) ? `${b.fontSize}px` : undefined }}>
                  {isClean ? b.quote : `"${b.quote}"`}
                </blockquote>
                {!isClean && (
                  <figcaption className="mt-4 flex items-center justify-between">
                    <span className="font-sans text-sm text-zinc-300">{b.speaker}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-400">{b.film}</span>
                  </figcaption>
                )}
                {isClean && b.film && <p className="mt-2 font-sans" style={{ fontSize: b.fontSize ? `${b.fontSize * 0.55}px` : undefined, color: b.color ? `${b.color}99` : undefined }}>{b.film}</p>}
              </figure>
            </div>
          );
        })}

        {/* Beat cards - mobile */}
        <div className="pointer-events-none absolute inset-x-0 top-[36%] z-20 flex flex-col gap-3 px-6 md:hidden">
          {c.beats.map((b) => {
            const visible = visibleIds.has(b.id);
            const isClean = !b.speaker;
            return (
              <figure key={b.id} className={`pointer-events-auto p-5 transition-all duration-400 ease-out group relative ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"} ${isClean ? "card-clean" : "card-surface"}`}>
                {isClean && (
                  <button onClick={(e) => { e.stopPropagation(); onDeleteTextCard(b.id); }} className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500/80 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10">×</button>
                )}
                {b.label && <span className="font-mono text-[9px] uppercase tracking-[0.28em]" style={{ color: g.accentColor }}>{b.label}</span>}
                <blockquote className={`font-sans font-semibold leading-snug ${b.label ? "mt-2" : ""}`} style={{ color: (isClean && b.color) ? b.color : g.foregroundColor, fontSize: (isClean && b.fontSize) ? `${b.fontSize * 0.7}px` : undefined }}>
                  {isClean ? b.quote : `"${b.quote}"`}
                </blockquote>
                {!isClean && (
                  <figcaption className="mt-3 flex items-center justify-between">
                    <span className="font-sans text-xs text-zinc-300">{b.speaker}</span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-400">{b.film}</span>
                  </figcaption>
                )}
                {isClean && b.film && <p className="mt-1 font-sans" style={{ fontSize: b.fontSize ? `${b.fontSize * 0.4}px` : undefined, color: b.color ? `${b.color}99` : undefined }}>{b.film}</p>}
              </figure>
            );
          })}
        </div>

        {/* Outro CTA */}
        <div ref={outroRef} className="pointer-events-none absolute bottom-24 right-6 z-10 flex flex-col items-end gap-4 md:bottom-32 md:right-12" style={{ opacity: 0, transition: "opacity 80ms linear" }}>
          <span className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: g.accentColor }}>Continuar &mdash;</span>
          <a
            href="#footer"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-foreground backdrop-blur-md transition-all duration-200 hover:bg-white/[0.12] active:translate-y-[1px]"
          >
            Ver más
            <span aria-hidden>&darr;</span>
          </a>
        </div>

        {/* Loading */}
        {!loaded && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 px-6" style={{ background: g.backgroundColor }}>
            <EyebrowBadge>CARGANDO // SECUENCIA 2</EyebrowBadge>
            <div className="h-px w-60 bg-white/10 md:w-80">
              <div className="h-full transition-[width] duration-150 ease-out" style={{ backgroundColor: g.accentColor, width: `${Math.round(loadProgress * 100)}%` }} />
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              Renderizando &nbsp;&middot;&nbsp; {Math.round(loadProgress * 100)}%
            </p>
          </div>
        )}
      </div>
      {renderMenu()}
      {renderEditor()}
      {renderFileInput()}
      <CardNavigator getProgress={getProgress} stopPoints={stopPoints} sectionRef={sectionRef} />
    </section>
  );
}
