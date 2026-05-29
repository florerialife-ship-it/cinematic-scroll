"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { EyebrowBadge } from "@/components/ui/EyebrowBadge";
import { HudFrame } from "@/components/ui/HudFrame";
import { useCinematic, titleSizeMap, textPositionClasses } from "@/lib/CinematicContext";
import { useCinematicSection } from "@/lib/useCinematicSection";
import { useCanvasContextMenu } from "@/components/ui/CanvasContextMenu";
import { CardNavigator } from "@/components/ui/CardNavigator";
import { buildTimeline } from "@/lib/zoomCamera";
import type { ZoomScene } from "@/types/scenes";
import { FRAME_COUNT, HERO_TEXT_FADE_END, framePath } from "@/lib/hero";

export function Hero() {
  const { config, setActiveSection, setEditorState, updateHeroScenes, updateHero } = useCinematic();
  const onDeleteScene = useCallback((index: number) => {
    updateHeroScenes(config.hero.scenes.filter((_, i) => i !== index));
  }, [config.hero.scenes, updateHeroScenes]);
  const g = config.global;
  const h = config.hero;

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardLayerRef = useRef<HTMLDivElement | null>(null);

  // Right-click context menu for adding clean text cards
  const onAddCard = useCallback((data: { title: string; description: string; show: number; hide: number; fontSize?: number; color?: string }) => {
    const newCard = {
      id: "rc_" + Date.now(),
      show: data.show,
      hide: data.hide,
      quote: data.title,
      speaker: "",
      film: data.description || "",
      fontSize: data.fontSize,
      color: data.color,
    };
    updateHero({ dialogues: [...config.hero.dialogues, newCard] });
  }, [config.hero.dialogues, updateHero]);

  // Handle video embed in Hero
  const onAddVideo = useCallback(async (file: File, camState: { cx: number; cy: number; scale: number; frame: number }) => {
    const blobUrl = URL.createObjectURL(file);
    const scene: ZoomScene = {
      atFrame: camState.frame,
      zoom: { cx: camState.cx, cy: camState.cy, scale: Math.max(2, camState.scale) },
      hold: 90,
      card: null,
      videoBlobUrl: blobUrl,
    };
    updateHeroScenes([...config.hero.scenes, scene]);
  }, [config.hero.scenes, updateHeroScenes]);

  // Delete a text card directly
  const onDeleteTextCard = useCallback((cardId: string) => {
    updateHero({ dialogues: config.hero.dialogues.filter((d) => d.id !== cardId) });
  }, [config.hero.dialogues, updateHero]);

  const heroTextRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const seqReadoutRef = useRef<HTMLSpanElement | null>(null);

  const onFrame = useCallback(({ progress, frameIndex }: { progress: number; frameIndex: number }) => {
    if (heroTextRef.current) {
      const opacity = Math.max(0, 1 - progress / HERO_TEXT_FADE_END);
      heroTextRef.current.style.opacity = String(opacity);
      heroTextRef.current.style.transform = `translateY(${(1 - opacity) * 12}px)`;
    }
    setEditorState({ activeCamera: camRef.current, activeFrameIndex: frameIndex });
  }, [setEditorState]);

  const onEditorCapture = useCallback((point: {
    atFrame: number;
    zoom: { cx: number; cy: number; scale: number };
    hold: number;
    card: { kicker: string; title: string; body: string; cx: number; cy: number; frameWidth: number } | null;
  }) => {
    updateHeroScenes([...h.scenes, point]);
  }, [h.scenes, updateHeroScenes]);

  const { loaded, loadProgress, visibleIds, camRef, editorHud, getEditorState } = useCinematicSection({
    frameCount: FRAME_COUNT,
    getFramePath: framePath,
    sectionRef,
    canvasRef,
    scenes: h.scenes,
    easing: g.easing,
    cardsAlwaysVisible: g.cardsAlwaysVisible,
    cardLayerRef,
    progressFillRef,
    seqReadoutRef,
    onFrame,
    visibilityItems: h.dialogues,
    onEditorCapture,
    onDeleteScene,
  });

  const { renderMenu, renderEditor, renderFileInput } = useCanvasContextMenu({
    canvasRef, sectionRef, onAddCard, onAddVideo,
    getCamState: getEditorState,
  });

  // Compute stop points using timeline for exact zoom peak positions
  const stopPoints = useMemo(() => {
    const points: number[] = [];
    if (h.scenes.length > 0) {
      const tl = buildTimeline(h.scenes, FRAME_COUNT);
      for (const seg of tl.segments) {
        if (seg.type === "zoom") {
          points.push((seg.startUnit + seg.hold! / 2) / tl.totalUnits);
        }
      }
    }
    h.dialogues.forEach((d) => points.push((d.show + d.hide) / 2));
    return points.sort((a, b) => a - b);
  }, [h.scenes, h.dialogues]);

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
          style={{ willChange: "contents", transform: "translateZ(0)", cursor: editorHud ? "crosshair" : "default" }}
        />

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
          const visible = visibleIds.has(d.id);
          const isClean = !d.speaker; // no speaker = clean text card
          const position =
            i === 0 ? "top-[22%] right-6 md:right-12"
            : i === 1 ? "top-1/2 -translate-y-1/2 right-6 md:right-12"
            : "bottom-24 right-6 md:bottom-28 md:right-12";
          return (
            <div key={d.id} className={`pointer-events-none absolute ${position} z-20 hidden w-[420px] max-w-[90vw] md:block`}>
              <figure
                className={`pointer-events-auto p-6 transition-all duration-400 ease-out group relative ${visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"} ${isClean ? "card-clean" : "card-surface"}`}
              >
                {isClean && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteTextCard(d.id); }}
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500/80 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10"
                    title="Eliminar tarjeta"
                  >×</button>
                )}
                <blockquote
                  className="font-sans font-semibold leading-snug tracking-tight"
                  style={{
                    color: (isClean && d.color) ? d.color : g.foregroundColor,
                    fontSize: (isClean && d.fontSize) ? `${d.fontSize}px` : undefined,
                  }}
                >
                  {isClean ? d.quote : `"${d.quote}"`}
                </blockquote>
                {!isClean && (
                  <figcaption className="mt-4 flex items-center justify-between">
                    <span className="font-sans text-sm text-zinc-300">{d.speaker}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.24em]" style={{ color: g.accentColor }}>{d.film}</span>
                  </figcaption>
                )}
                {isClean && d.film && (
                  <p className="mt-2 font-sans" style={{ fontSize: d.fontSize ? `${(d.fontSize * 0.55)}px` : undefined, color: d.color ? `${d.color}99` : undefined }}>{d.film}</p>
                )}
              </figure>
            </div>
          );
        })}

        {/* Dialogue cards - mobile */}
        <div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex flex-col gap-3 px-6 md:hidden">
          {h.dialogues.map((d) => {
            const visible = visibleIds.has(d.id);
            const isClean = !d.speaker;
            return (
              <figure
                key={d.id}
                className={`pointer-events-auto p-5 transition-all duration-400 ease-out group relative ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"} ${isClean ? "card-clean" : "card-surface"}`}
              >
                {isClean && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteTextCard(d.id); }}
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500/80 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10"
                  >×</button>
                )}
                <blockquote
                  className="font-sans font-semibold leading-snug"
                  style={{
                    color: (isClean && d.color) ? d.color : g.foregroundColor,
                    fontSize: (isClean && d.fontSize) ? `${d.fontSize * 0.7}px` : undefined,
                  }}
                >
                  {isClean ? d.quote : `"${d.quote}"`}
                </blockquote>
                {!isClean && (
                  <figcaption className="mt-3 flex items-center justify-between">
                    <span className="font-sans text-xs text-zinc-300">{d.speaker}</span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: g.accentColor }}>{d.film}</span>
                  </figcaption>
                )}
                {isClean && d.film && (
                  <p className="mt-1 font-sans" style={{ fontSize: d.fontSize ? `${d.fontSize * 0.4}px` : undefined, color: d.color ? `${d.color}99` : undefined }}>{d.film}</p>
                )}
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
      {renderMenu()}
      {renderEditor()}
      {renderFileInput()}
      <CardNavigator getProgress={getProgress} stopPoints={stopPoints} sectionRef={sectionRef} />
    </section>
  );
}
