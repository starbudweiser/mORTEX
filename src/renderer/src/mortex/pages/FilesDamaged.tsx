/**
 * Page Fichiers › filtre « Abîmés » (variante A de la maquette fichiers-abimes) : le résumé de
 * la dernière vérification, la liste des fichiers abîmés avec leur règle et leur mod, et le
 * panneau qui explique la règle avec les chiffres lus dans l'en-tête.
 */
import type { TFunction } from "i18next";
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setOpenMainPage } from "@/actions/session";
import { useMainContext } from "@/contexts";
import { setModEnabled } from "@/extensions/profile_management/actions/profiles";
import type { IState } from "@/types/IState";
import { activeProfile } from "@/util/selectors";

import {
  checkState,
  type ICheckState,
  type IIssueRow,
  subscribeCheck,
} from "../engine/files/checkRun";
import type { IFileIssue } from "../engine/files/fileCheck";
import { requestModSelection } from "../engine/modSelection";
import { modLabel } from "../engine/useHomeData";
import { Inspector } from "../shell/inspector";
import { ago, count, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button, Pill, useSizeScale, VirtualRows } from "../ui/kit";

const OPEN_DAMAGED_EVENT = "mortex-files-open-damaged";
let damagedPending = false;

/** ouvrir la page Fichiers sur le filtre « Abîmés » (depuis l'Accueil) */
export function requestDamagedFilter(): void {
  damagedPending = true;
  window.dispatchEvent(new Event(OPEN_DAMAGED_EVENT));
}

/** la page Fichiers suit les demandes d'ouverture sur « Abîmés » */
export function useDamagedRequest(onRequest: () => void): void {
  useEffect(() => {
    const take = () => {
      if (!damagedPending) return;
      damagedPending = false;
      onRequest();
    };
    take();
    window.addEventListener(OPEN_DAMAGED_EVENT, take);
    return () => window.removeEventListener(OPEN_DAMAGED_EVENT, take);
  }, [onRequest]);
}

export function useCheckState(): ICheckState {
  const [s, setS] = useState<ICheckState>(checkState);
  useEffect(() => subscribeCheck(setS), []);
  return s;
}

/** nom court de la règle */
export function ruleTitle(t: TFunction, issue: IFileIssue): string {
  switch (issue.rule) {
    case "ddsUnreadable":
      return t("Unreadable DDS");
    case "ddsTruncated":
      return t("Truncated DDS");
    case "nifLegacySkinned":
      return t("Skinned mesh from the old Skyrim");
    case "nifLegacy":
      return t("Static mesh from the old Skyrim");
    case "nifUnreadable":
      return t("Unreadable NIF");
    case "ddsNotMultipleOf4":
      return t("Sides not multiples of 4");
    default:
      return t("Texture without mipmaps");
  }
}

/** la règle expliquée avec ses chiffres */
function ruleText(t: TFunction, issue: IFileIssue): string {
  const d = issue.data;
  switch (issue.rule) {
    case "ddsUnreadable":
      return t(
        "The header does not start with “DDS”, or is cut: this is not a texture. The game shows a purple texture or crashes.",
      );
    case "ddsTruncated":
      return t(
        "{{format}} {{width}} × {{height}} with {{mips}} mipmaps: {{expected}} expected, the file only has {{actual}}. A download or an extraction was cut.",
        {
          format: d.format,
          width: d.width,
          height: d.height,
          mips: d.mips,
          expected: size(Number(d.expected)),
          actual: size(Number(d.actual)),
        },
      );
    case "nifLegacySkinned":
      return t(
        "Skinned NIF in the Skyrim LE format: Bethesda version {{bs}}, Skyrim SE expects 100. Skyrim SE crashes or shows nothing when it loads a skinned LE mesh. Convert it with Cathedral Assets Optimizer, or use the SE version of the mod.",
        { bs: d.bsVersion },
      );
    case "nifLegacy":
      return t(
        "Static NIF in the Skyrim LE format: Bethesda version {{bs}}, Skyrim SE expects 100. Skyrim SE usually loads static LE meshes, but they can be lit wrong or slower. A converted or SE version is safer.",
        { bs: d.bsVersion },
      );
    case "nifUnreadable":
      return t("The header is not the one of a NIF, or is cut. The game crashes when it loads it.");
    case "ddsNotMultipleOf4":
      return t(
        "{{format}} in {{width}} × {{height}}: a compressed texture needs sides that are multiples of 4. Some graphics cards show it wrong.",
        { format: d.format, width: d.width, height: d.height },
      );
    default:
      return t(
        "{{format}} {{width}} × {{height}} with a single mipmap: it shimmers in the distance and uses more video memory.",
        { format: d.format, width: d.width, height: d.height },
      );
  }
}

const baseName = (p: string) => p.slice(p.lastIndexOf("/") + 1);
const dirName = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "Data");

export const FilesDamaged: FC<{ onShowFile: (relPath: string) => void }> = ({ onShowFile }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const check = useCheckState();
  const scale = useSizeScale();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const rowId = (r: IIssueRow) => `${r.modId}|${r.relPath}`;
  const selected = check.issues.find((r) => rowId(r) === selectedId) ?? check.issues[0];

  const state: IState = api.getState();
  const gameMods = (() => {
    const profile = activeProfile(state);
    return profile !== undefined ? (state.persistent.mods[profile.gameId] ?? {}) : {};
  })();
  const modName = (id: string) => (gameMods[id] !== undefined ? modLabel(gameMods[id]) : id);

  const crash = check.issues.filter((r) => r.issue.level === "crash").length;
  const watch = check.issues.length - crash;

  const disable = (modId: string) => {
    const profile = activeProfile(api.getState());
    if (profile === undefined) return;
    dispatch(setModEnabled(profile.id, modId, false));
    api.sendNotification?.({
      type: "info",
      title: t("{{mod}} disabled", { mod: modName(modId) }),
      message: t("Deploy to apply. Enable it again from the Mods page to undo."),
      displayMS: 6000,
      actions: [
        {
          title: t("Undo"),
          action: (dismiss) => {
            dispatch(setModEnabled(profile.id, modId, true));
            dismiss();
          },
        },
      ],
    });
  };

  const rowH = 56 * scale;
  return (
    <>
      {check.running ? (
        <div className="mx-scan">
          <I name="refresh" />
          <span>
            {t("Checking: {{done}} files of {{total}}", {
              done: count(check.done),
              total: count(check.total),
            })}
          </span>
          <div className="mx-bar">
            <i style={{ width: `${check.total > 0 ? (100 * check.done) / check.total : 0}%` }} />
          </div>
        </div>
      ) : check.finished !== undefined ? (
        <div className="mx-scan">
          <I name={crash > 0 ? "warn" : "check"} />
          <span>
            <b>
              {crash > 0
                ? t("{{count}} files crash the game, {{watch}} to keep an eye on.", {
                    count: crash,
                    n: count(crash),
                    watch: count(watch),
                  })
                : watch > 0
                  ? t("Nothing crashes the game, {{count}} files to keep an eye on.", {
                      count: watch,
                      n: count(watch),
                    })
                  : t("No damaged file.")}
            </b>{" "}
            {t("Checked {{when}}: {{files}} files of {{mods}} enabled mods, in {{s}} s.", {
              when: ago(check.finished, t),
              files: count(check.checked ?? 0),
              mods: count(check.mods ?? 0),
              s: Math.max(1, Math.round((check.ms ?? 0) / 1000)),
            })}
          </span>
        </div>
      ) : (
        <div className="mx-scan">
          <I name="info" />
          <span>{t("Not checked yet: the check runs after each deployment.")}</span>
        </div>
      )}

      <div className="mx-tbl mx-ftbl">
        <div className="mx-th mx-agc">
          <span>{t("File")}</span>
          <span>{t("Provided by")}</span>
          <span>{t("Severity")}</span>
        </div>
        {check.issues.length === 0 ? (
          <div className="mx-empty mx-fnone">
            <b>{check.running ? t("Nothing found so far") : t("No damaged file")}</b>
            <span className="mx-small">
              {t(
                "The .dds and .nif files of the enabled mods are read in their header. The base game is not checked.",
              )}
            </span>
          </div>
        ) : (
          <VirtualRows
            items={check.issues}
            renderRow={(r, i) => (
              <div
                key={rowId(r)}
                className={`mx-tr mx-tall mx-agc${i % 2 ? " mx-odd" : ""}${selected !== undefined && rowId(r) === rowId(selected) ? " mx-on" : ""}`}
                style={{ height: rowH }}
                title={r.relPath}
                onClick={() => setSelectedId(rowId(r))}
              >
                <div className="mx-t2">
                  <span className="mx-nm">{baseName(r.relPath)}</span>
                  <small className="mx-nm">{ruleTitle(t, r.issue)}</small>
                </div>
                <div className="mx-t2">
                  <span className="mx-nm">{modName(r.modId)}</span>
                  <small className="mx-nm">{dirName(r.relPath)}</small>
                </div>
                <span>
                  {r.issue.level === "crash" ? (
                    <Pill icon="warn" kind="conf">
                      {t("Crashes the game")}
                    </Pill>
                  ) : (
                    <Pill icon="info" kind="warn">
                      {t("Keep an eye on")}
                    </Pill>
                  )}
                </span>
              </div>
            )}
            rowHeight={rowH}
          />
        )}
      </div>

      {selected !== undefined && (
        <Inspector>
          <div className="mx-ih">
            <span className="mx-tile mx-lg">
              <I name="file" />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3 className="mx-fname">{baseName(selected.relPath)}</h3>
              <p className="mx-nm" title={dirName(selected.relPath)}>
                {dirName(selected.relPath)}
              </p>
            </div>
          </div>
          <div className={`mx-note ${selected.issue.level === "crash" ? "mx-conf" : "mx-warn"}`}>
            <I name="warn" />
            <div>
              <b>{ruleTitle(t, selected.issue)}</b>
            </div>
          </div>
          <div className="mx-why">{ruleText(t, selected.issue)}</div>
          <div className="mx-ist">{t("Provided by")}</div>
          <div className="mx-srcs">
            <div className="mx-provider">
              <I name="cube" />
              <div>
                <b>{modName(selected.modId)}</b>
                <small>{dirName(selected.relPath)}</small>
              </div>
              <span />
            </div>
          </div>
          <div className="mx-acts">
            <Button icon="folder" primary onClick={() => onShowFile(selected.relPath)}>
              {t("Show in Files")}
            </Button>
            <Button
              icon="ext"
              onClick={() => {
                requestModSelection(selected.modId);
                dispatch(setOpenMainPage("Mods", false));
              }}
            >
              {t("Show the mod")}
            </Button>
            <Button danger onClick={() => disable(selected.modId)}>
              {t("Disable the mod")}
            </Button>
          </div>
        </Inspector>
      )}
    </>
  );
};
