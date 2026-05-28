"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ZoomScene, CameraState, FrameGeometry } from "@/types/scenes";
import { buildTimeline, stateFromProgress, smoothCamera, computeDrawParams, unprojectClick } from "@/lib/zoomCamera";

interface UseCinematicSectionOptions {
  frameCount: number;
  getFramePath: (n: number) => string;
  sectionRef: React.RefObject<HTMLElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  scenes: ZoomScene[];
  easing: number;
  cardsAlwaysVisible: boolean;
  cardLayerRef?: React.RefObject<HTMLDivElement | null>;
  progressFillRef?: React.RefObject<HTMLDivElement | null>;
  seqReadoutRef?: React.RefObject<HTMLSpanElement | null>;
  onFrame?: (state: { progress: number; frameIndex: number }) => void;
  visibilityItems?: { id: string; show: number; hide: number }[];
  onEditorCapture?: (point: {
    atFrame: number;
    zoom: { cx: number; cy: number; scale: number };
    hold: number;
    card: { kicker: string; title: string; body: string; cx: number; cy: number; frameWidth: number } | null;
  }) => void;
}

export function useCinematicSection({
  frameCount,
  getFramePath,
  sectionRef,
  canvasRef,
  scenes,
  easing,
  cardsAlwaysVisible,
  cardLayerRef,
  progressFillRef,
  seqReadoutRef,
  onFrame,
  visibilityItems,
  onEditorCapture,
}: UseCinematicSectionOptions) {
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const visibilityItemsRef = useRef(visibilityItems);
  visibilityItemsRef.current = visibilityItems;
  const cardsAlwaysVisibleRef = useRef(cardsAlwaysVisible);
  cardsAlwaysVisibleRef.current = cardsAlwaysVisible;
  const onEditorCaptureRef = useRef(onEditorCapture);
  onEditorCaptureRef.current = onEditorCapture;

  const framesRef = useRef<HTMLImageElement[]>([]);
  const tickingRef = useRef(false);
  const loadedRef = useRef(false);
  const lastFrameRef = useRef(-1);
  const prevVisibleIdsRef = useRef("");
  const camRef = useRef<CameraState>({ cx: 0.5, cy: 0.5, scale: 1 });
  const baseSizeRef = useRef({ baseW: 0, baseH: 0 });
  const cardElsRef = useRef<Map<number, HTMLElement>>(new Map());

  // Editor state
  const editorRef = useRef({ active: false, frame: 0, cx: 0.5, cy: 0.5, scale: 1 });
  const [editorHud, setEditorHud] = useState<{ frame: number; scale: number; cx: number; cy: number } | null>(null);
  const draggingRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const [loadProgress, setLoadProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(new Set());

  const timeline = useMemo(
    () => (scenes.length > 0 ? buildTimeline(scenes, frameCount) : null),
    [scenes, frameCount],
  );

  // ── Preload frames ──
  useEffect(() => {
    let cancelled = false;
    let loadedCount = 0;
    const imgs: HTMLImageElement[] = [];
    for (let i = 1; i <= frameCount; i++) {
      const img = new Image();
      img.src = getFramePath(i);
      img.onload = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(loadedCount / frameCount);
        if (loadedCount === frameCount) { loadedRef.current = true; setLoaded(true); }
      };
      img.onerror = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(loadedCount / frameCount);
        if (loadedCount === frameCount) { loadedRef.current = true; setLoaded(true); }
      };
      imgs.push(img);
    }
    framesRef.current = imgs;
    return () => { cancelled = true; };
  }, [frameCount, getFramePath]);

  // ── Compute base draw size ──
  const computeBaseSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;
    if (cw === 0 || ch === 0) return;
    const isPortrait = ch > cw * 1.2;
    const mobile = window.innerWidth <= 768;
    const scale = isPortrait ? (ch / (mobile ? 1.2 : 1)) : (cw / (mobile ? 0.6 : 0.75));
    const refImg = framesRef.current[0];
    if (!refImg || !refImg.naturalWidth) return;
    const imgRatio = refImg.naturalWidth / refImg.naturalHeight;
    if (isPortrait) {
      baseSizeRef.current = { baseW: scale * imgRatio, baseH: scale };
    } else {
      baseSizeRef.current = { baseW: scale, baseH: scale / imgRatio };
    }
    if (mobile) { baseSizeRef.current.baseW *= 1.3; baseSizeRef.current.baseH *= 1.3; }
  }, [canvasRef]);

  // ── Draw frame ──
  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    const img = framesRef.current[index];
    if (!canvas || !img || !img.complete || !img.naturalWidth) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const { baseW, baseH } = baseSizeRef.current;
    if (baseW === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;
    const p = computeDrawParams(baseW, baseH, cw, ch, camRef.current);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, p.drawX, p.drawY, p.drawW, p.drawH);
  }, [canvasRef]);

  // ── Resize ──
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
    computeBaseSize();
    drawFrame(lastFrameRef.current >= 0 ? lastFrameRef.current : 0);
  }, [canvasRef, computeBaseSize, drawFrame]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    const parent = canvasRef.current?.parentElement;
    let ro: ResizeObserver | null = null;
    if (parent) { ro = new ResizeObserver(() => resizeCanvas()); ro.observe(parent); }
    return () => { window.removeEventListener("resize", resizeCanvas); ro?.disconnect(); };
  }, [resizeCanvas]);

  useEffect(() => {
    if (!loaded) return;
    computeBaseSize();
    drawFrame(0);
    lastFrameRef.current = 0;
  }, [loaded, computeBaseSize, drawFrame]);

  // ── Zoom card management ──
  useEffect(() => {
    const container = cardLayerRef?.current;
    if (!container || !loaded) return;
    container.innerHTML = "";
    cardElsRef.current.clear();
    scenes.forEach((sc, i) => {
      if (!sc.card) return;
      const el = document.createElement("div");
      el.className = "zoom-card";
      el.innerHTML = `<div class="zoom-card-kicker">${sc.card.kicker || ""}</div><div class="zoom-card-title">${sc.card.title || ""}</div><div class="zoom-card-body">${sc.card.body || ""}</div>`;
      container.appendChild(el);
      cardElsRef.current.set(i, el);
    });
  }, [scenes, loaded, cardLayerRef]);

  // ── Frame geometry ──
  const frameGeometry = useCallback((): FrameGeometry | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const img = framesRef.current[lastFrameRef.current] || framesRef.current[0];
    if (!img || !img.naturalWidth) return null;
    const { baseW, baseH } = baseSizeRef.current;
    if (baseW === 0) return null;
    const dpr = window.devicePixelRatio || 1;
    const logicalW = canvas.width / dpr;
    const logicalH = canvas.height / dpr;
    const p = computeDrawParams(baseW, baseH, logicalW, logicalH, camRef.current);
    return { dx: p.drawX, dy: p.drawY, drawW: p.drawW, drawH: p.drawH };
  }, [canvasRef]);

  // ── screenToFrame helper (editor) ──
  const screenToFrame = useCallback((clientX: number, clientY: number) => {
    const g = frameGeometry();
    if (!g) return { fx: 0.5, fy: 0.5 };
    return { fx: (clientX - g.dx) / g.drawW, fy: (clientY - g.dy) / g.drawH };
  }, [frameGeometry]);

  // ── Update HUD ──
  const updateEditorHud = useCallback(() => {
    const e = editorRef.current;
    setEditorHud(e.active ? { frame: e.frame, scale: e.scale, cx: e.cx, cy: e.cy } : null);
  }, []);

  // ── Editor: enter/exit ──
  const enterEditor = useCallback(() => {
    editorRef.current = {
      active: true,
      frame: lastFrameRef.current,
      cx: 0.5, cy: 0.5, scale: 1,
    };
    camRef.current = { cx: 0.5, cy: 0.5, scale: 1 };
    const lenis = (window as unknown as { __lenis?: { stop: () => void } }).__lenis;
    lenis?.stop();
    updateEditorHud();
    drawFrame(editorRef.current.frame);
  }, [drawFrame, updateEditorHud]);

  const exitEditor = useCallback(() => {
    editorRef.current.active = false;
    const lenis = (window as unknown as { __lenis?: { start: () => void } }).__lenis;
    lenis?.start();
    updateEditorHud();
  }, [updateEditorHud]);

  // ── Editor: capture ──
  const editorCapture = useCallback((withCard: boolean) => {
    const e = editorRef.current;
    const point: {
      atFrame: number;
      zoom: { cx: number; cy: number; scale: number };
      hold: number;
      card: { kicker: string; title: string; body: string; cx: number; cy: number; frameWidth: number } | null;
    } = {
      atFrame: e.frame,
      zoom: { cx: +e.cx.toFixed(3), cy: +e.cy.toFixed(3), scale: +e.scale.toFixed(2) },
      hold: 30,
      card: null,
    };
    if (withCard) {
      point.card = {
        kicker: "Punto",
        title: "Título",
        body: "Texto...",
        cx: +e.cx.toFixed(3),
        cy: +e.cy.toFixed(3),
        frameWidth: +(0.5 / e.scale).toFixed(3),
      };
    }
    onEditorCaptureRef.current?.(point);
  }, []);

  // ── Editor: keyboard events ──
  useEffect(() => {
    const handleKey = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      const e = editorRef.current;

      // E toggles editor — only if this section is visible
      if (k === "e" && !(ev.target as HTMLElement).matches?.("input, textarea, select")) {
        const section = sectionRef.current;
        if (!section) return;
        const rect = section.getBoundingClientRect();
        const visible = rect.right > 0 && rect.left < window.innerWidth;
        if (!visible) return;
        e.active ? exitEditor() : enterEditor();
        return;
      }

      if (!e.active) return;

      if (ev.key === "," || ev.key === "[") {
        e.frame = Math.max(0, e.frame - 1);
        camRef.current = { cx: e.cx, cy: e.cy, scale: e.scale };
        drawFrame(e.frame);
        updateEditorHud();
      } else if (ev.key === "." || ev.key === "]") {
        e.frame = Math.min(frameCount - 1, e.frame + 1);
        camRef.current = { cx: e.cx, cy: e.cy, scale: e.scale };
        drawFrame(e.frame);
        updateEditorHud();
      } else if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        editorCapture(true);
        updateEditorHud();
      } else if (k === "z" || k === "x") {
        editorCapture(false);
        updateEditorHud();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [frameCount, drawFrame, updateEditorHud, enterEditor, exitEditor, editorCapture]);

  // ── Editor: wheel zoom toward cursor ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (ev: WheelEvent) => {
      const e = editorRef.current;
      if (!e.active) return;
      ev.preventDefault();
      const before = screenToFrame(ev.clientX, ev.clientY);
      const factor = ev.deltaY < 0 ? 1.1 : 1 / 1.1;
      e.scale = Math.min(Math.max(e.scale * factor, 1), 30);
      const after = screenToFrame(ev.clientX, ev.clientY);
      e.cx += before.fx - after.fx;
      e.cy += before.fy - after.fy;
      e.cx = Math.min(Math.max(e.cx, 0), 1);
      e.cy = Math.min(Math.max(e.cy, 0), 1);
      camRef.current = { cx: e.cx, cy: e.cy, scale: e.scale };
      drawFrame(e.frame);
      updateEditorHud();
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [canvasRef, screenToFrame, drawFrame, updateEditorHud]);

  // ── Editor: pan by dragging ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleDown = (ev: MouseEvent) => {
      if (!editorRef.current.active) return;
      draggingRef.current = { active: true, lastX: ev.clientX, lastY: ev.clientY };
    };
    const handleUp = () => { draggingRef.current.active = false; };
    const handleMove = (ev: MouseEvent) => {
      const e = editorRef.current;
      const d = draggingRef.current;
      if (!e.active || !d.active) return;
      const g = frameGeometry();
      if (!g || g.drawW === 0) return;
      e.cx -= (ev.clientX - d.lastX) / g.drawW;
      e.cy -= (ev.clientY - d.lastY) / g.drawH;
      e.cx = Math.min(Math.max(e.cx, 0), 1);
      e.cy = Math.min(Math.max(e.cy, 0), 1);
      d.lastX = ev.clientX;
      d.lastY = ev.clientY;
      camRef.current = { cx: e.cx, cy: e.cy, scale: e.scale };
      drawFrame(e.frame);
      updateEditorHud();
    };

    canvas.addEventListener("mousedown", handleDown);
    window.addEventListener("mouseup", handleUp);
    window.addEventListener("mousemove", handleMove);
    return () => {
      canvas.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
      window.removeEventListener("mousemove", handleMove);
    };
  }, [canvasRef, frameGeometry, drawFrame, updateEditorHud]);

  // ── Scroll handler (skips when editor active) ──
  const timelineRef = useRef(timeline);
  timelineRef.current = timeline;

  useEffect(() => {
    const handleScroll = () => {
      if (editorRef.current.active) return;
      if (tickingRef.current) return;
      tickingRef.current = true;
      requestAnimationFrame(() => {
        tickingRef.current = false;
        const section = sectionRef.current;
        if (!section || !loadedRef.current) return;

        const rect = section.getBoundingClientRect();
        const scrollable = section.offsetWidth - (section.parentElement?.parentElement as HTMLElement)?.clientWidth || window.innerWidth;
        const progress = scrollable <= 0 ? 0 : Math.min(1, Math.max(0, -rect.left / scrollable));

        let frameIndex: number;
        let targetCam: CameraState;
        let activeScene: ZoomScene | null = null;
        let sceneT = 0;

        if (timelineRef.current) {
          const result = stateFromProgress(progress, timelineRef.current);
          frameIndex = Math.min(frameCount - 1, result.frameIndex);
          targetCam = result.cam;
          activeScene = result.activeScene;
          sceneT = result.sceneT;
        } else {
          frameIndex = Math.min(frameCount - 1, Math.floor(progress * frameCount));
          targetCam = { cx: 0.5, cy: 0.5, scale: 1 };
        }

        camRef.current = smoothCamera(camRef.current, targetCam, easing);

        if (frameIndex !== lastFrameRef.current || timelineRef.current) {
          lastFrameRef.current = frameIndex;
          drawFrame(frameIndex);
        }

        // Update zoom cards
        const g = frameGeometry();
        if (g && cardLayerRef?.current) {
          cardElsRef.current.forEach((el, i) => {
            const sc = scenes[i];
            if (!sc?.card) return;
            const c = sc.card;
            const px = g.dx + c.cx * g.drawW;
            const py = g.dy + c.cy * g.drawH;
            const widthPx = c.frameWidth * g.drawW;

            el.style.left = px + "px";
            el.style.top = py + "px";
            el.style.width = widthPx + "px";
            el.style.fontSize = (widthPx * 0.052) + "px";
            el.style.padding = (widthPx * 0.07) + "px";
            el.style.borderLeftWidth = Math.max(1, widthPx * 0.012) + "px";

            let t: number;
            if (cardsAlwaysVisibleRef.current) {
              t = Math.min(Math.max((widthPx - 40) / 80, 0), 1);
            } else {
              t = activeScene === sc ? sceneT : 0;
            }
            el.style.opacity = String(t);
            el.style.display = widthPx < 4 ? "none" : "block";
          });
        }

        if (progressFillRef?.current) {
          progressFillRef.current.style.transform = `scaleX(${progress})`;
        }
        if (seqReadoutRef?.current) {
          const n = Math.min(frameCount, frameIndex + 1);
          seqReadoutRef.current.textContent = `SEQ ${String(n).padStart(3, "0")} / ${frameCount}`;
        }

        const items = visibilityItemsRef.current;
        if (items) {
          const newVisible = new Set<string>();
          for (const item of items) { if (progress >= item.show && progress <= item.hide) newVisible.add(item.id); }
          const newIds = [...newVisible].sort().join(",");
          if (newIds !== prevVisibleIdsRef.current) { prevVisibleIdsRef.current = newIds; setVisibleIds(newVisible); }
        }

        onFrameRef.current?.({ progress, frameIndex });
      });
    };

    window.addEventListener("lenis-scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("lenis-scroll", handleScroll);
  }, [drawFrame, easing, frameCount, scenes, frameGeometry, cardLayerRef]);

  // ── Coordinate unproject ──
  const getFrameCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const img = framesRef.current[lastFrameRef.current];
    if (!canvas || !img || !img.naturalWidth) return null;
    const { baseW, baseH } = baseSizeRef.current;
    if (baseW === 0) return null;
    return unprojectClick(clientX, clientY, canvas, img, baseW, baseH, camRef.current);
  }, [canvasRef]);

  return { loaded, loadProgress, visibleIds, resizeCanvas, getFrameCoords, camRef, lastFrameRef, editorHud };
}
