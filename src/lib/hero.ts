import type { ZoomScene } from "@/types/scenes";

export const FRAME_COUNT = 96;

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
    atFrame: 6, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 16, zoom: { cx: 0.676, cy: 0.320, scale: 13.11 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 39, zoom: { cx: 0.229, cy: 0.449, scale: 3.14 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 43, zoom: { cx: 0.723, cy: 0.422, scale: 4.18 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 43, zoom: { cx: 0.5, cy: 0.5, scale: 5.05 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 67, zoom: { cx: 0.200, cy: 0.392, scale: 7.40 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 70, zoom: { cx: 0.784, cy: 0.507, scale: 2.85 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 81, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 94, zoom: { cx: 0.263, cy: 0.279, scale: 2.59 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 95, zoom: { cx: 0.795, cy: 0.222, scale: 3.80 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 94, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
];
