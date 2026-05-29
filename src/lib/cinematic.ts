import type { ZoomScene } from "@/types/scenes";

export const CINE_FRAME_COUNT = 96;

export const cineFramePath = (n: number) =>
  `/frames2/frame_${String(n).padStart(4, "0")}.webp`;

export type Beat = {
  id: string;
  show: number;
  hide: number;
  label: string;
  quote: string;
  speaker: string;
  film: string;
};

export const BEATS: Beat[] = [
  {
    id: "b1",
    show: 0.1,
    hide: 0.32,
    label: "01 — Apertura",
    quote: "Tu frase para el primer tercio.",
    speaker: "Nombre",
    film: "Referencia 1",
  },
  {
    id: "b2",
    show: 0.38,
    hide: 0.6,
    label: "02 — Desarrollo",
    quote: "Tu frase para la mitad.",
    speaker: "Nombre",
    film: "Referencia 2",
  },
  {
    id: "b3",
    show: 0.66,
    hide: 0.85,
    label: "03 — Clímax",
    quote: "Tu frase para el final.",
    speaker: "Nombre",
    film: "Referencia 3",
  },
];

export const CINE_SCENES: ZoomScene[] = [
  {
    atFrame: 0, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/cierre.mp4",
  },
  {
    atFrame: 1, zoom: { cx: 0.152, cy: 0.181, scale: 14.42 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 9, zoom: { cx: 0.277, cy: 0.456, scale: 21.11 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 11, zoom: { cx: 0.796, cy: 0.494, scale: 3.80 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 12, zoom: { cx: 0.5, cy: 0.5, scale: 30 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 16, zoom: { cx: 0.436, cy: 0.456, scale: 13.11 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 19, zoom: { cx: 0.615, cy: 0.503, scale: 30 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 28, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 31, zoom: { cx: 0.498, cy: 0.260, scale: 2.85 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 36, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard2.mp4",
  },
  {
    atFrame: 42, zoom: { cx: 0.5, cy: 0.5, scale: 30 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard3.mp4",
  },
  {
    atFrame: 51, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/vcard1.mp4",
  },
  {
    atFrame: 95, zoom: { cx: 0.5, cy: 0.5, scale: 2 }, hold: 90,
    card: null, videoBlobUrl: "/videos/cierre.mp4",
  },
];
