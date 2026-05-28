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
    atFrame: 35,
    zoom: { cx: 0.32, cy: 0.45, scale: 2.4 },
    hold: 30,
    card: {
      kicker: "Punto 01",
      title: "El primer detalle",
      body: "La cámara acerca a este punto del frame. La tarjeta está anclada al frame y escala con el zoom.",
      cx: 0.36, cy: 0.28, frameWidth: 0.16,
    },
  },
  {
    atFrame: 80,
    zoom: { cx: 0.68, cy: 0.55, scale: 3.0 },
    hold: 30,
    card: {
      kicker: "Punto 02",
      title: "Segundo enfoque",
      body: "Otro punto distinto. La tarjeta se mueve y escala junto con el contenido del frame.",
      cx: 0.62, cy: 0.38, frameWidth: 0.14,
    },
  },
  {
    atFrame: 110,
    zoom: { cx: 0.5, cy: 0.4, scale: 2.0 },
    hold: 30,
    card: {
      kicker: "Punto 03",
      title: "Cierre",
      body: "Último punto antes de que termine la secuencia. Zoom out y sigue el video.",
      cx: 0.52, cy: 0.26, frameWidth: 0.18,
    },
  },
];
