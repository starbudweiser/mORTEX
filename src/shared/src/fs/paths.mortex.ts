import type { MortexPaths } from "../types/ipc";
import type { PathProvider } from "./paths";

/**
 * Bases supported by the mORTEX path provider: the identifiers of well-known
 * mORTEX application locations.
 * * @public */
export type MortexPathBase = keyof MortexPaths;

/**
 * Factory for well-known mORTEX application locations
 *
 * @public */
export interface IMortexPathProvider extends PathProvider<MortexPathBase> {}
