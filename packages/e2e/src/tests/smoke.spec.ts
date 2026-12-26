/**
 * Smoke tests — Verify the app launches and basic navigation works.
 * Covers test cases: #1.4A, #2.8A
 */
import { test, expect } from "../fixtures/mortex-app";
import { navigateToSettings, navigateToGames } from "../helpers/navigation";
import { NavBar } from "../selectors/navbar";

test.describe("App Launch", () => {
  test("mORTEX launches and shows a window @smoke", async ({ mortexApp, mortexWindow }) => {
    await test.step("Verify window exists", () => {
      const windows = mortexApp.windows();
      expect(windows.length).toBeGreaterThanOrEqual(1);
    });

    await test.step("Verify window has a title", async () => {
      const title = await mortexWindow.title();
      expect(title).toBeTruthy();
    });
  });

  test("main window has no critical console errors on startup @smoke", async ({ mortexWindow }) => {
    const errors: string[] = [];

    mortexWindow.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push(msg.text());
      }
    });

    const navbar = new NavBar(mortexWindow);
    await expect(navbar.settingsLink).toBeVisible();

    await test.step("Check for critical errors", () => {
      const criticalErrors = errors.filter(
        (e) =>
          !e.includes("DevTools") && !e.includes("electron/js2c") && !e.includes("Autofill.enable"),
      );
      expect(criticalErrors).toEqual([]);
    });
  });

  test("app process is running and responsive @smoke", async ({ mortexWindow }) => {
    await test.step("Verify process is responsive", async () => {
      expect(mortexWindow).toBeTruthy();
      const title = await mortexWindow.title();
      expect(title).toBeTruthy();
    });
  });
});

test.describe("Navigation", () => {
  test("dashboard is visible after launch @smoke", async ({ mortexWindow }) => {
    await test.step("Verify dashboard content", async () => {
      const bodyContent = await mortexWindow.locator("body").innerText();
      expect(bodyContent.length).toBeGreaterThan(0);
    });
  });

  test("can navigate to Games page", async ({ mortexWindow }) => {
    await test.step("Navigate to Games", async () => {
      await navigateToGames(mortexWindow);
    });
  });

  test("can navigate to Settings/Preferences page", async ({ mortexWindow }) => {
    const navbar = new NavBar(mortexWindow);

    await test.step("Verify settings link is visible", async () => {
      await expect(navbar.settingsLink).toBeVisible();
    });

    await test.step("Navigate to settings", async () => {
      await navigateToSettings(mortexWindow);
    });
  });
});
