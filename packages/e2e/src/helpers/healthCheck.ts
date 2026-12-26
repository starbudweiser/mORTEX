import { type ElectronApplication, expect, type Page } from "@playwright/test";

import {
  SDV_FILE_REQUIREMENT_MOD_URL,
  SDV_MOD_REQUIREMENT_MOD_URL,
  SDV_OR_FILE_REQUIREMENT_MOD_URL,
} from "../constants";
import { test } from "../fixtures/mortex-app";
import {
  HealthCheckDetail,
  HealthCheckPage,
  HealthCheckSuggestions,
  HealthCheckWarnings,
} from "../selectors/healthCheck";
import { downloadModViaModManager } from "./modDownload";
import { navigateToHealthCheck } from "./navigation";
import { dismissAllNotifications } from "./notifications";
import { Timeouts } from "./timeouts";

async function installAndSurfaceFileWarning(
  nexusPage: Page,
  mortexApp: ElectronApplication,
  mortexWindow: Page,
  modUrl: string,
): Promise<{ hc: HealthCheckPage; warnings: HealthCheckWarnings }> {
  const hc = new HealthCheckPage(mortexWindow);
  const warnings = new HealthCheckWarnings(mortexWindow);

  await test.step("Install the requiring mod with its required files absent", async () => {
    await downloadModViaModManager(nexusPage, mortexApp, modUrl);
  });

  await test.step("Open Health Check and refresh", async () => {
    await navigateToHealthCheck(mortexWindow);
    await hc.refreshButton.click();
    await expect(warnings.row()).toBeVisible({ timeout: Timeouts.NETWORK });
    await dismissAllNotifications(mortexWindow);
  });

  return { hc, warnings };
}

export function openFileRequirementWarning(
  nexusPage: Page,
  mortexApp: ElectronApplication,
  mortexWindow: Page,
): Promise<{ hc: HealthCheckPage; warnings: HealthCheckWarnings }> {
  return installAndSurfaceFileWarning(
    nexusPage,
    mortexApp,
    mortexWindow,
    SDV_FILE_REQUIREMENT_MOD_URL,
  );
}

export function openOrFileRequirementWarning(
  nexusPage: Page,
  mortexApp: ElectronApplication,
  mortexWindow: Page,
): Promise<{ hc: HealthCheckPage; warnings: HealthCheckWarnings }> {
  return installAndSurfaceFileWarning(
    nexusPage,
    mortexApp,
    mortexWindow,
    SDV_OR_FILE_REQUIREMENT_MOD_URL,
  );
}

export async function openWarningDetail(
  mortexWindow: Page,
  warnings: HealthCheckWarnings,
): Promise<HealthCheckDetail> {
  const detail = new HealthCheckDetail(mortexWindow);

  await test.step("Open the warning detail view", async () => {
    await warnings.title().click();
    await expect(detail.warningTitle).toBeVisible();
  });

  return detail;
}

export async function openModRequirementSuggestion(
  nexusPage: Page,
  mortexApp: ElectronApplication,
  mortexWindow: Page,
): Promise<{ hc: HealthCheckPage; suggestions: HealthCheckSuggestions }> {
  const hc = new HealthCheckPage(mortexWindow);
  const suggestions = new HealthCheckSuggestions(mortexWindow);

  await test.step("Install a mod that declares a page-level requirement", async () => {
    await downloadModViaModManager(nexusPage, mortexApp, SDV_MOD_REQUIREMENT_MOD_URL);
  });

  await test.step("Open Health Check and refresh", async () => {
    await navigateToHealthCheck(mortexWindow);
    await hc.refreshButton.click();
    await expect(suggestions.row()).toBeVisible({ timeout: Timeouts.NETWORK });
    await dismissAllNotifications(mortexWindow);
  });

  return { hc, suggestions };
}
