import type { IMortexPathProvider, MortexPathBase } from "@mortex/shared/filesystem";
import { QualifiedPath } from "@mortex/shared/filesystem";

import { ApplicationData } from "../applicationData";

/**
 * Renderer implementation of {@link IVortexPathProvider}, backed by the
 * application data snapshot handed over at startup.
 */
export class MortexPathProvider implements IMortexPathProvider {
  static readonly instance = new MortexPathProvider();

  async fromBase(base: MortexPathBase): Promise<QualifiedPath> {
    return QualifiedPath.fromNative(ApplicationData.instance.paths[base]);
  }
}
