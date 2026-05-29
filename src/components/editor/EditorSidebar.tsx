"use client";

import { useState, useEffect, useCallback } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import type { ActiveSection, FontFamily, TextPosition, TitleSize, TitleWeight } from "@/lib/CinematicContext";
import type { ZoomScene } from "@/types/scenes";
import { VideoUploader } from "@/components/editor/VideoUploader";
import { saveProjectWithFrames } from "@/lib/projectStorage";

interface SavedPresentation {
  id: string;
  name: string;
  savedAt: number;
  config: any;
}

const tabs = ["Global", "Video 1", "Video 2"] as const;
type Tab = (typeof tabs)[number];

const sectionToTab: Record<ActiveSection, Tab> = {
  hero: "Video 1",
  cine: "Video 2",
};

function newScene(atFrame = 0): ZoomScene {
  return {
    atFrame,
    zoom: { cx: 0.5, cy: 0.5, scale: 2.5 },
    hold: 30,
    card: { kicker: "Punto", title: "Título", body: "Texto...", cx: 0.5, cy: 0.5, frameWidth: 0.16 },
  };
}

export function EditorSidebar() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<Tab>("Global");
  const {
    config, activeSection, setActiveSection,
    updateGlobal, updateHero, updateCine,
    updateHeroDialogue, updateCineBeat,
    addHeroDialogue, removeHeroDialogue,
    addCineBeat, removeCineBeat,
    updateHeroScenes, updateCineScenes,
    dynamicProjects, addDynamicProject, removeDynamicProject, addClipToProject, removeClipFromProject, updateProjectText,
    activeDynamicProjectId,
    resetAll,
  } = useCinematic();

  // Sync sidebar width CSS variable so the scroll wrapper adjusts
  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-width", open ? "380px" : "0px");
    return () => { document.documentElement.style.setProperty("--sidebar-width", "0px"); };
  }, [open]);

  // Auto-switch tab when scrolling into a different section
  useEffect(() => {
    setTab(sectionToTab[activeSection]);
  }, [activeSection]);

  const g = config.global;
  const h = config.hero;
  const c = config.cine;

  const handleSave = useCallback(async () => {
    const name = prompt("Nombre de la presentación:", "Mi Presentación " + new Date().toLocaleDateString());
    if (!name) return;

    const activeProj = activeDynamicProjectId
      ? dynamicProjects.find((p) => p.id === activeDynamicProjectId)
      : null;

    let saved: SavedPresentation;

    if (activeProj) {
      // Save dynamic project with frames
      saved = {
        id: "saved_proj_" + Date.now(),
        name,
        savedAt: Date.now(),
        config: {
          _type: "dynamic-project",
          projectData: JSON.parse(JSON.stringify(activeProj)),
        },
      };

      try {
        // Collect frames from all clips
        const framesByClip = new Map<string, HTMLImageElement[]>();
        for (const clip of activeProj.clips) {
          if (clip.images && clip.images.length > 0) {
            framesByClip.set(clip.id, clip.images);
          }
        }
        await saveProjectWithFrames(saved, framesByClip);
        alert(`"${name}" guardada con ${activeProj.clips.reduce((s, c) => s + c.frameCount, 0)} frames.`);
      } catch (err) {
        alert("Error al guardar: " + (err as Error).message);
      }
    } else {
      // Save built-in slides config, preserving video blob URLs
      const cleanConfig = JSON.parse(JSON.stringify(config));

      // Convert blob URLs to base64 so they survive reload
      const allScenes: any[] = [
        ...(cleanConfig.hero?.scenes || []),
        ...(cleanConfig.cine?.scenes || []),
      ];
      for (const scene of allScenes) {
        if (scene.videoBlobUrl && scene.videoBlobUrl.startsWith('blob:')) {
          try {
            const response = await fetch(scene.videoBlobUrl);
            const blob = await response.blob();
            const base64 = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.readAsDataURL(blob);
            });
            scene._videoBase64 = base64;
          } catch { /* blob might be expired, keep the url as-is */ }
        }
      }

      saved = {
        id: "saved_" + Date.now(),
        name,
        savedAt: Date.now(),
        config: cleanConfig,
      };
      try {
        await saveProjectWithFrames(saved, new Map());
        alert(`"${name}" guardada en Mis Presentaciones.`);
      } catch (err) {
        alert("Error al guardar: " + (err as Error).message);
      }
    }
  }, [config, activeDynamicProjectId, dynamicProjects]);

  const input = (label: string, value: string, onChange: (v: string) => void, opts?: { type?: string; placeholder?: string }) => (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
      <input
        type={opts?.type ?? "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={opts?.placeholder}
        className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-xs text-foreground placeholder:text-zinc-600 focus:border-accent focus:outline-none"
      />
    </label>
  );

  const select = <T extends string>(label: string, value: T, options: readonly T[], onChange: (v: T) => void) => (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-zinc-900">
            {opt}
          </option>
        ))}
      </select>
    </label>
  );

  const colorInput = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="flex items-center gap-2">
      <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-9 cursor-pointer rounded border border-white/10 bg-transparent p-0.5"
      />
      <span className="font-mono text-[10px] text-zinc-400">{value}</span>
    </label>
  );

  const rangeSlider = (label: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void) => (
    <label className="flex flex-col gap-1">
      <div className="flex justify-between">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
        <span className="font-mono text-[10px] text-accent">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1 cursor-pointer accent-accent"
      />
    </label>
  );

  // Helpers for per-scene updates
  const updateHeroScene = (index: number, patch: Partial<ZoomScene>) => {
    const scenes = [...h.scenes];
    scenes[index] = { ...scenes[index], ...patch };
    updateHeroScenes(scenes);
  };
  const updateCineScene = (index: number, patch: Partial<ZoomScene>) => {
    const scenes = [...c.scenes];
    scenes[index] = { ...scenes[index], ...patch };
    updateCineScenes(scenes);
  };

  const removeHeroScene = (index: number) => {
    updateHeroScenes(h.scenes.filter((_, i) => i !== index));
  };
  const removeCineScene = (index: number) => {
    updateCineScenes(c.scenes.filter((_, i) => i !== index));
  };

  // Render a zoom scenes editor for a given section
  const zoomScenesEditor = (
    sectionScenes: ZoomScene[],
    updateScene: (i: number, p: Partial<ZoomScene>) => void,
    removeScene: (i: number) => void,
    addScene: () => void,
    exportScenes: () => void,
  ) => (
    <>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Zoom Scenes ({sectionScenes.length})</p>
        <div className="flex gap-1">
          <button onClick={addScene} className="rounded px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-accent border border-accent/30 hover:bg-accent/10 transition-colors">
            + Añadir
          </button>
          {sectionScenes.length > 0 && (
            <button onClick={exportScenes} className="rounded px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-400 border border-white/10 hover:bg-white/5 transition-colors">
              Copiar JSON
            </button>
          )}
        </div>
      </div>
      {sectionScenes.length === 0 && (
        <p className="text-[10px] text-zinc-600 italic">
          Sin escenas de zoom. Usa "Añadir" o pulsa <kbd className="bg-zinc-800 text-zinc-400 px-1 rounded text-[9px]">E</kbd> para entrar al editor interactivo (rueda=zoom, arrastrar=pan, Enter=capturar).
        </p>
      )}
      {sectionScenes.map((sc, i) => (
        <details key={i} className="rounded-lg border border-white/10 bg-white/[0.02]" open={sectionScenes.length <= 1}>
          <summary className="cursor-pointer px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-foreground">
            Escena {i + 1} — frame {sc.atFrame} {sc.card?.title ? `· ${sc.card.title}` : "(sin tarjeta)"}
          </summary>
          <div className="space-y-2.5 px-4 pb-4">
            {rangeSlider("Frame", sc.atFrame, 0, 240, 1, (v) => updateScene(i, { atFrame: v }))}
            <div className="grid grid-cols-3 gap-2">
              {rangeSlider("CX", Math.round(sc.zoom.cx * 1000), 0, 1000, 1, (v) => updateScene(i, { zoom: { ...sc.zoom, cx: v / 1000 } }))}
              {rangeSlider("CY", Math.round(sc.zoom.cy * 1000), 0, 1000, 1, (v) => updateScene(i, { zoom: { ...sc.zoom, cy: v / 1000 } }))}
              {rangeSlider("Scale", Math.round(sc.zoom.scale * 10) / 10, 1, 5, 0.1, (v) => updateScene(i, { zoom: { ...sc.zoom, scale: v } }))}
            </div>
            {rangeSlider("Hold", sc.hold, 10, 80, 1, (v) => updateScene(i, { hold: v }))}

            <hr className="border-white/5" />
            <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-600">Tarjeta de zoom (anclada al frame)</p>
            {input("Kicker", sc.card?.kicker ?? "", (v) => updateScene(i, { card: { ...sc.card!, kicker: v } }))}
            {input("Título", sc.card?.title ?? "", (v) => updateScene(i, { card: { ...sc.card!, title: v } }))}
            {input("Body", sc.card?.body ?? "", (v) => updateScene(i, { card: { ...sc.card!, body: v } }))}
            <div className="grid grid-cols-3 gap-2">
              {rangeSlider("CX", Math.round((sc.card?.cx ?? 0.5) * 1000), 0, 1000, 1, (v) => updateScene(i, { card: { ...sc.card!, cx: v / 1000 } }))}
              {rangeSlider("CY", Math.round((sc.card?.cy ?? 0.5) * 1000), 0, 1000, 1, (v) => updateScene(i, { card: { ...sc.card!, cy: v / 1000 } }))}
              {rangeSlider("Ancho", Math.round((sc.card?.frameWidth ?? 0.16) * 1000), 10, 500, 1, (v) => updateScene(i, { card: { ...sc.card!, frameWidth: v / 1000 } }))}
            </div>
            <p className="text-[9px] text-zinc-500">CX/CY = centro en el frame (0..1). Ancho = fracción del frame.</p>

            <button onClick={() => removeScene(i)} className="mt-2 w-full rounded border border-red-500/30 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-red-400 hover:bg-red-500/10 transition-colors">
              Eliminar escena
            </button>
          </div>
        </details>
      ))}
    </>
  );

  return (
    <>
      {/* Toggle button — always fixed */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed right-4 top-4 z-[100] flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md font-mono text-xs text-foreground hover:bg-white/[0.12] transition-all"
        title={open ? "Cerrar editor" : "Abrir editor"}
      >
        {open ? "×" : "✎"}
      </button>

      {/* Sidebar — fixed to viewport, content wrapper adjusts via --sidebar-width */}
      <aside
        className={`fixed right-0 top-0 z-[55] flex h-screen flex-col border-l border-white/10 bg-zinc-950/95 transition-all duration-300 overflow-hidden ${
          open ? "w-[380px]" : "w-0 border-l-0"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4" style={{ paddingTop: "3.5rem" }}>
          <div className="overflow-hidden">
            <h2 className="font-sans text-sm font-semibold text-foreground whitespace-nowrap">Editor de Contenido</h2>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 whitespace-nowrap">Cambios en tiempo real</p>
          </div>
          <div className="flex gap-1 flex-shrink-0 ml-2">
            <button
              onClick={handleSave}
              className="rounded-md border border-accent/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-accent hover:bg-accent/10 transition-colors"
              title="Guardar presentación actual"
            >
              Guardar
            </button>
            <button
              onClick={resetAll}
              className="rounded-md border border-red-500/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-red-400 hover:bg-red-500/10 transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 flex-shrink-0">
          {tabs.map((t) => {
            const isAutoSelected = sectionToTab[activeSection] === t && activeSection;
            return (
              <button
                key={t}
                onClick={() => { setTab(t); if (t === "Video 1") setActiveSection("hero"); if (t === "Video 2") setActiveSection("cine"); }}
                className={`flex-1 py-2.5 font-mono text-[10px] uppercase tracking-wider transition-colors relative ${
                  tab === t ? "border-b-2 border-accent text-accent" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {t}
                {isAutoSelected && tab !== t && (
                  <span className="absolute -top-0.5 right-1.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* ─── GLOBAL ─── */}
          {tab === "Global" && (
            <>
              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Colores</p>
              <div className="space-y-2">
                {colorInput("Accent", g.accentColor, (v) => updateGlobal({ accentColor: v }))}
                {colorInput("Fondo", g.backgroundColor, (v) => updateGlobal({ backgroundColor: v }))}
                {colorInput("Texto", g.foregroundColor, (v) => updateGlobal({ foregroundColor: v }))}
              </div>

              <hr className="border-white/5" />

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Tipografía</p>
              <div className="space-y-3">
                {select<FontFamily>("Familia", g.fontFamily, ["geist", "inter", "system", "serif"], (v) => updateGlobal({ fontFamily: v }))}
              </div>

              <hr className="border-white/5" />

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Zoom y Velocidad</p>
              <div className="space-y-3">
                {rangeSlider("Easing", Math.round(g.easing * 100) / 100, 0.05, 0.6, 0.01, (v) => updateGlobal({ easing: v }))}
                {rangeSlider("Velocidad video", Math.round(g.playbackSpeed * 100), 5, 100, 5, (v) => updateGlobal({ playbackSpeed: v / 100 }))}
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={g.cardsAlwaysVisible}
                    onChange={(e) => updateGlobal({ cardsAlwaysVisible: e.target.checked })}
                    className="accent-accent"
                  />
                  <span className="text-xs text-zinc-400">Tarjetas siempre visibles (Modo Prezi)</span>
                </label>
              </div>

              <hr className="border-white/5" />

              <VideoUploader
                onAddClip={(clip) => {
                  // Add to existing projects or create new one
                  if (dynamicProjects.length > 0) {
                    addClipToProject(dynamicProjects[dynamicProjects.length - 1].id, clip);
                  } else {
                    addDynamicProject({
                      id: "proj_" + Date.now(),
                      name: "Proyecto " + (dynamicProjects.length + 1),
                      clips: [clip],
                      createdAt: Date.now(),
                    });
                  }
                }}
                existingClipCount={dynamicProjects.length > 0 ? dynamicProjects[dynamicProjects.length - 1].clips.length : 0}
              />

              {/* Built-in sections — always visible for management */}
              <hr className="border-white/5" />
              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Secciones del proyecto ({2 + dynamicProjects.length})</p>
              {([
                { name: "Video 1 — Hero", frames: 121, scenes: config.hero.scenes.length, tab: "Video 1" as const, builtin: true, clipId: "" },
                { name: "Video 2 — Cinematic", frames: 181, scenes: config.cine.scenes.length, tab: "Video 2" as const, builtin: true, clipId: "" },
                ...dynamicProjects.map((proj) => {
                  const totalFrames = proj.clips.reduce((s, c) => s + c.frameCount, 0);
                  const totalScenes = proj.clips.reduce((s, c) => s + c.scenes.length, 0);
                  return {
                    name: proj.name + (proj.clips.length > 1 ? ` (${proj.clips.length} videos)` : ""),
                    frames: totalFrames,
                    scenes: totalScenes,
                    tab: "Video 1" as const,
                    builtin: false,
                    clipId: proj.id,
                    clipCount: proj.clips.length,
                  };
                }),
              ].map((s) => (
                <div key={s.name + (s.builtin ? "" : s.clipId)} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-mono text-[10px] text-zinc-300 truncate">{s.name}</p>
                      {s.builtin && (
                        <span className="font-mono text-[8px] uppercase tracking-wider text-zinc-600 border border-zinc-700 rounded px-1">Fijo</span>
                      )}
                    </div>
                    <p className="font-mono text-[9px] text-zinc-600">{s.frames} frames · {s.scenes} escenas</p>
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button
                      onClick={() => setTab(s.tab)}
                      className="rounded border border-white/20 px-2 py-0.5 font-mono text-[9px] text-zinc-400 hover:text-foreground hover:border-white/40 transition-colors"
                    >
                      Editar
                    </button>
                    {!s.builtin && "clipId" in s && (
                      <button
                        onClick={() => removeDynamicProject(s.clipId)}
                        className="rounded border border-red-500/30 px-1.5 py-0.5 font-mono text-[9px] text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              )))}

              <hr className="border-white/5" />

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Interfaz</p>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={g.hudEnabled}
                  onChange={(e) => updateGlobal({ hudEnabled: e.target.checked })}
                  className="accent-accent"
                />
                <span className="text-xs text-zinc-400">Mostrar HUD (esquinas, barras)</span>
              </label>
            </>
          )}

          {/* ─── HERO ─── */}
          {tab === "Video 1" && (
            <>
              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Textos principales</p>
              <div className="space-y-3">
                {input("Badge", h.badge, (v) => updateHero({ badge: v }))}
                {input("Título", h.title, (v) => updateHero({ title: v }))}
                {input("Título resaltado", h.titleHighlight, (v) => updateHero({ titleHighlight: v }))}
                {input("Descripción", h.description, (v) => updateHero({ description: v }), { type: "textarea" })}
              </div>

              <hr className="border-white/5" />

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Estilo del título</p>
              <div className="space-y-3">
                {select<TitleSize>("Tamaño", h.titleSize, ["text-4xl", "text-5xl", "text-6xl", "text-7xl", "text-8xl", "text-9xl"], (v) => updateHero({ titleSize: v }))}
                {select<TitleWeight>("Peso", h.titleWeight, ["font-normal", "font-medium", "font-semibold", "font-bold", "font-extrabold"], (v) => updateHero({ titleWeight: v }))}
                {select<TextPosition>("Posición", h.textPosition, ["bottom-left", "bottom-center", "bottom-right", "top-left", "top-right", "center"], (v) => updateHero({ textPosition: v }))}
              </div>

              {/* Dynamic project text editor */}
              {dynamicProjects.length > 0 && (
                <>
                  <hr className="border-white/5" />
                  <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Textos — Proyectos</p>
                  {dynamicProjects.map((proj) => (
                    <div key={proj.id} className="space-y-2.5 rounded-lg border border-white/10 bg-white/[0.02] p-3">
                      <p className="font-mono text-[10px] text-zinc-400 truncate">{proj.name}</p>
                      {input("Badge", proj.badge || "", (v) => updateProjectText(proj.id, { badge: v }))}
                      {input("Título", proj.title || "", (v) => updateProjectText(proj.id, { title: v }))}
                      {input("Resaltado", proj.titleHighlight || "", (v) => updateProjectText(proj.id, { titleHighlight: v }))}
                      {input("Descripción", proj.description || "", (v) => updateProjectText(proj.id, { description: v }))}
                    </div>
                  ))}
                </>
              )}

              <hr className="border-white/5" />

              <div className="flex items-center justify-between">
                <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Tarjetas de frases ({h.dialogues.length})</p>
                <button onClick={addHeroDialogue} className="rounded px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-accent border border-accent/30 hover:bg-accent/10 transition-colors">
                  + Añadir
                </button>
              </div>
              {h.dialogues.map((d, i) => (
                <details key={d.id} className="rounded-lg border border-white/10 bg-white/[0.02]" open={h.dialogues.length <= 1}>
                  <summary className="cursor-pointer px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-foreground flex items-center justify-between">
                    <span>Tarjeta {i + 1} — {d.quote.slice(0, 25)}…</span>
                    <button onClick={(e) => { e.preventDefault(); removeHeroDialogue(i); }} className="ml-2 rounded border border-red-500/30 px-1.5 py-0.5 font-mono text-[9px] text-red-400 hover:bg-red-500/10 transition-colors" title="Eliminar tarjeta">
                      ✕
                    </button>
                  </summary>
                  <div className="space-y-2.5 px-4 pb-4">
                    {input("Frase", d.quote, (v) => updateHeroDialogue(i, { quote: v }))}
                    {input("Autor", d.speaker, (v) => updateHeroDialogue(i, { speaker: v }))}
                    {input("Referencia", d.film, (v) => updateHeroDialogue(i, { film: v }))}
                    {rangeSlider("Aparece al %", Math.round(d.show * 100), 0, 95, 1, (v) => updateHeroDialogue(i, { show: v / 100 }))}
                    {rangeSlider("Desaparece al %", Math.round(d.hide * 100), 5, 100, 1, (v) => updateHeroDialogue(i, { hide: v / 100 }))}
                  </div>
                </details>
              ))}

              <hr className="border-white/5" />

              {zoomScenesEditor(
                h.scenes,
                updateHeroScene,
                removeHeroScene,
                () => updateHeroScenes([...h.scenes, newScene(60)]),
                () => navigator.clipboard.writeText(JSON.stringify(h.scenes, null, 2)),
              )}
            </>
          )}

          {/* ─── CINEMATIC ─── */}
          {tab === "Video 2" && (
            <>
              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Textos principales</p>
              <div className="space-y-3">
                {input("Badge", c.badge, (v) => updateCine({ badge: v }))}
                {input("Título 1", c.titleFirst, (v) => updateCine({ titleFirst: v }))}
                {input("Resaltado 1", c.titleFirstHighlight, (v) => updateCine({ titleFirstHighlight: v }))}
                {input("Título 2", c.titleSecond, (v) => updateCine({ titleSecond: v }))}
                {input("Resaltado 2", c.titleSecondHighlight, (v) => updateCine({ titleSecondHighlight: v }))}
                {input("Descripción", c.description, (v) => updateCine({ description: v }))}
              </div>

              <hr className="border-white/5" />

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Estilo del título</p>
              <div className="space-y-3">
                {select<TitleSize>("Tamaño", c.titleSize, ["text-4xl", "text-5xl", "text-6xl", "text-7xl", "text-8xl", "text-9xl"], (v) => updateCine({ titleSize: v }))}
                {select<TitleWeight>("Peso", c.titleWeight, ["font-normal", "font-medium", "font-semibold", "font-bold", "font-extrabold"], (v) => updateCine({ titleWeight: v }))}
                {select<TextPosition>("Posición", c.textPosition, ["top-right", "top-left", "bottom-left", "bottom-right", "center"], (v) => updateCine({ textPosition: v }))}
              </div>

              <hr className="border-white/5" />

              <div className="flex items-center justify-between">
                <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Tarjetas de frases ({c.beats.length})</p>
                <button onClick={addCineBeat} className="rounded px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-accent border border-accent/30 hover:bg-accent/10 transition-colors">
                  + Añadir
                </button>
              </div>
              {c.beats.map((b, i) => (
                <details key={b.id} className="rounded-lg border border-white/10 bg-white/[0.02]" open={c.beats.length <= 1}>
                  <summary className="cursor-pointer px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-foreground flex items-center justify-between">
                    <span>Tarjeta {i + 1} — {b.quote.slice(0, 25)}…</span>
                    <button onClick={(e) => { e.preventDefault(); removeCineBeat(i); }} className="ml-2 rounded border border-red-500/30 px-1.5 py-0.5 font-mono text-[9px] text-red-400 hover:bg-red-500/10 transition-colors" title="Eliminar tarjeta">
                      ✕
                    </button>
                  </summary>
                  <div className="space-y-2.5 px-4 pb-4">
                    {input("Etiqueta", b.label ?? "", (v) => updateCineBeat(i, { label: v }))}
                    {input("Frase", b.quote, (v) => updateCineBeat(i, { quote: v }))}
                    {input("Autor", b.speaker, (v) => updateCineBeat(i, { speaker: v }))}
                    {input("Referencia", b.film, (v) => updateCineBeat(i, { film: v }))}
                    {rangeSlider("Aparece al %", Math.round(b.show * 100), 0, 95, 1, (v) => updateCineBeat(i, { show: v / 100 }))}
                    {rangeSlider("Desaparece al %", Math.round(b.hide * 100), 5, 100, 1, (v) => updateCineBeat(i, { hide: v / 100 }))}
                  </div>
                </details>
              ))}

              <hr className="border-white/5" />

              {zoomScenesEditor(
                c.scenes,
                updateCineScene,
                removeCineScene,
                () => updateCineScenes([...c.scenes, newScene(100)]),
                () => navigator.clipboard.writeText(JSON.stringify(c.scenes, null, 2)),
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 px-5 py-3 flex-shrink-0">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-600 whitespace-nowrap">
            Los cambios se guardan en memoria — se pierden al recargar
          </p>
        </div>
      </aside>
    </>
  );
}
