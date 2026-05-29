import type { ZoomScene } from "@/types/scenes";

export const CINE_FRAME_COUNT = 181;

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
    atFrame: 170,
    zoom: { cx: 0.50, cy: 0.45, scale: 2.5 },
    hold: 90,
    card: null,
    videoBlobUrl: "/videos/cierre.mp4",
  },
];
