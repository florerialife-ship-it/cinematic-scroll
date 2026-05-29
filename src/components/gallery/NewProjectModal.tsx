"use client";

import { useState, useRef, useCallback } from "react";
import { useCinematic } from "@/lib/CinematicContext";
import { extractFrames } from "@/lib/extractor";
import type { ClipData, ProjectData } from "@/types/scenes";

interface NewProjectModalProps {
  onClose: () => void;
  onProjectCreated: (projectId: string) => void;
}

export function NewProjectModal({ onClose, onProjectCreated }: NewProjectModalProps) {
  const { config, addDynamicProject } = useCinematic();
  const g = config.global;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreate = useCallback(async () => {
    const name = title.trim() || "Sin título";
    const projectId = "proj_" + Date.now();
    const clipId = "clip_" + Date.now();

    if (videoFile) {
      setExtracting(true);
      setMessage("Extrayendo frames del video...");
      try {
        const result = await extractFrames(videoFile, { fps: 12, maxWidth: 1280 }, (p) => {
          setProgress(p);
        });
        const clip: ClipData = {
          id: clipId,
          name: videoFile.name.replace(/\.[^.]+$/, ""),
          frameCount: result.count,
          images: result.images,
          width: result.width,
          height: result.height,
          scenes: [],
          cards: [],
        };
        const project: ProjectData = {
          id: projectId,
          name,
          description: description.trim() || undefined,
          clips: [clip],
          createdAt: Date.now(),
        };
        addDynamicProject(project);
        onClose();
        onProjectCreated(`dynamic-${projectId}`);
      } catch (err) {
        setMessage("Error: " + (err as Error).message);
        setExtracting(false);
      }
    } else {
      const project: ProjectData = {
        id: projectId,
        name,
        description: description.trim() || undefined,
        clips: [],
        createdAt: Date.now(),
      };
      addDynamicProject(project);
      onClose();
      onProjectCreated(`dynamic-${projectId}`);
    }
  }, [title, description, videoFile, addDynamicProject, onClose, onProjectCreated]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-6" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}>
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950 p-8 shadow-2xl" style={{ color: g.foregroundColor }}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-sans text-lg font-bold">Nueva presentación</h2>
          <button onClick={onClose} className="rounded-full border border-white/15 px-3 py-1 font-mono text-xs text-zinc-400 hover:text-foreground transition-colors">
            ✕ Cancelar
          </button>
        </div>

        <div className="space-y-5">
          {/* Title */}
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Título *</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Mi presentación de ventas 2026"
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-zinc-600 focus:border-accent focus:outline-none"
              autoFocus
            />
          </label>

          {/* Description */}
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Descripción</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opcional: describe el contenido..."
              rows={2}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 font-sans text-sm text-foreground placeholder:text-zinc-600 focus:border-accent focus:outline-none resize-none"
            />
          </label>

          {/* Video upload */}
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Video (opcional)</span>
            {!videoFile ? (
              <div
                className="rounded-lg border-2 border-dashed border-white/15 p-6 text-center cursor-pointer hover:border-accent/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files[0]) { setVideoFile(e.dataTransfer.files[0]); setMessage(""); } }}
              >
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Arrastra un .mp4 o haz clic</p>
                <p className="mt-1 text-[10px] text-zinc-600">Los frames se extraerán automáticamente</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={(e) => { if (e.target.files?.[0]) { setVideoFile(e.target.files[0]); setMessage(""); } }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-accent/30 bg-accent/5 px-4 py-3">
                <div>
                  <p className="font-mono text-xs text-foreground">{videoFile.name}</p>
                  <p className="font-mono text-[10px] text-zinc-500">{(videoFile.size / 1024 / 1024).toFixed(1)} MB</p>
                </div>
                <button
                  onClick={() => { setVideoFile(null); setMessage(""); }}
                  className="rounded border border-red-500/30 px-2 py-0.5 font-mono text-[10px] text-red-400 hover:bg-red-500/10"
                >
                  Quitar
                </button>
              </div>
            )}
          </label>

          {/* Progress */}
          {extracting && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] text-zinc-400">{message}</p>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full transition-all duration-150 rounded-full" style={{ background: g.accentColor, width: `${Math.round(progress * 100)}%` }} />
              </div>
            </div>
          )}

          {message && !extracting && (
            <p className={`font-mono text-[10px] ${message.startsWith("Error") ? "text-red-400" : "text-green-400"}`}>{message}</p>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCreate}
              disabled={extracting || !title.trim()}
              className="flex-1 rounded-full px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider transition-all disabled:opacity-30"
              style={{ background: g.accentColor, color: g.backgroundColor }}
            >
              {videoFile ? "Extraer frames y crear" : "Crear presentación"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
