import LazyComponent from "../../controls/LazyComponent";
import { markNativeSettings } from "../../mortex/engine/nativeSettings";
import type { IExtensionContext } from "../../types/IExtensionContext";
import {} from "./SettingsVortex";

function init(context: IExtensionContext): boolean {
  context.registerSettings(
    "Vortex",
    markNativeSettings(
      LazyComponent(() => require("./SettingsVortex")),
      "multi-user",
    ),
    undefined,
    undefined,
    50,
  );

  return true;
}

export default init;
