"use client";

export interface ExtractOptions {
  fps?: number;
  maxWidth?: number;
  quality?: number;
}

export interface ExtractResult {
  count: number;
  images: HTMLImageElement[];
  width: number;
  height: number;
}

function seek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((res) => {
    const onSeeked = () => { video.removeEventListener("seeked", onSeeked); res(); };
    video.addEventListener("seeked", onSeeked);
    video.currentTime = time;
  });
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.src = src;
  });
}

export async function extractFrames(
  file: File,
  opts: ExtractOptions = {},
  onProgress?: (p: number) => void,
): Promise<ExtractResult> {
  const { fps = 12, maxWidth = 1280, quality = 0.7 } = opts;
  const url = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    video.onloadedmetadata = async () => {
      const dur = video.duration;
      const total = Math.max(1, Math.floor(dur * fps));
      const scale = Math.min(1, maxWidth / video.videoWidth);
      const w = Math.round(video.videoWidth * scale);
      const h = Math.round(video.videoHeight * scale);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext("2d")!;
      const images: HTMLImageElement[] = [];

      for (let i = 0; i < total; i++) {
        const t = i / fps;
        await seek(video, Math.min(t, dur - 0.001));
        ctx.drawImage(video, 0, 0, w, h);
        const dataUrl = cv.toDataURL("image/jpeg", quality);
        const img = await loadImg(dataUrl);
        images.push(img);
        onProgress?.((i + 1) / total);
      }
      URL.revokeObjectURL(url);
      resolve({ count: total, images, width: w, height: h });
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer el video"));
    };
  });
}
