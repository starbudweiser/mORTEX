/**
 * Espace disque (variante A de la maquette espace-disque) : la barre de répartition, puis une
 * famille par onglet (mods désactivés, téléchargements orphelins, anciennes versions, doublons),
 * des cases à cocher et la mise à la Corbeille après confirmation. Les mods passent par la
 * désinstallation de mORTEX après un point Time Machine ; les archives vont à la Corbeille du Mac.
 */
import { shell } from "electron";
import React, { type FC, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";
import { useDuplicates } from "@/extensions/bottle_health/useDuplicates";
import { removeDownload } from "@/extensions/download_management/actions/state";
import { takeSnapshot } from "@/extensions/time_machine/timeMachineApi";
import { activeGameId } from "@/util/selectors";

import { type IDiskUsage, measureDisk } from "../engine/disk/diskUsage";
import { modUsage, refreshSaveIndex } from "../engine/saves/saveIndex";
import { count, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button, PageHeader, Pill, Segmented, useSizeScale, VirtualRows } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

type Tab = "disabled" | "orphan" | "old" | "dup";

interface IRow {
  id: string;
  name: string;
  sub: string;
  bytes: number;
  used?: boolean;
}

const toPromise = (start: (cb: (err: Error | null) => void) => void) =>
  new Promise<void>((resolve, reject) => start((err) => (err ? reject(err) : resolve())));

export const DiskPage: FC = () => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dup = useDuplicates(api);
  const [usage, setUsage] = useState<IDiskUsage | undefined>(undefined);
  const [progress, setProgress] = useState<[number, number] | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("disabled");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const rowH = 56 * useSizeScale();

  const analyze = useCallback(async () => {
    setProgress([0, 0]);
    const u = await measureDisk(api, (d, n) => setProgress([d, n]));
    // mods désactivés utilisés par la partie en cours : connus avant d'afficher la moindre case
    const usedBy = new Set<string>();
    const disabled = u?.mods.filter((x) => !x.enabled) ?? [];
    if (disabled.length > 0) {
      const index = await refreshSaveIndex(api).catch(() => undefined);
      for (const m of disabled) {
        const usage = await modUsage(api, m.id, index).catch(() => undefined);
        if (usage !== undefined) usedBy.add(m.id);
      }
    }
    setUsed(usedBy);
    setUsage(u);
    setProgress(undefined);
  }, [api]);

  useEffect(() => {
    void analyze();
  }, [analyze]);

  const rows: IRow[] = useMemo(() => {
    if (usage === undefined) return [];
    if (tab === "disabled") {
      return usage.mods
        .filter((m) => !m.enabled)
        .map((m) => ({
          id: m.id,
          name: m.name,
          sub: used.has(m.id)
            ? t("disabled in every profile · used by your game")
            : t("disabled in every profile"),
          bytes: m.bytes,
          used: used.has(m.id),
        }));
    }
    return usage.downloads
      .filter((d) => d.kind === tab)
      .map((d) => ({
        id: d.id,
        name: d.name,
        sub:
          d.kind === "old"
            ? t("replaced by {{mod}}, installed", { mod: d.replacedBy })
            : t("no installed mod comes from it"),
        bytes: d.bytes,
      }));
  }, [usage, tab, used, t]);

  // à chaque onglet, on coche tout sauf ce qu'utilise la partie
  useEffect(() => {
    setChecked(new Set(rows.filter((r) => !r.used).map((r) => r.id)));
  }, [rows]);

  const chosen = rows.filter((r) => checked.has(r.id));
  const chosenBytes = chosen.reduce((s, r) => s + r.bytes, 0);

  const apply = async () => {
    setConfirm(false);
    setBusy(true);
    try {
      if (tab === "disabled") {
        const gameId = activeGameId(api.getState());
        // sans point, pas de désinstallation : la feuille en promet un
        if ((await takeSnapshot(api, "deploy")) === undefined) {
          throw new Error(
            t(
              "No Time Machine point could be taken, so nothing was uninstalled. You can uninstall these mods from the Mods page.",
            ),
          );
        }
        await toPromise((cb) =>
          api.events.emit(
            "remove-mods",
            gameId,
            chosen.map((r) => r.id),
            cb,
            {},
          ),
        );
      } else {
        const paths = new Map(usage?.downloads.map((d) => [d.id, d.path]));
        for (const r of chosen) {
          const p = paths.get(r.id);
          if (p !== undefined) await shell.trashItem(p);
          api.store.dispatch(removeDownload(r.id));
        }
      }
      api.sendNotification?.({
        type: "success",
        title: t("{{size}} freed", { size: size(chosenBytes) }),
        message:
          tab === "disabled"
            ? t("A Time Machine point keeps these mods: you can put each one back from there.")
            : t("The archives are in the Mac's Trash until you empty it."),
        displayMS: 6000,
      });
    } catch (err) {
      api.showErrorNotification?.(t("Could not free the space"), err, { allowReport: false });
    } finally {
      setBusy(false);
      void analyze();
    }
  };

  const u = usage;
  const totalUsed = u !== undefined ? u.activeBytes + u.disabledBytes + u.downloadBytes : 0;
  const pct = (b: number) => (totalUsed > 0 ? `${(100 * b) / totalUsed}%` : "0%");
  const counts = {
    disabled: u?.mods.filter((m) => !m.enabled).length ?? 0,
    orphan: u?.downloads.filter((d) => d.kind === "orphan").length ?? 0,
    old: u?.downloads.filter((d) => d.kind === "old").length ?? 0,
  };

  return (
    <div
      className="mx-page mx-own"
      style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
    >
      <PageHeader
        sub={
          u === undefined
            ? t("Measuring the space taken…")
            : t("{{volume}} · {{used}} taken by the game · {{free}} free", {
                volume: u.volume,
                used: size(totalUsed),
                free: size(u.free),
              })
        }
        title={t("Disk space")}
      >
        <Button
          disabled={progress !== undefined || busy}
          icon="refresh"
          onClick={() => void analyze()}
        >
          {t("Analyze again")}
        </Button>
      </PageHeader>

      {progress !== undefined ? (
        <div className="mx-scan">
          <I name="refresh" />
          <span>
            {t("Measuring: {{done}} of {{total}}", {
              done: count(progress[0]),
              total: count(progress[1]),
            })}
          </span>
          <div className="mx-bar">
            <i
              style={{ width: progress[1] > 0 ? `${(100 * progress[0]) / progress[1]}%` : "0%" }}
            />
          </div>
        </div>
      ) : u !== undefined ? (
        <div className="mx-stack">
          <div className="mx-sbar">
            <i style={{ width: pct(u.activeBytes), background: "var(--ink-blue)" }} />
            <i style={{ width: pct(u.disabledBytes), background: "var(--ink-orange)" }} />
            <i
              style={{
                width: pct(u.downloadBytes - u.orphanBytes - u.oldBytes),
                background: "var(--ink-violet)",
              }}
            />
            <i style={{ width: pct(u.orphanBytes + u.oldBytes), background: "var(--ink-red)" }} />
          </div>
          <div className="mx-legend">
            <span>
              <i style={{ background: "var(--ink-blue)" }} />
              {t("Enabled mods")} <b>{size(u.activeBytes)}</b>
            </span>
            <span>
              <i style={{ background: "var(--ink-orange)" }} />
              {t("Disabled mods")} <b>{size(u.disabledBytes)}</b>
            </span>
            <span>
              <i style={{ background: "var(--ink-violet)" }} />
              {t("Downloads in use")} <b>{size(u.downloadBytes - u.orphanBytes - u.oldBytes)}</b>
            </span>
            <span>
              <i style={{ background: "var(--ink-red)" }} />
              {t("Orphan or old downloads")} <b>{size(u.orphanBytes + u.oldBytes)}</b>
            </span>
          </div>
        </div>
      ) : null}

      <div className="mx-tb">
        <Segmented<Tab>
          items={[
            { key: "disabled", label: t("Disabled mods"), count: counts.disabled },
            { key: "orphan", label: t("Orphan downloads"), count: counts.orphan },
            { key: "old", label: t("Old versions"), count: counts.old },
            { key: "dup", label: t("Duplicates") },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {tab === "dup" ? (
        <div className="mx-dupv">
          {dup.found === undefined ? (
            <div className="mx-note mx-upd">
              <I name="info" />
              <div>
                {t(
                  "Identical files between your mods can become APFS clones of a single copy: same content, stored once. Nothing is removed.",
                )}
              </div>
            </div>
          ) : dup.recoverable ? (
            <div className="mx-note mx-ok">
              <I name="check" />
              <div>
                {t(
                  "{{count}} duplicate files between your mods. Turning them into APFS clones frees {{size}} without removing anything.",
                  {
                    count: dup.found.files,
                    n: count(dup.found.files),
                    size: size(dup.found.savings),
                  },
                )}
              </div>
            </div>
          ) : (
            <div className="mx-note mx-ok">
              <I name="check" />
              <div>{t("No duplicate left to turn into clones.")}</div>
            </div>
          )}
          <div className="mx-acts mx-left">
            {dup.found === undefined || !dup.recoverable ? (
              <Button disabled={dup.busy} primary onClick={dup.analyze}>
                {dup.busy ? t("Looking…") : t("Look for duplicates")}
              </Button>
            ) : (
              <Button disabled={dup.busy} primary onClick={dup.reclaim}>
                {t("Turn into clones…")}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="mx-tbl mx-ftbl">
            <div className="mx-th mx-dgc">
              <span />
              <span>{tab === "disabled" ? t("Mod") : t("Archive")}</span>
              <span />
              <span>{t("Space")}</span>
            </div>
            {rows.length === 0 ? (
              <div className="mx-rows">
                <div className="mx-empty mx-fnone">
                  <b>{u === undefined ? t("Measuring…") : t("Nothing here")}</b>
                  <span className="mx-small">
                    {tab === "disabled"
                      ? t("Every installed mod is enabled in at least one profile.")
                      : tab === "orphan"
                        ? t("Every download is used by an installed mod.")
                        : t("No download is replaced by a newer installed version.")}
                  </span>
                </div>
              </div>
            ) : (
              <VirtualRows
                items={rows}
                renderRow={(r, i) => (
                  <label
                    key={r.id}
                    className={`mx-tr mx-tall mx-dgc${i % 2 ? " mx-odd" : ""}`}
                    style={{ height: rowH }}
                  >
                    <input
                      checked={checked.has(r.id)}
                      type="checkbox"
                      onChange={(evt) => {
                        const on = evt.currentTarget.checked;
                        setChecked((prev) => {
                          const next = new Set(prev);
                          if (on) next.add(r.id);
                          else next.delete(r.id);
                          return next;
                        });
                      }}
                    />
                    <div className="mx-t2">
                      <span className="mx-nm">{r.name}</span>
                      <small className="mx-nm">{r.sub}</small>
                    </div>
                    <span>
                      {r.used === true && (
                        <Pill icon="info" kind="warn">
                          {t("Used by your game")}
                        </Pill>
                      )}
                    </span>
                    <span className="mx-tnum mx-strong">{size(r.bytes)}</span>
                  </label>
                )}
                rowHeight={rowH}
              />
            )}
          </div>
          <div className="mx-dfoot">
            <span>
              <b>{t("{{count}} checked", { count: chosen.length, n: count(chosen.length) })}</b>
              {" · "}
              {t("{{size}} freed", { size: size(chosenBytes) })}
            </span>
            <Button
              danger
              disabled={chosen.length === 0 || busy || progress !== undefined}
              onClick={() => setConfirm(true)}
            >
              {busy ? t("Freeing…") : t("Move to the Trash…")}
            </Button>
          </div>
        </>
      )}

      {confirm && (
        <div className="mx-own mx-layer">
          <div className="mx-scrim" onClick={() => setConfirm(false)} />
          <div className="mx-sheet mx-flo" role="dialog">
            <SheetChrome onClose={() => setConfirm(false)} />
            <h3>
              {tab === "disabled"
                ? t("Uninstall {{count}} mods?", { count: chosen.length, n: count(chosen.length) })
                : t("Move {{count}} archives to the Trash?", {
                    count: chosen.length,
                    n: count(chosen.length),
                  })}
            </h3>
            <p className="mx-help">
              {tab === "disabled"
                ? t(
                    "{{names}} are removed from mORTEX. Their archives stay in the downloads: you can install them again.",
                    {
                      names:
                        chosen
                          .slice(0, 3)
                          .map((r) => r.name)
                          .join(", ") + (chosen.length > 3 ? "…" : ""),
                    },
                  )
                : t("{{names}} go to the Mac's Trash and leave the downloads.", {
                    names:
                      chosen
                        .slice(0, 3)
                        .map((r) => r.name)
                        .join(", ") + (chosen.length > 3 ? "…" : ""),
                  })}
            </p>
            <div className="mx-kv">
              <div>
                <span>{t("Space freed")}</span>
                <b className="mx-tnum">{size(chosenBytes)}</b>
              </div>
              <div>
                <span>{t("Free afterwards")}</span>
                <b className="mx-tnum">{size((u?.free ?? 0) + chosenBytes)}</b>
              </div>
            </div>
            <div className="mx-note mx-ok">
              <I name={tab === "disabled" ? "clock" : "undo"} />
              <div>
                {tab === "disabled"
                  ? t("A Time Machine point is taken first: you can put each mod back from there.")
                  : t("Nothing is lost until you empty the Trash.")}
              </div>
            </div>
            <div className="mx-foot mx-even">
              <Button onClick={() => setConfirm(false)}>{t("Cancel")}</Button>
              <Button danger onClick={() => void apply()}>
                {tab === "disabled" ? t("Uninstall") : t("Move to the Trash")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
