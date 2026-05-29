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
