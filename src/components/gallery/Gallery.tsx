"use client";

import { useState, useEffect } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import { NewProjectModal } from "@/components/gallery/NewProjectModal";
import { loadProjects, deleteProject as deleteProjectFromDB, restoreProjectFrames } from "@/lib/projectStorage";

interface GalleryProps {
  onOpenProject: (projectId: string, savedData?: any) => void;
}

export function Gallery({ onOpenProject }: GalleryProps) {
  const { config, dynamicProjects } = useCinematic();
  const [showNew, setShowNew] = useState(false);
  const g = config.global;

  // Load saved presentations from IndexedDB (client only)
  const [savedProjects, setSavedProjects] = useState<any[]>([]);
  useEffect(() => {
    loadProjects().then(async (projects) => {
      // Migrate from old localStorage if IndexedDB is empty
      if (projects.length === 0) {
        try {
          const oldData = localStorage.getItem("cinematic-saved-presentations");
          if (oldData) {
            const oldProjects = JSON.parse(oldData);
            for (const p of oldProjects) {
              await import("@/lib/projectStorage").then((m) =>
                m.saveProjectWithFrames(p, new Map()),
              );
            }
            localStorage.removeItem("cinematic-saved-presentations");
            projects = await loadProjects();
          }
        } catch {}
      }
      setSavedProjects(projects);
    }).catch(() => setSavedProjects([]));
  }, [showNew]);

  const deleteSavedProject = async (id: string) => {
    await deleteProjectFromDB(id);
    setSavedProjects((prev) => prev.filter((p: any) => p.id !== id));
  };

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
    ...savedProjects.map((saved: any) => ({
      id: saved.id,
      name: saved.name,
      description: `Guardada el ${new Date(saved.savedAt).toLocaleDateString()} · ${saved.config?.hero?.scenes?.length || 0} escenas`,
      frames: saved.config?.hero?.scenes ? 121 : 181,
      scenes: (saved.config?.hero?.scenes?.length || 0) + (saved.config?.cine?.scenes?.length || 0),
      builtin: false,
      isSaved: true,
      savedData: saved,
    })),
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

  const renderCard = (proj: any) => (
    <div
      key={proj.id}
      className="group cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] p-6 transition-all hover:border-white/25 hover:bg-white/[0.06]"
      onClick={() => {
        if (proj.isSaved && proj.savedData?.config?._type === "dynamic-project") {
          onOpenProject(`dynamic-${proj.savedData.config.projectData.id}`, { ...proj.savedData, isDynamicProject: true });
        } else if (proj.isSaved) {
          onOpenProject("hero", proj.savedData);
        } else {
          onOpenProject(proj.builtin ? proj.id : `dynamic-${proj.clipId}`);
        }
      }}
    >
      <div className="mb-4 aspect-video rounded-lg flex items-center justify-center" style={{ background: `${g.accentColor}15` }}>
        {proj.builtin ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-600">Video {proj.id === "hero" ? "1" : "2"}</span>
        ) : proj.isSaved ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-400">Guardada</span>
        ) : (
          <span className="font-mono text-[10px] uppercase tracking-[0.3em]" style={{ color: g.accentColor }}>Subido</span>
        )}
      </div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-sans text-sm font-semibold truncate">{proj.name}</h3>
          <p className="mt-1 font-sans text-xs text-zinc-500 line-clamp-2">{proj.description}</p>
        </div>
{proj.isSaved ? (
          <div className="flex gap-1 flex-shrink-0">
            <button onClick={(e) => {
              e.stopPropagation();
              const blob = new Blob([JSON.stringify(proj.savedData, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = (proj.name || 'presentacion') + '.json';
              a.click(); URL.revokeObjectURL(url);
            }} className="rounded border border-accent/30 px-1.5 py-0.5 font-mono text-[8px] text-accent hover:bg-accent/10 transition-colors" title="Exportar">⬇</button>
            <button onClick={(e) => { e.stopPropagation(); deleteSavedProject(proj.id); }} className="rounded border border-red-500/30 px-1.5 py-0.5 font-mono text-[8px] text-red-400 hover:bg-red-500/10 transition-colors" title="Eliminar">✕</button>
          </div>
        ) : proj.builtin ? (
          <span className="flex-shrink-0 rounded border border-zinc-700 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-zinc-600">Fijo</span>
        ) : (
          <span className="flex-shrink-0 rounded border border-zinc-700 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-zinc-600">Subido</span>
        )}
      </div>
      <div className="mt-4 flex items-center gap-3 font-mono text-[10px] text-zinc-600">
        {!proj.builtin && proj.clipCount > 1 && <>{proj.clipCount} videos · </>}
        <span>{proj.frames} frames</span>
        <span>·</span>
        <span>{proj.scenes} escenas</span>
      </div>
    </div>
  );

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
        {/* Saved & uploaded projects only */}
        {allProjects.filter(p => !p.builtin).length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {allProjects.filter(p => !p.builtin).map(renderCard)}
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="font-mono text-sm text-zinc-500">No hay presentaciones guardadas todavía</p>
            <p className="mt-2 font-sans text-xs text-zinc-600">Crea o guarda una presentación para verla aquí</p>
          </div>
        )}

        {/* Quick access to edit built-in slides */}
        <div className="mt-10 pt-8 border-t border-white/5">
          <button
            onClick={() => onOpenProject("hero")}
            className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-foreground transition-colors"
          >
            Abrir editor de diapositivas →
          </button>
        </div>
      </div>
    </div>
  );
}
