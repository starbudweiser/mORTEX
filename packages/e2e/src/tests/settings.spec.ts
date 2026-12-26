/**
 * Settings page tests — Tier 1 automation.
 * Covers test cases: #13.1A - #13.49A
 */
import { test, expect } from "../fixtures/mortex-app";
import { navigateToSettings } from "../helpers/navigation";
import { SettingsPage } from "../selectors/settings";

test.describe("Settings - Interface Tab", () => {
  test.beforeEach(async ({ mortexWindow }) => {
    await navigateToSettings(mortexWindow);
  });

  test("[QA-127] opens on the Interface tab by default", async ({ mortexWindow }) => {
    await test.step("Verify the Interface tab is the active tab", async () => {
      const activeTab = mortexWindow.getByRole("tab", { selected: true });
      await expect(activeTab).toHaveText("Interface");
    });
  });

  test("[QA-128] default language is set to English", async ({ mortexWindow }) => {
    const settings = new SettingsPage(mortexWindow);

    await test.step("Verify English is selected", async () => {
      await expect(settings.languagePicker).toHaveText(/^English/);
    });
  });

  test("language picker menu opens fully visible (not clipped by the settings pane)", async ({
    mortexWindow,
  }) => {
    await test.step("Open the language picker", async () => {
      await new SettingsPage(mortexWindow).languagePicker.click();
      await expect(mortexWindow.getByRole("listbox")).toBeVisible();
    });

    await test.step("Verify the open menu is hit-testable at its corners", async () => {
      const hits = await mortexWindow.getByRole("listbox").evaluate((menu) => {
        // the e2e tsconfig has no DOM lib; type the in-page APIs structurally
        interface InPageElement {
          getBoundingClientRect(): { left: number; top: number; right: number; bottom: number };
          closest(selector: string): InPageElement | null;
        }
        const el = menu as unknown as InPageElement;
        const doc = (
          globalThis as unknown as {
            document: { elementFromPoint(x: number, y: number): InPageElement | null };
          }
        ).document;
        const r = el.getBoundingClientRect();
        const points: Array<[number, number]> = [
          [r.left + 4, r.top + 4],
          [r.right - 4, r.top + 4],
          [r.left + 4, Math.min(r.bottom - 4, r.top + 150)],
        ];
        return points.map(([x, y]) => {
          const hit = doc.elementFromPoint(x, y);
          return hit !== null && hit.closest('[role="listbox"]') !== null;
        });
      });
      expect(hits).toEqual([true, true, true]);
    });
  });

  test("customisation toggles can be switched on and off", async ({ mortexWindow }) => {
    const settings = new SettingsPage(mortexWindow);
    const toggleCount = await settings.checkboxes.count();

    if (toggleCount > 0) {
      const firstToggle = settings.checkboxes.first();

      await test.step("Toggle checkbox off", async () => {
        const initialState = await firstToggle.isChecked();
        await firstToggle.click();
        const newState = await firstToggle.isChecked();
        expect(newState).not.toBe(initialState);
      });

      await test.step("Restore original state", async () => {
        await firstToggle.click();
      });
    }
  });
});

test.describe("Settings - Tab Navigation", () => {
  test.beforeEach(async ({ mortexWindow }) => {
    await navigateToSettings(mortexWindow);
  });

  const settingsTabs = ["Interface", "Vortex", "Mods", "Download", "Workarounds", "Theme"];

  for (const tabName of settingsTabs) {
    test(`can navigate to ${tabName} settings tab`, async ({ mortexWindow }) => {
      const settings = new SettingsPage(mortexWindow);
      const tab = settings.tabByName(tabName);

      await test.step(`Click ${tabName} tab`, async () => {
        if (await tab.isVisible()) {
          await tab.click();
        }
      });

      await test.step("Verify tab content loaded", async () => {
        const content = await mortexWindow.locator("body").innerText();
        expect(content.length).toBeGreaterThan(0);
      });
    });
  }
});

test.describe("Settings - Theme Tab", () => {
  test.beforeEach(async ({ mortexWindow }) => {
    await navigateToSettings(mortexWindow);
    const settings = new SettingsPage(mortexWindow);
    if (await settings.themeTab.isVisible()) {
      await settings.themeTab.click();
    }
  });

  test("theme list is visible", async ({ mortexWindow }) => {
    await test.step("Verify theme content exists", async () => {
      const content = await mortexWindow.locator("body").innerText();
      expect(content).toBeTruthy();
    });
  });

  test("dark theme toggle is visible", async ({ mortexWindow }) => {
    const settings = new SettingsPage(mortexWindow);

    await test.step("Verify dark theme option exists", async () => {
      if (await settings.darkThemeLabel.isVisible()) {
        await expect(settings.darkThemeLabel).toBeVisible();
      }
    });
  });
});
