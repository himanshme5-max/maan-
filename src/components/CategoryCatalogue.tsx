import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { ProductCategory, AvailabilityStatus } from "../data/products";
import { STATUS_LABEL } from "../data/products";
import { useProducts } from "../context/ProductsContext";
import ProductCard from "./ProductCard";
import Reveal from "./Reveal";
import { cn } from "../utils/cn";

const FILTERS: (AvailabilityStatus | "ALL")[] = [
  "ALL",
  "available",
  "seasonal",
  "coming_soon",
  "out_of_stock",
];

export default function CategoryCatalogue({ category }: { category: ProductCategory }) {
  const [filter, setFilter] = useState<AvailabilityStatus | "ALL">("ALL");
  const [highlightedProductId, setHighlightedProductId] = useState<string | null>(null);
  const { products: allProducts, productsLoading, productsError } = useProducts();
  const location = useLocation();
  const searchProductId =
    typeof location.state === "object" &&
    location.state !== null &&
    "searchProductId" in location.state &&
    typeof location.state.searchProductId === "string"
      ? location.state.searchProductId
      : null;
  const products = allProducts.filter((product) => product.category === category).filter(
    (p) => filter === "ALL" || p.status === filter
  );

  useEffect(() => {
    if (!searchProductId) return;

    setFilter("ALL");
    setHighlightedProductId(searchProductId);
    const scrollTimer = window.setTimeout(() => {
      document
        .getElementById(`product-card-${searchProductId}`)
        ?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "center",
        });
    }, 150);
    const highlightTimer = window.setTimeout(() => setHighlightedProductId(null), 3200);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(highlightTimer);
    };
  }, [location.key, searchProductId]);

  return (
    <section className="bg-offwhite px-5 py-20 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1400px]">
        <Reveal>
          <div className="flex flex-wrap justify-center gap-3">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-full border px-5 py-2.5 text-[13px] font-medium transition-colors",
                  filter === f
                    ? "border-forest-900 bg-forest-900 text-cream"
                    : "border-forest-900/20 text-forest-900/70 hover:border-forest-900/50"
                )}
              >
                {f === "ALL" ? "All Products" : STATUS_LABEL[f]}
              </button>
            ))}
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.1} scaleFrom={0.96}>
              <ProductCard product={p} highlighted={highlightedProductId === p.id} />
            </Reveal>
          ))}
        </div>

        {productsLoading && (
          <p role="status" className="mt-10 text-center text-forest-900/55">
            Loading products...
          </p>
        )}
        {productsError && (
          <p role="alert" className="mt-10 text-center text-red-700">
            Products could not be loaded: {productsError}
          </p>
        )}
        {!productsLoading && !productsError && products.length === 0 && (
          <p className="mt-10 text-center text-forest-900/50">
            No products found in this category yet.
          </p>
        )}
      </div>
    </section>
  );
}
