import type { ICollection, CollectionSortField, SortDirection } from "@nexusmods/nexus-api";
import { VortexGameId } from "@vortex/shared";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { CollectionsDownloadClickedEvent } from "@/extensions/analytics/mixpanel/MixpanelEvents";
import { CollectionTile } from "@/extensions/browse_nexus/components/browse_collections/collection_tile/CollectionTile";
import { CollectionTileSkeleton } from "@/extensions/browse_nexus/components/browse_collections/collection_tile/CollectionTile.skeleton";
import { isTierZeroManagedGame } from "@/extensions/gamemode_management/tiered/tierZero";
import { getGame } from "@/extensions/gamemode_management/util/getGame";
import { buildNXMCollectionUrl } from "@/extensions/nexus_integration/NXMUrl";
import { nexusGameId } from "@/extensions/nexus_integration/util/convertGameId";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { Button } from "@/ui/components/button/Button";
import { TextField } from "@/ui/components/form/text_field/TextField";
import { Listing } from "@/ui/components/listing/Listing";
import { Pagination } from "@/ui/components/pagination/Pagination";
import { Picker } from "@/ui/components/picker/Picker";
import { TabBar } from "@/ui/components/tabs/TabBar";
import { TabButton } from "@/ui/components/tabs/TabButton";
import { TabPanel } from "@/ui/components/tabs/TabPanel";
import { TabProvider } from "@/ui/components/tabs/Tabs.context";
import { Typography } from "@/ui/components/typography/Typography";
import { UserCanceled } from "@/util/api";
import { getCurrentLanguage } from "@/util/i18n";
import { activeGameId } from "@/util/selectors";
import MainPage from "@/views/MainPage";

import { activeFilterCount, EMPTY_FILTERS, type IBrowseFilters } from "../util/browseFilters";
import { searchCollections } from "../util/nexusCollections";
import type { IFacets } from "../util/nexusMods";
import { BrowseModsPanel } from "./BrowseModsPanel";
import { FilterSidebar } from "./FilterSidebar";

interface IBrowseNexusPageProps {
  api: IExtensionApi;
}

interface ISortOption {
  field: CollectionSortField;
  direction: SortDirection;
  label: string;
}

const SORT_OPTIONS: ISortOption[] = [
  { field: "createdAt", direction: "DESC", label: "Recently Listed" },
  { field: "endorsements", direction: "DESC", label: "Most Endorsed" },
  { field: "recentRating", direction: "DESC", label: "Highest Rated" },
  { field: "downloads", direction: "DESC", label: "Most Downloaded" },
];

async function adultContentDialog(
  api: IExtensionApi,
  collection: ICollection,
  adultContent: boolean,
): Promise<boolean> {
  try {
    const result = await api.showDialog(
      "question",
      "Adult content warning",
      {
        bbcode: api.translate(
          `The collection "[b]{{collectionName}}[/b]" has been classified as adult content because it contains: nudity, sexualisation, extreme violence and gore, or excessive profanity.<br/><br/>` +
            `Your site preferences are set to hide adult content, you can update your preferences on the Nexus Mods website.`,
          { replace: { collectionName: collection.name } },
        ),
      },
      [{ label: api.translate("Cancel") }, { label: api.translate("Open site preferences") }],
    );
    return result.action === "Cancel" ? false : true;
  } catch {
    return adultContent;
  }
}

function BrowseNexusPage(props: IBrowseNexusPageProps) {
  const { api } = props;
  const t = (input: string, options?: Record<string, unknown>) =>
    api.translate(input, {
      isNamespaceKey: true,
      ns: ["collection", "common"],
      ...options,
    });

  // mORTEX : l'onglet Mods écrit ses textes en clair, traduits dans « common » (4 langues)
  const tCommon = useCallback(
    (input: string, options?: Record<string, unknown>) =>
      api.translate(input, { ns: "common", ...options }),
    [api],
  );

  const scrollRef = useRef<HTMLDivElement>(null);

  const gameId = useSelector((state: IState) => activeGameId(state));
  const gameDomainName = nexusGameId(getGame(gameId), gameId);

  const isLoggedIn = useSelector((state: IState) => {
    const nexus = state.confidential?.account?.["nexus"];
    return !!(nexus?.APIKey || nexus?.OAuthCredentials);
  });
  // Adult content is shown only to a user whose Nexus Mods preferences say so. Logged out, or with
  // the preferences not loaded yet, it stays hidden.
  const showAdult = useSelector(
    (state: IState) => state.persistent["nexus"]?.userInfo?.adult === true,
  );
  const [collections, setCollections] = useState<ICollection[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [allCollectionsTotal, setAllCollectionsTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [sortBy, setSortBy] = useState<ISortOption>(SORT_OPTIONS[1]); // Default to "Most Endorsed"
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeSearch, setActiveSearch] = useState<string>(""); // The search term actually being used
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedTab, setSelectedTab] = useState<string>("collections");
  // mORTEX : filtres de la colonne de gauche, comme sur nexusmods.com
  const [filters, setFilters] = useState<IBrowseFilters>(EMPTY_FILTERS);
  const [facets, setFacets] = useState<IFacets>({});
  const [showFilters, setShowFilters] = useState(true);
  const filterCount = activeFilterCount(filters);

  // games managed without an extension get no collection support on this page
  const collectionsTabHidden = useSelector((state: IState) =>
    gameId === undefined ? false : isTierZeroManagedGame(state, VortexGameId(gameId)),
  );
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [searchValidationError, setSearchValidationError] = useState<string>("");
  const itemsPerPage = 20;

  const handleSearch = () => {
    // Clear any previous validation errors
    setSearchValidationError("");

    // If search query is too short (1 character), show validation error
    if (searchQuery.length === 1) {
      setSearchValidationError(t("collection:browse.searchTooShort"));
      return;
    }

    // If search query is empty, clear the search
    // If search query is 2+ characters, perform the search
    setActiveSearch(searchQuery);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleAddCollection = (collection: ICollection) => {
    const revisionNumber = collection.latestPublishedRevision?.revisionNumber || "latest";
    // Use the game domain name from the collection data (already converted)
    const nxmUrl = buildNXMCollectionUrl(
      collection.game.domainName,
      collection.slug,
      revisionNumber,
    );

    // Track the download click event
    api.events.emit(
      "analytics-track-mixpanel-event",
      new CollectionsDownloadClickedEvent(collection.slug, collection.game.id),
    );

    if (!showAdult && collection.latestPublishedRevision?.adultContent) {
      void adultContentDialog(api, collection, false).then((proceed) => {
        if (proceed) {
          window.api.shell.openUrl("https://next.nexusmods.com/settings/content-blocking");
        }
      });
    } else {
      // Use the Vortex API to handle the NXM link.
      // Populate modInfo.nexus.ids so the persisted download is recognised as
      // a collection by `nexusIdsFromDownloadId` — without these fields the
      // download-completed analytics in DownloadObserver can't tell it apart
      // from a non-Nexus download and silently skips the event.
      api.events.emit(
        "start-download",
        [nxmUrl],
        {
          game: gameId,
          source: "nexus",
          name: collection.name,
          nexus: {
            ids: {
              gameId: collection.game.domainName,
              collectionId: collection.id,
              revisionId: collection.latestPublishedRevision?.id,
              collectionSlug: collection.slug,
              revisionNumber: collection.latestPublishedRevision?.revisionNumber,
            },
          },
        },
        undefined,
        (err: Error) => {
          if (err && !(err instanceof UserCanceled)) {
            api.showErrorNotification("Failed to add collection", err);
          }
        },
        undefined,
        { allowInstall: "force" },
      );
    }
  };

  useEffect(() => {
    if (!gameId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let current = true;
    // mORTEX : recherche avec les filtres et leurs compteurs (util/nexusCollections)
    searchCollections({
      gameDomain: gameDomainName,
      count: itemsPerPage,
      offset: (currentPage - 1) * itemsPerPage,
      sort: {
        field: sortBy.field,
        direction: sortBy.direction,
      },
      search: activeSearch || undefined,
      showAdult,
      filters,
    })
      .then((result) => {
        if (!current) return;
        setCollections(result.nodes || []);
        setTotalCount(result.totalCount || 0);
        setFacets(result.facets);
        // Store unfiltered total when no search is active
        if (!activeSearch && filterCount === 0) {
          setAllCollectionsTotal(result.totalCount || 0);
        }
        setLoading(false);
      })
      .catch((err: Error) => {
        if (!current) return;
        // Provide user-friendly error message for wildcard search requirement
        if (err.message && err.message.includes("Wildcard value must have 2 or more characters")) {
          const friendlyError = new Error(t("collection:browse.searchTooShort"));
          setError(friendlyError);
          // Also clear the invalid search so user can try again
          setActiveSearch("");
        } else {
          setError(err);
        }
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [gameId, sortBy, activeSearch, currentPage, refreshTrigger, filters, showAdult]);

  if (!gameId) {
    return (
      <MainPage id="browse-collections-page">
        <MainPage.Body>
          <div className="p-5 text-center">
            <p>{t("collection:browse.selectGame")}</p>
          </div>
        </MainPage.Body>
      </MainPage>
    );
  }

  return (
    <MainPage id="browse-collections-page">
      <MainPage.Body className="h-full overflow-y-auto pt-6" ref={scrollRef}>
        <TabProvider
          tab={collectionsTabHidden && selectedTab === "collections" ? "mods" : selectedTab}
          tabListId="browse-nexus-tabs"
          onSetSelectedTab={setSelectedTab}
        >
          <TabBar className="overflow-clip pl-6">
            {!collectionsTabHidden && (
              <TabButton
                count={allCollectionsTotal}
                name={t("collection:browse.tabs.collections")}
                panelId="collections"
              />
            )}

            <TabButton name={t("collection:browse.tabs.mods")} panelId="mods" />
          </TabBar>

          {!collectionsTabHidden && (
            <TabPanel id="collections">
              <div className="space-y-3 p-6">
                <form
                  className="flex items-start gap-x-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSearch();
                  }}
                >
                  <TextField
                    errorMessage={searchValidationError || undefined}
                    fieldClassName="min-w-80 max-w-96"
                    hideLabel={true}
                    label={t("collection:browse.searchPlaceholder")}
                    placeholder={t("collection:browse.searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);

                      // Clear validation error when user types
                      if (searchValidationError) {
                        setSearchValidationError("");
                      }
                    }}
                  />

                  <Button
                    appearance="moderate"
                    brand="neutral"
                    leftIcon="search"
                    title={t("common:actions.search")}
                    type="submit"
                  />
                </form>

                <div className="flex justify-between">
                  <div className="flex items-center gap-x-2">
                    <Button
                      appearance="moderate"
                      brand="neutral"
                      leftIcon="filter_list"
                      onClick={() => setShowFilters(!showFilters)}
                    >
                      {showFilters
                        ? tCommon("Hide filters")
                        : filterCount > 0
                          ? tCommon("Show filters ({{count}})", { replace: { count: filterCount } })
                          : tCommon("Show filters")}
                    </Button>

                    <Button
                      appearance="moderate"
                      brand="neutral"
                      leftIcon="refresh"
                      title={t("collection:browse.refresh")}
                      onClick={handleRefresh}
                    />

                    <Typography
                      appearance="moderate"
                      brand="neutral-translucent"
                      typographyType="body-sm"
                    >
                      {t("collection:browse.resultsCount", {
                        total: totalCount.toLocaleString(getCurrentLanguage()),
                      })}
                    </Typography>
                  </div>

                  <Picker
                    options={SORT_OPTIONS.map((option) => ({
                      label: tCommon(option.label),
                      value: option,
                    }))}
                    value={sortBy}
                    onChange={(value) => {
                      setSortBy(value);
                      setCurrentPage(1);
                    }}
                  />
                </div>

                <div className="flex items-start gap-x-6">
                  {showFilters && (
                    <FilterSidebar
                      facets={facets}
                      filters={filters}
                      kind="collections"
                      t={tCommon}
                      onChange={(value) => {
                        setFilters(value);
                        setCurrentPage(1);
                      }}
                    />
                  )}

                  <div className="min-w-0 flex-1 space-y-3">
                    <Listing
                      className="grid grid-cols-[repeat(auto-fit,minmax(26rem,1fr))] gap-4"
                      entityCount={collections?.length}
                      status={error ? "failed" : loading ? "loading" : "done"}
                      noResultsChildren={
                        <Button
                          appearance="moderate"
                          brand="neutral"
                          leftIcon="open_in_new"
                          onClick={() =>
                            window.api.shell.openUrl(
                              `https://www.nexusmods.com/games/${gameDomainName}/mods`,
                            )
                          }
                        >
                          {t("collection:browse.modsComingSoon.openWebsite")}
                        </Button>
                      }
                      noResultsMessage={t("collection:browse.noCollections.message")}
                      noResultsTitle={t("collection:browse.noCollections.title")}
                      skeletonCount={12}
                      SkeletonTile={CollectionTileSkeleton}
                    >
                      {collections?.map((collection) => (
                        <CollectionTile
                          api={api}
                          collection={collection}
                          isLoggedIn={isLoggedIn}
                          key={collection.id}
                          onAddCollection={() => handleAddCollection(collection)}
                          onViewPage={() =>
                            window.api.shell.openUrl(
                              `https://www.nexusmods.com/games/${collection.game.domainName}/collections/${collection.slug}`,
                            )
                          }
                        />
                      ))}
                    </Listing>

                    <Pagination
                      currentPage={currentPage}
                      recordsPerPage={itemsPerPage}
                      scrollRef={scrollRef}
                      totalRecords={totalCount}
                      onPaginationUpdate={(newPage) => setCurrentPage(newPage)}
                    />
                  </div>
                </div>
              </div>
            </TabPanel>
          )}

          <TabPanel id="mods">
            <BrowseModsPanel
              api={api}
              gameDomain={gameDomainName}
              gameId={gameId}
              isLoggedIn={isLoggedIn}
              scrollRef={scrollRef}
              t={tCommon}
            />
          </TabPanel>
        </TabProvider>
      </MainPage.Body>
    </MainPage>
  );
}

export default BrowseNexusPage;
