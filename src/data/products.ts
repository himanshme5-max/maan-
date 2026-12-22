export const PRODUCT_CATEGORIES = [
  { value: "vegetables", label: "Vegetables", path: "/vegetables" },
  { value: "fruits", label: "Fruits", path: "/fruits" },
  { value: "pulses_dal", label: "Pulses & Dal", path: "/pulses" },
  { value: "grains", label: "Grains", path: "/grains" },
  { value: "organic_powders", label: "Organic Powders", path: "/powders" },
  { value: "milk_dairy", label: "Milk & Dairy", path: "/milk-dairy" },
  { value: "other_products", label: "Other Products", path: "/other-products" },
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]["value"];

export const AVAILABILITY_STATUSES = [
  "available",
  "out_of_stock",
  "coming_soon",
  "seasonal",
] as const;

export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const STATUS_LABEL: Record<AvailabilityStatus, string> = {
  available: "Available Now",
  out_of_stock: "Out of Stock",
  coming_soon: "Coming Soon",
  seasonal: "Seasonal",
};

export const CATEGORY_LABEL: Record<ProductCategory, string> = {
  vegetables: "Vegetables",
  fruits: "Fruits",
  pulses_dal: "Pulses & Dal",
  grains: "Grains",
  organic_powders: "Organic Powders",
  milk_dairy: "Milk & Dairy",
  other_products: "Other Products",
};

export interface Product {
  id: string;
  category: ProductCategory;
  name: string;
  description: string;
  image: string;
  status: AvailabilityStatus;
  seasonInfo: string | null;
  unit: string;
  quantityStep: number;
  featured: boolean;
}

export function isAvailabilityStatus(value: string): value is AvailabilityStatus {
  return AVAILABILITY_STATUSES.some((status) => status === value);
}

export function isProductCategory(value: string): value is ProductCategory {
  return PRODUCT_CATEGORIES.some((category) => category.value === value);
}

export function isOrderable(status: AvailabilityStatus): boolean {
  return status === "available" || status === "seasonal";
}

function measuredAmount(value: string): { amount: number; unit: string } | null {
  const match = value.trim().match(/^(\d+(?:\.\d+)?)?\s*(kg|g|l|ml)$/i);
  if (!match) return null;
  const amount = match[1] ? Number(match[1]) : 1;
  const unit = match[2].toLocaleLowerCase();
  const baseAmount =
    unit === "kg" ? amount * 1000 : unit === "l" ? amount * 1000 : amount;
  const baseUnit = unit === "kg" || unit === "g" ? "g" : "ml";
  return { amount: baseAmount, unit: baseUnit };
}

export function calculateProductTotal(
  rate: number | null,
  quantity: number,
  quantityUnit: string,
  priceUnit: string,
  quantityStep: number
): number | null {
  if (rate === null) return null;
  const quantityMeasure = measuredAmount(quantityUnit);
  const priceMeasure = measuredAmount(priceUnit);
  if (quantityMeasure && priceMeasure && quantityMeasure.unit === priceMeasure.unit) {
    return rate * ((quantity * quantityMeasure.amount) / priceMeasure.amount);
  }
  return rate * (quantity / Math.max(quantityStep, 1));
}
