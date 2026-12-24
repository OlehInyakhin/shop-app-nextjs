"use client";

import {
  formatMoney,
  isFilterInputActive,
  parseCollectionParams,
  serializeCollectionParams,
  type ProductFilter,
} from "@shopify/hydrogen";
import type { CurrencyCode } from "@shopify/hydrogen/storefront-api-types";
import { useEffect, useRef, type ChangeEvent, type Ref } from "react";

import type { CollectionPageData } from "@/lib/catalog/collections";
import { toHydrogenFilterInput } from "@/lib/filter-shapes";
import { defaultLocale } from "@/lib/money";
import { cn } from "@/lib/utils";

export type Filter = CollectionPageData["availableFilters"][number];
type FilterValue = Filter["values"][number];

const PRICE_DEBOUNCE_MS = 350;

export function requestFormSubmit(
  event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
) {
  event.currentTarget.form?.requestSubmit();
}

/**
 * Storefront API `FilterValue.input` → the checkbox name and value, through
 * Hydrogen's serializer (no app-owned mapping table).
 */
function filterValueInputParamEntries(input: string) {
  let filter: ProductFilter;
  try {
    filter = JSON.parse(input) as ProductFilter;
  } catch {
    return [];
  }
  return Array.from(
    serializeCollectionParams({
      filters: [filter],
      sortKey: undefined,
      reverse: false,
    }),
    ([name, value]) => ({ name, value }),
  );
}

// Availability values share one param, and checking both means "no filter":
// treat them as a single choice.
function isMutuallyExclusive(filter: Filter) {
  return filter.type === "BOOLEAN" || filter.id === "filter.v.availability";
}

function uncheckSiblings(input: HTMLInputElement) {
  const form = input.form;
  if (!form) return;
  for (const element of Array.from(form.elements)) {
    if (
      element instanceof HTMLInputElement &&
      element !== input &&
      element.type === "checkbox" &&
      element.name === input.name
    ) {
      element.checked = false;
    }
  }
}

export function FilterGroup({
  filter,
  activeFilters,
  currencyCode,
}: {
  filter: Filter;
  activeFilters: ProductFilter[];
  currencyCode: CurrencyCode;
}) {
  const isSwatchList =
    filter.type === "LIST" &&
    (filter.presentation === "SWATCH" ||
      filter.values.some((value) => value.swatch?.color));

  // A list that narrows nothing is hidden unless one of its values is
  // applied: a single value (e.g. "Product type: Ceramics" inside Ceramics)
  // or only zero counts under the current filters.
  const hasActiveValue = filter.values.some((value) =>
    isFilterInputActive(activeFilters, toHydrogenFilterInput(value.input)),
  );
  const selectable = filter.values.filter((value) => value.count > 0);
  if (filter.type === "LIST" && !hasActiveValue && selectable.length < 2) {
    return null;
  }

  return (
    <fieldset className="border-border border-b pb-6">
      <legend className="mb-4 text-sm font-bold tracking-[0.08em] uppercase">
        {filter.label}
      </legend>
      {filter.type === "PRICE_RANGE" ? (
        <PriceRangeInput
          activeFilters={activeFilters}
          currencyCode={currencyCode}
        />
      ) : (
        <ul className={cn(isSwatchList ? "flex flex-wrap gap-2" : "space-y-3")}>
          {filter.values.map((value) => (
            <li key={value.id}>
              <CheckboxFilterValue
                filter={filter}
                value={value}
                activeFilters={activeFilters}
                swatch={isSwatchList}
              />
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

function CheckboxFilterValue({
  filter,
  value,
  activeFilters,
  swatch,
}: {
  filter: Filter;
  value: FilterValue;
  activeFilters: ProductFilter[];
  swatch: boolean;
}) {
  const filterInput = toHydrogenFilterInput(value.input);
  const entries = filterValueInputParamEntries(filterInput);
  if (entries.length !== 1) return null;
  const [{ name, value: paramValue }] = entries;

  const input = (
    <input
      type="checkbox"
      name={name}
      value={paramValue}
      checked={isFilterInputActive(activeFilters, filterInput)}
      onChange={(event) => {
        if (isMutuallyExclusive(filter) && event.currentTarget.checked) {
          uncheckSiblings(event.currentTarget);
        }
        requestFormSubmit(event);
      }}
      className={swatch ? "peer sr-only" : "accent-espresso size-4 shrink-0"}
    />
  );

  if (swatch) {
    // Colour chip: the native checkbox stays focusable and checkable.
    return (
      <label
        className={cn(
          "border-border bg-card has-[:checked]:border-espresso has-[:focus-visible]:ring-ring has-[:checked]:bg-cream flex cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 text-sm has-[:focus-visible]:ring-2",
          value.count === 0 && "opacity-50",
        )}
      >
        {input}
        <span
          aria-hidden="true"
          className="border-espresso/15 size-5 rounded-full border"
          style={{ backgroundColor: value.swatch?.color ?? undefined }}
        />
        {value.label}
        <span className="text-muted-foreground text-xs">({value.count})</span>
      </label>
    );
  }

  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 text-sm",
        value.count === 0 && "opacity-50",
      )}
    >
      {input}
      <span className="flex-1">{value.label}</span>
      <span className="text-muted-foreground text-xs">{value.count}</span>
    </label>
  );
}

function PriceRangeInput({
  activeFilters,
  currencyCode,
}: {
  activeFilters: ProductFilter[];
  currencyCode: CurrencyCode;
}) {
  // One timer for both inputs, so editing min then max submits once.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const minInput = useRef<HTMLInputElement>(null);
  const maxInput = useRef<HTMLInputElement>(null);
  const price = activeFilters.find((filter) => filter.price)?.price;
  const min = price?.min ?? "";
  const max = price?.max ?? "";
  const symbol = formatMoney(
    { amount: "0", currencyCode },
    { locale: defaultLocale },
  ).currencyNarrowSymbol;

  // External changes (chips, clear all, back/forward) update the inputs in place.
  useEffect(() => {
    for (const [input, value] of [
      [minInput.current, min],
      [maxInput.current, max],
    ] as const) {
      if (!input) continue;
      const matches =
        value === ""
          ? input.value === ""
          : input.value !== "" && Number(input.value) === value;
      if (!matches) {
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
        input.value = String(value);
      }
    }
  }, [min, max]);

  useEffect(() => {
    function cancelPendingSubmit() {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    }

    function restoreHistoryPrice() {
      // Cancel drafts before history data loads, even if the price is unchanged.
      cancelPendingSubmit();
      const { filters } = parseCollectionParams(
        new URLSearchParams(window.location.search),
      );
      const price = filters.find((filter) => filter.price)?.price;
      if (minInput.current) minInput.current.value = String(price?.min ?? "");
      if (maxInput.current) maxInput.current.value = String(price?.max ?? "");
    }

    // Any form submission (native Enter included) already carries the price.
    const form = minInput.current?.form;
    form?.addEventListener("submit", cancelPendingSubmit);
    window.addEventListener("popstate", restoreHistoryPrice);
    return () => {
      form?.removeEventListener("submit", cancelPendingSubmit);
      window.removeEventListener("popstate", restoreHistoryPrice);
      cancelPendingSubmit();
    };
  }, []);

  function submitAfterTyping(event: ChangeEvent<HTMLInputElement>) {
    if (timer.current) clearTimeout(timer.current);
    const form = event.currentTarget.form;
    timer.current = setTimeout(() => {
      timer.current = null;
      form?.requestSubmit();
    }, PRICE_DEBOUNCE_MS);
  }

  return (
    <div className="flex items-center gap-2">
      <PriceInput
        inputRef={minInput}
        name="filter.v.price.gte"
        defaultValue={min}
        label={`Minimum price in ${currencyCode}`}
        placeholder="Min"
        symbol={symbol}
        onChange={submitAfterTyping}
      />
      <span aria-hidden="true" className="text-muted-foreground">
        –
      </span>
      <PriceInput
        inputRef={maxInput}
        name="filter.v.price.lte"
        defaultValue={max}
        label={`Maximum price in ${currencyCode}`}
        placeholder="Max"
        symbol={symbol}
        onChange={submitAfterTyping}
      />
    </div>
  );
}

function PriceInput({
  inputRef,
  name,
  defaultValue,
  label,
  placeholder,
  symbol,
  onChange,
}: {
  inputRef: Ref<HTMLInputElement>;
  name: string;
  defaultValue: number | "";
  label: string;
  placeholder: string;
  symbol: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <span className="border-input bg-card focus-within:ring-ring flex h-10 min-w-0 flex-1 items-center gap-1 rounded-full border px-3 text-sm focus-within:ring-2">
      <span aria-hidden="true" className="text-muted-foreground">
        {symbol}
      </span>
      <input
        ref={inputRef}
        type="number"
        name={name}
        defaultValue={defaultValue}
        aria-label={label}
        placeholder={placeholder}
        min="0"
        step="any"
        onChange={onChange}
        className="placeholder:text-muted-foreground w-full min-w-0 bg-transparent outline-none"
      />
    </span>
  );
}
