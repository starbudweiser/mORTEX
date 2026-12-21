/**
 * mORTEX (macOS) : l'Atelier DXMT. Bilan de la bouteille du jeu (moteur, pont ENB, SSE Display
 * Tweaks, doublons de Bottled Shaders, compilation des shaders), à lancer à tout moment par
 * « Vérifier l'installation », et cartes des pièges rencontrés avec leurs solutions.
 */
import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { Button } from "@/ui/components/button/Button";
import { Icon, type SymbolName } from "@/ui/components/icon/Icon";
import { Typography } from "@/ui/components/typography/Typography";
import { log } from "@/util/log";
import { bottleForPath } from "@/util/macos/bottles";
import { type DxmtCheckId, type IDxmtCheck, runDxmtChecks } from "@/util/macos/dxmtChecks";
import { activeGameId } from "@/util/selectors";
import MainPage from "@/views/MainPage";

import {
  BOTTLED_SETTINGS_CHOICES,
  BOTTLED_SETTINGS_TEXTS,
  type BottledSettingsChoice,
} from "../collections/util/bottledSettings";
import { fixFor, type IDxmtFix, moreFixesFor } from "./fixes";
import { PITFALLS } from "./pitfalls";
import { RECIPES, RENDER_PATH, type IRenderStage } from "./renderPath";

interface IProps {
  api: IExtensionApi;
  /** vrai quand la page est affichée : elle reste montée une fois quittée */
  active?: boolean;
}

const CHECK_LABELS: Record<DxmtCheckId, string> = {
  engine: "Graphics backend",
  bridge: "mDLSS bridge",
  displayTweaks: "SSE Display Tweaks",
  bottledDuplicates: "Bottled Shaders duplicates",
  csBuild: "Community Shaders build",
  shaders: "Shader compilation",
};

const STATUS_LOOK = {
  ok: { icon: "check_circle", brand: "success" },
  warning: { icon: "warning", brand: "warning" },
  error: { icon: "error", brand: "danger" },
  na: { icon: "do_not_disturb_on", brand: "neutral" },
} as const;

function statusText(check: IDxmtCheck, t: IProps["api"]["translate"]): string {
  switch (check.id) {
    case "engine":
      return check.found ? check.found.toUpperCase() : t("Unknown");
    case "bridge":
      return check.status === "ok"
        ? t("Installed")
        : check.status === "warning"
          ? t("Not installed: DLSS shows a black screen")
          : t("Not needed without Bottled Shaders");
    case "displayTweaks":
      return check.status === "na"
        ? t("Not installed")
        : check.status === "ok"
          ? t("Optimized for DXMT")
          : (check.found ?? "");
    case "bottledDuplicates":
      return check.status === "na"
        ? t("Bottled Shaders not installed")
        : check.status === "ok"
          ? t("None")
          : (check.found ?? "");
    case "csBuild": {
      const version = check.shaders?.version ?? "";
      if (check.status === "na") return t("Community Shaders not installed");
      if (check.status === "ok") return t("Bottled Shaders {{version}}", { replace: { version } });
      return check.status === "error"
        ? t("Community Shaders {{version}} is too old for {{features}}", {
            replace: { version, features: check.found ?? "" },
          })
        : t("Stock Community Shaders {{version}}: use Bottled Shaders", { replace: { version } });
    }
    case "shaders": {
      const report = check.shaders;
      if (report === undefined) return t("Community Shaders not installed");
      if (!report.logged) return t("Not checked yet: launch the game once");
      if (check.status === "ok") {
        return t("Community Shaders {{version}}: shaders compile", {
          replace: { version: report.version ?? "" },
        });
      }
      // échecs non écrits dans le journal : ceux des modules trop récents pour cette version
      return report.failures === 0
        ? t("Shaders fail to compile: modules too recent for this version")
        : t("Shader compilation fails ({{count}}): {{reason}}", {
            replace: { count: report.failures, reason: report.reason ?? "?" },
          });
    }
  }
}

type Translate = (text: string, options?: Record<string, unknown>) => string;

function SectionTitle({ icon, children }: { icon: SymbolName; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-x-2 pt-2">
      <Icon className="text-neutral-subdued" name={icon} size="md" />
      <Typography className="font-semibold" typographyType="body-xl">
        {children}
      </Typography>
    </div>
  );
}

/** une étape du chemin du rendu, colorée d'après le contrôle qui la concerne */
function RenderStage({
  index,
  stage,
  status,
  t,
}: {
  index: number;
  stage: IRenderStage;
  status?: IDxmtCheck["status"];
  t: Translate;
}) {
  // absente de la bouteille : en pointillés ; un cadre (et non un anneau, effacé par l'animation).
  // Le vert plein, l'orange (avertissement) et le gris (pas de résultat) ne sont que pour le pont
  // mDLSS et DXMT : les extrémités de la chaîne (Skyrim SE, GPU) et Community Shaders gardent un
  // cadre neutre de même épaisseur, pour que rien ne bouge.
  const missing = status === "na";
  const marked = stage.id === "bridge" || stage.id === "dxmt";
  const frame =
    status === "error"
      ? "border border-danger-moderate"
      : missing
        ? "border border-dashed border-stroke-moderate"
        : marked && status === "ok"
          ? "border border-success-moderate"
          : marked && status === "warning"
            ? "border border-warning-moderate"
            : "border border-stroke-weak";
  const iconColor =
    status === "error"
      ? "text-danger-strong"
      : missing
        ? "text-neutral-subdued"
        : !marked
          ? "text-neutral-moderate"
          : status === "ok"
            ? "text-success-strong"
            : "text-warning-strong";
  return (
    <div
      className={`dxmt-stage flex min-w-0 flex-1 basis-36 flex-col items-center justify-center gap-y-1 rounded-md bg-surface-mid px-3 py-3 text-center [overflow-wrap:anywhere] ${frame} ${missing ? "dxmt-stage-missing opacity-70" : marked && status === "ok" ? "dxmt-stage-ok" : status === "error" ? "dxmt-stage-error" : ""}`}
      data-testid={`dxmt-stage-${stage.id}`}
      style={{ "--i": index } as React.CSSProperties}
    >
      <Icon className={iconColor} name={stage.icon as SymbolName} size="lg" />
      <Typography className="font-semibold" typographyType="body-md">
        {t(stage.name)}
      </Typography>
      <Typography appearance="moderate" typographyType="body-xs">
        {t(stage.role)}
      </Typography>
      {missing ? (
        <Typography appearance="subdued" typographyType="body-xs">
          {stage.optional === true ? t("Optional, for ENB presets") : t("Not installed")}
        </Typography>
      ) : (
        stage.optional === true &&
        status === "ok" && (
          <Typography brand="success" typographyType="body-xs">
            {t("Installed")}
          </Typography>
        )
      )}
    </div>
  );
}

export default function DxmtWorkshopPage({ api, active }: IProps) {
  const t = useCallback(
    (text: string, options?: Record<string, unknown>) =>
      api.translate(text, { ns: "common", ...options }),
    [api],
  );
  const gamePath = useSelector(
    (state: IState) => discoveryByGame(state, activeGameId(state))?.path,
  );
  const bottle = gamePath !== undefined ? bottleForPath(gamePath) : undefined;
  const [checks, setChecks] = useState<IDxmtCheck[]>([]);
  const [busy, setBusy] = useState<DxmtCheckId | undefined>(undefined);
  const [checking, setChecking] = useState(false);

  const refresh = useCallback(() => {
    if (bottle === undefined || gamePath === undefined) return;
    setChecking(true);
    runDxmtChecks(bottle.path, gamePath)
      .then(setChecks)
      .catch((err) => log("warn", "DXMT checks failed", { error: (err as Error).message }))
      .finally(() => setChecking(false));
  }, [bottle?.path, gamePath]);

  // la page reste montée quand on la quitte : relire les fichiers à chaque retour
  useEffect(() => {
    if (active !== false) refresh();
  }, [refresh, active]);

  const gameId = useSelector((state: IState) => activeGameId(state));
  const fixesOf = (check?: IDxmtCheck): IDxmtFix[] => {
    if (check === undefined || bottle === undefined || gamePath === undefined) return [];
    const context = { api, gameId, bottlePath: bottle.path, gamePath };
    const main = fixFor(check, context);
    return [...(main === undefined ? [] : [main]), ...moreFixesFor(check, context)];
  };

  // explicite avant d'agir, annulable après
  const runFix = async (check: IDxmtCheck, fix: IDxmtFix) => {
    let settings: BottledSettingsChoice | undefined;
    if (fix.confirm !== undefined) {
      const text = t(fix.confirm.text, { replace: fix.confirm.replace });
      const answer = await api.showDialog?.(
        "question",
        fix.label,
        fix.settingsChoice
          ? {
              // les réglages de la collection ne sont pas garantis avec Bottled : trois choix
              bbcode:
                text +
                "[br][/br][br][/br]" +
                t(
                  "The Community Shaders settings of the collection were made for the original Community Shaders. Nothing guarantees that they work with Bottled Shaders. Choose:",
                ),
              choices: BOTTLED_SETTINGS_CHOICES.map((id) => ({
                id,
                value: id === "mortex",
                text: t(BOTTLED_SETTINGS_TEXTS[id].title),
                subText: t(BOTTLED_SETTINGS_TEXTS[id].detail),
              })),
              options: { wrap: true },
            }
          : { text },
        [{ label: "Cancel" }, { label: fix.label, default: true }],
      );
      if (answer?.action !== fix.label) return;
      if (fix.settingsChoice) {
        settings = BOTTLED_SETTINGS_CHOICES.find((id) => answer.input?.[id] === true) ?? "mortex";
      }
    }
    setBusy(check.id);
    try {
      const done = await fix.run(settings);
      if (done !== undefined) {
        const { undo } = done;
        api.sendNotification?.({
          type: "success",
          message: done.text,
          replace: done.replace,
          // annulable : la notification reste jusqu'à ce qu'on la ferme
          displayMS: undo === undefined ? 6000 : undefined,
          actions:
            undo === undefined
              ? undefined
              : [
                  {
                    title: "Undo",
                    action: (dismiss) => {
                      undo()
                        .catch((err) => api.showErrorNotification?.("Failed to undo", err))
                        .finally(() => {
                          dismiss();
                          refresh();
                        });
                    },
                  },
                ],
        });
      }
    } catch (err) {
      api.showErrorNotification?.("Failed to fix the bottle", err);
    } finally {
      setBusy(undefined);
      refresh();
    }
  };

  /** bouton du correctif d'un contrôle, s'il y en a un : centré en bas de sa carte, sur deux
      lignes plutôt que de déborder */
  const fixButton = (check?: IDxmtCheck, className = "mt-2") => {
    const fixes = fixesOf(check);
    if (check === undefined || fixes.length === 0) return null;
    return (
      <div className={`${className} flex flex-col items-center gap-y-2`}>
        {fixes.map((fix) => (
          <Button
            className="max-w-full self-center text-center !whitespace-normal"
            isLoading={busy === check.id}
            key={fix.label}
            leftIcon={fix.icon}
            size="sm"
            onClick={() => void runFix(check, fix)}
          >
            {t(fix.label)}
          </Button>
        ))}
      </div>
    );
  };

  const checkOf = (id?: DxmtCheckId) => checks.find((check) => check.id === id);
  const statusOf = (id?: DxmtCheckId) => {
    // l'étape des shaders prend le pire de la compilation, de la version et des doublons de Bottled
    if (id === "shaders") {
      const related = (["shaders", "csBuild", "bottledDuplicates"] as const).map(
        (related) => checkOf(related)?.status,
      );
      for (const status of ["error", "warning", "ok", "na"] as const) {
        if (related.includes(status)) return status;
      }
      return undefined;
    }
    return checkOf(id)?.status;
  };

  return (
    <MainPage id="dxmt-workshop-page">
      <MainPage.Body className="h-full overflow-y-auto">
        <div className="flex flex-col gap-y-5 p-6">
          {/* à la ligne dans une fenêtre étroite ; le nom de la bouteille (chemin CrossOver) se
              tronque, le bouton garde sa taille */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Icon className="shrink-0 text-warning-strong" name="memory" size="lg" />
            <Typography className="min-w-0 font-semibold" typographyType="heading-sm">
              {t("DXMT workshop")}
            </Typography>
            <Typography
              brand="warning"
              className="rounded-sm bg-warning-weak px-2 whitespace-nowrap"
              typographyType="body-xs"
            >
              {t("Mac exclusive")}
            </Typography>
            <Typography
              appearance="moderate"
              className="ml-auto max-w-full min-w-0 truncate"
              title={bottle?.name}
              typographyType="body-sm"
            >
              {bottle !== undefined
                ? t("Bottle {{name}}", { replace: { name: bottle.name } })
                : t("No bottle")}
            </Typography>
            <Button
              appearance="moderate"
              brand="neutral"
              className="shrink-0"
              isLoading={checking}
              leftIcon="fact_check"
              title={t("Check the bottle again: moves nothing, changes nothing")}
              onClick={refresh}
            >
              {t("Check the installation")}
            </Button>
          </div>

          <Typography appearance="moderate" typographyType="body-md">
            {t(
              "Modern rendering for Skyrim SE on a Mac: Community Shaders and ENB presets run under CrossOver with DXMT. This page checks your bottle and explains the pitfalls we solved.",
            )}
          </Typography>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(13rem,100%),1fr))] gap-3">
            {checks.length === 0 && (
              <Typography appearance="subdued" typographyType="body-md">
                {bottle === undefined
                  ? t("No bottle found: select a game installed in a CrossOver or Whisky bottle.")
                  : t("Checking the bottle…")}
              </Typography>
            )}
            {checks.map((check) => {
              const look = STATUS_LOOK[check.status];
              return (
                <div
                  className="flex min-w-0 flex-col rounded-md bg-surface-mid px-3 py-2.5 [overflow-wrap:anywhere]"
                  data-testid={`dxmt-check-${check.id}`}
                  key={check.id}
                >
                  <Typography className="font-semibold !text-[#f59e0b]" typographyType="body-md">
                    {t(CHECK_LABELS[check.id])}
                  </Typography>
                  <Typography
                    brand={look.brand}
                    className="flex items-start gap-x-1 font-semibold"
                    typographyType="body-md"
                  >
                    <Icon className="shrink-0" name={look.icon} size="sm" />
                    <span className="min-w-0">{statusText(check, api.translate)}</span>
                  </Typography>
                  {fixButton(check)}
                </div>
              );
            })}
          </div>

          <SectionTitle icon="route">{t("How a frame reaches your Mac")}</SectionTitle>
          <div className="dxmt-path flex flex-wrap items-stretch gap-2">
            {RENDER_PATH.map((stage, idx) => (
              <React.Fragment key={stage.id}>
                {idx > 0 && (
                  <span
                    className="dxmt-arrow self-center"
                    style={{ "--i": idx } as React.CSSProperties}
                  >
                    <Icon className="text-neutral-subdued" name="arrow_forward" size="md" />
                  </span>
                )}
                <RenderStage index={idx} stage={stage} status={statusOf(stage.check)} t={t} />
              </React.Fragment>
            ))}
          </div>

          <SectionTitle icon="menu_book">{t("Recipes")}</SectionTitle>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(24rem,100%),1fr))] gap-4">
            {RECIPES.map((recipe) => (
              <div
                className="flex min-w-0 flex-col gap-y-3 rounded-md bg-surface-mid p-4 [overflow-wrap:anywhere]"
                data-testid={`dxmt-recipe-${recipe.id}`}
                key={recipe.id}
              >
                <div className="flex items-start gap-x-2">
                  <Icon
                    className="mt-0.5 shrink-0 text-warning-strong"
                    name={recipe.icon as SymbolName}
                    size="md"
                  />
                  <div className="min-w-0">
                    <Typography className="font-semibold" typographyType="body-lg">
                      {t(recipe.title)}
                    </Typography>
                    <Typography appearance="moderate" typographyType="body-xs">
                      {t(recipe.intro)}
                    </Typography>
                  </div>
                </div>
                <ol className="flex flex-col gap-y-2">
                  {recipe.steps.map((step, idx) => {
                    const status = statusOf(step.check);
                    const done = status === "ok";
                    const wrong = status === "error" || status === "warning";
                    return (
                      <li className="flex items-start gap-x-2" key={step.text}>
                        <span
                          className={`flex size-[calc(24px*var(--mx-k,1))] shrink-0 items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-success-moderate" : wrong ? "bg-danger-moderate" : "bg-surface-high"}`}
                        >
                          {done ? <Icon name="check" size="xs" /> : idx + 1}
                        </span>
                        <Typography typographyType="body-sm">{t(step.text)}</Typography>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>

          <SectionTitle icon="build">{t("Pitfalls we solved")}</SectionTitle>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(24rem,100%),1fr))] gap-4">
            {PITFALLS.map((pitfall) => {
              // le piège de son propre contrôle ; celui du compilateur seulement quand le journal
              // montre des refus (les modules trop récents ont leur propre piège)
              const own = checkOf(pitfall.check);
              const detected =
                (own?.status === "error" || own?.status === "warning") &&
                (own.id !== "shaders" || (own.shaders?.failures ?? 0) > 0);
              return (
                <div
                  className={`flex min-w-0 flex-col gap-y-2 rounded-md border bg-surface-mid p-4 [overflow-wrap:anywhere] ${detected ? "border-danger-moderate" : "border-transparent"}`}
                  data-testid={`dxmt-pitfall-${pitfall.id}`}
                  key={pitfall.id}
                >
                  <div className="flex items-start gap-x-2">
                    <Icon
                      className={`mt-0.5 shrink-0 ${detected ? "text-danger-strong" : "text-neutral-subdued"}`}
                      name={pitfall.icon as SymbolName}
                      size="md"
                    />
                    <Typography className="font-semibold !text-[#f59e0b]" typographyType="body-lg">
                      {t(pitfall.title)}
                    </Typography>
                  </div>
                  {(
                    [
                      // symptôme en rouge, cause en orange, solution en vert
                      ["Symptom", pitfall.symptom, "!text-danger-strong"],
                      ["Cause", pitfall.cause, "!text-[#f59e0b]"],
                      ["Solution", pitfall.fix, "!text-success-strong"],
                    ] as const
                  ).map(([label, text, color]) => (
                    <div key={label}>
                      <Typography className={`font-semibold ${color}`} typographyType="body-md">
                        {t(label)}
                      </Typography>
                      <Typography typographyType="body-sm">{t(text)}</Typography>
                    </div>
                  ))}
                  {detected && (
                    <div className="mt-auto flex flex-col items-center gap-y-1.5 pt-1">
                      <Typography brand="danger" typographyType="body-xs">
                        {t("Detected in your bottle")}
                      </Typography>
                      {fixButton(checkOf(pitfall.check), "")}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </MainPage.Body>
    </MainPage>
  );
}
