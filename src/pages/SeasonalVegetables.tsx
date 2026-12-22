import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import ProductCard from "../components/ProductCard";
import Reveal from "../components/Reveal";
import { useProducts } from "../context/ProductsContext";
import { PRODUCT_SEARCH_ALIASES } from "../data/siteSearch";

type GrowingSeason = "summer" | "winter";

function isGrowingSeason(value: string | null): value is GrowingSeason {
  return value === "summer" || value === "winter";
}

export default function SeasonalVegetables() {
  const [searchParams, setSearchParams] = useSearchParams();
  const seasonParam = searchParams.get("season");
  const season: GrowingSeason = isGrowingSeason(seasonParam) ? seasonParam : "summer";
  const { products, productsLoading, productsError } = useProducts();

  useEffect(() => {
    if (!isGrowingSeason(seasonParam)) {
      setSearchParams({ season: "summer" }, { replace: true });
    }
  }, [seasonParam, setSearchParams]);

  const seasonalProducts = products.filter(
    (product) =>
      product.category === "vegetables" &&
      product.seasonInfo?.toLocaleLowerCase().includes(season) === true
  );

  return (
    <Layout>
      <section className="bg-forest-900 px-5 pb-12 pt-32 text-cream sm:px-8 sm:pb-16 lg:px-12">
        <Reveal>
          <div className="mx-auto max-w-[1400px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">
              Seasonal Vegetables &amp; Salads
            </p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
              <div>
                <h1 className="font-serif-display text-4xl leading-tight sm:text-5xl">
                  {season === "summer" ? "Summer" : "Winter"} picks
                </h1>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-cream/75 sm:text-[16px]">
                  Discover vegetables grouped by their growing season. Seasonal growing information is separate from current product availability.
                </p>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                {(["summer", "winter"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={season === value}
                    onClick={() => setSearchParams({ season: value })}
                    className={`min-h-12 flex-1 rounded-full border px-5 text-[12px] font-semibold uppercase tracking-[0.1em] transition-colors sm:min-w-[116px] sm:flex-none ${
                      season === value
                        ? "border-[#B8D3A9]/35 bg-[#B8D3A9]/20 text-[#E3F0D8]"
                        : "border-cream/30 text-cream/80 hover:border-cream/55"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="bg-offwhite px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-[1400px]">
          {productsLoading && (
            <p role="status" className="py-8 text-center text-forest-900/60">
              Loading seasonal vegetables...
            </p>
          )}
          {productsError && (
            <p role="alert" className="py-8 text-center text-red-700">
              Seasonal vegetables could not be loaded: {productsError}
            </p>
          )}
          {!productsLoading && !productsError && seasonalProducts.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {seasonalProducts.map((product, index) => {
                const localNames = PRODUCT_SEARCH_ALIASES[product.id] ?? [];
                return (
                  <Reveal key={product.id} delay={index * 0.08} scaleFrom={0.98}>
                    <div>
                      <ProductCard product={product} />
                      {localNames.length > 0 && (
                        <p className="px-2 pt-3 text-center text-[13px] text-forest-900/60">
                          Local names: {localNames.join(" · ")}
                        </p>
                      )}
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
          {!productsLoading && !productsError && seasonalProducts.length === 0 && (
            <div className="mx-auto max-w-2xl rounded-[24px] border border-forest-900/10 bg-white px-6 py-10 text-center shadow-[0_8px_28px_rgba(15,47,33,0.05)]">
              <h2 className="font-serif-display text-2xl text-forest-900">
                No {season} vegetables are listed yet
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-forest-900/60">
                This list uses the growing-season information recorded for each vegetable. Current stock status does not determine the season.
              </p>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}
