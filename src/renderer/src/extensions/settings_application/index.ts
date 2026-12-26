import LazyComponent from "../../controls/LazyComponent";
import { markNativeSettings } from "../../mortex/engine/nativeSettings";
import type { IExtensionContext } from "../../types/IExtensionContext";
import {} from "./SettingsMortex";

function init(context: IExtensionContext): boolean {
  context.registerSettings(
    "Vortex",
    markNativeSettings(
      LazyComponent(() => require("./SettingsMortex")),
      "multi-user",
    ),
    undefined,
    undefined,
    50,
  );

  return true;
}

export default init;
