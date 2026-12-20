/**
 * « Connecter un agent IA » (écran « agents » de la maquette) : branche ou retire le serveur
 * MCP de mORTEX dans les agents présents sur ce Mac, installe la commande `mortex`, ou copie
 * la configuration pour un autre agent. Aucune clé d'API : tout reste local.
 */
import React, { type FC, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setAgentApproval } from "@/actions/window";
import type { IState } from "@/types/IState";

import {
  type AgentId,
  agentStatus,
  commandStatus,
  connectAgent,
  disconnectAgent,
  type IAgentStatus,
  installCommand,
  mcpConfig,
  uninstallCommand,
} from "../engine/agents";
import { I } from "../ui/icons";
import { Button, Pill, Switch } from "../ui/kit";

export const OPEN_AGENTS_EVENT = "mortex-open-agents";

// pastilles de la maquette : deux lettres par agent
const TILES: Record<string, string> = {
  "claude-code": "CC",
  "claude-desktop": "CD",
  cursor: "CU",
  codex: "CX",
  vscode: "VS",
  windsurf: "WS",
};

export const AgentsSheet: FC = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [agents, setAgents] = useState<IAgentStatus[]>([]);
  const [command, setCommand] = useState<{ installed: boolean; inPath: boolean }>();
  const [busy, setBusy] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const dispatch = useDispatch();
  const approval = useSelector((state: IState) => state.settings.window?.agentApproval !== false);

  const refresh = useCallback(async () => {
    setAgents(await agentStatus());
    setCommand(await commandStatus());
  }, []);

  useEffect(() => {
    const show = () => {
      setOpen(true);
      setError(undefined);
      setCopied(false);
      void refresh();
    };
    window.addEventListener(OPEN_AGENTS_EVENT, show);
    return () => window.removeEventListener(OPEN_AGENTS_EVENT, show);
  }, [refresh]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const act = async (key: string, run: () => Promise<void>) => {
    setBusy(key);
    setError(undefined);
    try {
      await run();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("The change failed."));
    } finally {
      setBusy(undefined);
      await refresh();
    }
  };

  if (!open) return null;

  const toggle = (agent: IAgentStatus) =>
    void act(agent.id, () =>
      agent.connected ? disconnectAgent(agent.id as AgentId) : connectAgent(agent.id as AgentId),
    );

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={() => setOpen(false)} />
      <div className="mx-sheet mx-flo" role="dialog" aria-label={t("Connect an AI agent")}>
        <h3>{t("Connect an AI agent")}</h3>
        <div className="mx-help">
          {t(
            "The agent drives mORTEX on this Mac through the built-in MCP server. No API key: it keeps its own account.",
          )}
        </div>
        <div className="mx-fixes mx-agentlist">
          {agents.map((agent) => (
            <div key={agent.id} className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">
                  {TILES[agent.id] ?? agent.name.slice(0, 2).toUpperCase()}
                </span>
                <b className="mx-nm" title={agent.file}>
                  {agent.name}
                </b>
                {agent.connected ? (
                  <Pill icon="check" kind="ok">
                    {t("Connected")}
                  </Pill>
                ) : (
                  <small>{agent.present ? t("Found") : t("Not on this Mac")}</small>
                )}
                <Button
                  disabled={busy !== undefined}
                  primary={!agent.connected && agent.present}
                  onClick={() => toggle(agent)}
                >
                  {busy === agent.id ? "…" : agent.connected ? t("Remove") : t("Connect")}
                </Button>
              </div>
            </div>
          ))}
          <div className="mx-fix">
            <div className="mx-fh">
              <span className="mx-tile">
                <I name="lock" />
              </span>
              <b className="mx-nm">{t("Ask for my approval before every change")}</b>
              <Switch
                label={t("Ask for my approval before every change")}
                on={approval}
                onChange={(next) => dispatch(setAgentApproval(next))}
              />
            </div>
            <p>
              {t(
                "The agent reads everything freely. To change something, it shows you the list of changes and waits for “Apply”.",
              )}
            </p>
          </div>
          <div className="mx-fix">
            <div className="mx-fh">
              <span className="mx-tile">
                <I name="ext" />
              </span>
              <b className="mx-nm">{t("mortex command in the Terminal")}</b>
              <Button
                disabled={busy !== undefined}
                primary={command?.installed !== true}
                onClick={() =>
                  void act("cli", () =>
                    command?.installed ? uninstallCommand() : installCommand(),
                  )
                }
              >
                {command?.installed ? t("Remove") : t("Install")}
              </Button>
            </div>
            <p>
              {command?.inPath === false
                ? t(
                    "Link in ~/.local/bin, which is not in your PATH yet. Type “mortex help” for the list of commands.",
                  )
                : t("Link in ~/.local/bin. Type “mortex help” for the list of commands.")}
            </p>
          </div>
          <div className="mx-fix">
            <div className="mx-fh">
              <span className="mx-tile">
                <I name="more" />
              </span>
              <b className="mx-nm">{t("Other agent")}</b>
              <Button
                onClick={() => {
                  void window.api.clipboard.writeText(mcpConfig());
                  setCopied(true);
                }}
              >
                {copied ? t("Copied") : t("Copy the configuration")}
              </Button>
            </div>
          </div>
        </div>
        {error !== undefined && (
          <div className="mx-note mx-conf">
            <I name="warn" />
            <div>{error}</div>
          </div>
        )}
        <div className="mx-foot">
          <Button onClick={() => setOpen(false)}>{t("Close")}</Button>
        </div>
      </div>
    </div>
  );
};

export const openAgentsSheet = () => window.dispatchEvent(new Event(OPEN_AGENTS_EVENT));
