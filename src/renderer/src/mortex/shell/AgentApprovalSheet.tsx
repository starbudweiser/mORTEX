/**
 * « … demande à modifier votre installation » (écran « ask » de la maquette) : la liste des
 * changements qu'un agent IA veut faire, sa raison, et « Appliquer » ou « Refuser ».
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  agentTile,
  describeChange,
  type IApprovalRequest,
  subscribeApprovals,
} from "../engine/agentApproval";
import { I } from "../ui/icons";
import { Button } from "../ui/kit";

export const AgentApprovalSheet: FC = () => {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<IApprovalRequest[]>([]);
  useEffect(() => subscribeApprovals(setQueue), []);
  const request = queue[0];

  useEffect(() => {
    if (request === undefined) return undefined;
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") request.resolve(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request]);

  if (request === undefined) return null;
  const count = request.changes.length;

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" />
      <div
        className="mx-sheet mx-flo"
        role="dialog"
        aria-label={t("{{agent}} asks to change your setup", { agent: request.agent })}
      >
        <h3>{t("{{agent}} asks to change your setup", { agent: request.agent })}</h3>
        <div className="mx-help">
          {t(
            "Nothing changes before “Apply”. mORTEX takes a Time Machine restore point just before: everything can be undone in one click.",
          )}
        </div>
        <div className="mx-fixes mx-agentlist">
          {request.reason !== undefined && (
            <div className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">{agentTile(request.agent)}</span>
                <b className="mx-nm">{t("The reason the agent gives")}</b>
              </div>
              <blockquote>{request.reason}</blockquote>
            </div>
          )}
          <div className="mx-fix">
            <div className="mx-fh">
              <b className="mx-nm">{t("{{count}} changes", { count })}</b>
            </div>
            <ul className="mx-chg">
              {request.changes.map((change, idx) => {
                const line = describeChange(t, change);
                return (
                  <li key={`${idx}-${change.command}`}>
                    <I name={line.icon} />
                    {line.label}
                    {line.area !== "" && <em>{line.area}</em>}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        {queue.length > 1 && (
          <div className="mx-help">
            {t("{{count}} more requests are waiting.", { count: queue.length - 1 })}
          </div>
        )}
        <div className="mx-foot">
          <Button onClick={() => request.resolve(false)}>{t("Refuse")}</Button>
          <Button primary onClick={() => request.resolve(true)}>
            {t("Apply ({{count}})", { count })}
          </Button>
        </div>
      </div>
    </div>
  );
};
