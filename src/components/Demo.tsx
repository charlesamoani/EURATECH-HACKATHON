"use client";
import { createContext, useContext } from "react";

/** Demo mode, read once on the server from DEMO_MODE and passed down. Shows "Demo data, fictional people". */
const DemoContext = createContext(false);

export function DemoProvider({ demo, children }: { demo: boolean; children: React.ReactNode }) {
  return <DemoContext.Provider value={demo}>{children}</DemoContext.Provider>;
}

export function useDemo(): boolean {
  return useContext(DemoContext);
}
