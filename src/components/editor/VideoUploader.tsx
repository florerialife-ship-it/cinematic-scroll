"use client";

import { useState, useRef, useCallback } from "react";
import { extractFrames } from "@/lib/extractor";
import type { ClipData } from "@/types/scenes";

interface VideoUploaderProps {
  onAddClip: (clip: ClipData) => void;
  existingClipCount?: number;
}

export function VideoUploader({ onAddClip, existingClipCount = 0 }: VideoUploaderProps) {
  const [extracting, setExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("video/")) {
      setMessage("Solo archivos de video (.mp4, .mov, etc.)");
      return;
    }
    const name = file.name.replace(/\.[^.]+$/, "") || file.name;
    setExtracting(true);
    setProgress(0);
    setMessage("Extrayendo frames...");

    try {
      const result = await extractFrames(file, { fps: 12, maxWidth: 1280 }, (p) => {
        setProgress(p);
        setMessage(`Extrayendo frames... ${Math.round(p * 100)}%`);
      });

      const clip: ClipData = {
        id: "clip_" + Date.now(),
        name,
        frameCount: result.count,
        images: result.images,
        width: result.width,
        height: result.height,
        scenes: [],
        cards: [],
      };

      onAddClip(clip);
      setMessage(`Listo: ${result.count} frames de ${name}`);
      setExtracting(false);
    } catch (err) {
      setMessage("Error: " + (err as Error).message);
      setExtracting(false);
    }
  }, [onAddClip]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-zinc-600">
          {existingClipCount > 0 ? `Añadir otro video (${existingClipCount} actuales)` : "Subir video"}
        </p>
      </div>

      <div
        className="rounded-lg border-2 border-dashed border-white/15 p-6 text-center cursor-pointer hover:border-accent/50 transition-colors"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); }}
        onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
      >
        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          + {existingClipCount > 0 ? "Añadir otro video" : "Nuevo video"}
        </p>
        <p className="mt-1 text-[10px] text-zinc-600">
          Arrastra un .mp4 aquí o haz clic
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          hidden
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
        />
      </div>

      {extracting && (
        <div className="space-y-2">
          <p className="font-mono text-[10px] text-zinc-400">{message}</p>
          <div className="h-1 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-150"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {!extracting && message && !message.startsWith("Error") && (
        <p className="font-mono text-[10px] text-green-400">{message}</p>
      )}
      {!extracting && message.startsWith("Error") && (
        <p className="font-mono text-[10px] text-red-400">{message}</p>
      )}
    </div>
  );
}
