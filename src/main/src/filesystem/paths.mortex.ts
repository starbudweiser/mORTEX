import type { IMortexPathProvider, MortexPathBase } from "@mortex/shared/filesystem";
import { QualifiedPath } from "@mortex/shared/filesystem";

import { getMortexPath } from "../getMortexPath";

/**
 * Main-process implementation of {@link IVortexPathProvider}, backed by
 * {@link getVortexPath}.
 */
export class MortexPathProvider implements IMortexPathProvider {
  static readonly instance = new MortexPathProvider();

  fromBase(base: MortexPathBase): Promise<QualifiedPath> {
    return Promise.resolve(QualifiedPath.fromNative(getMortexPath(base)));
  }
}
