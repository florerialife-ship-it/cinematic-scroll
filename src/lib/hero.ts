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
