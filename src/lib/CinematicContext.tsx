"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";

// ─── Tipos ──────────────────────────────────────────────

export type TextPosition =
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "top-left"
  | "top-right"
  | "center";

export type FontFamily = "geist" | "inter" | "system" | "serif";
export type TitleSize = "text-4xl" | "text-5xl" | "text-6xl" | "text-7xl" | "text-8xl" | "text-9xl";
export type TitleWeight = "font-normal" | "font-medium" | "font-semibold" | "font-bold" | "font-extrabold";

export interface DialogueBeat {
  id: string;
  show: number;
  hide: number;
  label?: string;
  quote: string;
  speaker: string;
  film: string;
}

interface HeroConfig {
  badge: string;
  title: string;
  titleHighlight: string;
  description: string;
  titleSize: TitleSize;
  titleWeight: TitleWeight;
  textPosition: TextPosition;
  dialogues: DialogueBeat[];
}

interface CineConfig {
  badge: string;
  titleFirst: string;
  titleFirstHighlight: string;
  titleSecond: string;
  titleSecondHighlight: string;
  description: string;
  titleSize: TitleSize;
  titleWeight: TitleWeight;
  textPosition: TextPosition;
  beats: DialogueBeat[];
}

interface GlobalConfig {
  accentColor: string;
  backgroundColor: string;
  foregroundColor: string;
  fontFamily: FontFamily;
  hudEnabled: boolean;
}

interface CinematicState {
  global: GlobalConfig;
  hero: HeroConfig;
  cine: CineConfig;
}

// ─── Defaults ───────────────────────────────────────────

const defaults: CinematicState = {
  global: {
    accentColor: "#d4a22f",
    backgroundColor: "#0a0a0b",
    foregroundColor: "#ededed",
    fontFamily: "geist",
    hudEnabled: true,
  },
  hero: {
    badge: "VIDEO 1 // PRESENTACIÓN",
    title: "Título",
    titleHighlight: "Principal.",
    description: "Descripción de lo que se ve en el video. Scroll para ver la secuencia completa.",
    titleSize: "text-7xl",
    titleWeight: "font-semibold",
    textPosition: "bottom-left",
    dialogues: [
      { id: "d1", show: 0.1, hide: 0.32, quote: "Tu frase para el primer tercio.", speaker: "Nombre", film: "Referencia 1" },
      { id: "d2", show: 0.38, hide: 0.6, quote: "Tu frase para la mitad.", speaker: "Nombre", film: "Referencia 2" },
      { id: "d3", show: 0.66, hide: 0.85, quote: "Tu frase para el final.", speaker: "Nombre", film: "Referencia 3" },
    ],
  },
  cine: {
    badge: "VIDEO 2 // SECUENCIA FINAL",
    titleFirst: "Primera",
    titleFirstHighlight: "Frase.",
    titleSecond: "Y ahora",
    titleSecondHighlight: "La Segunda.",
    description: "Descripción de la segunda secuencia. El texto cambia a mitad del scroll.",
    titleSize: "text-6xl",
    titleWeight: "font-semibold",
    textPosition: "top-right",
    beats: [
      { id: "b1", show: 0.1, hide: 0.32, label: "01 — Apertura", quote: "Tu frase para el primer tercio.", speaker: "Nombre", film: "Referencia 1" },
      { id: "b2", show: 0.38, hide: 0.6, label: "02 — Desarrollo", quote: "Tu frase para la mitad.", speaker: "Nombre", film: "Referencia 2" },
      { id: "b3", show: 0.66, hide: 0.85, label: "03 — Clímax", quote: "Tu frase para el final.", speaker: "Nombre", film: "Referencia 3" },
    ],
  },
};

// ─── Context ────────────────────────────────────────────

export type ActiveSection = "hero" | "cine";

type CinematicContextType = {
  config: CinematicState;
  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;
  updateGlobal: (patch: Partial<GlobalConfig>) => void;
  updateHero: (patch: Partial<HeroConfig>) => void;
  updateCine: (patch: Partial<CineConfig>) => void;
  updateHeroDialogue: (index: number, patch: Partial<DialogueBeat>) => void;
  updateCineBeat: (index: number, patch: Partial<DialogueBeat>) => void;
  resetAll: () => void;
};

const CinematicContext = createContext<CinematicContextType | null>(null);

export function CinematicProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<CinematicState>(defaults);
  const [activeSection, setActiveSection] = useState<ActiveSection>("hero");

  const updateGlobal = useCallback((patch: Partial<GlobalConfig>) => {
    setConfig((prev) => ({ ...prev, global: { ...prev.global, ...patch } }));
  }, []);

  const updateHero = useCallback((patch: Partial<HeroConfig>) => {
    setConfig((prev) => ({ ...prev, hero: { ...prev.hero, ...patch } }));
  }, []);

  const updateCine = useCallback((patch: Partial<CineConfig>) => {
    setConfig((prev) => ({ ...prev, cine: { ...prev.cine, ...patch } }));
  }, []);

  const updateHeroDialogue = useCallback((index: number, patch: Partial<DialogueBeat>) => {
    setConfig((prev) => {
      const dialogues = [...prev.hero.dialogues];
      dialogues[index] = { ...dialogues[index], ...patch };
      return { ...prev, hero: { ...prev.hero, dialogues } };
    });
  }, []);

  const updateCineBeat = useCallback((index: number, patch: Partial<DialogueBeat>) => {
    setConfig((prev) => {
      const beats = [...prev.cine.beats];
      beats[index] = { ...beats[index], ...patch };
      return { ...prev, cine: { ...prev.cine, beats } };
    });
  }, []);

  const resetAll = useCallback(() => setConfig(defaults), []);

  // Sync CSS custom properties to document root
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent", config.global.accentColor);
    root.style.setProperty("--background", config.global.backgroundColor);
    root.style.setProperty("--foreground", config.global.foregroundColor);
  }, [config.global.accentColor, config.global.backgroundColor, config.global.foregroundColor]);

  return (
    <CinematicContext.Provider
      value={{ config, activeSection, setActiveSection, updateGlobal, updateHero, updateCine, updateHeroDialogue, updateCineBeat, resetAll }}
    >
      {children}
    </CinematicContext.Provider>
  );
}

export function useCinematic() {
  const ctx = useContext(CinematicContext);
  if (!ctx) throw new Error("useCinematic must be used within CinematicProvider");
  return ctx;
}

// ─── Helpers ────────────────────────────────────────────

export const fontFamilyMap: Record<FontFamily, string> = {
  geist: "var(--font-geist-sans)",
  inter: "var(--font-inter), sans-serif",
  system: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
};

export const titleSizeMap: Record<TitleSize, string> = {
  "text-4xl": "text-4xl md:text-5xl lg:text-6xl",
  "text-5xl": "text-5xl md:text-6xl lg:text-7xl",
  "text-6xl": "text-6xl md:text-7xl lg:text-8xl",
  "text-7xl": "text-7xl md:text-8xl lg:text-9xl",
  "text-8xl": "text-8xl md:text-9xl",
  "text-9xl": "text-9xl",
};

export const textPositionClasses: Record<TextPosition, string> = {
  "bottom-left": "inset-x-0 bottom-0 items-start text-left px-6 pb-24 md:px-12 md:pb-28",
  "bottom-center": "inset-x-0 bottom-0 items-center text-center px-6 pb-24",
  "bottom-right": "inset-x-0 bottom-0 items-end text-right px-6 pb-24 md:px-12 md:pb-28",
  "top-left": "inset-x-0 top-24 items-start text-left px-6 md:px-12",
  "top-right": "inset-x-0 top-24 items-end text-right px-6 md:px-12",
  "center": "inset-0 items-center justify-center text-center px-6",
};
