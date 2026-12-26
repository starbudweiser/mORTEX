/**
 * QA-96: free user clicks the Dashboard "Go Premium" button and is taken to
 * the premium upgrade URL.
 */
import { test, expect } from "../fixtures/mortex-app";
import { Timeouts } from "../helpers/timeouts";
import { freeUser } from "../helpers/users";
import { NavBar } from "../selectors/navbar";

test.describe("Account - Upgrade to Premium", () => {
  test.use({ nexusUser: freeUser });

  test(`[QA-96] free user clicking Go Premium opens the upgrade URL`, async ({
    mortexApp,
    mortexWindow,
  }) => {
    await test.step("Wait for userInfo and force Dashboard re-render", async () => {
      await mortexWindow.keyboard.press("Escape").catch(() => undefined);
      const headerGoPremium = mortexWindow.getByRole("button", { name: /Go premium/i }).first();
      await expect(headerGoPremium).toBeVisible({ timeout: Timeouts.NETWORK });

      const navbar = new NavBar(mortexWindow);
      await navbar.gamesLink.click();
      await navbar.homeLink.click();
    });

    await test.step("Stub shell.openExternal", async () => {
      await mortexApp.evaluate(({ shell }) => {
        const slot = global as unknown as { __capturedOpenUrls?: string[] };
        slot.__capturedOpenUrls = [];
        shell.openExternal = (url: string) => {
          slot.__capturedOpenUrls?.push(url);
          return Promise.resolve();
        };
      });
    });

    await test.step("Click the Go Premium dashlet button", async () => {
      const goPremiumBtn = mortexWindow.locator(".dashlet-premium-button");
      await expect(goPremiumBtn).toBeVisible({ timeout: Timeouts.NETWORK });
      await goPremiumBtn.click();
    });

    await test.step("Verify the captured URL points to the premium page", async () => {
      const captured = await mortexApp.evaluate(
        () => (global as unknown as { __capturedOpenUrls?: string[] }).__capturedOpenUrls ?? [],
      );
      expect(captured.length).toBeGreaterThan(0);

      const url = new URL(captured[0]!);
      expect(url.hostname).toContain("nexusmods.com");
      expect(url.pathname).toContain("account/billing/premium");
      expect(url.searchParams.get("utm_source")).toBe("vortex");
      expect(url.searchParams.get("utm_campaign")).toBeTruthy();
    });
  });
});
