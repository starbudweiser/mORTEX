import { test, expect } from "../fixtures/mortex-app";
import { seededAuthStatePath } from "../helpers/authState";
import { loginToNexus } from "../helpers/login";
import { Timeouts } from "../helpers/timeouts";
import { freeUser } from "../helpers/users";
import { ProfileMenu } from "../selectors/profileMenu";

test.describe("Account - Sign out", () => {
  test.use({ nexusUser: freeUser });

  test("[QA-97] logged-in user can sign out via the profile menu", async ({ mortexWindow }) => {
    const profileMenu = new ProfileMenu(mortexWindow);

    await test.step("The header shows the signed-in avatar", async () => {
      await expect(profileMenu.avatarButton).toBeVisible({ timeout: Timeouts.NETWORK });
    });

    await test.step("Click the avatar to open the account menu", async () => {
      await profileMenu.avatarButton.click();
      await expect(profileMenu.logoutItem).toBeVisible();
    });

    await test.step("Click Logout", async () => {
      await profileMenu.logoutItem.dispatchEvent("click");
      await expect(profileMenu.loginButton).toBeVisible({ timeout: Timeouts.NETWORK });
    });

    await test.step("The avatar is no longer shown in the header", async () => {
      await expect(profileMenu.avatarButton).toBeHidden();
    });
  });

  test("[QA-98] user can log back in after signing out", async ({
    mortexApp,
    mortexWindow,
  }, testInfo) => {
    const profileMenu = new ProfileMenu(mortexWindow);

    await test.step("The header shows the signed-in avatar", async () => {
      await expect(profileMenu.avatarButton).toBeVisible({ timeout: Timeouts.NETWORK });
    });

    await test.step("Click the avatar to open the account menu", async () => {
      await profileMenu.avatarButton.click();
      await expect(profileMenu.logoutItem).toBeVisible();
    });

    await test.step("Click Logout", async () => {
      await profileMenu.logoutItem.dispatchEvent("click");
      await expect(profileMenu.loginButton).toBeVisible({ timeout: Timeouts.NETWORK });
    });

    await test.step("Click Log in and complete the login flow on the website", async () => {
      await loginToNexus(mortexApp, mortexWindow, freeUser, {
        storageStatePath: seededAuthStatePath(freeUser),
        nexusDiagnostics: { testInfo, prefix: "relogin-nexus" },
      });
    });

    await test.step("Close the account menu", async () => {
      await mortexWindow.keyboard.press("Escape");
      await expect(profileMenu.logoutItem).toBeHidden();
    });

    await test.step("The header shows the signed-in avatar again", async () => {
      await expect(profileMenu.avatarButton).toBeVisible({ timeout: Timeouts.NETWORK });
    });

    await test.step("The header no longer offers a Log in button", async () => {
      await expect(profileMenu.loginButton).toBeHidden();
    });
  });
});
