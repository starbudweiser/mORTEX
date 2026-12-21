import { describe, expect, it, vi } from "vitest";

const game = vi.hoisted(() => ({ id: "skyrimse" }));

vi.mock("../../mortex/engine/automation", () => ({}));
vi.mock("../../util/selectors", () => ({ activeGameId: () => game.id }));
// le texte d'origine tient lieu de traduction
vi.mock("i18next", () => ({ default: { t: (key: string) => key } }));

import type { IExtensionApi } from "../../types/IExtensionContext";
import { assertCleanerGame, isCleaningError } from "./cleaning";

const api = { getState: () => ({}) } as unknown as IExtensionApi;

describe("assertCleanerGame", () => {
  it.each(["skyrimse", "skyrimvr"])("lets %s through", (id) => {
    game.id = id;
    expect(() => assertCleanerGame(api)).not.toThrow();
  });

  it.each(["fallout4", "falloutnv", "fallout3", "enderal", "skyrim"])(
    "refuses %s with the cleaner's message, before any approval is asked",
    (id) => {
      game.id = id;
      let error: unknown;
      try {
        assertCleanerGame(api);
      } catch (err) {
        error = err;
      }
      expect(isCleaningError(error)).toBe(true);
      expect((error as Error).message).toBe("The cleaner only handles Skyrim SE");
    },
  );
});
