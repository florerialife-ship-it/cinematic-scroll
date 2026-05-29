"use client";

const DB_NAME = "cinematic-scroll-projects";
const DB_VERSION = 1;
const STORE_NAME = "projects";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Serialize images to base64 data URLs for storage */
function imagesToBase64(images: HTMLImageElement[]): string[] {
  return images.map((img) => {
    if (!img || !img.naturalWidth) return "";
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.7);
  });
}

/** Deserialize base64 strings back to HTMLImageElement */
function base64ToImages(dataUrls: string[]): Promise<HTMLImageElement[]> {
  return Promise.all(
    dataUrls
      .filter((url) => url && url.length > 0)
      .map(
        (url) =>
          new Promise<HTMLImageElement>((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(img);
            img.src = url;
          }),
      ),
  );
}

export interface SavedProject {
  id: string;
  name: string;
  savedAt: number;
  config: any; // serialized config or project data
}

export async function saveProject(project: SavedProject): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);

    // Deep clone and convert images to base64
    const serializable = JSON.parse(JSON.stringify(project));

    // If it's a dynamic project, convert frames to base64
    if (serializable.config?._type === "dynamic-project" && serializable.config.projectData?.clips) {
      // Clips with images can't be stored — strip them and store separately if needed
      // Actually we need to store the frame data
    }

    store.put(serializable);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveProjectWithFrames(
  project: SavedProject,
  framesByClip: Map<string, HTMLImageElement[]>,
): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);

    const serializable = JSON.parse(JSON.stringify(project));

    // Convert frames to base64 and attach to clips
    if (
      serializable.config?._type === "dynamic-project" &&
      serializable.config.projectData?.clips
    ) {
      for (const clip of serializable.config.projectData.clips) {
        const frames = framesByClip.get(clip.id);
        if (frames && frames.length > 0) {
          clip._framesBase64 = imagesToBase64(frames);
        }
      }
    }

    store.put(serializable);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadProjects(): Promise<SavedProject[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function restoreProjectFrames(project: SavedProject): Promise<Map<string, HTMLImageElement[]>> {
  const result = new Map<string, HTMLImageElement[]>();
  if (project.config?._type === "dynamic-project" && project.config.projectData?.clips) {
    for (const clip of project.config.projectData.clips) {
      if (clip._framesBase64 && clip._framesBase64.length > 0) {
        result.set(clip.id, await base64ToImages(clip._framesBase64));
        // Clean up stored base64 data after restoring
        delete clip._framesBase64;
      }
    }
  }
  return result;
}

export async function clearAllProjects(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
