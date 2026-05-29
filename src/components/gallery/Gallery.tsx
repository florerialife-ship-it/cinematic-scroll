"use client";

import { useState } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import { NewProjectModal } from "@/components/gallery/NewProjectModal";

interface GalleryProps {
  onOpenProject: (projectId: string) => void;
}

export function Gallery({ onOpenProject }: GalleryProps) {
  const { config, dynamicProjects } = useCinematic();
  const [showNew, setShowNew] = useState(false);
  const g = config.global;

  const builtinProjects = [
    {
      id: "hero",
      name: "Video 1 — Hero",
      description: "Presentación principal con 3 escenas de zoom y tarjetas de diálogo.",
      frames: 121,
      scenes: config.hero.scenes.length,
      builtin: true,
    },
    {
      id: "cine",
      name: "Video 2 — Cinematic",
      description: "Secuencia final con transición de títulos, beats y outro CTA.",
      frames: 181,
      scenes: config.cine.scenes.length,
      builtin: true,
    },
  ];

  const allProjects = [
    ...builtinProjects,
    ...dynamicProjects.map((proj) => {
      const totalFrames = proj.clips.reduce((s, c) => s + c.frameCount, 0);
      const totalScenes = proj.clips.reduce((s, c) => s + c.scenes.length, 0);
      return {
        id: `dynamic-${proj.id}`,
        name: proj.name,
        description: `${proj.clips.length} video(s) · ${totalFrames} frames · ${totalScenes} escenas`,
        frames: totalFrames,
        scenes: totalScenes,
        builtin: false,
        clipId: proj.id,
        clipCount: proj.clips.length,
      };
    }),
  ];

  if (showNew) {
    return <NewProjectModal onClose={() => setShowNew(false)} onProjectCreated={onOpenProject} />;
  }

  return (
    <div className="min-h-screen" style={{ background: g.backgroundColor, color: g.foregroundColor }}>
      {/* Header */}
      <header className="border-b border-white/5 px-8 py-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <h1 className="font-sans text-2xl font-bold tracking-tight">Mis Presentaciones</h1>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {allProjects.length} proyecto(s) — selecciona uno para abrirlo
            </p>
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="rounded-full px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider transition-all"
            style={{ background: g.accentColor, color: g.backgroundColor }}
          >
            + Nueva presentación
          </button>
        </div>
      </header>

      {/* Grid */}
      <div className="mx-auto max-w-5xl px-8 py-10">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {allProjects.map((proj) => (
            <div
              key={proj.id}
              className="group cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] p-6 transition-all hover:border-white/25 hover:bg-white/[0.06]"
              onClick={() => onOpenProject(proj.builtin ? proj.id : `dynamic-${(proj as any).clipId}`)}
            >
              {/* Preview placeholder */}
              <div
                className="mb-4 aspect-video rounded-lg flex items-center justify-center"
                style={{ background: `${g.accentColor}15` }}
              >
                {proj.builtin ? (
                  <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-600">Video {proj.id === "hero" ? "1" : "2"}</span>
                ) : (
                  <span className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: g.accentColor }}>Subido</span>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-sans text-sm font-semibold truncate">{proj.name}</h3>
                  <p className="mt-1 font-sans text-xs text-zinc-500 line-clamp-2">{proj.description}</p>
                </div>
                {proj.builtin && (
                  <span className="flex-shrink-0 rounded border border-zinc-700 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-zinc-600">
                    Fijo
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-3 font-mono text-[10px] text-zinc-600">
                {!proj.builtin && (proj as any).clipCount > 1 && (
                  <>{(proj as any).clipCount} videos · </>
                )}
                <span>{proj.frames} frames</span>
                <span>·</span>
                <span>{proj.scenes} escenas</span>
              </div>
            </div>
          ))}

          {/* Empty state */}
          {allProjects.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <p className="font-mono text-sm text-zinc-500">No hay presentaciones todavía</p>
              <p className="mt-2 font-sans text-xs text-zinc-600">Crea una nueva presentación para empezar</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
