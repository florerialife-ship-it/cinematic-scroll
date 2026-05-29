"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { HudFrame } from "@/components/ui/HudFrame";
import { useCinematic } from "@/lib/CinematicContext";
import { useCinematicSection } from "@/lib/useCinematicSection";
import { useCanvasContextMenu } from "@/components/ui/CanvasContextMenu";
import { CardNavigator } from "@/components/ui/CardNavigator";
import { buildTimeline } from "@/lib/zoomCamera";
import type { ClipData, ZoomScene, TextCard } from "@/types/scenes";

interface DynamicVideoSectionProps {
  clip: ClipData;
  index: number;
  projectId: string;
  onUpdateScenes: (projectId: string, clipId: string, scenes: ZoomScene[]) => void;
  onUpdateCards?: (projectId: string, clipId: string, cards: TextCard[]) => void;
}

export function DynamicVideoSection({ clip, projectId, onUpdateScenes, onUpdateCards }: DynamicVideoSectionProps) {
  const { config, setActiveSection, dynamicProjects } = useCinematic();
  const project = dynamicProjects.find((p) => p.id === projectId);
  const onDeleteScene = useCallback((index: number) => {
    onUpdateScenes(projectId, clip.id, clip.scenes.filter((_, i) => i !== index));
  }, [clip.id, clip.scenes, projectId, onUpdateScenes]);
  const g = config.global;
  const badge = project?.badge || project?.name || clip.name;
  const title = project?.title || "";
  const titleHighlight = project?.titleHighlight || "";

  // Right-click context menu for adding text cards
  const onAddCard = useCallback((data: { title: string; description: string; show: number; hide: number; fontSize?: number; color?: string }) => {
    if (!onUpdateCards) return;
    const newCard: TextCard = {
      id: "rc_" + Date.now(),
      show: data.show,
      hide: data.hide,
      quote: data.title,
      speaker: "",
      film: data.description || "",
      fontSize: data.fontSize,
      color: data.color,
    };
    onUpdateCards(projectId, clip.id, [...(clip.cards || []), newCard]);
  }, [clip.id, clip.cards, projectId, onUpdateCards]);

  const onDeleteTextCard = useCallback((cardId: string) => {
    if (!onUpdateCards) return;
    onUpdateCards(projectId, clip.id, (clip.cards || []).filter((c) => c.id !== cardId));
  }, [clip.id, clip.cards, projectId, onUpdateCards]);

  // Handle video embed with blob URL for autoplay
  const onAddVideo = useCallback(async (file: File, camState: { cx: number; cy: number; scale: number; frame: number }) => {
    const blobUrl = URL.createObjectURL(file);
    const scene: ZoomScene = {
      atFrame: camState.frame,
      zoom: { cx: camState.cx, cy: camState.cy, scale: Math.max(2, camState.scale) },
      hold: 90, card: null, videoBlobUrl: blobUrl,
    };
    onUpdateScenes(projectId, clip.id, [...clip.scenes, scene]);
  }, [clip.scenes, projectId, onUpdateScenes]);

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
    onUpdateScenes(projectId, clip.id, [...clip.scenes, scene]);
  }, [clip.id, clip.scenes, projectId, onUpdateScenes]);

  const onFrame = useCallback(({ frameIndex }: { progress: number; frameIndex: number }) => {
    setActiveSection("hero");
  }, [setActiveSection]);

  const { loaded, loadProgress, visibleIds, editorHud, camRef, getEditorState } = useCinematicSection({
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
    onDeleteScene,
    visibilityItems: clip.cards || [],
  });

  const { renderMenu, renderEditor, renderFileInput } = useCanvasContextMenu({
    canvasRef, sectionRef, onAddCard, onAddVideo,
    getCamState: getEditorState,
  });

  const stopPoints = useMemo(() => {
    const points: number[] = [];
    if (clip.scenes.length > 0) {
      const tl = buildTimeline(clip.scenes, clip.frameCount);
      for (const seg of tl.segments) {
        if (seg.type === "zoom") {
          points.push((seg.startUnit + seg.hold! / 2) / tl.totalUnits);
        }
      }
    }
    (clip.cards || []).forEach((c) => points.push((c.show + c.hide) / 2));
    return points.sort((a, b) => a - b);
  }, [clip.scenes, clip.cards, clip.frameCount]);

  const getProgress = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return 0;
    const rect = section.getBoundingClientRect();
    const parentWidth = (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
    const scrollable = section.offsetWidth - parentWidth;
    return scrollable <= 0 ? 0 : Math.min(1, Math.max(0, -rect.left / scrollable));
  }, []);

  // Force Lenis to recalculate when this section mounts (new clip added)
  useEffect(() => {
    const lenis = (window as any).__lenis;
    if (lenis) {
      requestAnimationFrame(() => lenis.resize());
      // Also resize after a short delay to catch layout shifts
      setTimeout(() => lenis.resize(), 200);
    }
  }, []);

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
    <section ref={sectionRef} id={`dynamic-${projectId}-${clip.id}`} className="scroll-animation relative border-t" style={{ borderColor: g.accentColor + "40" }}>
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

        {/* Text cards (from right-click menu) */}
        {(clip.cards || []).map((card) => {
          const visible = visibleIds.has(card.id);
          return (
            <figure
              key={card.id}
              className={`pointer-events-auto absolute z-20 card-clean p-6 transition-all duration-400 ease-out group ${visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}
              style={{
                left: "50%",
                top: "40%",
                transform: "translate(-50%, -50%)",
                maxWidth: "600px",
                textAlign: "center" as const,
              }}
            >
              <button
                onClick={(e) => { e.stopPropagation(); onDeleteTextCard(card.id); }}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500/80 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-10"
              >×</button>
              <blockquote
                className="font-sans font-semibold leading-snug tracking-tight"
                style={{
                  color: card.color || g.foregroundColor,
                  fontSize: card.fontSize ? `${card.fontSize}px` : undefined,
                }}
              >
                {card.quote}
              </blockquote>
              {card.film && (
                <p className="mt-2 font-sans" style={{ fontSize: card.fontSize ? `${card.fontSize * 0.5}px` : undefined, color: card.color ? `${card.color}99` : undefined }}>{card.film}</p>
              )}
            </figure>
          );
        })}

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

        {/* Hero text overlay */}
        {(badge || title) && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 px-6 pb-24 md:px-12 md:pb-28 items-start text-left">
            {badge && (
              <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.24em]" style={{ borderColor: `${g.accentColor}40`, color: g.accentColor }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: g.accentColor }} />
                {badge}
              </span>
            )}
            {title && (
              <h1 className="text-6xl md:text-7xl lg:text-8xl font-semibold max-w-[16ch] leading-[0.95] tracking-tighter" style={{ color: g.foregroundColor }}>
                {title}
                {titleHighlight && <><br /><span style={{ color: g.accentColor }}>{titleHighlight}</span></>}
              </h1>
            )}
            {project?.description && (
              <p className="max-w-[42ch] font-sans text-sm leading-relaxed text-zinc-400 md:text-base">{project.description}</p>
            )}
          </div>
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
      {renderMenu()}
      {renderEditor()}
      {renderFileInput()}
      <CardNavigator getProgress={getProgress} stopPoints={stopPoints} sectionRef={sectionRef} />
    </section>
  );
}
