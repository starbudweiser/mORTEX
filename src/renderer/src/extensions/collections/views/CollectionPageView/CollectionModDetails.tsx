import type { ICollectionRevisionMod } from "@nexusmods/nexus-api";
import { NexusGameDomain } from "@vortex/shared";
import React, { useCallback, useMemo } from "react";

import { BBCode } from "@/ui/components/prose/bbcode/BBCode";

import { getGame } from "../../../../extensions/gamemode_management/util/getGame";
import renderModName from "../../../../extensions/mod_management/util/modName";
import { nexusGameId } from "../../../../extensions/nexus_integration/util/convertGameId";
import { nexusModPageUrl } from "../../../../extensions/nexus_integration/util/nexus_urls/nexusUrls";
import type { TFunction } from "../../../../util/i18n";
import { AUTHOR_UNKNOWN, NEXUS_BASE_URL } from "../../constants";
import type { IModEx } from "../../types/IModEx";

export interface ICollectionModDetails {
  t: TFunction;
  local?: IModEx;
  remote?: ICollectionRevisionMod;
  gameId: string;
  /** barre posée en haut de l'image : collection, position, fermeture */
  children?: React.ReactNode;
}

function CollectionModDetails(props: ICollectionModDetails) {
  const { t, children, gameId, local, remote } = props;

  const uploaderName = local?.attributes?.uploader ?? remote?.file?.owner?.name ?? AUTHOR_UNKNOWN;
  const uploaderId = local?.attributes?.uploaderId ?? remote?.file?.owner?.memberId;
  const authorName = local?.attributes?.author ?? remote?.file?.mod?.author ?? AUTHOR_UNKNOWN;
  const modTitle = renderModName(local) ?? remote?.file?.mod?.name ?? "";
  const version = local?.attributes?.version ?? remote?.file?.version ?? "???";
  const description = local?.attributes?.shortDescription ?? remote?.file?.mod?.summary ?? "";
  const image = local?.attributes?.pictureUrl ?? remote?.file?.mod?.pictureUrl;
  const isFromAdultContent = local?.attributes?.adultContent ?? remote?.file?.mod?.adultContent;

  const remoteDomain = remote?.file?.game?.domainName;
  const vortexGameId = local?.attributes?.gameId ?? gameId;
  const domainName = remoteDomain
    ? NexusGameDomain(remoteDomain)
    : nexusGameId(getGame(vortexGameId), vortexGameId);
  const modId = local?.attributes?.modId ?? remote?.file?.modId;

  const visitUploader = useCallback(() => {
    window.api.shell.openUrl(`${NEXUS_BASE_URL}/users/${uploaderId}`);
  }, [uploaderId]);

  const modPageUrl = modId !== undefined ? nexusModPageUrl(domainName, modId) : undefined;

  const visitPage = useCallback(() => {
    window.api.shell.openUrl(modPageUrl);
  }, [modPageUrl]);

  // Images from outside Nexus Mods point to the mod's page, where they're shown; without one,
  // they're left out.
  const externalImagePlaceholders = useMemo(
    () => (modPageUrl !== undefined ? { websiteUrl: modPageUrl } : undefined),
    [modPageUrl],
  );

  return (
    <div className="collection-mod-hero">
      {image ? <img alt="" className="collection-mod-hero-image" src={image} /> : null}

      {children}

      <div className="collection-mod-caption">
        <div className="installing-mod-title">{modTitle}</div>

        {description ? (
          <div className="collection-description">
            <BBCode
              bbcode={description}
              externalImagePlaceholders={externalImagePlaceholders}
              isFromAdultContent={isFromAdultContent}
              size="sm"
            />
          </div>
        ) : null}

        <div className="collection-mod-meta">
          <span>
            {t("Uploaded by")}{" "}
            {uploaderName !== AUTHOR_UNKNOWN ? (
              <a onClick={visitUploader}>{uploaderName}</a>
            ) : (
              <b>{uploaderName}</b>
            )}
          </span>

          <span>
            {t("Created by")} <b>{authorName}</b>
          </span>

          <span>
            {t("Version")} <b>{version}</b>
          </span>

          {modPageUrl !== undefined ? <a onClick={visitPage}>{t("View on Nexus Mods")}</a> : null}
        </div>
      </div>
    </div>
  );
}

export default CollectionModDetails;
