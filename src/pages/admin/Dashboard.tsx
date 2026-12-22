import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ImagePlus,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Package,
  Pencil,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductsContext";
import {
  CATEGORY_LABEL,
  PRODUCT_CATEGORIES,
  STATUS_LABEL,
  type AvailabilityStatus,
  type ProductCategory,
} from "../../data/products";
import {
  createGalleryImage,
  createProduct,
  deleteGalleryImageByKey,
  deleteProductByKey,
  fetchAdminGallery,
  fetchAdminProducts,
  removeStoredImageIfUnreferenced,
  reorderGalleryImages,
  updateGalleryImageByKey,
  updateProductByKey,
  uploadCatalogImage,
  type CatalogProduct,
  type GalleryImage,
  type GalleryImageDraft,
  type ProductDraft,
  type UploadedCatalogImage,
} from "../../lib/supabase";
import WebsiteSettingsPanel from "./WebsiteSettingsPanel";

type DashboardTab = "dashboard" | "products" | "gallery" | "settings";
type Notice = { type: "success" | "error"; text: string };
type ProductEditor = {
  productKey: string | null;
  name: string;
  category: ProductCategory;
  description: string;
  price: string;
  priceOnEnquiry: boolean;
  unit: string;
  priceUnit: string;
  imageUrl: string;
  storageBucket: string | null;
  storagePath: string | null;
  status: AvailabilityStatus;
  seasonInfo: string;
  isFeatured: boolean;
  isPublished: boolean;
  quantityStep: string;
  file: File | null;
  previewUrl: string | null;
};
type GalleryDraft = {
  altText: string;
  isPublished: boolean;
  file: File | null;
  previewUrl: string | null;
};
type PendingGalleryUpload = {
  file: File;
  previewUrl: string;
  altText: string;
};

const COMMON_UNITS = ["kg", "g", "litre", "ml", "packet", "piece"];
const INPUT_CLASS =
  "mt-1.5 min-h-11 w-full rounded-xl border border-forest-900/15 bg-white px-3.5 py-2.5 text-[14px] text-forest-900 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20";
const STATUS_CLASS: Record<AvailabilityStatus, string> = {
  available: "bg-forest-100 text-forest-900",
  out_of_stock: "bg-red-100 text-red-800",
  coming_soon: "bg-orange-100 text-orange-900",
  seasonal: "bg-gold/20 text-forest-950",
};

function createProductEditor(product?: CatalogProduct): ProductEditor {
  if (!product) {
    return {
      productKey: null,
      name: "",
      category: "vegetables",
      description: "",
      price: "",
      priceOnEnquiry: true,
      unit: "kg",
      priceUnit: "kg",
      imageUrl: "",
      storageBucket: null,
      storagePath: null,
      status: "available",
      seasonInfo: "",
      isFeatured: false,
      isPublished: true,
      quantityStep: "1",
      file: null,
      previewUrl: null,
    };
  }
  return {
    productKey: product.product_key,
    name: product.name,
    category: product.category,
    description: product.description,
    price: product.price === null ? "" : String(product.price),
    priceOnEnquiry: product.price === null,
    unit: product.unit,
    priceUnit: product.price_unit,
    imageUrl: product.image_url ?? "",
    storageBucket: product.image_storage_bucket,
    storagePath: product.image_storage_path,
    status: product.status,
    seasonInfo: product.season_info ?? "",
    isFeatured: product.is_featured,
    isPublished: product.is_published,
    quantityStep: String(product.quantity_step),
    file: null,
    previewUrl: null,
  };
}

function UnitPicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const isCustom = value !== "" && !options.includes(value);
  const selectedValue = isCustom ? "__custom" : value;
  return (
    <label className="block text-[13px] font-medium text-forest-900/70">
      {label}
      <select
        value={selectedValue}
        onChange={(event) => {
          if (event.target.value === "__custom") {
            onChange(isCustom ? value : "");
          } else {
            onChange(event.target.value);
          }
        }}
        className={INPUT_CLASS}
      >
        <option value="" disabled>
          Select a unit
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        <option value="__custom">Custom unit...</option>
      </select>
      {selectedValue === "__custom" && (
        <input
          value={isCustom ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter unit or pack size"
          className={INPUT_CLASS}
        />
      )}
    </label>
  );
}

function StatusBadge({ status }: { status: AvailabilityStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ${STATUS_CLASS[status]}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

function formatPrice(value: number) {
  return `₹${value.toLocaleString("en-IN")}`;
}

export default function AdminDashboard() {
  const { logout } = useAuth();
  const { refreshProducts } = useProducts();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<DashboardTab>("dashboard");
  const [websiteSettingsDirty, setWebsiteSettingsDirty] = useState(false);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [productError, setProductError] = useState<string | null>(null);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | "all">("all");
  const [editor, setEditor] = useState<ProductEditor | null>(null);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isSavingGallery, setIsSavingGallery] = useState(false);
  const [galleryDrafts, setGalleryDrafts] = useState<Record<string, GalleryDraft>>({});
  const [galleryOrder, setGalleryOrder] = useState<string[]>([]);
  const [pendingGalleryUploads, setPendingGalleryUploads] = useState<PendingGalleryUpload[]>([]);
  const [draggedImageKey, setDraggedImageKey] = useState<string | null>(null);
  const previewUrls = useRef(new Set<string>());
  const galleryFileInput = useRef<HTMLInputElement>(null);

  const releasePreview = useCallback((url: string | null) => {
    if (!url) return;
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
  }, []);

  const createPreview = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    previewUrls.current.add(url);
    return url;
  }, []);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const [productResult, galleryResult] = await Promise.all([
        fetchAdminProducts(),
        fetchAdminGallery(),
      ]);

      setProductError(productResult.error);
      setGalleryError(galleryResult.error);
      if (!productResult.error) setProducts(productResult.data ?? []);
      if (!galleryResult.error) {
        const loadedGallery = galleryResult.data ?? [];
        setGallery(loadedGallery);
        setGalleryOrder(loadedGallery.map((image) => image.image_key));
        setGalleryDrafts(
          Object.fromEntries(
            loadedGallery.map((image) => [
              image.image_key,
              {
                altText: image.alt_text,
                isPublished: image.is_published,
                file: null,
                previewUrl: null,
              },
            ])
          )
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load admin data.";
      setProductError(message);
      setGalleryError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(
    () => () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    },
    []
  );

  const orderedGallery = useMemo(() => {
    const byKey = new Map(gallery.map((image) => [image.image_key, image]));
    return galleryOrder.flatMap((imageKey) => {
      const image = byKey.get(imageKey);
      return image ? [image] : [];
    });
  }, [gallery, galleryOrder]);

  const filteredProducts = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        categoryFilter === "all" || product.category === categoryFilter;
      const matchesSearch =
        search === "" ||
        `${product.name} ${product.description} ${product.product_key}`
          .toLocaleLowerCase()
          .includes(search);
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, products, query]);

  const unitOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...COMMON_UNITS,
          ...products.flatMap((product) => [product.unit, product.price_unit]),
        ])
      ).filter(Boolean),
    [products]
  );

  const productHasChanges = useMemo(() => {
    if (!editor) return false;
    if (!editor.productKey) return true;
    const current = products.find((item) => item.product_key === editor.productKey);
    if (!current) return true;
    return (
      editor.name !== current.name ||
      editor.category !== current.category ||
      editor.description !== current.description ||
      (editor.priceOnEnquiry ? null : Number(editor.price)) !== current.price ||
      editor.unit !== current.unit ||
      editor.priceUnit !== current.price_unit ||
      editor.status !== current.status ||
      (editor.seasonInfo.trim() || null) !== current.season_info ||
      editor.isFeatured !== current.is_featured ||
      editor.isPublished !== current.is_published ||
      Number(editor.quantityStep) !== current.quantity_step ||
      editor.file !== null
    );
  }, [editor, products]);

  const galleryHasChanges = useMemo(() => {
    const orderChanged =
      galleryOrder.join("|") !== gallery.map((image) => image.image_key).join("|");
    const rowChanged = gallery.some((image) => {
      const draft = galleryDrafts[image.image_key];
      return (
        draft &&
        (draft.altText !== image.alt_text ||
          draft.isPublished !== image.is_published ||
          draft.file !== null)
      );
    });
    return orderChanged || rowChanged || pendingGalleryUploads.length > 0;
  }, [gallery, galleryDrafts, galleryOrder, pendingGalleryUploads.length]);

  const noticeBanner = notice && (
    <div
      role={notice.type === "error" ? "alert" : "status"}
      className={`mt-5 flex items-start gap-2 rounded-2xl px-4 py-3.5 text-[14px] ${
        notice.type === "error"
          ? "bg-red-50 text-red-800"
          : "bg-green-50 text-green-800"
      }`}
    >
      {notice.type === "success" && (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{notice.text}</span>
    </div>
  );

  const closeEditor = () => {
    releasePreview(editor?.previewUrl ?? null);
    setEditor(null);
  };

  const updateEditor = <K extends keyof ProductEditor>(
    key: K,
    value: ProductEditor[K]
  ) => {
    setEditor((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
  };

  const selectProductPhoto = (file?: File) => {
    if (!file || !editor) return;
    if (!file.type.startsWith("image/")) {
      setNotice({ type: "error", text: "Choose a valid image file." });
      return;
    }
    releasePreview(editor.previewUrl);
    setEditor({
      ...editor,
      file,
      previewUrl: createPreview(file),
    });
    setNotice(null);
  };

  const handleSaveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || isSavingProduct) return;
    const name = editor.name.trim();
    const quantityStep = Number(editor.quantityStep);
    const price = editor.price.trim() ? Number(editor.price) : null;
    if (!name) {
      setNotice({ type: "error", text: "Enter a product name." });
      return;
    }
    if (!editor.description.trim()) {
      setNotice({ type: "error", text: "Enter a product description." });
      return;
    }
    if (!editor.priceOnEnquiry && (price === null || !Number.isFinite(price) || price < 0)) {
      setNotice({
        type: "error",
        text: "Enter a valid non-negative price or choose Price on enquiry.",
      });
      return;
    }
    if (!editor.unit.trim() || !editor.priceUnit.trim()) {
      setNotice({ type: "error", text: "Select or enter both measurement units." });
      return;
    }
    if (!Number.isFinite(quantityStep) || quantityStep <= 0) {
      setNotice({ type: "error", text: "Quantity step must be greater than zero." });
      return;
    }

    setIsSavingProduct(true);
    setNotice(null);
    const original = editor.productKey
      ? products.find((product) => product.product_key === editor.productKey)
      : undefined;
    let uploaded: UploadedCatalogImage | null = null;
    try {
      if (editor.file) {
        const uploadResult = await uploadCatalogImage(editor.file, "products");
        if (uploadResult.error || !uploadResult.data) {
          throw new Error(`Photo upload failed: ${uploadResult.error ?? "No image URL returned."}`);
        }
        uploaded = uploadResult.data;
      }

      const draft: ProductDraft = {
        name,
        category: editor.category,
        description: editor.description.trim(),
        price: editor.priceOnEnquiry ? null : price,
        unit: editor.unit.trim(),
        price_unit: editor.priceUnit.trim(),
        image_url: uploaded?.url ?? (editor.imageUrl.trim() || null),
        status: editor.status,
        season_info: editor.seasonInfo.trim() || null,
        is_featured: editor.isFeatured,
        quantity_step: quantityStep,
        display_order:
          original?.display_order ??
          (products.reduce((maximum, product) => Math.max(maximum, product.display_order), -1) + 1),
        is_published: editor.isPublished,
        image_storage_bucket: uploaded?.bucket ?? editor.storageBucket,
        image_storage_path: uploaded?.path ?? editor.storagePath,
      };

      const result = editor.productKey
        ? await updateProductByKey(editor.productKey, draft)
        : await createProduct(draft);
      if (result.error || !result.data) {
        if (uploaded) {
          await removeStoredImageIfUnreferenced(uploaded.bucket, uploaded.path);
        }
        throw new Error(result.error ?? "Supabase did not return the saved product.");
      }

      let cleanupWarning: string | null = null;
      if (uploaded && original) {
        cleanupWarning = await removeStoredImageIfUnreferenced(
          original.image_storage_bucket,
          original.image_storage_path
        );
      }
      const savedName = result.data.name;
      closeEditor();
      await loadDashboard();
      const refreshError = await refreshProducts();
      const warnings = [cleanupWarning, refreshError].filter(Boolean).join(" ");
      setNotice({
        type: warnings ? "error" : "success",
        text: warnings
          ? `${savedName} was saved. ${warnings}`
          : `${savedName} saved successfully.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error ? error.message : "The product could not be saved.",
      });
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: CatalogProduct) => {
    if (
      !window.confirm(
        `Delete "${product.name}"? This removes the product record from the public catalogue.`
      )
    ) {
      return;
    }
    setNotice(null);
    try {
      const result = await deleteProductByKey(product.product_key);
      if (result.error) {
        setNotice({ type: "error", text: `Could not delete ${product.name}: ${result.error}` });
        return;
      }
      const cleanupError = await removeStoredImageIfUnreferenced(
        product.image_storage_bucket,
        product.image_storage_path
      );
      await loadDashboard();
      const refreshError = await refreshProducts();
      const warnings = [cleanupError, refreshError].filter(Boolean).join(" ");
      setNotice({
        type: warnings ? "error" : "success",
        text: warnings
          ? `${product.name} was deleted. ${warnings}`
          : `${product.name} deleted successfully.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: `Could not delete ${product.name}: ${
          error instanceof Error ? error.message : "Unexpected error."
        }`,
      });
    }
  };

  const handleLogout = async () => {
    if (
      websiteSettingsDirty &&
      !window.confirm("You have unsaved website settings. Log out anyway?")
    ) {
      return;
    }
    try {
      const error = await logout();
      if (error) {
        setNotice({ type: "error", text: `Could not log out: ${error}` });
        return;
      }
      navigate("/admin/login");
    } catch (error) {
      setNotice({
        type: "error",
        text: `Could not log out: ${
          error instanceof Error ? error.message : "Unexpected error."
        }`,
      });
    }
  };

  const updateGalleryDraft = <K extends keyof GalleryDraft>(
    imageKey: string,
    field: K,
    value: GalleryDraft[K]
  ) => {
    setGalleryDrafts((current) => ({
      ...current,
      [imageKey]: { ...current[imageKey], [field]: value },
    }));
    setNotice(null);
  };

  const selectGalleryReplacement = (imageKey: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice({ type: "error", text: "Choose a valid image file." });
      return;
    }
    const oldPreview = galleryDrafts[imageKey]?.previewUrl ?? null;
    releasePreview(oldPreview);
    updateGalleryDraft(imageKey, "file", file);
    updateGalleryDraft(imageKey, "previewUrl", createPreview(file));
  };

  const selectGalleryUploads = (files: FileList | null) => {
    if (!files) return;
    const validFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (validFiles.length !== files.length) {
      setNotice({ type: "error", text: "Some selected files were not valid images." });
    }
    const selected = validFiles.map((file) => ({
      file,
      previewUrl: createPreview(file),
      altText: "",
    }));
    setPendingGalleryUploads((current) => [...current, ...selected]);
    if (galleryFileInput.current) galleryFileInput.current.value = "";
  };

  const updatePendingGalleryAlt = (index: number, altText: string) => {
    setPendingGalleryUploads((current) =>
      current.map((item, currentIndex) =>
        currentIndex === index ? { ...item, altText } : item
      )
    );
  };

  const removePendingGalleryUpload = (index: number) => {
    setPendingGalleryUploads((current) => {
      const removed = current[index];
      if (removed) releasePreview(removed.previewUrl);
      return current.filter((_, currentIndex) => currentIndex !== index);
    });
  };

  const moveGalleryKey = (imageKey: string, targetIndex: number) => {
    const keys = orderedGallery.map((image) => image.image_key);
    const currentIndex = keys.indexOf(imageKey);
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= keys.length) return;
    keys.splice(currentIndex, 1);
    keys.splice(targetIndex, 0, imageKey);
    setGalleryOrder(keys);
    setNotice(null);
  };

  const handleSaveGallery = async () => {
    if (isSavingGallery) return;
    setIsSavingGallery(true);
    setNotice(null);
    const failures: string[] = [];
    let saved = 0;
    const completedUploads = new Set<PendingGalleryUpload>();

    try {
      for (const image of gallery) {
        const draft = galleryDrafts[image.image_key];
        if (!draft) continue;
        if (!draft.altText.trim()) {
          failures.push(`${image.image_key}: alternative text cannot be empty.`);
          continue;
        }
        const updates: Partial<GalleryImageDraft> = {};
        let uploaded: UploadedCatalogImage | null = null;
        if (draft.file) {
          const upload = await uploadCatalogImage(draft.file, "gallery");
          if (upload.error || !upload.data) {
            failures.push(`${image.alt_text || image.image_key}: ${upload.error ?? "Photo upload failed."}`);
          } else {
            uploaded = upload.data;
            updates.image_url = uploaded.url;
            updates.storage_bucket = uploaded.bucket;
            updates.storage_path = uploaded.path;
          }
        }
        if (draft.altText.trim() !== image.alt_text) {
          updates.alt_text = draft.altText.trim();
        }
        if (draft.isPublished !== image.is_published) {
          updates.is_published = draft.isPublished;
        }
        if (Object.keys(updates).length === 0) continue;

        const result = await updateGalleryImageByKey(image.image_key, updates);
        if (result.error || !result.data) {
          if (uploaded) {
            await removeStoredImageIfUnreferenced(uploaded.bucket, uploaded.path);
          }
          failures.push(`${image.alt_text || image.image_key}: ${result.error ?? "Could not save changes."}`);
          continue;
        }
        saved += 1;
        if (uploaded) {
          const cleanupError = await removeStoredImageIfUnreferenced(
            image.storage_bucket,
            image.storage_path
          );
          if (cleanupError) failures.push(`${image.alt_text}: ${cleanupError}`);
          releasePreview(draft.previewUrl);
        }
      }

      const currentOrder = gallery.map((image) => image.image_key);
      if (galleryOrder.join("|") !== currentOrder.join("|")) {
        const orderResult = await reorderGalleryImages(galleryOrder);
        if (orderResult.error) failures.push(orderResult.error);
        else saved += 1;
      }

      for (const [index, pending] of pendingGalleryUploads.entries()) {
        const altText = pending.altText.trim();
        if (!altText) {
          failures.push(`${pending.file.name}: add alternative text before uploading.`);
          continue;
        }
        const upload = await uploadCatalogImage(pending.file, "gallery");
        if (upload.error || !upload.data) {
          failures.push(`${pending.file.name}: ${upload.error ?? "Photo upload failed."}`);
          continue;
        }
        const createResult = await createGalleryImage({
          image_url: upload.data.url,
          alt_text: altText,
          display_order: gallery.length + index,
          is_published: true,
          storage_bucket: upload.data.bucket,
          storage_path: upload.data.path,
        });
        if (createResult.error || !createResult.data) {
          await removeStoredImageIfUnreferenced(upload.data.bucket, upload.data.path);
          failures.push(`${pending.file.name}: ${createResult.error ?? "Could not add the gallery record."}`);
          continue;
        }
        releasePreview(pending.previewUrl);
        completedUploads.add(pending);
        saved += 1;
      }

      if (saved > 0) await loadDashboard();
      setPendingGalleryUploads((current) =>
        current.filter((pending) => !completedUploads.has(pending))
      );
    } catch (error) {
      failures.push(
        error instanceof Error ? error.message : "An unexpected gallery error occurred."
      );
    } finally {
      setIsSavingGallery(false);
    }

    if (failures.length > 0) {
      setNotice({
        type: "error",
        text: `${saved > 0 ? `${saved} change(s) saved. ` : ""}${failures.join(" ")}`,
      });
    } else if (saved > 0) {
      setNotice({
        type: "success",
        text: `${saved} gallery change${saved === 1 ? "" : "s"} saved successfully.`,
      });
    } else {
      setNotice({ type: "success", text: "There are no gallery changes to save." });
    }
  };

  const handleDeleteGalleryImage = async (image: GalleryImage) => {
    if (!window.confirm("Delete this gallery photograph? The original website assets are never deleted.")) {
      return;
    }
    try {
      const result = await deleteGalleryImageByKey(image.image_key);
      if (result.error) {
        setNotice({
          type: "error",
          text: `Could not remove this gallery record: ${result.error}`,
        });
        return;
      }
      const cleanupError = await removeStoredImageIfUnreferenced(
        image.storage_bucket,
        image.storage_path
      );
      releasePreview(galleryDrafts[image.image_key]?.previewUrl ?? null);
      await loadDashboard();
      setNotice({
        type: cleanupError ? "error" : "success",
        text: cleanupError
          ? `Gallery record removed. ${cleanupError}`
          : "Gallery photograph removed.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: `Could not remove this gallery record: ${
          error instanceof Error ? error.message : "Unexpected error."
        }`,
      });
    }
  };

  const summaryCards = [
    { label: "Total Products", value: products.length, icon: Package, tone: "text-forest-900" },
    {
      label: "Available Products",
      value: products.filter((product) => product.status === "available").length,
      icon: CheckCircle2,
      tone: "text-green-700",
    },
    {
      label: "Out of Stock",
      value: products.filter((product) => product.status === "out_of_stock").length,
      icon: Package,
      tone: "text-red-700",
    },
    {
      label: "Coming Soon",
      value: products.filter((product) => product.status === "coming_soon").length,
      icon: Package,
      tone: "text-orange-700",
    },
    { label: "Gallery Photos", value: gallery.length, icon: ImagePlus, tone: "text-gold" },
  ];

  const tabs: {
    value: DashboardTab;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { value: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { value: "products", label: "Products", icon: Package },
    { value: "gallery", label: "Gallery", icon: ImagePlus },
    { value: "settings", label: "Website Settings", icon: Settings2 },
  ];

  const changeTab = (nextTab: DashboardTab) => {
    if (
      activeTab === "settings" &&
      nextTab !== "settings" &&
      websiteSettingsDirty &&
      !window.confirm("You have unsaved website settings. Leave this section?")
    ) {
      return;
    }
    setActiveTab(nextTab);
  };

  return (
    <div className="admin-dashboard min-h-screen bg-[#F8F7F2] text-[#202B26]">
      <header className="sticky top-0 z-30 bg-[#10382B] text-[#F8F7F2] shadow-[0_10px_28px_rgba(16,56,43,0.18)]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#C3A66B]/50 bg-[#1B5341] text-[#C3A66B]">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <div>
              <p className="font-serif-display text-[18px] leading-tight text-white sm:text-[21px]">
                Mann Organiculture
              </p>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white/60">
                Management dashboard
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            aria-label="Log out"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[#C3A66B]/55 px-4 text-[13px] font-semibold text-[#F8F7F2] transition-colors [transition-duration:250ms] hover:bg-[#C3A66B] hover:text-[#10382B]"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
        <nav
          aria-label="Admin dashboard sections"
          className="mx-auto grid max-w-[1440px] grid-cols-2 gap-2 border-t border-white/10 px-4 py-3 sm:flex sm:flex-wrap sm:px-7 lg:px-10"
        >
          {tabs.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => changeTab(value)}
              aria-current={activeTab === value ? "page" : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-left text-[13px] font-semibold transition-colors [transition-duration:250ms] sm:rounded-full sm:text-[14px] ${
                activeTab === value
                  ? "bg-[#C3A66B] text-[#10382B] shadow-sm"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-9 lg:px-10">
        {noticeBanner}
        {isLoading && (
          <div role="status" className="flex items-center justify-center gap-3 py-16 text-forest-900/65">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading products and gallery...
          </div>
        )}
        {!isLoading && (productError || galleryError) && (
          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-[14px] text-red-800">
            {productError && <p>Products could not be loaded: {productError}</p>}
            {galleryError && <p className={productError ? "mt-2" : ""}>Gallery could not be loaded: {galleryError}</p>}
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="mt-3 min-h-10 rounded-full border border-red-300 px-4 font-semibold"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && activeTab === "dashboard" && (
          <section aria-labelledby="dashboard-title">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Overview
                </p>
                <h1 id="dashboard-title" className="font-serif-display mt-2 text-3xl sm:text-4xl">
                  Your catalogue at a glance
                </h1>
                <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-forest-900/60">
                  Product and gallery updates are saved directly to Supabase and are shown publicly after refresh.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("products")}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest-900 px-5 text-[14px] font-semibold text-cream transition-colors hover:bg-forest-700"
              >
                <Pencil className="h-4 w-4" />
                Manage Products
              </button>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
              {summaryCards.map(({ label, value, icon: Icon, tone }) => (
                <article
                  key={label}
                  className="rounded-[20px] border border-forest-900/8 bg-white p-4 shadow-[0_6px_22px_rgba(15,47,33,0.045)] sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-medium leading-snug text-forest-900/55 sm:text-[13px]">
                      {label}
                    </p>
                    <Icon className={`h-5 w-5 shrink-0 ${tone}`} />
                  </div>
                  <p className="font-serif-display mt-4 text-3xl text-forest-900">{value}</p>
                </article>
              ))}
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">
              <section className="rounded-[22px] border border-forest-900/8 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gold">
                      Catalogue
                    </p>
                    <h2 className="font-serif-display mt-1 text-2xl">Products by category</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("products")}
                    className="min-h-10 rounded-full border border-forest-900/20 px-4 text-[13px] font-semibold hover:bg-sage/40"
                  >
                    View all
                  </button>
                </div>
                <div className="mt-4 divide-y divide-forest-900/8">
                  {PRODUCT_CATEGORIES.map((category) => {
                    const count = products.filter(
                      (product) => product.category === category.value
                    ).length;
                    return (
                      <div
                        key={category.value}
                        className="flex items-center justify-between py-3 text-[14px]"
                      >
                        <span className="text-forest-900/75">{category.label}</span>
                        <span className="rounded-full bg-sage/50 px-3 py-1 font-semibold">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="rounded-[22px] border border-forest-900/8 bg-white p-5 sm:p-6">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gold">
                  Quick actions
                </p>
                <h2 className="font-serif-display mt-1 text-2xl">Keep things up to date</h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditor(createProductEditor());
                      setActiveTab("products");
                    }}
                    className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl bg-sage/35 p-4 text-left transition-colors hover:bg-sage/55"
                  >
                    <Plus className="h-5 w-5" />
                    <span className="text-[14px] font-semibold">Add a product</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("gallery");
                      window.setTimeout(() => galleryFileInput.current?.click(), 0);
                    }}
                    className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl bg-gold/15 p-4 text-left transition-colors hover:bg-gold/25"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[14px] font-semibold">Upload gallery photos</span>
                  </button>
                </div>
                <p className="mt-4 text-[13px] leading-relaxed text-forest-900/55">
                  Only published items appear on public pages. Out-of-stock and coming-soon products remain visible but cannot be ordered.
                </p>
              </section>
            </div>
          </section>
        )}

        {!isLoading && activeTab === "products" && (
          <section aria-labelledby="products-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Product management
                </p>
                <h1 id="products-title" className="font-serif-display mt-2 text-3xl sm:text-4xl">
                  Products <span className="text-[20px] text-forest-900/45">({products.length})</span>
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setEditor(createProductEditor())}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-forest-900 px-5 text-[14px] font-semibold text-cream transition-colors hover:bg-forest-700 sm:w-auto"
              >
                <Plus className="h-4 w-4" />
                Add New Product
              </button>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-[minmax(240px,1fr)_auto]">
              <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-forest-900/12 bg-white px-4">
                <Search className="h-4 w-4 shrink-0 text-forest-900/40" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search product name or description"
                  className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-forest-900/40"
                />
              </label>
              <label className="flex min-h-12 items-center gap-3 rounded-2xl border border-forest-900/12 bg-white px-4 text-[13px] font-medium">
                Category
                <select
                  value={categoryFilter}
                  onChange={(event) =>
                    setCategoryFilter(event.target.value as ProductCategory | "all")
                  }
                  className="min-w-0 flex-1 bg-transparent py-2 text-[14px] outline-none"
                >
                  <option value="all">All categories</option>
                  {PRODUCT_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <article
                  key={product.product_key}
                  className="overflow-hidden rounded-[22px] border border-forest-900/8 bg-white shadow-[0_6px_24px_rgba(15,47,33,0.05)]"
                >
                  <div className="flex gap-4 p-4 sm:p-5">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-sage/35 sm:h-28 sm:w-28">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-forest-900/35">
                          <ImagePlus className="h-7 w-7" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-serif-display break-words text-[21px] leading-tight">
                            {product.name}
                          </h2>
                          <p className="mt-1 text-[12px] text-forest-900/50">
                            {CATEGORY_LABEL[product.category]}
                          </p>
                        </div>
                        {!product.is_published && (
                          <span className="rounded-full bg-forest-900/8 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-forest-900/60">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-[14px] font-semibold">
                        {product.price === null
                          ? "Price on enquiry"
                          : `${formatPrice(product.price)} / ${product.price_unit}`}
                      </p>
                      <div className="mt-2">
                        <StatusBadge status={product.status} />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 border-t border-forest-900/8 bg-[#fbfaf6] p-3 sm:px-5">
                    <button
                      type="button"
                      onClick={() => setEditor(createProductEditor(product))}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-forest-900 px-4 text-[13px] font-semibold text-cream hover:bg-forest-700"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit Product
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(product)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-red-200 text-red-700 transition-colors hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {filteredProducts.length === 0 && (
              <p className="mt-8 rounded-2xl bg-white px-5 py-8 text-center text-[14px] text-forest-900/55">
                {products.length === 0
                  ? "No products were returned from Supabase."
                  : "No products match this search and category."}
              </p>
            )}
          </section>
        )}

        {!isLoading && activeTab === "gallery" && (
          <section aria-labelledby="gallery-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Gallery management
                </p>
                <h1 id="gallery-title" className="font-serif-display mt-2 text-3xl sm:text-4xl">
                  Gallery <span className="text-[20px] text-forest-900/45">({gallery.length})</span>
                </h1>
                <p className="mt-2 max-w-2xl text-[14px] text-forest-900/60">
                  Replace or upload compressed photos, add alt text, publish or hide images, and rearrange their order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSaveGallery()}
                disabled={!galleryHasChanges || isSavingGallery}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-forest-900 px-5 text-[14px] font-semibold text-cream transition-colors hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {isSavingGallery ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {isSavingGallery ? "Saving..." : "Save Gallery Changes"}
              </button>
            </div>

            <div className="mt-5 rounded-[22px] border border-dashed border-forest-900/25 bg-white p-5 sm:p-6">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-serif-display text-[21px]">Upload new photographs</h2>
                  <p className="mt-1 text-[13px] text-forest-900/55">
                    Select multiple images from your device. Images are compressed before upload.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => galleryFileInput.current?.click()}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-forest-900/20 px-5 text-[14px] font-semibold hover:bg-sage/35 sm:w-auto"
                >
                  <ImagePlus className="h-4 w-4" />
                  Choose Photos
                </button>
                <input
                  ref={galleryFileInput}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(event) => selectGalleryUploads(event.target.files)}
                />
              </div>

              {pendingGalleryUploads.length > 0 && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pendingGalleryUploads.map((pending, index) => (
                    <div
                      key={`${pending.file.name}-${index}`}
                      className="flex gap-3 rounded-2xl bg-[#f8f7f1] p-3"
                    >
                      <img
                        src={pending.previewUrl}
                        alt=""
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium">{pending.file.name}</p>
                        <input
                          value={pending.altText}
                          onChange={(event) => updatePendingGalleryAlt(index, event.target.value)}
                          placeholder="Alternative text"
                          aria-label={`Alternative text for ${pending.file.name}`}
                          className="mt-2 min-h-10 w-full rounded-lg border border-forest-900/15 bg-white px-3 text-[13px]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removePendingGalleryUpload(index)}
                        aria-label={`Remove ${pending.file.name} from upload list`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-forest-900/55 hover:bg-red-50 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {orderedGallery.map((image, index) => {
                const draft = galleryDrafts[image.image_key];
                const previewUrl = draft?.previewUrl || image.image_url;
                return (
                  <article
                    key={image.image_key}
                    draggable
                    onDragStart={() => setDraggedImageKey(image.image_key)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (draggedImageKey) moveGalleryKey(draggedImageKey, index);
                      setDraggedImageKey(null);
                    }}
                    onDragEnd={() => setDraggedImageKey(null)}
                    className={`overflow-hidden rounded-[22px] border bg-white shadow-[0_6px_24px_rgba(15,47,33,0.05)] ${
                      draggedImageKey === image.image_key
                        ? "border-gold opacity-60"
                        : "border-forest-900/8"
                    }`}
                  >
                    <div className="relative h-52 bg-sage/35">
                      <img
                        src={previewUrl}
                        alt={draft?.altText ?? image.alt_text}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-forest-950/75 px-3 py-1 text-[11px] font-semibold text-white">
                        Photo {index + 1}
                      </span>
                      {!image.is_published && (
                        <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold">
                          Hidden
                        </span>
                      )}
                    </div>
                    <div className="space-y-3 p-4">
                      <label className="block text-[12px] font-semibold text-forest-900/60">
                        Alternative text
                        <input
                          value={draft?.altText ?? image.alt_text}
                          onChange={(event) =>
                            updateGalleryDraft(image.image_key, "altText", event.target.value)
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-[#f8f7f1] px-3 text-[13px] font-medium">
                        <input
                          type="checkbox"
                          checked={draft?.isPublished ?? image.is_published}
                          onChange={(event) =>
                            updateGalleryDraft(image.image_key, "isPublished", event.target.checked)
                          }
                          className="h-4 w-4 accent-forest-900"
                        />
                        Published on website
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-forest-900/20 px-3 text-[13px] font-semibold hover:bg-sage/35">
                          <ImagePlus className="h-4 w-4" />
                          {draft?.file ? "Replace selected" : "Replace photo"}
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(event) =>
                              selectGalleryReplacement(image.image_key, event.target.files?.[0])
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => moveGalleryKey(image.image_key, index - 1)}
                          disabled={index === 0}
                          aria-label={`Move photo ${index + 1} up`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-forest-900/20 disabled:opacity-35"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveGalleryKey(image.image_key, index + 1)}
                          disabled={index === orderedGallery.length - 1}
                          aria-label={`Move photo ${index + 1} down`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-forest-900/20 disabled:opacity-35"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteGalleryImage(image)}
                          aria-label={`Delete gallery photo ${index + 1}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {gallery.length === 0 && !galleryError && (
              <p className="mt-6 rounded-2xl bg-white px-5 py-8 text-center text-[14px] text-forest-900/55">
                No gallery records were returned from Supabase.
              </p>
            )}
          </section>
        )}

        <div hidden={activeTab !== "settings"}>
          <WebsiteSettingsPanel onDirtyChange={setWebsiteSettingsDirty} />
        </div>

      </main>

      {editor && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-forest-950/50 sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSavingProduct) closeEditor();
          }}
        >
          <form
            onSubmit={(event) => void handleSaveProduct(event)}
            className="flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[26px] bg-cream shadow-[0_22px_80px_rgba(15,47,33,0.3)] sm:max-h-[92dvh] sm:rounded-[26px]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-forest-900/10 px-5 py-4 sm:px-7">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Product details
                </p>
                <h2 className="font-serif-display mt-1 text-[25px]">
                  {editor.productKey ? "Edit Product" : "Add New Product"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                disabled={isSavingProduct}
                aria-label="Close product editor"
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-forest-900/8"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-5 sm:px-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-[13px] font-medium text-forest-900/70">
                  Product name
                  <input
                    required
                    value={editor.name}
                    onChange={(event) => updateEditor("name", event.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block text-[13px] font-medium text-forest-900/70">
                  Category
                  <select
                    value={editor.category}
                    onChange={(event) =>
                      updateEditor("category", event.target.value as ProductCategory)
                    }
                    className={INPUT_CLASS}
                  >
                    {PRODUCT_CATEGORIES.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="mt-4 block text-[13px] font-medium text-forest-900/70">
                Description
                <textarea
                  required
                  rows={3}
                  value={editor.description}
                  onChange={(event) => updateEditor("description", event.target.value)}
                  className={`${INPUT_CLASS} resize-y`}
                />
              </label>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-medium text-forest-900/70">
                    Price (₹)
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      disabled={editor.priceOnEnquiry}
                      value={editor.price}
                      onChange={(event) => updateEditor("price", event.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white px-3 text-[13px] font-medium">
                    <input
                      type="checkbox"
                      checked={editor.priceOnEnquiry}
                      onChange={(event) => updateEditor("priceOnEnquiry", event.target.checked)}
                      className="h-4 w-4 accent-forest-900"
                    />
                    Price on enquiry (save as NULL)
                  </label>
                </div>
                <div className="grid gap-3">
                  <UnitPicker
                    label="Selling unit"
                    value={editor.unit}
                    options={unitOptions}
                    onChange={(value) => updateEditor("unit", value)}
                  />
                  <UnitPicker
                    label="Price unit / pack size"
                    value={editor.priceUnit}
                    options={unitOptions}
                    onChange={(value) => updateEditor("priceUnit", value)}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-[13px] font-medium text-forest-900/70">
                  Availability
                  <select
                    value={editor.status}
                    onChange={(event) =>
                      updateEditor("status", event.target.value as AvailabilityStatus)
                    }
                    className={`${INPUT_CLASS} font-semibold ${STATUS_CLASS[editor.status]}`}
                  >
                    {Object.entries(STATUS_LABEL).map(([status, label]) => (
                      <option key={status} value={status}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[13px] font-medium text-forest-900/70">
                  Quantity increment
                  <input
                    type="number"
                    min="0.001"
                    step="any"
                    value={editor.quantityStep}
                    onChange={(event) => updateEditor("quantityStep", event.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="mt-4 block text-[13px] font-medium text-forest-900/70">
                Seasonal information (optional)
                <input
                  value={editor.seasonInfo}
                  onChange={(event) => updateEditor("seasonInfo", event.target.value)}
                  className={INPUT_CLASS}
                  placeholder="e.g. Winter Season"
                />
              </label>

              <div className="mt-4 flex flex-wrap gap-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white px-3 text-[13px] font-medium">
                  <input
                    type="checkbox"
                    checked={editor.isFeatured}
                    onChange={(event) => updateEditor("isFeatured", event.target.checked)}
                    className="h-4 w-4 accent-forest-900"
                  />
                  Featured product
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white px-3 text-[13px] font-medium">
                  <input
                    type="checkbox"
                    checked={editor.isPublished}
                    onChange={(event) => updateEditor("isPublished", event.target.checked)}
                    className="h-4 w-4 accent-forest-900"
                  />
                  Published on website
                </label>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-[180px_1fr]">
                <div className="aspect-square overflow-hidden rounded-2xl bg-sage/35">
                  {(editor.previewUrl || editor.imageUrl) ? (
                    <img
                      src={editor.previewUrl || editor.imageUrl}
                      alt={editor.name || "Product photo preview"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-forest-900/40">
                      <ImagePlus className="h-8 w-8" />
                      <span className="text-[12px]">Photo preview</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-[14px] font-semibold">Product photograph</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-forest-900/55">
                    Choose a photo from your device. It will be compressed and uploaded when you save.
                  </p>
                  <label className="mt-4 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-forest-900/20 px-4 text-[14px] font-semibold hover:bg-sage/35 sm:w-fit">
                    <ImagePlus className="h-4 w-4" />
                    {editor.file ? "Choose a different photo" : "Choose photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => selectProductPhoto(event.target.files?.[0])}
                    />
                  </label>
                  {editor.file && (
                    <p className="mt-2 break-all text-[12px] text-forest-900/50">
                      Preview only until saved: {editor.file.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-forest-900/10 bg-cream px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
              <button
                type="button"
                onClick={closeEditor}
                disabled={isSavingProduct}
                className="min-h-12 rounded-full border border-forest-900/20 px-6 text-[14px] font-semibold hover:bg-forest-900/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingProduct || !productHasChanges}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest-900 px-6 text-[14px] font-semibold text-cream hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingProduct ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {isSavingProduct
                  ? "Saving..."
                  : editor.productKey
                    ? "Save Changes"
                    : "Add Product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
