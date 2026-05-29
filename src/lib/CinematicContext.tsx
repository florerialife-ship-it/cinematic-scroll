"use client";

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import type { ZoomScene, CameraState, ClipData, ProjectData, TextCard } from "@/types/scenes";
import { HERO_SCENES } from "@/lib/hero";
import { CINE_SCENES } from "@/lib/cinematic";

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
  fontSize?: number;
  color?: string;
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
  scenes: ZoomScene[];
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
  scenes: ZoomScene[];
}

interface GlobalConfig {
  accentColor: string;
  backgroundColor: string;
  foregroundColor: string;
  fontFamily: FontFamily;
  hudEnabled: boolean;
  easing: number;
  cardsAlwaysVisible: boolean;
  playbackSpeed: number;
}

export interface EditorState {
  activeCamera: CameraState;
  activeFrameIndex: number;
}

export interface PendingPick {
  fx: number;
  fy: number;
  atFrame: number;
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
    easing: 0.32,
    cardsAlwaysVisible: true,
    playbackSpeed: 0.25,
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
    scenes: HERO_SCENES,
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
    scenes: CINE_SCENES,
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
  addHeroDialogue: () => void;
  removeHeroDialogue: (index: number) => void;
  addCineBeat: () => void;
  removeCineBeat: (index: number) => void;
  updateHeroScenes: (scenes: ZoomScene[]) => void;
  updateCineScenes: (scenes: ZoomScene[]) => void;
  editorState: EditorState;
  setEditorState: (s: EditorState) => void;
  pickerActive: boolean;
  setPickerActive: (v: boolean) => void;
  pendingPick: PendingPick | null;
  setPendingPick: (p: PendingPick | null) => void;
  dynamicProjects: ProjectData[];
  activeDynamicProjectId: string | null;
  setActiveDynamicProjectId: (id: string | null) => void;
  addDynamicProject: (project: ProjectData) => void;
  removeDynamicProject: (id: string) => void;
  addClipToProject: (projectId: string, clip: ClipData) => void;
  removeClipFromProject: (projectId: string, clipId: string) => void;
  updateProjectClipScenes: (projectId: string, clipId: string, scenes: ZoomScene[]) => void;
  updateProjectClipCards: (projectId: string, clipId: string, cards: TextCard[]) => void;
  updateProjectText: (projectId: string, data: { badge?: string; title?: string; titleHighlight?: string; description?: string }) => void;
  loadSavedConfig: (savedConfig: any) => void;
  resetAll: () => void;
};

const CinematicContext = createContext<CinematicContextType | null>(null);

export function CinematicProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<CinematicState>(defaults);
  const [activeSection, setActiveSection] = useState<ActiveSection>("hero");
  const [editorState, setEditorState] = useState<EditorState>({
    activeCamera: { cx: 0.5, cy: 0.5, scale: 1 },
    activeFrameIndex: 0,
  });
  const [pickerActive, setPickerActive] = useState(false);
  const [pendingPick, setPendingPick] = useState<PendingPick | null>(null);
  const [dynamicProjects, setDynamicProjects] = useState<ProjectData[]>([]);
  const [activeDynamicProjectId, setActiveDynamicProjectId] = useState<string | null>(null);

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

  let nextId = 10;
  const addHeroDialogue = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        dialogues: [...prev.hero.dialogues, {
          id: `d${nextId++}`,
          show: 0.1, hide: 0.4,
          quote: "Nueva frase", speaker: "Nombre", film: "Referencia",
        }],
      },
    }));
  }, []);

  const removeHeroDialogue = useCallback((index: number) => {
    setConfig((prev) => ({
      ...prev,
      hero: { ...prev.hero, dialogues: prev.hero.dialogues.filter((_, i) => i !== index) },
    }));
  }, []);

  const addCineBeat = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      cine: {
        ...prev.cine,
        beats: [...prev.cine.beats, {
          id: `b${nextId++}`,
          show: 0.1, hide: 0.4,
          label: "Nuevo beat", quote: "Nueva frase", speaker: "Nombre", film: "Referencia",
        }],
      },
    }));
  }, []);

  const removeCineBeat = useCallback((index: number) => {
    setConfig((prev) => ({
      ...prev,
      cine: { ...prev.cine, beats: prev.cine.beats.filter((_, i) => i !== index) },
    }));
  }, []);

  const updateHeroScenes = useCallback((scenes: ZoomScene[]) => {
    setConfig((prev) => ({ ...prev, hero: { ...prev.hero, scenes } }));
  }, []);

  const updateCineScenes = useCallback((scenes: ZoomScene[]) => {
    setConfig((prev) => ({ ...prev, cine: { ...prev.cine, scenes } }));
  }, []);

  const addDynamicProject = useCallback((project: ProjectData) => {
    setDynamicProjects((prev) => [...prev, project]);
  }, []);

  const removeDynamicProject = useCallback((id: string) => {
    setDynamicProjects((prev) => prev.filter((p) => p.id !== id));
    if (activeDynamicProjectId === id) setActiveDynamicProjectId(null);
  }, [activeDynamicProjectId]);

  const addClipToProject = useCallback((projectId: string, clip: ClipData) => {
    setDynamicProjects((prev) => prev.map((p) =>
      p.id === projectId ? { ...p, clips: [...p.clips, clip] } : p
    ));
  }, []);

  const removeClipFromProject = useCallback((projectId: string, clipId: string) => {
    setDynamicProjects((prev) => prev.map((p) =>
      p.id === projectId ? { ...p, clips: p.clips.filter((c) => c.id !== clipId) } : p
    ));
  }, []);

  const updateProjectClipScenes = useCallback((projectId: string, clipId: string, scenes: ZoomScene[]) => {
    setDynamicProjects((prev) => prev.map((p) =>
      p.id === projectId ? {
        ...p,
        clips: p.clips.map((c) => c.id === clipId ? { ...c, scenes } : c)
      } : p
    ));
  }, []);

  const updateProjectClipCards = useCallback((projectId: string, clipId: string, cards: TextCard[]) => {
    setDynamicProjects((prev) => prev.map((p) =>
      p.id === projectId ? {
        ...p,
        clips: p.clips.map((c) => c.id === clipId ? { ...c, cards } : c)
      } : p
    ));
  }, []);

  const updateProjectText = useCallback((projectId: string, data: { badge?: string; title?: string; titleHighlight?: string; description?: string }) => {
    setDynamicProjects((prev) => prev.map((p) =>
      p.id === projectId ? { ...p, ...data } : p
    ));
  }, []);

  const loadSavedConfig = useCallback((savedConfig: any) => {
    if (!savedConfig || !savedConfig.global) return;

    // Restore blob URLs from saved base64 data
    const restoreScenes = (scenes: any[]) => {
      return scenes.map((scene: any) => {
        if (scene._videoBase64) {
          const byteString = atob(scene._videoBase64.split(',')[1]);
          const mimeType = scene._videoBase64.split(',')[0].split(':')[1].split(';')[0];
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) { ia[i] = byteString.charCodeAt(i); }
          const blob = new Blob([ab], { type: mimeType });
          scene.videoBlobUrl = URL.createObjectURL(blob);
          delete scene._videoBase64;
        }
        return scene;
      });
    };

    // Merge saved config onto defaults to ensure no missing fields
    setConfig({
      global: { ...defaults.global, ...savedConfig.global },
      hero: { ...defaults.hero, ...savedConfig.hero,
        scenes: Array.isArray(savedConfig.hero?.scenes) ? restoreScenes(savedConfig.hero.scenes) : defaults.hero.scenes,
        dialogues: Array.isArray(savedConfig.hero?.dialogues) ? savedConfig.hero.dialogues : defaults.hero.dialogues,
      },
      cine: { ...defaults.cine, ...savedConfig.cine,
        scenes: Array.isArray(savedConfig.cine?.scenes) ? restoreScenes(savedConfig.cine.scenes) : defaults.cine.scenes,
        beats: Array.isArray(savedConfig.cine?.beats) ? savedConfig.cine.beats : defaults.cine.beats,
      },
    });
  }, []);

  const resetAll = useCallback(() => {
    setConfig(defaults);
    setDynamicProjects([]);
    setActiveDynamicProjectId(null);
  }, []);

  // Sync CSS custom properties to document root
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent", config.global.accentColor);
    root.style.setProperty("--background", config.global.backgroundColor);
    root.style.setProperty("--foreground", config.global.foregroundColor);
  }, [config.global.accentColor, config.global.backgroundColor, config.global.foregroundColor]);

  return (
    <CinematicContext.Provider
      value={{ config, activeSection, setActiveSection, updateGlobal, updateHero, updateCine, updateHeroDialogue, updateCineBeat, addHeroDialogue, removeHeroDialogue, addCineBeat, removeCineBeat, updateHeroScenes, updateCineScenes, editorState, setEditorState, pickerActive, setPickerActive, pendingPick, setPendingPick, dynamicProjects, activeDynamicProjectId, setActiveDynamicProjectId, addDynamicProject, removeDynamicProject, addClipToProject, removeClipFromProject, updateProjectClipScenes, updateProjectClipCards, updateProjectText, loadSavedConfig, resetAll }}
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
