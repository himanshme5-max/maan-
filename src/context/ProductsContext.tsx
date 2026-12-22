import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "../data/products";
import { fetchPublishedProducts, type CatalogProduct } from "../lib/supabase";

interface RateEntry {
  rate: number | null;
  unit: string;
}

interface ProductsContextValue {
  products: Product[];
  getRate: (id: string) => RateEntry | undefined;
  productsLoading: boolean;
  productsError: string | null;
  refreshProducts: () => Promise<string | null>;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

function toProduct(row: CatalogProduct): Product {
  return {
    id: row.product_key,
    category: row.category,
    name: row.name,
    description: row.description,
    image: row.image_url ?? "",
    status: row.status,
    seasonInfo: row.season_info,
    unit: row.unit,
    quantityStep: row.quantity_step > 0 ? row.quantity_step : 1,
    featured: row.is_featured,
  };
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<CatalogProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const result = await fetchPublishedProducts();
      if (result.error) {
        setProductsError(result.error);
        return result.error;
      }
      setRows(result.data ?? []);
      setProductsError(null);
      return null;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load products from Supabase.";
      setProductsError(message);
      return message;
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProducts();
  }, [refreshProducts]);

  const products = useMemo(() => rows.map(toProduct), [rows]);
  const ratesByKey = useMemo(
    () =>
      new Map(
        rows.map((row) => [
          row.product_key,
          { rate: row.price, unit: row.price_unit || row.unit },
        ])
      ),
    [rows]
  );
  const getRate = useCallback(
    (id: string) => ratesByKey.get(id),
    [ratesByKey]
  );

  return (
    <ProductsContext.Provider
      value={{
        products,
        getRate,
        productsLoading,
        productsError,
        refreshProducts,
      }}
    >
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) throw new Error("useProducts must be used within ProductsProvider");
  return context;
}
