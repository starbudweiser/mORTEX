import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setDialogVisible } from "@/actions";
import Dropzone from "@/controls/Dropzone";
import type { ITableRowAction } from "@/controls/Table";
import Table from "@/controls/Table";
import { Alert } from "@/ui/components/alert/Alert";
import { Button } from "@/ui/components/button/Button";
import { Toolbar } from "@/ui/components/toolbar/Toolbar";
import type { IToolbarAction } from "@/ui/components/toolbar/ToolbarGroup";
import { ToolbarGroup } from "@/ui/components/toolbar/ToolbarGroup";
import { relaunch } from "@/util/commandLine";
import { Page } from "@/views/components/Page/Page";
import { PageContent } from "@/views/components/Page/PageContent";
import { PageHeader } from "@/views/components/Page/PageHeader";
import { PageScroll } from "@/views/components/Page/PageScroll";

import { useDisplayOptionsAction } from "./hooks/useDisplayOptionsAction.hook";
import getTableAttributes from "./tableAttributes";
import { type IExtensionManagerProps, useExtensionManager } from "./useExtensionManager";

export type { IExtensionManagerProps };

export const ExtensionManager = ({
  active,
  localState,
  pageId,
  updateExtensions,
  onRefresh,
}: IExtensionManagerProps) => {
  const { t } = useTranslation(["common"]);
  const dispatch = useDispatch();

  const {
    extensionsWithState,
    extensionsRef,
    showBundled,
    setShowBundled,
    setEnabled,
    toggleEnabled,
    endorse,
    remove,
    dropExtension,
    restartNeeded,
  } = useExtensionManager({ localState, updateExtensions });

  const staticColumns = useMemo(
    () =>
      getTableAttributes({
        onSetExtensionEnabled: setEnabled,
        onToggleExtensionEnabled: toggleEnabled,
        onEndorseMod: endorse,
      }),
    [endorse, setEnabled, toggleEnabled],
  );

  const actions = useMemo<ITableRowAction[]>(
    () => [
      {
        icon: "delete",
        title: "Remove",
        action: remove,
        condition: (instanceId: string) => !extensionsRef.current[instanceId]?.bundled,
        singleRowAction: true,
      },
    ],
    [extensionsRef, remove],
  );

  const displayOptions = useDisplayOptionsAction({
    showBundled,
    t,
    onReset: () => setShowBundled(false),
    onToggleBundled: () => setShowBundled(!showBundled),
  });

  const toolbarActions: IToolbarAction[] = [
    {
      label: t("Update extensions"),
      icon: "refresh",
      onClick: onRefresh,
    },
    {
      label: t("Browse extensions"),
      icon: "add",
      onClick: () => dispatch(setDialogVisible("browse-extensions")),
    },
    displayOptions,
  ];

  return (
    <Page active={active} pageId={pageId} scrollable={false}>
      <PageHeader
        isFullWidth
        pictogramName="puzzle-piece"
        subtitle={t("Manage extensions that add features and game support to Vortex.")}
        title={t("Extensions")}
      >
        <Toolbar className="flex-1 justify-end">
          <ToolbarGroup actions={toolbarActions} />
        </Toolbar>
      </PageHeader>

      {restartNeeded && (
        <PageContent isFullWidth>
          <Alert
            action={
              <Button brand="neutral" size="sm" onClick={() => relaunch()}>
                {t("Restart mORTEX")}
              </Button>
            }
            className="shrink-0"
            severity="warning"
          >
            {t("You need to restart mORTEX to apply changes.")}
          </Alert>
        </PageContent>
      )}

      <PageScroll isFullWidth className="flex min-h-full flex-col gap-y-4">
        <Table
          edgeToEdge
          stickyHeader
          actions={actions}
          data={extensionsWithState}
          multiSelect={false}
          staticElements={staticColumns}
          tableId="extensions"
        />
      </PageScroll>

      <PageContent isFullWidth className="p-6">
        <Dropzone
          accept={["files"]}
          dialogHint={t("Select extension file")}
          drop={dropExtension}
          icon="folder-download"
          style={{ margin: 0, width: "100%" }}
        />
      </PageContent>
    </Page>
  );
};
