import type { ZoomScene, Timeline, CameraState, StateResult, DrawParams } from "@/types/scenes";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function buildTimeline(scenes: ZoomScene[], frameCount: number): Timeline {
  const sorted = [...scenes].sort((a, b) => a.atFrame - b.atFrame);
  const segments: Timeline["segments"] = [];
  let unit = 0;
  let frame = 0;

  for (const sc of sorted) {
    if (sc.atFrame > frame) {
      segments.push({ type: "play", startUnit: unit, fromFrame: frame, toFrame: sc.atFrame });
      unit += sc.atFrame - frame;
      frame = sc.atFrame;
    }
    const hold = sc.hold || 30;
    segments.push({ type: "zoom", startUnit: unit, frame: sc.atFrame, hold, scene: sc });
    unit += hold;
  }
  if (frame < frameCount - 1) {
    segments.push({ type: "play", startUnit: unit, fromFrame: frame, toFrame: frameCount - 1 });
    unit += frameCount - 1 - frame;
  }
  return { segments, totalUnits: unit };
}

export function stateFromProgress(progress: number, timeline: Timeline): StateResult {
  const u = progress * timeline.totalUnits;
  const segs = timeline.segments;
  let seg = segs[segs.length - 1];
  for (let i = 0; i < segs.length; i++) {
    const next = segs[i + 1];
    if (!next || u < next.startUnit) { seg = segs[i]; break; }
  }

  if (seg.type === "play") {
    const span = seg.toFrame! - seg.fromFrame! || 1;
    const local = (u - seg.startUnit) / span;
    const frameIndex = Math.round(seg.fromFrame! + local * span);
    return { frameIndex, cam: { cx: 0.5, cy: 0.5, scale: 1 }, activeScene: null, sceneT: 0 };
  }

  const local = (u - seg.startUnit) / seg.hold!;
  const bell = Math.sin(Math.min(Math.max(local, 0), 1) * Math.PI);
  const z = seg.scene!.zoom;
  return {
    frameIndex: seg.frame!,
    cam: { cx: lerp(0.5, z.cx, bell), cy: lerp(0.5, z.cy, bell), scale: lerp(1, z.scale, bell) },
    activeScene: seg.scene!,
    sceneT: bell,
  };
}

export function smoothCamera(current: CameraState, target: CameraState, easing: number): CameraState {
  return {
    cx: current.cx + (target.cx - current.cx) * easing,
    cy: current.cy + (target.cy - current.cy) * easing,
    scale: current.scale + (target.scale - current.scale) * easing,
  };
}

export function computeDrawParams(
  baseW: number,
  baseH: number,
  canvasW: number,
  canvasH: number,
  camera: CameraState,
): DrawParams {
  const dw = baseW * camera.scale;
  const dh = baseH * camera.scale;
  const dx = canvasW / 2 - camera.cx * dw;
  const dy = canvasH / 2 - camera.cy * dh;
  return { drawW: dw, drawH: dh, drawX: dx, drawY: dy };
}

export function unprojectClick(
  clientX: number,
  clientY: number,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  baseW: number,
  baseH: number,
  camera: CameraState,
): { fx: number; fy: number } {
  const rect = canvas.getBoundingClientRect();
  const cw = rect.width;
  const ch = rect.height;
  const dw = baseW * camera.scale;
  const dh = baseH * camera.scale;
  const dx = cw / 2 - camera.cx * dw;
  const dy = ch / 2 - camera.cy * dh;
  const fx = (clientX - rect.left - dx) / dw;
  const fy = (clientY - rect.top - dy) / dh;
  return { fx: +fx.toFixed(3), fy: +fy.toFixed(3) };
}
