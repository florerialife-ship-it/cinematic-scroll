"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, useCallback } from "react";

interface SectionInfo {
  sectionRef: React.RefObject<HTMLElement | null>;
  stopPoints: number[];
  label: string;
}

type RegisterFn = (info: SectionInfo) => void;

const NavigationCtx = createContext<{
  register: RegisterFn;
  sections: SectionInfo[];
}>({ register: () => {}, sections: [] });

export function NavigationRegistryProvider({ children }: { children: ReactNode }) {
  const sectionsRef = useRef<SectionInfo[]>([]);
  const [tick, setTick] = useState(0);

  const register = useCallback((info: SectionInfo) => {
    const arr = sectionsRef.current;
    const idx = arr.findIndex((s) => s.sectionRef === info.sectionRef);
    if (idx >= 0) {
      arr[idx] = info;
    } else {
      arr.push(info);
    }
    // Force re-render of consumers
    setTick((t) => t + 1);
  }, []);

  return (
    <NavigationCtx.Provider value={{ register, sections: sectionsRef.current }}>
      {children}
    </NavigationCtx.Provider>
  );
}

export function useRegisterSection(info: SectionInfo) {
  const { register } = useContext(NavigationCtx);
  useEffect(() => {
    register(info);
  }, [register, info.label, info.stopPoints]);
}

export function useNavigationSections() {
  const { sections } = useContext(NavigationCtx);
  return sections;
}
