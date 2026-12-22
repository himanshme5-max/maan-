import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Leaf, Search as SearchIcon, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useProducts } from "../context/ProductsContext";
import {
  CATEGORY_LABEL,
  STATUS_LABEL,
  type Product,
  type ProductCategory,
} from "../data/products";
import {
  FAQ_SEARCH_TOPICS,
  PRODUCT_SEARCH_ALIASES,
  PUBLIC_SEARCH_TOPICS,
} from "../data/siteSearch";

type SearchEntry = {
  id: string;
  title: string;
  description: string;
  terms: string[];
  path: string;
  targetId?: string;
  product?: Product;
};

const CATEGORY_PATH: Record<ProductCategory, string> = {
  vegetables: "/vegetables",
  fruits: "/fruits",
  pulses_dal: "/pulses",
  grains: "/grains",
  organic_powders: "/powders",
  milk_dairy: "/milk-dairy",
  other_products: "/other-products",
};

function normalizeText(value: string) {
  return value
    .toLocaleLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function editDistance(left: string, right: string) {
  const leftChars = Array.from(left);
  const rightChars = Array.from(right);
  if (Math.abs(leftChars.length - rightChars.length) > 2) return 3;

  let previous = Array.from({ length: rightChars.length + 1 }, (_, index) => index);
  for (let row = 1; row <= leftChars.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= rightChars.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (leftChars[row - 1] === rightChars[column - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[rightChars.length];
}

function scoreEntry(query: string, entry: SearchEntry) {
  const normalizedQuery = normalizeText(query);
  const title = normalizeText(entry.title);
  const normalizedTerms = entry.terms.map(normalizeText);
  const searchableText = normalizeText(
    [entry.title, entry.description, ...entry.terms].join(" ")
  );
  let score = 0;

  if (title === normalizedQuery) score += 1200;
  else if (normalizedTerms.includes(normalizedQuery)) score += 1100;
  else if (title.startsWith(normalizedQuery)) score += 900;
  else if (title.includes(normalizedQuery)) score += 750;
  else if (searchableText.includes(normalizedQuery)) score += 450;

  const words = searchableText.split(" ");
  let matchedTokens = 0;
  for (const token of normalizedQuery.split(" ")) {
    let tokenScore = 0;
    for (const word of words) {
      if (word === token) tokenScore = Math.max(tokenScore, 120);
      else if (word.startsWith(token)) tokenScore = Math.max(tokenScore, 90);
      else if (token.length >= 3 && word.includes(token)) {
        tokenScore = Math.max(tokenScore, 65);
      } else if (token.length >= 5) {
        const tolerance = token.length >= 7 ? 2 : 1;
        if (editDistance(token, word) <= tolerance) {
          tokenScore = Math.max(tokenScore, 35);
        }
      }
    }
    if (tokenScore > 0) {
      matchedTokens += 1;
      score += tokenScore;
    }
  }

  if (matchedTokens === 0) return 0;
  if (matchedTokens === normalizedQuery.split(" ").length) score += 60;
  return score;
}

export default function ProductSearch() {
  const navigate = useNavigate();
  const { products, getRate } = useProducts();
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const entries = useMemo<SearchEntry[]>(() => {
    const productEntries = products.map((product) => ({
      id: `product-${product.id}`,
      title: product.name.trim(),
      description: product.description,
      terms: [
        CATEGORY_LABEL[product.category],
        product.seasonInfo ?? "",
        STATUS_LABEL[product.status],
        product.unit,
        ...(PRODUCT_SEARCH_ALIASES[product.id] ?? []),
      ],
      path: CATEGORY_PATH[product.category],
      product,
    }));
    const topicEntries = [...PUBLIC_SEARCH_TOPICS, ...FAQ_SEARCH_TOPICS].map((topic) => ({
      id: topic.id,
      title: topic.title,
      description: topic.description,
      terms: topic.terms,
      path: topic.path,
      targetId: topic.targetId,
    }));
    return [...productEntries, ...topicEntries];
  }, [products]);

  const results = useMemo(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return [];

    return entries
      .map((entry) => ({ entry, score: scoreEntry(trimmedQuery, entry) }))
      .filter((result) => result.score > 0)
      .sort(
        (left, right) =>
          right.score - left.score || left.entry.title.localeCompare(right.entry.title)
      )
      .map((result) => result.entry);
  }, [entries, query]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => inputRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const closeSearch = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const selectResult = (entry: SearchEntry) => {
    const state = entry.product
      ? { searchProductId: entry.product.id }
      : entry.targetId
        ? { searchTargetId: entry.targetId }
        : undefined;
    navigate(entry.path, state ? { state } : undefined);
    setIsOpen(false);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Search Products"
        onClick={() => {
          setQuery("");
          setIsOpen(true);
        }}
        className="product-search-trigger relative isolate inline-flex min-h-11 min-w-11 items-center justify-center gap-2 overflow-hidden rounded-full border border-[#c6a66b]/45 bg-[#fffdf8]/65 px-[19px] text-[14px] font-medium text-[#173D2B] shadow-[0_8px_24px_rgba(23,61,43,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-[16px] transition-[transform,background-color,border-color,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-gold/75 hover:bg-[#fffdf8]/80 hover:shadow-[0_10px_28px_rgba(23,61,43,0.15),inset_0_1px_0_rgba(255,255,255,0.95)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          className="product-search-border pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible"
        >
          <rect
            className="product-search-border-line"
            x="1"
            y="1"
            width="calc(100% - 2px)"
            height="calc(100% - 2px)"
            rx="21"
            pathLength="100"
            fill="none"
            stroke="#D4A017"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="22 78"
          />
        </svg>
        <SearchIcon className="relative z-10 h-4 w-4 shrink-0 text-gold" />
        <span className="relative z-10">Search Products</span>
      </button>

      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              className="fixed inset-0 z-[90] flex items-start justify-center overflow-hidden bg-forest-950/35 px-3 pt-[max(12px,env(safe-area-inset-top))] backdrop-blur-md sm:px-6 sm:pt-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: "easeOut" }}
              onPointerDown={(event) => {
                if (event.target === event.currentTarget) closeSearch();
              }}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Search products and website information"
                className="flex w-full max-w-2xl flex-col overflow-hidden rounded-[22px] border border-gold/35 bg-cream shadow-[0_24px_80px_rgba(15,47,33,0.28)]"
                style={{
                  maxHeight: "calc(100dvh - max(24px, env(safe-area-inset-top)))",
                }}
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: "easeOut" }}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <div className="flex shrink-0 items-center gap-2 border-b border-forest-900/10 p-3 sm:p-4">
                  <div className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-[14px] border border-forest-900/15 bg-white/80 px-3 transition-colors focus-within:border-gold focus-within:shadow-[0_0_0_3px_rgba(201,154,61,0.12)] sm:px-4">
                    <SearchIcon className="h-5 w-5 shrink-0 text-forest-900/55" />
                    <input
                      ref={inputRef}
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="What are you looking for?"
                      aria-label="What are you looking for?"
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      className="min-w-0 flex-1 bg-transparent py-3 text-base text-forest-900 outline-none placeholder:text-forest-900/45"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={closeSearch}
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-forest-900/65 transition-colors hover:bg-forest-900/8 hover:text-forest-900 focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {query.trim() && (
                  <div
                    aria-live="polite"
                    className="min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-3"
                    style={{ maxHeight: "min(55dvh, 420px)" }}
                  >
                    {results.length > 0 ? (
                      <ul className="space-y-1">
                        {results.map((entry, index) => {
                          const rateEntry = entry.product ? getRate(entry.product.id) : undefined;

                          return (
                            <li key={entry.id}>
                              <motion.button
                                type="button"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{
                                  duration: shouldReduceMotion ? 0 : 0.18,
                                  delay: shouldReduceMotion ? 0 : Math.min(index * 0.015, 0.1),
                                }}
                                onClick={() => selectResult(entry)}
                                className="flex w-full items-center gap-3 rounded-[16px] p-2.5 text-left transition-colors hover:bg-sage/45 focus-visible:bg-sage/45 focus-visible:outline-2 focus-visible:outline-gold sm:gap-4 sm:p-3"
                              >
                                {entry.product?.image ? (
                                  <img
                                    src={entry.product.image}
                                    alt=""
                                    loading="lazy"
                                    className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
                                  />
                                ) : (
                                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-sage/55 text-forest-700">
                                    <Leaf aria-hidden="true" className="h-5 w-5" />
                                  </span>
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-serif-display text-[18px] font-semibold text-forest-900 sm:text-[20px]">
                                    {entry.title}
                                  </span>
                                  {entry.product ? (
                                    <span className="mt-1 flex flex-wrap gap-x-2 text-[12px] leading-relaxed text-forest-900/65 sm:text-[13px]">
                                      <span>
                                        {rateEntry?.rate != null
                                          ? `₹${rateEntry.rate} / ${rateEntry.unit || entry.product.unit}`
                                          : "Rate on enquiry"}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{STATUS_LABEL[entry.product.status]}</span>
                                    </span>
                                  ) : (
                                    <span className="mt-0.5 line-clamp-2 block text-[12px] leading-relaxed text-forest-900/65 sm:text-[13px]">
                                      {entry.description}
                                    </span>
                                  )}
                                </span>
                                <ArrowUpRight
                                  aria-hidden="true"
                                  className="h-4 w-4 shrink-0 text-forest-900/40"
                                />
                              </motion.button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="px-4 py-8 text-center text-sm text-forest-900/60">
                        No matching results found.
                      </p>
                    )}
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
