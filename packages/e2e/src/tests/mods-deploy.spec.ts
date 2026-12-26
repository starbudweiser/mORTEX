/**
 * QA-112: Mods [9.5] — I can deploy mods from the Mods list.
 *
 * Checking that with auto-enable turned off in settings and auto-apply turned
 * off from the Mods toolbar (auto-install left on), a downloaded mod installs
 * into the Mods list but stays Disabled and undeployed. This exercises the
 * manual path — enable the mod, then apply it from the menu. Runs for both
 * free and premium.
 *
 */
import { SDV_MOD_URL } from "../constants";
import { test, expect, type NexusUser } from "../fixtures/mortex-app";
import { downloadModViaModManager } from "../helpers/modDownload";
import { openGameWorkspace } from "../helpers/navigation";
import { Timeouts } from "../helpers/timeouts";
import { freeUser, premiumUser } from "../helpers/users";
import { ModsPage } from "../selectors/modsPage";
import { NavBar } from "../selectors/navbar";
import { AUTOMATION_LABELS, SettingsPage } from "../selectors/settings";

const TIERS = [
  { tier: "free", user: freeUser },
  { tier: "premium", user: premiumUser },
] as const satisfies readonly { tier: string; user: NexusUser }[];

test.describe("Mods - Deploy from mods list", () => {
  for (const { tier, user } of TIERS) {
    test.describe(tier, () => {
      test.use({ nexusUser: user });

      test(`[QA-112] ${tier} user manually enables and deploys a mod from the Mods list`, async ({
        mortexApp,
        mortexWindow,
        managedGame: _g,
        nexusPage,
      }) => {
        await test.step("Navigate to Home", async () => {
          const navbar = new NavBar(mortexWindow);
          await navbar.homeButton.click();
          await expect(navbar.settingsLink).toBeVisible({ timeout: Timeouts.NETWORK });
        });
        await test.step("Open global Settings", async () => {
          const navbar = new NavBar(mortexWindow);
          await navbar.settingsLink.click();
          const settings = new SettingsPage(mortexWindow);
          await expect(settings.interfaceTab).toBeVisible();
        });
        await test.step("Open Interface tab", async () => {
          const settings = new SettingsPage(mortexWindow);
          await settings.interfaceTab.click();
          await expect(settings.interfaceTab).toBeEnabled();
        });

        await test.step("Turn off auto-enable (leave auto-install on)", async () => {
          const toggle = new SettingsPage(mortexWindow).automationToggle(AUTOMATION_LABELS.enable);
          await expect(toggle).toHaveClass(/toggle-on/);
          await toggle.click();
          await expect(toggle).toHaveClass(/toggle-off/);
        });

        await test.step("Download SMAPI and forward it to mORTEX (auto-installs)", async () => {
          await downloadModViaModManager(nexusPage, mortexApp, SDV_MOD_URL);
        });

        await test.step("Open the SDV game page", async () => {
          await openGameWorkspace(mortexWindow, "Stardew Valley");
        });

        await test.step("Open mod page", async () => {
          const navbar = new NavBar(mortexWindow);
          await navbar.modsLink.click();
          // The list stays empty until the download above has also installed.
          await expect(new ModsPage(mortexWindow).emptyState).toBeHidden({
            timeout: Timeouts.MOD_INSTALL,
          });
        });

        await test.step("Turn off auto-apply from the Mods toolbar", async () => {
          const modsPage = new ModsPage(mortexWindow);
          await modsPage.toolbarOverflow.click();
          await modsPage.toolbarMenuItem("Disable auto-apply").click();
          await modsPage.toolbarOverflow.click();
          await expect(modsPage.toolbarMenuItem("Enable auto-apply")).toBeVisible();
          await mortexWindow.keyboard.press("Escape");
        });

        await test.step("The mod is installed but Disabled", async () => {
          const modsPage = new ModsPage(mortexWindow);
          await expect(modsPage.statusButton).toHaveText(/disabled/i, {
            timeout: Timeouts.NETWORK,
          });
        });

        await test.step("Enable the mod", async () => {
          const modsPage = new ModsPage(mortexWindow);
          await modsPage.statusButton.click();
          await expect(modsPage.statusButton).toHaveText(/enabled/i);
        });

        await test.step("Apply changes from the menu", async () => {
          const modsPage = new ModsPage(mortexWindow);
          await new NavBar(mortexWindow).applyButton.click();
          await expect(modsPage.deployedNotification).toBeVisible({
            timeout: Timeouts.NETWORK,
          });
        });
      });
    });
  }
});
