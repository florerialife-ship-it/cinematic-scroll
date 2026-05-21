"use client";

import { useState, useEffect } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import type { ActiveSection, FontFamily, TextPosition, TitleSize, TitleWeight } from "@/lib/CinematicContext";

const tabs = ["Global", "Video 1", "Video 2"] as const;
type Tab = (typeof tabs)[number];

const sectionToTab: Record<ActiveSection, Tab> = {
  hero: "Video 1",
  cine: "Video 2",
};

export function EditorSidebar() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<Tab>("Global");
  const { config, activeSection, setActiveSection, updateGlobal, updateHero, updateCine, updateHeroDialogue, updateCineBeat, resetAll } = useCinematic();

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
        className={`fixed right-0 top-0 z-40 flex h-screen flex-col border-l border-white/10 bg-zinc-950/95 transition-all duration-300 overflow-hidden ${
          open ? "w-[380px]" : "w-0 border-l-0"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="overflow-hidden">
            <h2 className="font-sans text-sm font-semibold text-foreground whitespace-nowrap">Editor de Contenido</h2>
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 whitespace-nowrap">Cambios en tiempo real</p>
          </div>
          <button
            onClick={resetAll}
            className="rounded-md border border-red-500/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-red-400 hover:bg-red-500/10 transition-colors flex-shrink-0 ml-2"
          >
            Reset
          </button>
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

              <hr className="border-white/5" />

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Tarjetas de frases</p>
              {h.dialogues.map((d, i) => (
                <details key={d.id} className="rounded-lg border border-white/10 bg-white/[0.02]">
                  <summary className="cursor-pointer px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-foreground">
                    Tarjeta {i + 1} — {d.quote.slice(0, 25)}…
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

              <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">Tarjetas de frases</p>
              {c.beats.map((b, i) => (
                <details key={b.id} className="rounded-lg border border-white/10 bg-white/[0.02]">
                  <summary className="cursor-pointer px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-foreground">
                    Tarjeta {i + 1} — {b.quote.slice(0, 25)}…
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
