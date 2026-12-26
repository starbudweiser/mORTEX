import { GAME_CONFIGS } from "../fixtures/game-setup/fake-game";
/**
 * QA-113: user can add a new profile for the currently managed game.
 */
import { test, expect } from "../fixtures/mortex-app";
import { Timeouts } from "../helpers/timeouts";
import { NavBar } from "../selectors/navbar";
import { SettingsPage } from "../selectors/settings";
import { Spine } from "../selectors/spine";

test.describe("Profiles - Add", () => {
  test(`[QA-113] user can add a new profile for the current game`, async ({
    mortexWindow,
    managedGame: _g,
  }) => {
    const profileName = `QA-113 ${Date.now()}`;
    const gameName = GAME_CONFIGS.stardewvalley.gameName;

    await test.step("Enable Profile Management via global Settings", async () => {
      // Settings only appears in the home spine context, not per-game.
      const spine = new Spine(mortexWindow);
      await spine.homeButton.click();

      const navbar = new NavBar(mortexWindow);
      await expect(navbar.settingsLink).toBeVisible();
      await navbar.settingsLink.click();

      const settings = new SettingsPage(mortexWindow);
      await settings.interfaceTab.click();

      const toggleRow = mortexWindow.locator(".toggle-container", {
        hasText: "Enable Profile Management",
      });
      await expect(toggleRow).toBeVisible();

      const offToggle = toggleRow.locator(".toggle.toggle-off");
      if (await offToggle.isVisible().catch(() => false)) {
        await offToggle.click();
      }
    });

    await test.step("Switch back to the game and open Profiles", async () => {
      const spine = new Spine(mortexWindow);
      await spine.gameButton(gameName).click();

      const navbar = new NavBar(mortexWindow);
      await expect(navbar.profilesLink).toBeVisible();
      await navbar.profilesLink.click();
    });

    await test.step("Click Add Profile and enter a name", async () => {
      const addBtn = mortexWindow.getByRole("button", { name: /Add ".+" Profile/i }).first();
      await expect(addBtn).toBeVisible();
      await addBtn.click();

      const nameInput = mortexWindow.locator(".profile-edit-panel input[type=text]");
      await expect(nameInput).toBeVisible();
      await nameInput.fill(profileName);

      const saveBtn = mortexWindow.locator("#__accept");
      await expect(saveBtn).toBeEnabled();
      await saveBtn.click();
    });

    await test.step("Verify the new profile appears in the list", async () => {
      const newProfile = mortexWindow.getByText(profileName).first();
      await expect(newProfile).toBeVisible({ timeout: Timeouts.NETWORK });
    });
  });
});
