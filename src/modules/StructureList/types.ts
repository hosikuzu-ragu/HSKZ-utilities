import type { Vector3 } from "@minecraft/server";

export type StructureSource = "world" | "pack" | "all";
export type ConcreteStructureSource = "world" | "pack";

export interface StructureEntry {
  id: string;
  source: ConcreteStructureSource;
}

export interface StructureDetail extends StructureEntry {
  size?: Vector3;
}
