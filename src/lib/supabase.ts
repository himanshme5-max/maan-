import {
  createClient,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";
import type { AvailabilityStatus, ProductCategory } from "../data/products";

export type CatalogProduct = {
  id: number | string;
  product_key: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number | null;
  unit: string;
  price_unit: string;
  image_url: string | null;
  status: AvailabilityStatus;
  season_info: string | null;
  is_featured: boolean;
  quantity_step: number;
  display_order: number;
  is_published: boolean;
  image_storage_bucket: string | null;
  image_storage_path: string | null;
  created_at: string;
};

export type ProductDraft = Omit<
  CatalogProduct,
  | "id"
  | "product_key"
  | "created_at"
>;

export type GalleryImage = {
  id: number | string;
  image_key: string;
  image_url: string;
  alt_text: string;
  display_order: number;
  is_published: boolean;
  storage_bucket: string | null;
  storage_path: string | null;
  created_at: string;
};

export type GalleryImageDraft = Omit<
  GalleryImage,
  "id" | "image_key" | "created_at"
> & { image_key?: string };

export type WebsiteSettings = {
  settings_id: number;
  phone_number: string;
  phone_display: string;
  whatsapp_number: string;
  public_email: string | null;
  instagram_url: string;
  map_location: string;
  map_plus_code: string;
  map_directions_url: string;
  map_embed_url: string;
  homepage_headline: string;
  homepage_description: string;
  homepage_button_text: string;
  about_heading: string;
  about_description: string;
  order_whatsapp_number: string;
  custom_order_message: string | null;
  minimum_order_amount_inr: number | null;
  minimum_order_enabled: boolean;
  delivery_restrictions_enabled: boolean;
};

export type WebsiteSettingsUpdate = Partial<
  Omit<WebsiteSettings, "settings_id">
>;

export type BusinessHours = {
  day_of_week: number;
  is_closed: boolean;
  opens_at: string | null;
  closes_at: string | null;
};

export type DeliveryPinCode = {
  pin_code: string;
  created_at: string;
};

export type DeliveryAreaAvailability = "available" | "unavailable" | "unconfigured";

export type FarmPlotOption = {
  plot_key: string;
  heading: string;
  description: string | null;
  rental_price_inr: number | null;
  rental_duration: string | null;
  display_order: number;
  is_available: boolean;
};

export type FarmPlotFeature = {
  feature_key: string;
  heading: string;
  description: string;
  display_order: number;
};

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Database = {
  public: {
    Tables: {
      vegetables: {
        Row: CatalogProduct;
        Insert: Record<string, unknown> &
          Omit<CatalogProduct, "id" | "product_key" | "created_at"> & {
            id?: CatalogProduct["id"];
            product_key?: string;
            created_at?: string;
          };
        Update: Record<string, unknown> &
          Partial<Omit<CatalogProduct, "id" | "product_key" | "created_at">>;
        Relationships: [];
      };
      gallery_images: {
        Row: GalleryImage;
        Insert: Record<string, unknown> &
          Omit<GalleryImage, "id" | "image_key" | "created_at"> & {
            id?: GalleryImage["id"];
            image_key?: string;
            created_at?: string;
          };
        Update: Record<string, unknown> &
          Partial<Omit<GalleryImage, "id" | "image_key" | "created_at">>;
        Relationships: [];
      };
      mann_website_settings: TableDefinition<
        WebsiteSettings,
        Partial<Omit<WebsiteSettings, "settings_id">> & { settings_id?: number },
        WebsiteSettingsUpdate
      >;
      mann_business_hours: TableDefinition<
        BusinessHours,
        BusinessHours,
        Partial<BusinessHours>
      >;
      mann_delivery_pin_codes: TableDefinition<
        DeliveryPinCode,
        { pin_code: string; created_at?: string },
        Partial<DeliveryPinCode>
      >;
      mann_farm_plot_options: TableDefinition<
        FarmPlotOption,
        FarmPlotOption,
        Partial<Omit<FarmPlotOption, "plot_key">>
      >;
      mann_farm_plot_features: TableDefinition<
        FarmPlotFeature,
        FarmPlotFeature,
        Partial<Omit<FarmPlotFeature, "feature_key">>
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      mann_is_delivery_pin_code_available: {
        Args: { p_pin_code: string };
        Returns: boolean;
      };
      mann_check_delivery_area: {
        Args: { p_pin_code: string };
        Returns: DeliveryAreaAvailability;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export interface SupabaseOperationResult<T> {
  data: T | null;
  error: string | null;
}

export type UploadedCatalogImage = {
  bucket: string;
  path: string;
  url: string;
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env
  .VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
const STORAGE_BUCKET = "vegetable-images";
const PRODUCT_SELECT =
  "id, product_key, name, category, description, price, unit, price_unit, image_url, status, season_info, is_featured, quantity_step, display_order, is_published, image_storage_bucket, image_storage_path, created_at";
const GALLERY_SELECT =
  "id, image_key, image_url, alt_text, display_order, is_published, storage_bucket, storage_path, created_at";
const WEBSITE_SETTINGS_SELECT =
  "settings_id, phone_number, phone_display, whatsapp_number, public_email, instagram_url, map_location, map_plus_code, map_directions_url, map_embed_url, homepage_headline, homepage_description, homepage_button_text, about_heading, about_description, order_whatsapp_number, custom_order_message, minimum_order_amount_inr, minimum_order_enabled, delivery_restrictions_enabled";
const BUSINESS_HOURS_SELECT =
  "day_of_week, is_closed, opens_at, closes_at";
const FARM_PLOT_OPTION_SELECT =
  "plot_key, heading, description, rental_price_inr, rental_duration, display_order, is_available";
const FARM_PLOT_FEATURE_SELECT =
  "feature_key, heading, description, display_order";

export const supabase: SupabaseClient<Database> | null =
  supabaseUrl && supabasePublishableKey
    ? createClient<Database>(supabaseUrl, supabasePublishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: "pkce",
        },
      })
    : null;

const missingConfigurationError =
  "Supabase is not configured. Add the project URL and publishable key to .env.local.";

function getClient(): SupabaseClient<Database> | null {
  return supabase;
}

export async function fetchWebsiteSettings(): Promise<
  SupabaseOperationResult<WebsiteSettings>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_website_settings")
    .select(WEBSITE_SETTINGS_SELECT)
    .eq("settings_id", 1)
    .maybeSingle();
  if (!error && !data) {
    return { data: null, error: "Website settings have not been initialized." };
  }
  return { data, error: error?.message ?? null };
}

export async function updateWebsiteSettings(
  updates: WebsiteSettingsUpdate
): Promise<SupabaseOperationResult<WebsiteSettings>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_website_settings")
    .update(updates)
    .eq("settings_id", 1)
    .select(WEBSITE_SETTINGS_SELECT)
    .maybeSingle();
  if (!error && !data) {
    return {
      data: null,
      error: "Website settings were not saved. Check that the admin account is authorized.",
    };
  }
  return { data, error: error?.message ?? null };
}

export async function fetchBusinessHours(): Promise<
  SupabaseOperationResult<BusinessHours[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_business_hours")
    .select(BUSINESS_HOURS_SELECT)
    .order("day_of_week", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function saveBusinessHours(
  hours: BusinessHours[]
): Promise<SupabaseOperationResult<BusinessHours[]>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_business_hours")
    .upsert(hours, { onConflict: "day_of_week" })
    .select(BUSINESS_HOURS_SELECT)
    .order("day_of_week", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function fetchFarmPlotOptions(): Promise<
  SupabaseOperationResult<FarmPlotOption[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_farm_plot_options")
    .select(FARM_PLOT_OPTION_SELECT)
    .order("display_order", { ascending: true })
    .order("plot_key", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function saveFarmPlotOption(
  option: FarmPlotOption
): Promise<SupabaseOperationResult<FarmPlotOption>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_farm_plot_options")
    .upsert(option, { onConflict: "plot_key" })
    .select(FARM_PLOT_OPTION_SELECT)
    .single();
  return { data, error: error?.message ?? null };
}

export async function deleteFarmPlotOption(
  plotKey: string
): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_farm_plot_options")
    .delete()
    .eq("plot_key", plotKey)
    .select("plot_key")
    .maybeSingle();
  if (!error && !data) {
    return { data: null, error: "The farm plot was not removed." };
  }
  return { data: null, error: error?.message ?? null };
}

export async function fetchFarmPlotFeatures(): Promise<
  SupabaseOperationResult<FarmPlotFeature[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_farm_plot_features")
    .select(FARM_PLOT_FEATURE_SELECT)
    .order("display_order", { ascending: true })
    .order("feature_key", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function saveFarmPlotFeature(
  feature: FarmPlotFeature
): Promise<SupabaseOperationResult<FarmPlotFeature>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_farm_plot_features")
    .upsert(feature, { onConflict: "feature_key" })
    .select(FARM_PLOT_FEATURE_SELECT)
    .single();
  return { data, error: error?.message ?? null };
}

export async function deleteFarmPlotFeature(
  featureKey: string
): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_farm_plot_features")
    .delete()
    .eq("feature_key", featureKey)
    .select("feature_key")
    .maybeSingle();
  if (!error && !data) {
    return { data: null, error: "The farm plot feature was not removed." };
  }
  return { data: null, error: error?.message ?? null };
}

export async function fetchAdminDeliveryPinCodes(): Promise<
  SupabaseOperationResult<DeliveryPinCode[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_delivery_pin_codes")
    .select("pin_code, created_at")
    .order("pin_code", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function addDeliveryPinCodes(
  pinCodes: string[]
): Promise<SupabaseOperationResult<DeliveryPinCode[]>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_delivery_pin_codes")
    .insert(pinCodes.map((pin_code) => ({ pin_code })))
    .select("pin_code, created_at")
    .order("pin_code", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function deleteDeliveryPinCode(
  pinCode: string
): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("mann_delivery_pin_codes")
    .delete()
    .eq("pin_code", pinCode)
    .select("pin_code")
    .maybeSingle();
  if (!error && !data) {
    return { data: null, error: "The delivery PIN code was not removed." };
  }
  return { data: null, error: error?.message ?? null };
}

export async function checkDeliveryPinCode(
  pinCode: string
): Promise<SupabaseOperationResult<boolean>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client.rpc(
    "mann_is_delivery_pin_code_available",
    { p_pin_code: pinCode }
  );
  return { data: error ? null : data, error: error?.message ?? null };
}

export async function checkDeliveryArea(
  pinCode: string
): Promise<SupabaseOperationResult<DeliveryAreaAvailability>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client.rpc("mann_check_delivery_area", {
    p_pin_code: pinCode,
  });
  return { data: error ? null : data, error: error?.message ?? null };
}

export async function fetchAdminProducts(): Promise<
  SupabaseOperationResult<CatalogProduct[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("vegetables")
    .select(PRODUCT_SELECT)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function fetchPublishedProducts(): Promise<
  SupabaseOperationResult<CatalogProduct[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("vegetables")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function fetchAdminGallery(): Promise<
  SupabaseOperationResult<GalleryImage[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("gallery_images")
    .select(GALLERY_SELECT)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function fetchPublishedGallery(): Promise<
  SupabaseOperationResult<GalleryImage[]>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("gallery_images")
    .select(GALLERY_SELECT)
    .eq("is_published", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  return { data, error: error?.message ?? null };
}

export async function createProduct(
  draft: ProductDraft
): Promise<SupabaseOperationResult<CatalogProduct>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("vegetables")
    .insert(draft)
    .select(PRODUCT_SELECT)
    .single();
  return { data, error: error?.message ?? null };
}

export async function updateProductByKey(
  productKey: string,
  updates: Partial<ProductDraft>
): Promise<SupabaseOperationResult<CatalogProduct>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("vegetables")
    .update(updates)
    .eq("product_key", productKey)
    .select(PRODUCT_SELECT)
    .single();
  return { data, error: error?.message ?? null };
}

export async function deleteProductByKey(
  productKey: string
): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("vegetables")
    .delete()
    .eq("product_key", productKey)
    .select("id")
    .maybeSingle();
  if (!error && !data) {
    return {
      data: null,
      error: "No product was deleted. It may already be missing or your account may not have permission.",
    };
  }
  return { data: null, error: error?.message ?? null };
}

export async function createGalleryImage(
  draft: GalleryImageDraft
): Promise<SupabaseOperationResult<GalleryImage>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("gallery_images")
    .insert(draft)
    .select(GALLERY_SELECT)
    .single();
  return { data, error: error?.message ?? null };
}

export async function updateGalleryImageByKey(
  imageKey: string,
  updates: Partial<GalleryImageDraft>
): Promise<SupabaseOperationResult<GalleryImage>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("gallery_images")
    .update(updates)
    .eq("image_key", imageKey)
    .select(GALLERY_SELECT)
    .single();
  return { data, error: error?.message ?? null };
}

export async function deleteGalleryImageByKey(
  imageKey: string
): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client
    .from("gallery_images")
    .delete()
    .eq("image_key", imageKey)
    .select("id")
    .maybeSingle();
  if (!error && !data) {
    return {
      data: null,
      error: "No gallery record was deleted. It may already be missing or your account may not have permission.",
    };
  }
  return { data: null, error: error?.message ?? null };
}

export async function reorderGalleryImages(
  orderedKeys: string[]
): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  for (const [index, imageKey] of orderedKeys.entries()) {
    const { error } = await client
      .from("gallery_images")
      .update({ display_order: index })
      .eq("image_key", imageKey);
    if (error) {
      return {
        data: null,
        error: `Gallery order was only partially saved: ${error.message}`,
      };
    }
  }
  return { data: null, error: null };
}

async function compressImage(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    const maxDimension = 1800;
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process this image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error("Your browser could not compress this image.")),
        "image/jpeg",
        0.82
      );
    });
  } finally {
    image.close();
  }
}

export async function uploadCatalogImage(
  file: File,
  folder: "products" | "gallery"
): Promise<SupabaseOperationResult<UploadedCatalogImage>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  if (!file.type.startsWith("image/")) {
    return { data: null, error: "Choose a valid image file." };
  }

  let compressedImage: Blob;
  try {
    compressedImage = await compressImage(file);
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Your browser could not process this image.",
    };
  }

  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await client.storage
    .from(STORAGE_BUCKET)
    .upload(path, compressedImage, {
      contentType: "image/jpeg",
      upsert: false,
    });
  if (error) return { data: null, error: error.message };

  const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return {
    data: { bucket: STORAGE_BUCKET, path, url: data.publicUrl },
    error: null,
  };
}

export async function removeStoredImageIfUnreferenced(
  bucket: string | null,
  path: string | null
): Promise<string | null> {
  if (!bucket || !path) return null;
  if (bucket !== STORAGE_BUCKET) {
    return "The image uses a different storage bucket and was left untouched.";
  }
  const client = getClient();
  if (!client) return missingConfigurationError;

  try {
    const [productReferences, galleryReferences] = await Promise.all([
      client
        .from("vegetables")
        .select("id")
        .eq("image_storage_bucket", bucket)
        .eq("image_storage_path", path),
      client
        .from("gallery_images")
        .select("id")
        .eq("storage_bucket", bucket)
        .eq("storage_path", path),
    ]);
    if (productReferences.error || galleryReferences.error) {
      return `Could not verify whether the image is shared; it was left untouched. ${
        productReferences.error?.message ?? galleryReferences.error?.message
      }`;
    }
    if ((productReferences.data?.length ?? 0) > 0 || (galleryReferences.data?.length ?? 0) > 0) {
      return null;
    }

    const { error } = await client.storage.from(bucket).remove([path]);
    return error?.message ?? null;
  } catch (error) {
    return `Could not verify or remove the image; it was left untouched. ${
      error instanceof Error ? error.message : "Unexpected storage error."
    }`;
  }
}

export async function adminLogin(
  email: string,
  password: string
): Promise<SupabaseOperationResult<Session>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  return { data: data.session, error: error?.message ?? null };
}

export async function adminLogout(): Promise<SupabaseOperationResult<null>> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { error } = await client.auth.signOut();
  return { data: null, error: error?.message ?? null };
}

export async function getAuthSession(): Promise<
  SupabaseOperationResult<Session>
> {
  const client = getClient();
  if (!client) return { data: null, error: missingConfigurationError };
  const { data, error } = await client.auth.getSession();
  return { data: data.session, error: error?.message ?? null };
}

