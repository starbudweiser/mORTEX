/**
 * Page Fichiers › filtre « Poids » (variante A de la maquette poids-textures) : les mods rangés
 * par la mémoire vidéo de leurs textures gagnantes, et leurs textures les plus lourdes.
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setOpenMainPage } from "@/actions/session";
import { useMainContext } from "@/contexts";
import type { IState } from "@/types/IState";
import { activeProfile } from "@/util/selectors";

import {
  type IWeightState,
  runWeight,
  subscribeWeight,
  weightState,
} from "../engine/files/textureWeight";
import { requestModSelection } from "../engine/modSelection";
import { modLabel } from "../engine/useHomeData";
import { Inspector } from "../shell/inspector";
import { count, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button, useSizeScale, VirtualRows } from "../ui/kit";

export function useWeightState(): IWeightState {
  const [s, setS] = useState<IWeightState>(weightState);
  useEffect(() => subscribeWeight(setS), []);
  return s;
}

const baseName = (p: string) => p.slice(p.lastIndexOf("/") + 1);
const dirName = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "Data");

export const FilesWeight: FC<{ onShowFile: (relPath: string) => void }> = ({ onShowFile }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const weight = useWeightState();
  const scale = useSizeScale();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const selected = weight.mods.find((m) => m.modId === selectedId) ?? weight.mods[0];

  useEffect(() => {
    if (!weight.running && weight.finished === undefined) {
      void runWeight(api).catch((err: unknown) =>
        api.showErrorNotification?.(t("The texture weight could not be computed"), err, {
          allowReport: false,
        }),
      );
    }
  }, [api, weight.running, weight.finished, t]);

  const state: IState = api.getState();
  const profile = activeProfile(state);
  const gameMods = profile !== undefined ? (state.persistent.mods[profile.gameId] ?? {}) : {};
  const modName = (id: string) => (gameMods[id] !== undefined ? modLabel(gameMods[id]) : id);

  const max = weight.mods[0]?.bytes ?? 1;
  const percent = (part: number, whole: number) =>
    whole > 0 ? Math.round((100 * part) / whole) : 0;
  const rowH = 56 * scale;

  return (
    <>
      {weight.finished === undefined ? (
        <div className="mx-scan">
          <I name="refresh" />
          <span>
            {t("Reading texture headers: {{done}} of {{total}}", {
              done: count(weight.done),
              total: count(weight.total),
            })}
          </span>
          <div className="mx-bar">
            <i style={{ width: `${weight.total > 0 ? (100 * weight.done) / weight.total : 0}%` }} />
          </div>
        </div>
      ) : (
        <div className="mx-scan">
          <I name="info" />
          <span>
            <b>{t("Loadable textures: {{size}}", { size: size(weight.totalBytes) })}</b>{" "}
            {t(
              "of video memory for {{n}} textures. This Mac has {{memory}} of unified memory, shared with the system and the game.",
              { n: count(weight.textures), memory: size(weight.memory) },
            )}
          </span>
        </div>
      )}

      <div className="mx-tbl mx-ftbl">
        <div className="mx-th mx-tgc">
          <span>{t("Mod")}</span>
          <span>{t("Textures")}</span>
          <span>{t("4K or more")}</span>
          <span>{t("Video memory")}</span>
        </div>
        {weight.mods.length === 0 ? (
          <div className="mx-empty mx-fnone">
            <b>{weight.finished === undefined ? t("Computing…") : t("No texture from a mod")}</b>
            <span className="mx-small">
              {t("Only the textures the game loads from your mods are counted.")}
            </span>
          </div>
        ) : (
          <VirtualRows
            items={weight.mods}
            renderRow={(m, i) => (
              <div
                key={m.modId}
                className={`mx-tr mx-tall mx-tgc${i % 2 ? " mx-odd" : ""}${m.modId === selected?.modId ? " mx-on" : ""}`}
                style={{ height: rowH }}
                title={modName(m.modId)}
                onClick={() => setSelectedId(m.modId)}
              >
                <div className="mx-t2">
                  <span className="mx-nm">{modName(m.modId)}</span>
                  <small className="mx-nm">
                    {m.big > 0
                      ? t("{{percent}}% in 4K or more", { percent: percent(m.big, m.count) })
                      : t("none in 4K")}
                  </small>
                </div>
                <span className="mx-muted mx-tnum">{count(m.count)}</span>
                <span className="mx-muted mx-tnum">{count(m.big)}</span>
                <div>
                  <span className="mx-tnum mx-strong">{size(m.bytes)}</span>
                  <div className="mx-vbar">
                    <i style={{ width: `${Math.max(1, (100 * m.bytes) / max)}%` }} />
                  </div>
                </div>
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
              <I name="cube" />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3 className="mx-fname" title={modName(selected.modId)}>
                {modName(selected.modId)}
              </h3>
              <p className="mx-nm">
                {t("{{n}} textures · {{size}}", {
                  n: count(selected.count),
                  size: size(selected.bytes),
                })}
              </p>
            </div>
          </div>
          <div className="mx-kv">
            <div>
              <span>{t("4K or more")}</span>
              <b className="mx-tnum">{count(selected.big)}</b>
            </div>
            <div>
              <span>{t("Share of the total")}</span>
              <b className="mx-tnum">{`${percent(selected.bytes, weight.totalBytes)} %`}</b>
            </div>
            {selected.format !== undefined && (
              <div>
                <span>{t("Compression")}</span>
                <b>{t("mostly {{format}}", { format: selected.format })}</b>
              </div>
            )}
          </div>
          <div className="mx-ist">{t("Heaviest")}</div>
          <div className="mx-heavy">
            {selected.top.map((w) => (
              <div key={w.path} title={w.path} onClick={() => onShowFile(w.path)}>
                <b>{baseName(w.path)}</b>
                <span>{size(w.bytes)}</span>
                <small>
                  {w.estimated
                    ? `${dirName(w.path)} · ${t("estimated")}`
                    : `${dirName(w.path)} · ${w.format ?? "?"} ${w.width} × ${w.height}`}
                </small>
              </div>
            ))}
          </div>
          <div className="mx-acts">
            <Button
              icon="folder"
              primary
              onClick={() => selected.top[0] && onShowFile(selected.top[0].path)}
            >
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
          </div>
        </Inspector>
      )}
    </>
  );
};
