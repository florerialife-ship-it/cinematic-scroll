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
  embeddedFrames?: HTMLImageElement[];
  embeddedFrameCount?: number;
  videoBlobUrl?: string;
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
  images?: HTMLImageElement[];
  videoWidth?: number;
  videoHeight?: number;
}

// ── Multi-clip dynamic project types ──

export interface TextCard {
  id: string;
  show: number;
  hide: number;
  quote: string;
  speaker: string;
  film: string;
  fontSize?: number;
  color?: string;
}

export interface ClipData {
  id: string;
  name: string;
  frameCount: number;
  images: HTMLImageElement[];
  width: number;
  height: number;
  scenes: ZoomScene[];
  cards: TextCard[];
}

export interface ProjectData {
  id: string;
  name: string;
  description?: string;
  badge?: string;
  title?: string;
  titleHighlight?: string;
  clips: ClipData[];
  createdAt: number;
}
