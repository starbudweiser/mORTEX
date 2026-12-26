import type { MortexPathBase, QualifiedPath } from "@mortex/shared/filesystem";
import type { MortexPaths } from "@mortex/shared/ipc";

import { ApplicationData } from "../applicationData";
import { MortexPathProvider } from "./mortexPathProvider";

export type AppPath = keyof MortexPaths;

function getMortexPath(id: AppPath): string {
  const mortexPaths = ApplicationData.instance.paths;
  return mortexPaths[id];
}

export function getMortexQualifiedPath(base: MortexPathBase): Promise<QualifiedPath> {
  return MortexPathProvider.instance.fromBase(base);
}

export default getMortexPath;
