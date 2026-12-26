import os from "os";

import { SHARED_TELEMETRY_ATTRIBUTES } from "@mortex/shared/telemetry";
import { resourceFromAttributes, type Resource } from "@opentelemetry/resources";
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions";
import { app } from "electron";

/**
 * Create the standard mORTEX OTel Resource with common attributes.
 * Used by both the long-lived telemetry provider and the short-lived crash reporter.
 */
export const createMortexResource = (processType: string): Resource => {
  return resourceFromAttributes({
    ...SHARED_TELEMETRY_ATTRIBUTES,
    [ATTR_SERVICE_NAME]: "vortex",
    [ATTR_SERVICE_VERSION]: app.getVersion(),
    "process.type": processType,
    "process.pid": process.pid,
    "os.type": os.type(),
    "os.version": os.release(),
    "host.arch": os.arch(),
  });
};
