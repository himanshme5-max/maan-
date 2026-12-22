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
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export interface SupabaseOperationResult<T> {
  data: T | null;
  error: string | null;
}

export interface SupabaseConnectionTestResult {
  connected: boolean;
  vegetableCount: number;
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

export async function testSupabaseConnection(): Promise<SupabaseConnectionTestResult> {
  const result = await fetchPublishedProducts();
  return {
    connected: result.error === null,
    vegetableCount: result.data?.length ?? 0,
    error: result.error,
  };
}
