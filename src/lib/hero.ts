import type { ZoomScene } from "@/types/scenes";

export const FRAME_COUNT = 121;

export const framePath = (n: number) =>
  `/frames/frame_${String(n).padStart(4, "0")}.webp`;

export type Dialogue = {
  id: string;
  show: number;
  hide: number;
  quote: string;
  speaker: string;
  film: string;
};

export const DIALOGUES: Dialogue[] = [
  {
    id: "d1",
    show: 0.1,
    hide: 0.32,
    quote: "Tu frase para el primer tercio.",
    speaker: "Nombre",
    film: "Referencia 1",
  },
  {
    id: "d2",
    show: 0.38,
    hide: 0.6,
    quote: "Tu frase para la mitad.",
    speaker: "Nombre",
    film: "Referencia 2",
  },
  {
    id: "d3",
    show: 0.66,
    hide: 0.85,
    quote: "Tu frase para el final.",
    speaker: "Nombre",
    film: "Referencia 3",
  },
];

export const HERO_TEXT_FADE_END = 0.08;

export const HERO_SCENES: ZoomScene[] = [
  {
    atFrame: 25,
    zoom: { cx: 0.35, cy: 0.40, scale: 2.8 },
    hold: 90,
    card: null,
    videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 65,
    zoom: { cx: 0.60, cy: 0.50, scale: 3.2 },
    hold: 90,
    card: null,
    videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 105,
    zoom: { cx: 0.50, cy: 0.35, scale: 2.5 },
    hold: 90,
    card: null,
    videoBlobUrl: "/videos/vcard3.mp4",
  },
];
