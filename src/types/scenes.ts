export interface ZoomCamera {
  cx: number;
  cy: number;
  scale: number;
}

export interface ZoomCard {
  kicker: string;
  title: string;
  body: string;
  cx: number;
  cy: number;
  frameWidth: number;
}

export interface ZoomScene {
  atFrame: number;
  zoom: ZoomCamera;
  hold: number;
  card: ZoomCard | null;
}

export interface FrameGeometry {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

export interface TimelineSegment {
  type: "play" | "zoom";
  startUnit: number;
  fromFrame?: number;
  toFrame?: number;
  frame?: number;
  hold?: number;
  scene?: ZoomScene;
}

export interface Timeline {
  segments: TimelineSegment[];
  totalUnits: number;
}

export interface CameraState {
  cx: number;
  cy: number;
  scale: number;
}

export interface StateResult {
  frameIndex: number;
  cam: CameraState;
  activeScene: ZoomScene | null;
  sceneT: number;
}

export interface DrawParams {
  drawW: number;
  drawH: number;
  drawX: number;
  drawY: number;
}

// ── Project types ──

export interface FrameSet {
  path: string;
  pattern: string;
  count: number;
  pad: number;
}

export interface ProjectSettings {
  scrollHeightVh: number;
  easing: number;
  cardsAlwaysVisible: boolean;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  builtin: boolean;
  frames: FrameSet;
  scenes: ZoomScene[];
  settings: ProjectSettings;
  /** Only for dynamic projects: in-memory images */
  images?: HTMLImageElement[];
  /** Only for dynamic projects: video dimensions */
  videoWidth?: number;
  videoHeight?: number;
}
