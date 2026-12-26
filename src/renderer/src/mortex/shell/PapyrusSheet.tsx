import path from "node:path";

/**
 * « Scripts Papyrus » (écrans « pexoff », « scripts », « scriptsrc » et « scriptdiff » de la
 * maquette) : l'installation de pex, les scripts de mods à surveiller, la source reconstruite d'un
 * script et la comparaison des deux versions d'un script que deux mods fournissent.
 */
import { shell } from "electron";
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setOpenMainPage } from "@/actions/session";

import { requestModSelection } from "../engine/modSelection";
import {
  decompileFile,
  decompileScript,
  diffScripts,
  functionRange,
  type IDiffLine,
  type IPexChange,
  type IPexFinding,
  installPex,
  lineDiff,
  PEX_REPO,
  PEX_SIZE_MB,
  PEX_VERSION,
} from "../engine/pex";
import {
  type IScriptConflict,
  type IScriptRow,
  PAPYRUS_CHANGED_EVENT,
  usePapyrus,
} from "../engine/usePapyrus";
import { I, type IconName } from "../ui/icons";
import { Button, Pill } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

export const OPEN_PAPYRUS_EVENT = "mortex-open-papyrus";
export const openPapyrusSheet = () => window.dispatchEvent(new Event(OPEN_PAPYRUS_EVENT));

type TFn = (key: string, options?: Record<string, unknown>) => string;

/** Le nom court d'une règle de pex, dans la langue de l'appli. */
export function ruleLabel(t: TFn, rule: string): string {
  switch (rule) {
    case "loop-no-exit":
      return t("Endless loop");
    case "loop-polls-without-wait":
    case "loop-polls-unbounded":
      return t("Waiting loop");
    case "update-never-unregistered":
      return t("Update never stopped");
    case "update-interval-too-short":
      return t("Update too frequent");
    case "inventory-event-unfiltered":
      return t("Unfiltered inventory event");
    case "recursion-unconditional":
      return t("Endless recursion");
    case "none-deref-unchecked":
      return t("Call on None");
    case "array-none":
      return t("Array not created");
    case "array-index-off-by-one":
      return t("Index past the end");
    case "gotostate-unknown":
      return t("Unknown state");
    case "condition-impossible":
      return t("Impossible condition");
    case "condition-always-true":
      return t("Condition always true");
    case "code-unreachable":
      return t("Unreachable code");
    case "property-unfilled":
      return t("Property not filled");
    default:
      return rule;
  }
}

const tileOf = (name: string) =>
  name
    .replace(/\.pex$/i, "")
    .slice(0, 2)
    .toUpperCase();

const where = (t: TFn, row: IScriptRow) =>
  [
    row.provider?.label ?? t("Game folder"),
    row.archive !== undefined ? t("in {{archive}}", { archive: row.archive }) : t("loose file"),
  ].join(" · ");

const changeIcon = (kind: string): IconName =>
  /added/.test(kind) ? "plus" : /removed/.test(kind) ? "x" : "refresh";

type Mode =
  | { kind: "list" }
  | { kind: "source"; row: IScriptRow }
  | { kind: "diff"; conflict: IScriptConflict };

const Code: FC<{ lines: IDiffLine[]; mark: "hl" | "add" | "del" }> = ({ lines, mark }) => (
  <pre className="mx-src">
    {lines.map((l) => (
      <span key={l.n} className={l.changed ? `mx-${mark}` : undefined}>
        <span className="mx-ln">{l.n}</span>
        {l.text}
        {"\n"}
      </span>
    ))}
  </pre>
);

const SourceView: FC<{ row: IScriptRow; dataDir: string; onClose: () => void }> = ({
  row,
  dataDir,
  onClose,
}) => {
  const { t } = useTranslation();
  const [source, setSource] = useState<string>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    let live = true;
    decompileScript(dataDir, row.object, row.archive).then(
      (text) => live && setSource(text),
      (err: Error) => live && setError(err.message),
    );
    return () => {
      live = false;
    };
  }, [dataDir, row]);

  const lines = (source ?? "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const marked = new Set<number>();
  const ranges = row.findings.map((f) => functionRange(source ?? "", f.function));
  for (const r of ranges) if (r !== undefined) for (let n = r.from; n <= r.to; n++) marked.add(n);
  const shown: IDiffLine[] = lines.map((text, i) => ({
    n: i + 1,
    text,
    changed: marked.has(i + 1),
  }));
  const loose = row.archive === undefined;

  return (
    <>
      <h3>{row.object}</h3>
      <div className="mx-help">
        {t("Source rebuilt by pex · provided by {{where}}", { where: where(t, row) })}
      </div>
      {error !== undefined ? (
        <div className="mx-fix">
          <p>{t("pex could not rebuild this script: {{error}}", { error })}</p>
        </div>
      ) : source === undefined ? (
        <div className="mx-help">{t("Rebuilding the source…")}</div>
      ) : (
        <Code lines={shown} mark="hl" />
      )}
      {row.findings.map((f, i) => (
        <div key={i} className="mx-fix">
          <div className="mx-fh">
            <I name="warn" />
            <b className="mx-nm">
              {ruleLabel(t, f.rule)}
              {f.function !== "" && ` · ${f.function}`}
              {ranges[i] !== undefined &&
                ` · ${t("lines {{from}} to {{to}}", { from: ranges[i]!.from, to: ranges[i]!.to })}`}
            </b>
          </div>
          <p lang="en">{f.message}</p>
        </div>
      ))}
      <div className="mx-foot">
        <Button
          disabled={source === undefined}
          onClick={() => void navigator.clipboard.writeText(source ?? "")}
        >
          {t("Copy the source")}
        </Button>
        {loose && (
          <Button
            onClick={() =>
              shell.showItemInFolder(path.join(dataDir, "Scripts", `${row.object}.pex`))
            }
          >
            {t("Show in Finder")}
          </Button>
        )}
        <Button primary onClick={onClose}>
          {t("Close")}
        </Button>
      </div>
    </>
  );
};

const DiffView: FC<{
  conflict: IScriptConflict;
  dataDir: string;
  onOrder: () => void;
  onClose: () => void;
}> = ({ conflict, dataDir, onOrder, onClose }) => {
  const { t } = useTranslation();
  const loser = conflict.losers[0]!;
  const [changes, setChanges] = useState<IPexChange[]>();
  const [code, setCode] = useState<{ old: IDiffLine[]; new: IDiffLine[] }>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const diff = await diffScripts(loser.file, conflict.winner.file);
        if (!live) return;
        setChanges(diff.changes);
        const fn = diff.changes.find((c) => c.function !== "")?.function;
        if (fn === undefined) return;
        const [oldSrc, newSrc] = await Promise.all([
          decompileFile(loser.file, dataDir),
          decompileFile(conflict.winner.file, dataDir),
        ]);
        const oldR = functionRange(oldSrc, fn);
        const newR = functionRange(newSrc, fn);
        if (!live || oldR === undefined || newR === undefined) return;
        const cut = (src: string, r: { from: number; to: number }) =>
          src
            .replace(/^\uFEFF/, "")
            .split(/\r?\n/)
            .slice(r.from - 1, Math.min(r.to, r.from + 13));
        setCode(lineDiff(cut(oldSrc, oldR), oldR.from, cut(newSrc, newR), newR.from));
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : JSON.stringify(err));
      }
    })();
    return () => {
      live = false;
    };
  }, [conflict, dataDir, loser]);

  const shown = (changes ?? []).slice(0, 8);
  return (
    <>
      <h3>{t("{{script}}: two versions", { script: conflict.name.replace(/\.pex$/i, "") })}</h3>
      <div className="mx-help">
        {t("{{winner}} (loaded by the game) against {{loser}} (overwritten) · compared by pex", {
          winner: conflict.winner.label,
          loser: loser.label,
        })}
      </div>
      <div className="mx-fix">
        <div className="mx-fh">
          <I name="list" />
          <b className="mx-nm">{t("What changes")}</b>
        </div>
        {error !== undefined ? (
          <p>{t("pex could not compare the two versions: {{error}}", { error })}</p>
        ) : changes === undefined ? (
          <p>{t("Comparing…")}</p>
        ) : (
          <ul className="mx-chg">
            {shown.map((c, i) => (
              <li key={i}>
                <I name={changeIcon(c.kind)} />
                <span lang="en">{c.message}</span>
                {c.function !== "" && <em>{c.function}</em>}
              </li>
            ))}
            {changes.length > shown.length && (
              <li>
                <I name="more" />
                {t("{{count}} more changes", { count: changes.length - shown.length })}
              </li>
            )}
          </ul>
        )}
      </div>
      {code !== undefined && (
        <div className="mx-cmp">
          <div>
            <b>{loser.label}</b>
            <Code lines={code.old} mark="del" />
          </div>
          <div>
            <b>
              {conflict.winner.label} <Pill kind="ok">{t("Loaded")}</Pill>
            </b>
            <Code lines={code.new} mark="add" />
          </div>
        </div>
      )}
      <div className="mx-foot">
        <Button onClick={onOrder}>{t("Change the mod order")}</Button>
        <Button primary onClick={onClose}>
          {t("Keep {{mod}}", { mod: conflict.winner.label })}
        </Button>
      </div>
    </>
  );
};

const PapyrusSheetBody: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [mode, setMode] = useState<Mode>({ kind: "list" });
  const [busy, setBusy] = useState(false);
  const [installError, setInstallError] = useState<string>();
  const { view, refresh } = usePapyrus();

  const close = onClose;
  const showMod = (modId: string) => {
    requestModSelection(modId);
    dispatch(setOpenMainPage("Mods", false));
    close();
  };
  const install = () => {
    setBusy(true);
    setInstallError(undefined);
    installPex().then(
      () => {
        setBusy(false);
        window.dispatchEvent(new Event(PAPYRUS_CHANGED_EVENT));
      },
      (err: Error) => {
        setBusy(false);
        setInstallError(err.message);
      },
    );
  };

  const wide = mode.kind !== "list";
  let body: React.ReactNode;
  if (view === undefined) {
    body = (
      <>
        <h3>{t("Papyrus scripts")}</h3>
        <div className="mx-help">{t("Reading the scripts…")}</div>
      </>
    );
  } else if (!view.installed) {
    body = (
      <>
        <h3>{t("Check the Papyrus scripts")}</h3>
        <div className="mx-help">
          {t(
            "mORTEX can read your mods' scripts with pex, a free tool by cecell (GPL-3.0). It finds endless loops, calls on None and scripts that two mods provide in two versions.",
          )}
        </div>
        <div className="mx-fixes">
          <div className="mx-fix">
            <div className="mx-fh">
              <span className="mx-tile">px</span>
              <b className="mx-nm">
                {t("pex {{version}} for Mac", { version: PEX_VERSION })}
                <small className="mx-fsub">
                  {t("{{size}} MB · from {{site}}", {
                    size: PEX_SIZE_MB.toLocaleString(),
                    site: PEX_REPO.replace(/^https:\/\//, ""),
                  })}
                </small>
              </b>
              <Pill kind="off">{t("Not installed")}</Pill>
            </div>
            <p>
              {t(
                "mORTEX downloads it once, checks its published fingerprint, then runs it on its own, read-only: your scripts are never changed. You can remove it in Settings › Advanced.",
              )}
            </p>
            {installError !== undefined && (
              <p>{t("The download failed: {{error}}", { error: installError })}</p>
            )}
          </div>
        </div>
        <div className="mx-foot">
          <Button onClick={close}>{t("Later")}</Button>
          <Button primary disabled={busy} onClick={install}>
            {busy ? t("Downloading…") : t("Download and check")}
          </Button>
        </div>
      </>
    );
  } else if (mode.kind === "source" && view.dataDir !== undefined) {
    body = (
      <SourceView dataDir={view.dataDir} row={mode.row} onClose={() => setMode({ kind: "list" })} />
    );
  } else if (mode.kind === "diff" && view.dataDir !== undefined) {
    body = (
      <DiffView
        conflict={mode.conflict}
        dataDir={view.dataDir}
        onClose={() => setMode({ kind: "list" })}
        onOrder={() => showMod(mode.conflict.winner.modId)}
      />
    );
  } else {
    const watch = view.scripts.length + view.conflicts.length;
    body = (
      <>
        <h3>{t("Papyrus scripts")}</h3>
        <div className="mx-help">
          {view.error !== undefined
            ? t("pex could not read the scripts: {{error}}", { error: view.error })
            : watch === 0
              ? t("pex read {{total}} scripts: nothing to watch.", {
                  total: (view.total ?? 0).toLocaleString(),
                })
              : t(
                  "pex read {{total}} scripts: {{scripts}} to watch and {{conflicts}} in two versions. Minor remarks are hidden.",
                  {
                    total: (view.total ?? 0).toLocaleString(),
                    scripts: view.scripts.length,
                    conflicts: view.conflicts.length,
                  },
                )}
        </div>
        <div className="mx-fixes mx-agentlist">
          {view.scripts.map((row) => {
            const first: IPexFinding = row.findings[0]!;
            return (
              <div key={`${row.archive ?? ""}|${row.object}`} className="mx-fix">
                <div className="mx-fh">
                  <span className="mx-tile">{tileOf(row.object)}</span>
                  <b className="mx-nm">
                    {row.object}
                    <small className="mx-fsub">{where(t, row)}</small>
                  </b>
                  <Pill icon="warn" kind={first.severity === "error" ? "conf" : "warn"}>
                    {ruleLabel(t, first.rule)}
                  </Pill>
                </div>
                <p lang="en">
                  {first.function !== "" && `${first.function}: `}
                  {first.message}
                  {row.findings.length > 1 &&
                    ` ${t("(and {{count}} more)", { count: row.findings.length - 1 })}`}
                </p>
                <div className="mx-acts">
                  <Button onClick={() => setMode({ kind: "source", row })}>
                    {t("Show the source")}
                  </Button>
                  {row.provider !== undefined && (
                    <Button onClick={() => showMod(row.provider!.modId)}>
                      {t("Show the mod")}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
          {view.conflicts.map((c) => (
            <div key={c.name} className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">{tileOf(c.name)}</span>
                <b className="mx-nm">
                  {c.name.replace(/\.pex$/i, "")}
                  <small className="mx-fsub">
                    {t("{{winner}} wins over {{loser}}", {
                      winner: c.winner.label,
                      loser: c.losers.map((l) => l.label).join(", "),
                    })}
                  </small>
                </b>
                <Pill icon="list" kind="upd">
                  {t("Two versions")}
                </Pill>
              </div>
              <p>
                {t(
                  "The game loads the version from {{winner}}. Compare them to see what the other mod loses.",
                  { winner: c.winner.label },
                )}
              </p>
              <div className="mx-acts">
                <Button onClick={() => setMode({ kind: "diff", conflict: c })}>
                  {t("Compare")}
                </Button>
                <Button onClick={() => showMod(c.winner.modId)}>{t("Change the mod order")}</Button>
              </div>
            </div>
          ))}
          {watch === 0 && view.error === undefined && (
            <div className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">
                  <I name="check" />
                </span>
                <b className="mx-nm">{t("No script to watch.")}</b>
              </div>
            </div>
          )}
        </div>
        <div className="mx-foot">
          <span className="mx-pexby">
            {t("pex {{version}} · cecell · GPL-3.0", { version: PEX_VERSION })}
          </span>
          <Button onClick={close}>{t("Close")}</Button>
        </div>
      </>
    );
  }

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={close} />
      <div
        aria-label={t("Papyrus scripts")}
        className={wide ? "mx-sheet mx-flo mx-wide" : "mx-sheet mx-flo"}
        role="dialog"
      >
        <SheetChrome onClose={close} />
        {body}
      </div>
    </div>
  );
};

/** montée seulement ouverte : son analyse (dossier Data, DLL) ne tourne pas sinon */
export const PapyrusSheet: FC = () => {
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    const show = () => setOpened((n) => n + 1);
    window.addEventListener(OPEN_PAPYRUS_EVENT, show);
    return () => window.removeEventListener(OPEN_PAPYRUS_EVENT, show);
  }, []);
  return opened > 0 ? <PapyrusSheetBody key={opened} onClose={() => setOpened(0)} /> : null;
};
