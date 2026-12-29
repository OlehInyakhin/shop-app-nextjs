"use client";

import {
  getFilterRemovalUrl,
  getSortByValue,
  isFilterInputActive,
  serializeCollectionParams,
  type CollectionState,
  type ProductFilter,
} from "@shopify/hydrogen";
import {
  CollectionProvider,
  useCollection,
  useCollectionActions,
  useCollectionForm,
} from "@shopify/hydrogen/react";
import type { CurrencyCode } from "@shopify/hydrogen/storefront-api-types";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type MouseEvent, type ReactNode } from "react";

import {
  CollectionViewTracker,
  SearchViewTracker,
} from "@/components/analytics/view-trackers";
import {
  FilterGroup,
  requestFormSubmit,
  type Filter,
} from "@/components/collection/collection-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toHydrogenFilterInput } from "@/lib/filter-shapes";
import { formatPrice } from "@/lib/money";
import { searchTerm } from "@/lib/search-params";
import { cn } from "@/lib/utils";

const FILTERS_ID = "collection-filters";

const COLLECTION_SORT_OPTIONS = [
  { label: "Featured", value: getSortByValue("COLLECTION_DEFAULT", false) },
  { label: "Best selling", value: getSortByValue("BEST_SELLING", false) },
  { label: "Price, low to high", value: getSortByValue("PRICE", false) },
  { label: "Price, high to low", value: getSortByValue("PRICE", true) },
  { label: "Alphabetically, A–Z", value: getSortByValue("TITLE", false) },
  { label: "Alphabetically, Z–A", value: getSortByValue("TITLE", true) },
  { label: "Newest", value: getSortByValue("CREATED", true) },
];

const SEARCH_SORT_OPTIONS = [
  { label: "Relevance", value: getSortByValue("RELEVANCE", false) },
  { label: "Price, low to high", value: getSortByValue("PRICE", false) },
  { label: "Price, high to low", value: getSortByValue("PRICE", true) },
];

type BrowseSource =
  | {
      mode: "collection";
      id: string;
      handle: string;
      /** Products on the current page, from the same data as the grid. */
      productsCount: number;
    }
  | {
      mode: "search";
      /** All matches; undefined when there was no term to search for. */
      totalCount: number | undefined;
    };

type CollectionBrowserProps = BrowseSource & {
  /** The search string the server data was loaded with. */
  dataSearch: string;
  availableFilters: Filter[];
  currencyCode: CurrencyCode;
  /** Collection or search URL: the GET form's action, so filters work without JS. */
  action: string;
  /** Server-rendered grid and pagination. */
  children: ReactNode;
};

export function CollectionBrowser(props: CollectionBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <CollectionProvider
      data={
        props.mode === "collection"
          ? {
              id: props.id,
              handle: props.handle,
              productsCount: props.productsCount,
              dataSearch: props.dataSearch,
            }
          : { totalCount: props.totalCount, dataSearch: props.dataSearch }
      }
      urlSearch={searchParams.toString()}
      onChange={(search, strategy) => {
        const href = `${pathname}${search}`;
        if (strategy === "replace") router.replace(href, { scroll: false });
        else router.push(href, { scroll: false });
        // The RSC payload can lag behind the URL under partial prerendering.
        router.refresh();
      }}
    >
      <BrowseForm {...props} />
      <BrowseTracker {...props} />
    </CollectionProvider>
  );
}

function BrowseTracker(props: CollectionBrowserProps) {
  if (props.mode === "collection")
    return <CollectionViewTracker id={props.id} handle={props.handle} />;
  // The term of the loaded results, not of the URL, which can be ahead.
  const term = searchTerm(props.dataSearch);
  return term && props.totalCount !== undefined ? (
    <SearchViewTracker term={term} totalCount={props.totalCount} />
  ) : null;
}

// With JS, filter changes keep the default sort out of the URL: a disabled
// control is not submitted. Without JS the form still sends it (harmless).
// An explicit sort choice still submits, even "Featured": without sort_by the
// controller keeps the previous sort.
function toggleDefaultSort(
  form: HTMLFormElement,
  defaultSort: string,
  submitting: boolean,
) {
  const select = form.elements.namedItem("sort_by");
  if (!(select instanceof HTMLSelectElement)) return;
  if (submitting) {
    select.disabled =
      select.dataset.changed !== "true" && select.value === defaultSort;
  } else {
    select.disabled = false;
    delete select.dataset.changed;
  }
}

function currentSortValue(state: CollectionState, defaultSort: string) {
  return state.sortKey
    ? getSortByValue(state.sortKey, state.reverse)
    : defaultSort;
}

function BrowseForm(props: CollectionBrowserProps) {
  const { availableFilters, currencyCode, action, children } = props;
  const state = useCollection();
  const { formProps } = useCollectionForm();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const pending = state.status === "loading";
  const hasFilters = availableFilters.length > 0;
  const isSearch = props.mode === "search";
  const sortOptions = isSearch ? SEARCH_SORT_OPTIONS : COLLECTION_SORT_OPTIONS;
  const defaultSort = sortOptions[0].value;
  const count = isSearch ? props.totalCount : props.productsCount;

  // The product grid stays outside the form: its cards contain add-to-cart
  // forms, and forms cannot be nested.
  return (
    <div
      className={cn(
        "grid gap-y-6",
        isSearch ? "mt-6" : "mt-10",
        hasFilters &&
          "lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12",
      )}
    >
      {isSearch ? <SearchBox action={action} /> : null}
      <form
        {...formProps({
          beforeSubmit: (event) =>
            toggleDefaultSort(event.currentTarget, defaultSort, true),
          afterSubmit: (event) =>
            toggleDefaultSort(event.currentTarget, defaultSort, false),
        })}
        method="get"
        action={action}
        className={count === undefined ? "hidden" : "contents"}
      >
        {state.query ? (
          <input type="hidden" name="q" value={state.query} />
        ) : null}
        {hasFilters ? (
          <aside
            id={FILTERS_ID}
            aria-label="Filters"
            className={cn(
              "space-y-6 lg:row-span-2 lg:block",
              filtersOpen ? "block" : "hidden",
            )}
          >
            {/* Without JS the mobile toggle cannot open the panel. */}
            <noscript>
              <style>{`#${FILTERS_ID}{display:block}`}</style>
            </noscript>
            {availableFilters.map((filter) => (
              <FilterGroup
                key={filter.id}
                filter={filter}
                activeFilters={state.filters}
                currencyCode={currencyCode}
              />
            ))}
            <noscript>
              <button
                type="submit"
                className="bg-primary text-primary-foreground h-11 w-full rounded-full text-sm font-semibold"
              >
                Apply filters
              </button>
            </noscript>
          </aside>
        ) : null}

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm" aria-live="polite">
              {pending
                ? "Updating…"
                : `${count} ${count === 1 ? "product" : "products"}`}
            </p>
            <div className="flex items-center gap-2">
              {hasFilters ? (
                <button
                  type="button"
                  aria-expanded={filtersOpen}
                  aria-controls={FILTERS_ID}
                  onClick={() => setFiltersOpen((open) => !open)}
                  className="border-input bg-card hover:bg-muted flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold lg:hidden"
                >
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                  Filters
                  {state.filters.length > 0
                    ? ` (${state.filters.length})`
                    : null}
                </button>
              ) : null}
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground hidden sm:inline">
                  Sort by
                </span>
                <span className="relative">
                  <select
                    name="sort_by"
                    value={currentSortValue(state, defaultSort)}
                    onChange={(event) => {
                      event.currentTarget.dataset.changed = "true";
                      requestFormSubmit(event);
                    }}
                    aria-label="Sort by"
                    className="border-input bg-card focus-visible:ring-ring h-10 appearance-none rounded-full border pr-10 pl-4 text-sm font-semibold outline-none focus-visible:ring-2"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
                  />
                </span>
              </label>
              <noscript>
                <button
                  type="submit"
                  className="border-input h-10 rounded-full border px-4 text-sm font-semibold"
                >
                  Apply
                </button>
              </noscript>
            </div>
          </div>

          <ActiveFilters
            state={state}
            action={action}
            defaultSort={defaultSort}
            availableFilters={availableFilters}
            currencyCode={currencyCode}
          />
        </div>
      </form>

      <div
        aria-busy={pending}
        className={cn(
          "min-w-0 transition-opacity duration-200",
          pending && "opacity-50",
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** The search page's own box: the collection store owns the term (`q`). */
function SearchBox({ action }: { action: string }) {
  const query = useCollection((state) => state.query) ?? "";
  const { formProps } = useCollectionForm();

  return (
    <form
      {...formProps()}
      method="get"
      action={action}
      role="search"
      className="mb-4 flex max-w-xl gap-2 lg:col-span-2"
    >
      <Input
        // Uncontrolled for the no-JS submit; remounts when the term changes
        // by submit or navigation, never while typing.
        key={query}
        type="search"
        name="q"
        defaultValue={query}
        aria-label="Search products"
        placeholder="Coffee, mug, espresso…"
        autoComplete="off"
        className="bg-card h-11 rounded-full px-5"
      />
      <Button type="submit" size="pill">
        Search
      </Button>
    </form>
  );
}

// The link still works without JavaScript and for modified clicks.
function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function ActiveFilters({
  state,
  action,
  defaultSort,
  availableFilters,
  currencyCode,
}: {
  state: CollectionState;
  action: string;
  defaultSort: string;
  availableFilters: Filter[];
  currencyCode: CurrencyCode;
}) {
  const { toggleFilter, reset } = useCollectionActions();
  if (state.filters.length === 0) return null;

  const currentParams = serializeCollectionParams(state);
  const resetParams = new URLSearchParams();
  if (state.query) {
    currentParams.set("q", state.query);
    resetParams.set("q", state.query);
  }
  if (state.sortKey)
    resetParams.set("sort_by", currentSortValue(state, defaultSort));
  const resetSearch = resetParams.toString();

  return (
    <ul
      className="flex flex-wrap items-center gap-2"
      aria-label="Active filters"
    >
      {state.filters.map((filter) => {
        const removal = getFilterRemovalUrl(currentParams, filter);
        const label = chipLabel(filter, availableFilters, currencyCode);
        return (
          <li key={JSON.stringify(filter)}>
            <Link
              href={removal === "?" ? action : `${action}${removal}`}
              scroll={false}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                toggleFilter(filter, { history: "push" });
              }}
              className="bg-cream hover:bg-muted focus-visible:ring-ring flex h-8 items-center gap-1.5 rounded-full pr-2.5 pl-3.5 text-sm font-semibold outline-none focus-visible:ring-2"
            >
              {label}
              <X aria-hidden="true" className="size-3.5" />
              <span className="sr-only">(remove filter)</span>
            </Link>
          </li>
        );
      })}
      <li>
        <Link
          href={resetSearch ? `${action}?${resetSearch}` : action}
          scroll={false}
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            reset({ history: "push" });
          }}
          className="text-muted-foreground hover:text-foreground px-2 text-sm font-semibold underline underline-offset-4"
        >
          Clear all
        </Link>
      </li>
    </ul>
  );
}

function chipLabel(
  filter: ProductFilter,
  availableFilters: Filter[],
  currencyCode: CurrencyCode,
) {
  if (filter.price) {
    const money = (amount: number) =>
      formatPrice({ amount: String(amount), currencyCode });
    const { min, max } = filter.price;
    if (min != null && max != null) return `${money(min)} – ${money(max)}`;
    if (min != null) return `From ${money(min)}`;
    if (max != null) return `Up to ${money(max)}`;
  }
  for (const group of availableFilters) {
    if (group.type === "PRICE_RANGE") continue;
    const match = group.values.find((value) =>
      isFilterInputActive([filter], toHydrogenFilterInput(value.input)),
    );
    if (match) return match.label;
  }
  if (filter.available != null)
    return filter.available ? "In stock" : "Out of stock";
  return "Filter";
}
