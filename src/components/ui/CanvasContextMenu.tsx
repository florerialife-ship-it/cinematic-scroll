"use client";

import { useState, useCallback, useEffect, useRef } from "react";

interface ContextMenuState {
  x: number;
  y: number;
  progress: number;
}

interface InlineEditorState {
  x: number;
  y: number;
  progress: number;
}

interface CardData {
  title: string;
  description: string;
  show: number;
  hide: number;
  fontSize?: number;
  color?: string;
}

interface CanvasContextMenuProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  sectionRef: React.RefObject<HTMLElement | null>;
  onAddCard: (data: CardData) => void;
  onAddVideo?: (file: File, camState: { cx: number; cy: number; scale: number; frame: number }) => void;
  getCamState?: () => { cx: number; cy: number; scale: number; frame: number };
}

export function useCanvasContextMenu({ canvasRef, sectionRef, onAddCard, onAddVideo, getCamState }: CanvasContextMenuProps) {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [editor, setEditor] = useState<InlineEditorState | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fontSize, setFontSize] = useState("24");
  const [color, setColor] = useState("#ffffff");
  const [videoMode, setVideoMode] = useState(false);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const getProgress = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return 0;
    const rect = section.getBoundingClientRect();
    const scrollable = section.offsetWidth - window.innerWidth;
    if (scrollable <= 0) return 0;
    return Math.min(1, Math.max(0, -rect.left / scrollable));
  }, [sectionRef]);

  const handleContextMenu = useCallback((e: MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY, progress: getProgress() });
  }, [getProgress]);

  const openTextEditor = useCallback(() => {
    if (!menu) return;
    setEditor({ x: menu.x, y: menu.y, progress: menu.progress });
    setMenu(null);
    setTitle("");
    setDescription("");
    setFontSize("24");
    setColor("#ffffff");
    setVideoMode(false);
    setTimeout(() => titleRef.current?.focus(), 100);
  }, [menu]);

  const openVideoPicker = useCallback(() => {
    if (!menu) return;
    setMenu(null);
    setVideoMode(true);
    setTimeout(() => fileRef.current?.click(), 100);
  }, [menu]);

  const handleVideoFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onAddVideo) return;
    const cam = getCamState ? getCamState() : { cx: 0.5, cy: 0.5, scale: 2.5, frame: 0 };
    onAddVideo(file, cam);
    setVideoMode(false);
    setMenu(null);
  }, [onAddVideo, getCamState]);

  const submitCard = useCallback(() => {
    if (!editor || !title.trim()) return;
    const range = 0.015;
    onAddCard({
      title: title.trim(),
      description: description.trim(),
      show: Math.max(0, editor.progress - range),
      hide: Math.min(1, editor.progress + range),
      fontSize: Number(fontSize) || 24,
      color: color,
    });
    setEditor(null);
  }, [editor, title, description, fontSize, color, onAddCard]);

  const closeAll = useCallback(() => {
    setMenu(null);
    setEditor(null);
    setVideoMode(false);
  }, []);

  // Attach right-click listener
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.addEventListener("contextmenu", handleContextMenu);
    return () => canvas.removeEventListener("contextmenu", handleContextMenu);
  }, [canvasRef, handleContextMenu]);

  // Close on click outside or Escape
  useEffect(() => {
    if (!menu && !editor) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(".canvas-context-menu") || target.closest(".canvas-inline-editor")) return;
      closeAll();
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
      if (e.key === "Enter" && editor && !e.shiftKey) { e.preventDefault(); submitCard(); }
    };
    setTimeout(() => {
      window.addEventListener("click", handler);
      window.addEventListener("keydown", keyHandler);
    }, 100);
    return () => {
      window.removeEventListener("click", handler);
      window.removeEventListener("keydown", keyHandler);
    };
  }, [menu, editor, closeAll, submitCard]);

  const renderMenu = () => {
    if (!menu) return null;
    return (
      <div
        className="canvas-context-menu fixed z-[85] rounded-lg border border-white/15 bg-zinc-900/95 backdrop-blur-md py-1 shadow-2xl min-w-[200px]"
        style={{ left: menu.x, top: menu.y }}
      >
        <button
          onClick={openTextEditor}
          className="w-full px-4 py-2 text-left font-sans text-xs text-foreground hover:bg-white/10 transition-colors flex items-center gap-2"
        >
          <span className="text-accent">+</span>
          Añadir tarjeta de texto
        </button>
        {onAddVideo && (
          <button
            onClick={openVideoPicker}
            className="w-full px-4 py-2 text-left font-sans text-xs text-foreground hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            <span style={{ color: "#60a5fa" }}>+</span>
            Añadir video
          </button>
        )}
      </div>
    );
  };

  // Hidden file input for video upload — always rendered so ref stays valid
  const renderFileInput = () => (
    <input
      ref={fileRef}
      type="file"
      accept="video/*"
      hidden
      onChange={handleVideoFile}
    />
  );

  const renderEditor = () => {
    if (!editor) return null;
    return (
      <div
        className="canvas-inline-editor fixed z-[85] rounded-xl border border-white/15 bg-zinc-900/95 backdrop-blur-md p-4 shadow-2xl w-[320px]"
        style={{ left: Math.min(editor.x, window.innerWidth - 340), top: Math.min(editor.y, window.innerHeight - 340) }}
      >
        <div className="space-y-3">
          <input
            ref={titleRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título de la tarjeta"
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 font-sans text-sm text-foreground placeholder:text-zinc-500 focus:border-accent focus:outline-none"
            onKeyDown={(e) => { if (e.key === "Enter") submitCard(); }}
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción (opcional)"
            rows={2}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 font-sans text-xs text-foreground placeholder:text-zinc-500 focus:border-accent focus:outline-none resize-none"
          />
          <div className="flex gap-3">
            <label className="flex-1 flex flex-col gap-1">
              <span className="font-mono text-[9px] uppercase text-zinc-500">Tamaño</span>
              <select
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
              >
                {["14","16","18","20","24","28","32","40","48","56","64"].map(s => (
                  <option key={s} value={s} className="bg-zinc-900">{s}px</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[9px] uppercase text-zinc-500">Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer border border-white/10 bg-transparent p-0.5"
                />
                <span className="font-mono text-[10px] text-zinc-400">{color}</span>
              </div>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button onClick={closeAll} className="px-3 py-1.5 rounded-lg font-mono text-[10px] text-zinc-400 hover:text-foreground transition-colors">
              Cancelar
            </button>
            <button
              onClick={submitCard}
              disabled={!title.trim()}
              className="px-4 py-1.5 rounded-lg font-mono text-[10px] font-medium uppercase tracking-wider disabled:opacity-30 transition-all"
              style={{ background: "var(--accent)", color: "var(--background)" }}
            >
              Añadir
            </button>
          </div>
        </div>
      </div>
    );
  };

  return { renderMenu, renderEditor, renderFileInput };
}
