"use client";

import {
  getPredictiveSearchItemUrl,
  getSearchLinkProps,
  getSearchResultUrl,
  getStandardRoute,
  type PredictiveSearchDataFromHandlers,
} from "@shopify/hydrogen";
import {
  PredictiveSearchProvider,
  usePredictiveSearch,
  usePredictiveSearchActions,
  usePredictiveSearchForm,
} from "@shopify/hydrogen/react";
import { Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { isGift } from "@/lib/gifts";
import { formatPrice } from "@/lib/money";
import type { predictiveSearchHandlers } from "@/lib/predictive-search-handlers";
import { routeTemplates } from "@/lib/route-templates";
import { cn } from "@/lib/utils";

type SearchData = PredictiveSearchDataFromHandlers<
  typeof predictiveSearchHandlers
>;

const DIALOG_ID = "search-dialog";
const SEARCH_PATH = getStandardRoute(routeTemplates, "search", {});

// The native <dialog> owns its open state, as in the cart drawer.
function searchDialog() {
  const dialog = document.getElementById(DIALOG_ID);
  return dialog instanceof HTMLDialogElement ? dialog : null;
}

function closeSearchDialog() {
  searchDialog()?.close();
}

/** Header search: a dialog with suggestions; a plain /search link without JS. */
export function SearchDialog() {
  return (
    <PredictiveSearchProvider
      searchAction={SEARCH_PATH}
      limit={6}
      types={["PRODUCT", "COLLECTION", "QUERY"]}
    >
      <SearchDialogContent />
    </PredictiveSearchProvider>
  );
}

function SearchDialogContent() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const { clear } = usePredictiveSearchActions();
  const { formProps, register } = usePredictiveSearchForm();

  function openSearchPage(url: string) {
    closeSearchDialog();
    router.push(url);
  }

  return (
    <>
      <Link
        href={SEARCH_PATH}
        prefetch={false}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-controls={DIALOG_ID}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          searchDialog()?.showModal();
        }}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-lg" }),
          "rounded-full",
        )}
      >
        <Search aria-hidden="true" className="size-5" />
      </Link>
      <dialog
        id={DIALOG_ID}
        aria-label="Search"
        closedby="any"
        // Old suggestions must not reappear on the next open.
        onClose={() => {
          clear();
          if (input.current) input.current.value = "";
        }}
        className="bg-background text-foreground"
      >
        <div className="container-page flex max-h-dvh flex-col gap-6 overflow-y-auto overscroll-contain py-5 lg:py-8">
          <div className="flex items-center gap-2">
            <form
              {...formProps({ onNavigate: openSearchPage })}
              className="border-input bg-card focus-within:ring-ring flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full border px-5 focus-within:ring-2"
            >
              <Search
                aria-hidden="true"
                className="text-muted-foreground size-5 shrink-0"
              />
              <input
                {...register("query")}
                ref={input}
                autoFocus
                aria-label="Search products"
                placeholder="Coffee, mug, espresso…"
                className="placeholder:text-muted-foreground w-full min-w-0 bg-transparent text-base outline-none [&::-webkit-search-cancel-button]:hidden"
              />
            </form>
            <Button
              variant="ghost"
              size="icon-lg"
              className="rounded-full"
              aria-label="Close search"
              onClick={closeSearchDialog}
            >
              <X aria-hidden="true" className="size-5" />
            </Button>
          </div>
          <Suggestions
            onNavigate={openSearchPage}
            onSelect={closeSearchDialog}
          />
        </div>
      </dialog>
    </>
  );
}

function Suggestions({
  onNavigate,
  onSelect,
}: {
  /** Opens the search page. */
  onNavigate: (url: string) => void;
  /** A product or collection link was followed. */
  onSelect: () => void;
}) {
  const { status, result, error, term } = usePredictiveSearch<SearchData>();

  if (status === "error") {
    return (
      <p role="alert" className="text-destructive text-sm">
        {error}
      </p>
    );
  }
  if (!term.trim()) return null;

  const { queries, collections } = result.items;
  const products = result.items.products.filter((product) => !isGift(product));
  const hasLinks = queries.length > 0 || collections.length > 0;
  const isEmpty = !products.length && !hasLinks;

  if (isEmpty) {
    return (
      <p className="text-muted-foreground pb-4 text-sm" aria-live="polite">
        {status === "loading"
          ? "Searching…"
          : `No suggestions for “${result.term}”`}
      </p>
    );
  }

  const linkClass =
    "hover:underline underline-offset-4 focus-visible:ring-ring rounded-sm outline-none focus-visible:ring-2";

  return (
    <div
      aria-busy={status === "loading"}
      className={cn(
        "grid gap-8 pb-4 lg:gap-12",
        hasLinks && "lg:grid-cols-[14rem_minmax(0,1fr)]",
      )}
    >
      <p className="sr-only" aria-live="polite">
        {`${products.length} product suggestions for ${result.term}`}
      </p>
      {hasLinks ? (
        <div className="flex flex-col gap-6 text-sm">
          {queries.length ? (
            <section aria-labelledby="suggested-searches">
              <SuggestionTitle id="suggested-searches">
                Suggestions
              </SuggestionTitle>
              <ul className="space-y-2">
                {queries.map((query) => (
                  <li key={query.text}>
                    <Link
                      {...getSearchLinkProps(
                        getPredictiveSearchItemUrl(query, {
                          routes: routeTemplates,
                        }),
                        { onNavigate },
                      )}
                      prefetch={false}
                      className={linkClass}
                    >
                      {query.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {collections.length ? (
            <section aria-labelledby="suggested-collections">
              <SuggestionTitle id="suggested-collections">
                Collections
              </SuggestionTitle>
              <ul className="space-y-2">
                {collections.map((collection) => (
                  <li key={collection.id}>
                    <Link
                      href={getPredictiveSearchItemUrl(collection, {
                        routes: routeTemplates,
                        term: result.term,
                      })}
                      onClick={onSelect}
                      className={linkClass}
                    >
                      {collection.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
      {products.length ? (
        <section aria-labelledby="suggested-products">
          <SuggestionTitle id="suggested-products">Products</SuggestionTitle>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {products.map((product) => {
              const variant = product.selectedOrFirstAvailableVariant;
              return (
                <li key={product.id}>
                  <Link
                    href={getPredictiveSearchItemUrl(product, {
                      routes: routeTemplates,
                      term: result.term,
                    })}
                    onClick={onSelect}
                    className="group focus-visible:ring-ring flex items-center gap-4 rounded-xl outline-none focus-visible:ring-2"
                  >
                    <span className="bg-secondary relative size-16 shrink-0 overflow-hidden rounded-xl">
                      {variant?.image ? (
                        <Image
                          src={variant.image.url}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : null}
                    </span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-bold group-hover:underline group-hover:underline-offset-4">
                        {product.title}
                      </span>
                      {variant ? (
                        <span className="text-muted-foreground text-sm">
                          {formatPrice(variant.price)}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            {...getSearchLinkProps(
              getSearchResultUrl({ baseUrl: SEARCH_PATH, term: result.term }),
              { onNavigate },
            )}
            prefetch={false}
            className={cn(
              buttonVariants({ variant: "outline", size: "pill" }),
              "mt-6",
            )}
          >
            View all results
          </Link>
        </section>
      ) : null}
    </div>
  );
}

function SuggestionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2
      id={id}
      className="text-muted-foreground mb-3 font-sans text-xs font-bold tracking-[0.08em] uppercase"
    >
      {children}
    </h2>
  );
}
