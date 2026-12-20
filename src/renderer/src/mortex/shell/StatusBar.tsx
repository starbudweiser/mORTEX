/** Barre d'état de la maquette (« st ») : déploiement, mods, compte Nexus, place gagnée. */
import React, { type FC } from "react";
import { useTranslation } from "react-i18next";

import { bytesToString } from "@/util/util";

import { useCloneStats } from "../engine/useBottle";
import { useCounts, useDeployment, useNexusAccount } from "../engine/useShell";

export const StatusBar: FC = () => {
  const { t } = useTranslation();
  const deploy = useDeployment();
  const counts = useCounts();
  const account = useNexusAccount();
  const clones = useCloneStats();

  const deployOk = !deploy.needToDeploy && !deploy.isPurged && !deploy.isDeploying;
  const deployLabel = deploy.isDeploying
    ? t("Deployment: in progress {{percent}} %", {
        percent: Math.round(deploy.deployProgress ?? 0),
      })
    : deploy.isPurged
      ? t("Deployment: purged")
      : deploy.needToDeploy
        ? t("Deployment: pending")
        : t("Deployment: up to date");

  return (
    <div className="mx-st mx-own">
      <span>
        <i style={deployOk ? undefined : { background: "var(--dot-warn)" }} />
        {deployLabel}
      </span>
      <span>
        {t("{{installed}} mods · {{enabled}} enabled", {
          installed: counts.installed,
          enabled: counts.enabled,
        })}
      </span>
      <div className="mx-r">
        <span>
          {account.loggedIn
            ? account.premium
              ? t("Nexus: connected (Premium)")
              : t("Nexus: connected")
            : t("Nexus: not connected")}
        </span>
        {clones !== undefined && (
          <span>
            {t("Space saved by APFS clones: {{size}}", { size: bytesToString(clones.bytes) })}
          </span>
        )}
      </div>
    </div>
  );
};
