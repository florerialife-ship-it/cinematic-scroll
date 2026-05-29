"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ZoomScene, CameraState, FrameGeometry } from "@/types/scenes";
import { buildTimeline, stateFromProgress, smoothCamera, computeDrawParams, unprojectClick } from "@/lib/zoomCamera";

interface ExternalCam {
  frame: number;
  cx: number;
  cy: number;
  scale: number;
}

interface UseCinematicSectionOptions {
  frameCount: number;
  getFramePath: (n: number) => string;
  preloadedImages?: HTMLImageElement[];
  playbackSpeed?: number; // 1 = normal, 0.25 = 4x slower video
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
  onDeleteScene?: (index: number) => void;
}

export function useCinematicSection({
  frameCount,
  getFramePath,
  preloadedImages,
  playbackSpeed = 1,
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
  onDeleteScene,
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
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]); // allow external injection
  const tickingRef = useRef(false);
  const loadedRef = useRef(false);
  const lastFrameRef = useRef(-1);
  const prevVisibleIdsRef = useRef("");
  const camRef = useRef<CameraState>({ cx: 0.5, cy: 0.5, scale: 1 });
  const baseSizeRef = useRef({ baseW: 0, baseH: 0 });
  const cardElsRef = useRef<Map<number, HTMLElement>>(new Map());
  const videoCardElsRef = useRef<Map<number, { el: HTMLElement; canvas: HTMLCanvasElement }>>(new Map());
  const stateRef = useRef({ frameIndex: 0, cam: camRef.current });
  const externalCamRef = useRef<ExternalCam | null>(null);

  const [loadProgress, setLoadProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(new Set());
  const [editorHud, setEditorHud] = useState<{ frame: number; scale: number; cx: number; cy: number } | null>(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const timeline = useMemo(
    () => (scenes.length > 0 ? buildTimeline(scenes, frameCount) : null),
    [scenes, frameCount],
  );

  // ── Preload frames ──
  useEffect(() => {
    // If preloaded images are provided, use them directly
    if (preloadedImages && preloadedImages.length >= frameCount) {
      imagesRef.current = preloadedImages.slice(0, frameCount);
      framesRef.current = preloadedImages.slice(0, frameCount);
      loadedRef.current = true;
      setLoadProgress(1);
      setLoaded(true);
      return;
    }

    let cancelled = false;
    let loadedCount = 0;
    const imgs: HTMLImageElement[] = [];
    imagesRef.current = new Array(frameCount).fill(null);

    for (let i = 0; i < frameCount; i++) {
      if (imagesRef.current[i]) { loadedCount++; continue; }
      const img = new Image();
      img.src = getFramePath(i + 1);
      img.onload = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(loadedCount / frameCount);
        if (loadedCount >= frameCount) { loadedRef.current = true; setLoaded(true); }
      };
      img.onerror = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(loadedCount / frameCount);
        if (loadedCount >= frameCount) { loadedRef.current = true; setLoaded(true); }
      };
      imgs.push(img);
    }
    framesRef.current = imgs;
    imagesRef.current = imgs;
    return () => { cancelled = true; };
  }, [frameCount, getFramePath, preloadedImages]);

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
  const draw = useCallback((index: number, altImages?: HTMLImageElement[]) => {
    const canvas = canvasRef.current;
    const imgs = altImages || imagesRef.current;
    const img = imgs[index];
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
  const resize = useCallback(() => {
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
    draw(lastFrameRef.current >= 0 ? lastFrameRef.current : 0);
  }, [canvasRef, computeBaseSize, draw]);

  useEffect(() => {
    resize();
    window.addEventListener("resize", resize);
    const parent = canvasRef.current?.parentElement;
    let ro: ResizeObserver | null = null;
    if (parent) { ro = new ResizeObserver(() => resize()); ro.observe(parent); }
    return () => { window.removeEventListener("resize", resize); ro?.disconnect(); };
  }, [resize]);

  useEffect(() => {
    if (!loaded) return;
    computeBaseSize();
    draw(0);
    lastFrameRef.current = 0;
  }, [loaded, computeBaseSize, draw]);

  // ── Frame geometry (public) ──
  const frameGeometry = useCallback((): FrameGeometry | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const img = imagesRef.current[lastFrameRef.current] || imagesRef.current[0];
    if (!img || !img.naturalWidth) return null;
    const { baseW, baseH } = baseSizeRef.current;
    if (baseW === 0) return null;
    const dpr = window.devicePixelRatio || 1;
    const logicalW = canvas.width / dpr;
    const logicalH = canvas.height / dpr;
    return computeDrawParams(baseW, baseH, logicalW, logicalH, camRef.current);
  }, [canvasRef]);

  // ── Zoom card management ──
  const buildCards = useCallback(() => {
    const container = cardLayerRef?.current;
    if (!container) return;
    container.innerHTML = "";
    cardElsRef.current.clear();
    videoCardElsRef.current.clear();
    scenes.forEach((sc, i) => {
      // Video card (embedded video with autoplay)
      if (sc.videoBlobUrl) {
        const el = document.createElement("div");
        el.className = "zoom-card video-card";
        const video = document.createElement("video");
        video.className = "video-card-video";
        video.src = sc.videoBlobUrl;
        video.muted = false;
        video.playsInline = true;
        video.loop = false;
        video.preload = "auto";
        // If video fails to load (dead blob URL), show replace button
        video.addEventListener("error", () => {
          const replaceBtn = document.createElement("button");
          replaceBtn.className = "video-card-replace";
          replaceBtn.textContent = "Click para reemplazar video";
          replaceBtn.onclick = (ev) => {
            ev.stopPropagation();
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "video/*";
            input.onchange = () => {
              const file = input.files?.[0];
              if (file) {
                video.src = URL.createObjectURL(file);
                video.load();
                video.play();
                replaceBtn.remove();
                // Update the scene's videoBlobUrl for future saves
                sc.videoBlobUrl = video.src;
              }
            };
            input.click();
          };
          el.appendChild(replaceBtn);
        });
        el.appendChild(video);
        const label = document.createElement("div");
        label.className = "video-card-label";
        label.textContent = "▶ VIDEO";
        el.appendChild(label);
        const delBtn = document.createElement("button");
        delBtn.className = "zoom-card-delete";
        delBtn.title = "Eliminar video";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", (e) => { e.stopPropagation(); onDeleteScene?.(i); });
        el.appendChild(delBtn);
        container.appendChild(el);
        videoCardElsRef.current.set(i, { el, canvas: null as unknown as HTMLCanvasElement });
        return;
      }
      // Text card (zoom scene with card)
      if (!sc.card) return;
      const el = document.createElement("div");
      el.className = "zoom-card";
      el.innerHTML = `
        <button class="zoom-card-delete" title="Eliminar escena">×</button>
        <div class="zoom-card-kicker">${sc.card.kicker || ""}</div>
        <div class="zoom-card-title">${sc.card.title || ""}</div>
        <div class="zoom-card-body">${sc.card.body || ""}</div>`;
      el.querySelector(".zoom-card-delete")?.addEventListener("click", (e) => {
        e.stopPropagation();
        onDeleteScene?.(i);
      });
      container.appendChild(el);
      cardElsRef.current.set(i, el);
    });
  }, [scenes, cardLayerRef, onDeleteScene]);

  useEffect(() => { buildCards(); }, [buildCards]);

  const updateVideoCards = useCallback((activeScene: ZoomScene | null, sceneT: number) => {
    const g = frameGeometry();
    if (!g) return;
    videoCardElsRef.current.forEach((vc, i) => {
      const sc = scenes[i];
      if (!sc?.videoBlobUrl) return;

      // Position at the zoom coordinates, size inversely proportional to zoom
      const cx = sc.zoom?.cx ?? 0.5;
      const cy = sc.zoom?.cy ?? 0.5;
      // Card size adapts to camera: 30% of viewport regardless of zoom level
      const frameWidth = 0.30 / Math.max(1, sc.zoom?.scale ?? 2.5);
      const widthPx = frameWidth * g.drawW;
      const left = g.drawX + cx * g.drawW;
      const top = g.drawY + cy * g.drawH;

      vc.el.style.left = left + "px";
      vc.el.style.top = top + "px";
      vc.el.style.width = widthPx + "px";
      vc.el.style.transform = "translate(-50%, -50%)";

      // Autoplay control
      const isActive = activeScene === sc;
      const video = vc.el.querySelector("video");
      if (video) {
        if (isActive && sceneT > 0.1 && video.paused) {
          video.currentTime = 0;
          video.play().catch(() => {});
        } else if (!isActive && !video.paused) {
          video.pause();
        }
      }

      vc.el.style.opacity = String(isActive ? Math.min(1, sceneT * 3) : 0);
      vc.el.style.display = isActive || (activeScene && sceneT < 0.05) ? "block" : "none";
    });
  }, [scenes, frameGeometry]);

  const updateCards = useCallback((activeScene: ZoomScene | null, sceneT: number) => {
    const g = frameGeometry();
    if (!g) return;
    cardElsRef.current.forEach((el, i) => {
      const sc = scenes[i];
      if (!sc?.card) return;
      const c = sc.card;
      const widthPx = c.frameWidth * g.drawW;
      el.style.left = (g.drawX + c.cx * g.drawW) + "px";
      el.style.top = (g.drawY + c.cy * g.drawH) + "px";
      el.style.width = widthPx + "px";
      el.style.fontSize = (widthPx * 0.052) + "px";
      el.style.padding = (widthPx * 0.07) + "px";
      el.style.borderLeftWidth = Math.max(1, widthPx * 0.012) + "px";
      let t: number;
      if (cardsAlwaysVisibleRef.current) {
        t = Math.min(Math.max((widthPx - 40) / 80, 0), 1);
      } else {
        t = (activeScene === sc) ? sceneT : 0;
      }
      el.style.opacity = String(t);
      el.style.transform = "translate(-50%, -50%)";
      el.style.display = widthPx < 4 ? "none" : "block";
    });
  }, [scenes, frameGeometry]);

  // ── External camera API (editor takes control) ──
  const setExternalCam = useCallback((c: ExternalCam) => { externalCamRef.current = c; }, []);
  const clearExternalCam = useCallback(() => { externalCamRef.current = null; }, []);

  // ── Editor helpers ──
  const screenToFrame = useCallback((clientX: number, clientY: number) => {
    const g = frameGeometry();
    if (!g) return { fx: 0.5, fy: 0.5 };
    return { fx: (clientX - g.drawX) / g.drawW, fy: (clientY - g.drawY) / g.drawH };
  }, [frameGeometry]);

  const editorCapture = useCallback((withCard: boolean, ec: ExternalCam) => {
    const point: {
      atFrame: number;
      zoom: { cx: number; cy: number; scale: number };
      hold: number;
      card: { kicker: string; title: string; body: string; cx: number; cy: number; frameWidth: number } | null;
    } = {
      atFrame: ec.frame,
      zoom: { cx: +ec.cx.toFixed(3), cy: +ec.cy.toFixed(3), scale: +ec.scale.toFixed(2) },
      hold: 30,
      card: null,
    };
    if (withCard) {
      point.card = {
        kicker: "Punto", title: "Título", body: "Texto...",
        cx: +ec.cx.toFixed(3), cy: +ec.cy.toFixed(3),
        frameWidth: +(0.5 / ec.scale).toFixed(3),
      };
    }
    onEditorCaptureRef.current?.(point);
  }, []);

  // ── Editor: enter/exit ──
  const enterEditor = useCallback(() => {
    const ec: ExternalCam = {
      frame: lastFrameRef.current,
      cx: 0.5, cy: 0.5, scale: 1,
    };
    setExternalCam(ec);
    camRef.current = { cx: 0.5, cy: 0.5, scale: 1 };
    const lenis = (window as unknown as { __lenis?: { stop: () => void } }).__lenis;
    lenis?.stop();
    setEditorHud({ frame: ec.frame, scale: ec.scale, cx: ec.cx, cy: ec.cy });
    draw(ec.frame);
  }, [setExternalCam, draw]);

  const exitEditor = useCallback(() => {
    clearExternalCam();
    const lenis = (window as unknown as { __lenis?: { start: () => void } }).__lenis;
    lenis?.start();
    setEditorHud(null);
  }, [clearExternalCam]);

  // ── Editor: keyboard ──
  useEffect(() => {
    const handleKey = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (k === "e" && !(ev.target as HTMLElement).matches?.("input, textarea, select")) {
        const section = sectionRef.current;
        if (!section) return;
        const rect = section.getBoundingClientRect();
        if (!(rect.right > 0 && rect.left < window.innerWidth)) return;
        if (externalCamRef.current) { exitEditor(); } else { enterEditor(); }
        return;
      }
      const ec = externalCamRef.current;
      if (!ec) return;

      if (ev.key === "," || ev.key === "[") { ec.frame = Math.max(0, ec.frame - 1); }
      else if (ev.key === "." || ev.key === "]") { ec.frame = Math.min(frameCount - 1, ec.frame + 1); }
      else if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); editorCapture(true, ec); }
      else if (k === "z" || k === "x") { editorCapture(false, ec); }
      else return;
      camRef.current = { cx: ec.cx, cy: ec.cy, scale: ec.scale };
      draw(ec.frame);
      setEditorHud({ frame: ec.frame, scale: ec.scale, cx: ec.cx, cy: ec.cy });
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [frameCount, draw, enterEditor, exitEditor, editorCapture, sectionRef]);

  // ── Editor: wheel zoom to cursor ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (ev: WheelEvent) => {
      const ec = externalCamRef.current;
      if (!ec) return;
      ev.preventDefault();
      const before = screenToFrame(ev.clientX, ev.clientY);
      ec.scale = Math.min(Math.max(ec.scale * (ev.deltaY < 0 ? 1.1 : 1 / 1.1), 1), 30);
      const after = screenToFrame(ev.clientX, ev.clientY);
      ec.cx += before.fx - after.fx;
      ec.cy += before.fy - after.fy;
      ec.cx = Math.min(Math.max(ec.cx, 0), 1);
      ec.cy = Math.min(Math.max(ec.cy, 0), 1);
      camRef.current = { cx: ec.cx, cy: ec.cy, scale: ec.scale };
      draw(ec.frame);
      setEditorHud({ frame: ec.frame, scale: ec.scale, cx: ec.cx, cy: ec.cy });
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [canvasRef, screenToFrame, draw]);

  // ── Editor: pan by drag ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleDown = (ev: MouseEvent) => {
      if (!externalCamRef.current) return;
      dragRef.current = { active: true, lastX: ev.clientX, lastY: ev.clientY };
    };
    const handleUp = () => { dragRef.current.active = false; };
    const handleMove = (ev: MouseEvent) => {
      const ec = externalCamRef.current;
      if (!ec || !dragRef.current.active) return;
      const g = frameGeometry();
      if (!g || g.drawW === 0) return;
      ec.cx -= (ev.clientX - dragRef.current.lastX) / g.drawW;
      ec.cy -= (ev.clientY - dragRef.current.lastY) / g.drawH;
      ec.cx = Math.min(Math.max(ec.cx, 0), 1);
      ec.cy = Math.min(Math.max(ec.cy, 0), 1);
      dragRef.current.lastX = ev.clientX;
      dragRef.current.lastY = ev.clientY;
      camRef.current = { cx: ec.cx, cy: ec.cy, scale: ec.scale };
      draw(ec.frame);
      setEditorHud({ frame: ec.frame, scale: ec.scale, cx: ec.cx, cy: ec.cy });
    };
    canvas.addEventListener("mousedown", handleDown);
    window.addEventListener("mouseup", handleUp);
    window.addEventListener("mousemove", handleMove);
    return () => {
      canvas.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
      window.removeEventListener("mousemove", handleMove);
    };
  }, [canvasRef, frameGeometry, draw]);

  // ── Scroll handler (skips when editor active) ──
  const timelineRef = useRef(timeline);
  timelineRef.current = timeline;

  useEffect(() => {
    const handleScroll = () => {
      if (externalCamRef.current) return;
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
          frameIndex = Math.min(frameCount - 1, Math.floor(progress * playbackSpeed * frameCount));
          targetCam = { cx: 0.5, cy: 0.5, scale: 1 };
        }

        camRef.current = smoothCamera(camRef.current, targetCam, easing);
        stateRef.current = { frameIndex, cam: camRef.current };

        if (frameIndex !== lastFrameRef.current || timelineRef.current) {
          lastFrameRef.current = frameIndex;
          draw(frameIndex);
        }

        updateCards(activeScene, sceneT);
        updateVideoCards(activeScene, sceneT);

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
  }, [draw, easing, frameCount, updateCards]);

  // ── Coordinate unproject ──
  const getFrameCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const img = imagesRef.current[lastFrameRef.current];
    if (!canvas || !img || !img.naturalWidth) return null;
    const { baseW, baseH } = baseSizeRef.current;
    if (baseW === 0) return null;
    return unprojectClick(clientX, clientY, canvas, img, baseW, baseH, camRef.current);
  }, [canvasRef]);

  // ── Public API (engine-like) ──
  // Helper to get the current editor state for video card placement
  const getEditorState = useCallback(() => ({
    cx: camRef.current.cx,
    cy: camRef.current.cy,
    scale: camRef.current.scale,
    frame: externalCamRef.current?.frame ?? lastFrameRef.current,
  }), []);

  return {
    // State
    loaded,
    loadProgress,
    visibleIds,
    frameCount,
    get state() { return stateRef.current; },

    // Actions
    resize,
    draw,
    frameGeometry,
    getFrameCoords,
    buildCards,

    // Refs (for imperative access)
    camRef,
    lastFrameRef,

    // Editor
    editorHud,
    setExternalCam,
    clearExternalCam,
    getEditorState,
  };
}
