import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckCircle2,
  Clock3,
  Globe2,
  LoaderCircle,
  MapPin,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSiteSettings } from "../../context/SiteSettingsContext";
import {
  addDeliveryPinCodes,
  deleteDeliveryPinCode,
  deleteFarmPlotFeature,
  deleteFarmPlotOption,
  fetchAdminDeliveryPinCodes,
  fetchBusinessHours,
  fetchFarmPlotFeatures,
  fetchFarmPlotOptions,
  fetchWebsiteSettings,
  saveBusinessHours,
  saveFarmPlotFeature,
  saveFarmPlotOption,
  updateWebsiteSettings,
  type BusinessHours,
  type DeliveryPinCode,
  type FarmPlotFeature,
  type FarmPlotOption,
  type WebsiteSettings,
  type WebsiteSettingsUpdate,
} from "../../lib/supabase";

type SettingsTab = "contact" | "orders" | "content" | "farm";
type Notice = { kind: "success" | "error"; message: string };
type DirtySection = SettingsTab;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const INPUT_CLASS =
  "mt-2 min-h-11 w-full rounded-xl border border-[#10382B]/15 bg-white px-3.5 py-2.5 text-[14px] text-[#202B26] outline-none transition focus:border-[#C3A66B] focus:ring-2 focus:ring-[#C3A66B]/20";
const TEXTAREA_CLASS =
  "mt-2 w-full rounded-xl border border-[#10382B]/15 bg-white px-3.5 py-3 text-[14px] leading-relaxed text-[#202B26] outline-none transition focus:border-[#C3A66B] focus:ring-2 focus:ring-[#C3A66B]/20";

const SETTINGS_TABS: { id: SettingsTab; label: string; icon: typeof Settings2 }[] = [
  { id: "contact", label: "Contact", icon: MapPin },
  { id: "orders", label: "Orders", icon: Clock3 },
  { id: "content", label: "Website content", icon: Globe2 },
  { id: "farm", label: "Farm plots", icon: Settings2 },
];

function Field({
  label,
  children,
  help,
}: {
  label: string;
  children: ReactNode;
  help?: string;
}) {
  return (
    <label className="block text-[13px] font-semibold text-forest-900/75">
      {label}
      {children}
      {help && <span className="mt-1.5 block text-[12px] font-normal text-forest-900/50">{help}</span>}
    </label>
  );
}

function SaveButton({ busy, label = "Save changes" }: { busy: boolean; label?: string }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#10382B] px-6 text-[14px] font-semibold text-white shadow-sm transition-colors [transition-duration:250ms] hover:bg-[#1B5341] disabled:cursor-wait disabled:opacity-60"
    >
      {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
      {busy ? "Saving..." : label}
    </button>
  );
}

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors [transition-duration:250ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C3A66B] ${
        checked ? "bg-[#1B5341]" : "bg-[#202B26]/20"
      }`}
    >
      <span
        className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform [transition-duration:250ms] ${
          checked ? "translate-x-[22px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

function normalizePhone(value: string) {
  return value.replace(/[\s()-]/g, "");
}

function isPhoneValid(value: string) {
  return /^[+]?[1-9][0-9]{7,14}$/.test(normalizePhone(value));
}

function isInstagramUrlValid(value: string) {
  return /^https:\/\/(www\.)?instagram\.com([/?#]\S*)?$/i.test(value.trim());
}

function isGoogleMapsUrlValid(value: string, embedded: boolean) {
  const url = value.trim();
  return embedded
    ? /^https:\/\/www\.google\.com\/maps([/?#]\S*)?$/i.test(url)
    : /^https:\/\/(maps\.app\.goo\.gl\/\S+|maps\.google\.com([/?#]\S*)?|www\.google\.com\/maps([/?#]\S*)?)$/i.test(
        url
      );
}

function toHoursRows(hours: BusinessHours[] | null): BusinessHours[] {
  return DAYS.map((_, day) => {
    const saved = hours?.find((row) => row.day_of_week === day);
    return (
      saved ?? {
        day_of_week: day,
        is_closed: false,
        opens_at: null,
        closes_at: null,
      }
    );
  });
}

function makeDraftKey(prefix: string) {
  return `draft-${prefix}-${crypto.randomUUID()}`;
}

export default function WebsiteSettingsPanel({
  onDirtyChange,
}: {
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const {
    status: publicSettingsStatus,
    error: publicSettingsError,
    refreshSettings,
  } = useSiteSettings();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("contact");
  const [settingsDraft, setSettingsDraft] = useState<WebsiteSettings | null>(null);
  const [hoursDraft, setHoursDraft] = useState<BusinessHours[]>(toHoursRows(null));
  const [pinCodes, setPinCodes] = useState<DeliveryPinCode[]>([]);
  const [pinLoading, setPinLoading] = useState(true);
  const [pinError, setPinError] = useState<string | null>(null);
  const [plotDrafts, setPlotDrafts] = useState<FarmPlotOption[]>([]);
  const [featureDrafts, setFeatureDrafts] = useState<FarmPlotFeature[]>([]);
  const [removedPlotKeys, setRemovedPlotKeys] = useState<string[]>([]);
  const [removedFeatureKeys, setRemovedFeatureKeys] = useState<string[]>([]);
  const [dirtySections, setDirtySections] = useState<Set<DirtySection>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [newPinCode, setNewPinCode] = useState("");
  const [pinBusy, setPinBusy] = useState(false);

  const dirty = dirtySections.size > 0;
  const markDirty = useCallback((section: DirtySection) => {
    setDirtySections((current) => new Set(current).add(section));
    setNotice(null);
    setError(null);
  }, []);
  const clearDirty = (section: DirtySection) => {
    setDirtySections((current) => {
      const next = new Set(current);
      next.delete(section);
      return next;
    });
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [settingsResult, hoursResult, plotsResult, featuresResult] =
        await Promise.all([
          fetchWebsiteSettings(),
          fetchBusinessHours(),
          fetchFarmPlotOptions(),
          fetchFarmPlotFeatures(),
        ]);
      const errors = [
        settingsResult.error,
        hoursResult.error,
        plotsResult.error,
        featuresResult.error,
      ].filter((message): message is string => message !== null);
      if (settingsResult.data) setSettingsDraft(settingsResult.data);
      if (hoursResult.data) setHoursDraft(toHoursRows(hoursResult.data));
      if (plotsResult.data) setPlotDrafts(plotsResult.data);
      if (featuresResult.data) setFeatureDrafts(featuresResult.data);
      if (errors.length > 0) setError(errors.join(" "));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Website settings could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPinCodes = useCallback(async () => {
    if (authLoading || !isAuthenticated) return;
    setPinLoading(true);
    setPinError(null);
    try {
      const result = await fetchAdminDeliveryPinCodes();
      if (result.error || !result.data) {
        setPinError(result.error ?? "Delivery areas could not be loaded.");
        return;
      }
      setPinCodes(result.data);
    } catch (loadError) {
      setPinError(
        loadError instanceof Error
          ? loadError.message
          : "Delivery areas could not be loaded."
      );
    } finally {
      setPinLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setPinCodes([]);
      setPinLoading(false);
      setPinError("Sign in as the authorized administrator to manage delivery areas.");
      return;
    }
    void loadPinCodes();
  }, [authLoading, isAuthenticated, loadPinCodes]);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [dirty]);

  const updateSetting = <K extends keyof WebsiteSettings>(
    key: K,
    value: WebsiteSettings[K],
    section: DirtySection
  ) => {
    setSettingsDraft((current) => (current ? { ...current, [key]: value } : current));
    markDirty(section);
  };

  const saveSettingsFields = async (
    section: DirtySection,
    updates: WebsiteSettingsUpdate,
    successMessage: string
  ) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const result = await updateWebsiteSettings(updates);
      if (result.error || !result.data) {
        setError(result.error ?? "Website settings were not saved.");
        return false;
      }
      setSettingsDraft((current) => (current ? { ...current, ...updates } : result.data));
      const refreshError = await refreshSettings();
      clearDirty(section);
      setNotice({
        kind: refreshError ? "error" : "success",
        message: refreshError
          ? `${successMessage} The public settings refresh failed: ${refreshError}`
          : successMessage,
      });
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Website settings could not be saved.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settingsDraft) return;
    const phoneNumber = normalizePhone(settingsDraft.phone_number);
    const whatsappNumber = normalizePhone(settingsDraft.whatsapp_number);
    if (!isPhoneValid(phoneNumber) || !isPhoneValid(whatsappNumber)) {
      setError("Enter both phone numbers with a country code, using digits and an optional leading +.");
      return;
    }
    if (settingsDraft.public_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settingsDraft.public_email)) {
      setError("Enter a valid public email address or leave the field blank.");
      return;
    }
    if (!isInstagramUrlValid(settingsDraft.instagram_url)) {
      setError("Instagram must be an HTTPS URL on instagram.com.");
      return;
    }
    if (
      !isGoogleMapsUrlValid(settingsDraft.map_directions_url, false) ||
      !isGoogleMapsUrlValid(settingsDraft.map_embed_url, true)
    ) {
      setError("Use a supported HTTPS Google Maps link for directions and an HTTPS Google Maps embed URL.");
      return;
    }
    for (const row of hoursDraft) {
      if (row.is_closed) continue;
      if ((row.opens_at && !row.closes_at) || (!row.opens_at && row.closes_at)) {
        setError(`Set both opening and closing times for ${DAYS[row.day_of_week]}, or leave both blank.`);
        return;
      }
      if (row.opens_at && row.closes_at && row.opens_at >= row.closes_at) {
        setError(`Closing time must be later than opening time for ${DAYS[row.day_of_week]}.`);
        return;
      }
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updates: WebsiteSettingsUpdate = {
        phone_number: phoneNumber,
        phone_display: settingsDraft.phone_display.trim(),
        whatsapp_number: whatsappNumber,
        public_email: settingsDraft.public_email?.trim() || null,
        instagram_url: settingsDraft.instagram_url.trim(),
        map_location: settingsDraft.map_location.trim(),
        map_plus_code: settingsDraft.map_plus_code.trim(),
        map_directions_url: settingsDraft.map_directions_url.trim(),
        map_embed_url: settingsDraft.map_embed_url.trim(),
      };
      const settingsResult = await updateWebsiteSettings(updates);
      if (settingsResult.error || !settingsResult.data) {
        setError(settingsResult.error ?? "Contact settings could not be saved.");
        return;
      }
      const hoursResult = await saveBusinessHours(
        hoursDraft.map((row) => ({
          ...row,
          opens_at: row.is_closed ? null : row.opens_at,
          closes_at: row.is_closed ? null : row.closes_at,
        }))
      );
      if (hoursResult.error) {
        setSettingsDraft((current) => (current ? { ...current, ...updates } : current));
        setError(`Contact details were saved, but business hours were not: ${hoursResult.error}`);
        return;
      }
      setSettingsDraft((current) => (current ? { ...current, ...updates } : current));
      setHoursDraft(toHoursRows(hoursResult.data));
      const refreshError = await refreshSettings();
      clearDirty("contact");
      setNotice({
        kind: refreshError ? "error" : "success",
        message: refreshError
          ? `Contact settings were saved, but the public refresh failed: ${refreshError}`
          : "Contact settings and business hours saved.",
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Contact settings could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOrders = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settingsDraft) return;
    if (!isPhoneValid(settingsDraft.order_whatsapp_number)) {
      setError("Enter the order WhatsApp number with a country code.");
      return;
    }
    const amount = settingsDraft.minimum_order_amount_inr;
    if (settingsDraft.minimum_order_enabled && (amount === null || amount <= 0)) {
      setError("Set a minimum order amount greater than ₹0 before enabling the minimum.");
      return;
    }
    await saveSettingsFields(
      "orders",
      {
        order_whatsapp_number: normalizePhone(settingsDraft.order_whatsapp_number),
        custom_order_message: settingsDraft.custom_order_message?.trim() || null,
        minimum_order_amount_inr: amount,
        minimum_order_enabled: settingsDraft.minimum_order_enabled,
      },
      "Order settings saved."
    );
  };

  const handleSaveContent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settingsDraft) return;
    await saveSettingsFields(
      "content",
      {
        homepage_headline: settingsDraft.homepage_headline.trim(),
        homepage_description: settingsDraft.homepage_description.trim(),
        homepage_button_text: settingsDraft.homepage_button_text.trim(),
        about_heading: settingsDraft.about_heading.trim(),
        about_description: settingsDraft.about_description.trim(),
      },
      "Website content saved."
    );
  };

  const handleSaveFarm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const visiblePlots = plotDrafts.filter((plot) => !removedPlotKeys.includes(plot.plot_key));
    const visibleFeatures = featureDrafts.filter(
      (feature) => !removedFeatureKeys.includes(feature.feature_key)
    );
    if (visiblePlots.some((plot) => !plot.heading.trim())) {
      setError("Every farm plot needs a name before it can be saved.");
      return;
    }
    if (visibleFeatures.some((feature) => !feature.heading.trim() || !feature.description.trim())) {
      setError("Every farm plot feature needs both a heading and a description.");
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const savedPlots: FarmPlotOption[] = [];
      for (const [index, plot] of visiblePlots.entries()) {
        const result = await saveFarmPlotOption({
          ...plot,
          plot_key: plot.plot_key.replace(/^draft-/, ""),
          heading: plot.heading.trim(),
          description: plot.description?.trim() || null,
          rental_duration: plot.rental_duration?.trim() || null,
          display_order: index,
        });
        if (result.error || !result.data) {
          setError(`Farm plot changes may be partially saved. ${result.error ?? "A plot could not be saved."}`);
          return;
        }
        savedPlots.push(result.data);
      }

      const savedFeatures: FarmPlotFeature[] = [];
      for (const [index, feature] of visibleFeatures.entries()) {
        const result = await saveFarmPlotFeature({
          ...feature,
          feature_key: feature.feature_key.replace(/^draft-/, ""),
          heading: feature.heading.trim(),
          description: feature.description.trim(),
          display_order: index,
        });
        if (result.error || !result.data) {
          setError(`Farm plot changes may be partially saved. ${result.error ?? "A feature could not be saved."}`);
          return;
        }
        savedFeatures.push(result.data);
      }

      for (const plotKey of removedPlotKeys) {
        const result = await deleteFarmPlotOption(plotKey);
        if (result.error) {
          setError(`Some farm plot changes were saved, but a plot was not removed: ${result.error}`);
          return;
        }
      }
      for (const featureKey of removedFeatureKeys) {
        const result = await deleteFarmPlotFeature(featureKey);
        if (result.error) {
          setError(`Some farm plot changes were saved, but a feature was not removed: ${result.error}`);
          return;
        }
      }
      setPlotDrafts(savedPlots);
      setFeatureDrafts(savedFeatures);
      setRemovedPlotKeys([]);
      setRemovedFeatureKeys([]);
      const refreshError = await refreshSettings();
      clearDirty("farm");
      setNotice({
        kind: refreshError ? "error" : "success",
        message: refreshError
          ? `Farm plot settings were saved, but the public refresh failed: ${refreshError}`
          : "Farm plot options and features saved.",
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? `Farm plot changes may be partially saved. ${saveError.message}`
          : "Farm plot changes may be partially saved."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddPins = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinError(null);
    const requestedPins = newPinCode.split(/[,\s;]+/).filter(Boolean);
    if (requestedPins.length === 0) {
      setPinError("Enter one or more six-digit Indian PIN codes.");
      return;
    }
    if (requestedPins.some((pinCode) => !/^[1-9][0-9]{5}$/.test(pinCode))) {
      setPinError("Every delivery area must be a valid six-digit Indian PIN code.");
      return;
    }
    if (new Set(requestedPins).size !== requestedPins.length) {
      setPinError("Remove duplicate PIN codes from your entry before saving.");
      return;
    }
    const existingPins = new Set(pinCodes.map((pin) => pin.pin_code));
    if (requestedPins.some((pinCode) => existingPins.has(pinCode))) {
      setPinError("One or more PIN codes are already in your delivery areas.");
      return;
    }
    if (authLoading || !isAuthenticated) {
      setPinError("Your admin session is not ready. Sign in again before managing delivery areas.");
      return;
    }
    setPinBusy(true);
    try {
      const result = await addDeliveryPinCodes(requestedPins);
      if (result.error || !result.data) {
        setPinError(result.error ?? "The delivery areas could not be added.");
        return;
      }
      setPinCodes((current) =>
        [...current, ...result.data!].sort((a, b) => a.pin_code.localeCompare(b.pin_code))
      );
      setNewPinCode("");
      setNotice({
        kind: "success",
        message: `${requestedPins.length} delivery area${requestedPins.length === 1 ? "" : "s"} added.`,
      });
    } catch (addError) {
      setPinError(
        addError instanceof Error ? addError.message : "The delivery areas could not be added."
      );
    } finally {
      setPinBusy(false);
    }
  };

  const handleRemovePin = async (pinCode: string) => {
    if (!window.confirm(`Remove delivery for PIN code ${pinCode}?`)) return;
    if (authLoading || !isAuthenticated) {
      setPinError("Your admin session is not ready. Sign in again before managing delivery areas.");
      return;
    }
    setPinBusy(true);
    setPinError(null);
    try {
      const result = await deleteDeliveryPinCode(pinCode);
      if (result.error) {
        setPinError(result.error);
        return;
      }
      setPinCodes((current) => current.filter((pin) => pin.pin_code !== pinCode));
      setNotice({ kind: "success", message: `Delivery area ${pinCode} removed.` });
    } catch (removeError) {
      setPinError(
        removeError instanceof Error
          ? removeError.message
          : "The delivery area could not be removed."
      );
    } finally {
      setPinBusy(false);
    }
  };

  const updateHour = (day: number, patch: Partial<BusinessHours>) => {
    setHoursDraft((current) =>
      current.map((row) => (row.day_of_week === day ? { ...row, ...patch } : row))
    );
    markDirty("contact");
  };

  const updatePlot = <K extends keyof FarmPlotOption>(
    plotKey: string,
    key: K,
    value: FarmPlotOption[K]
  ) => {
    setPlotDrafts((current) =>
      current.map((plot) => (plot.plot_key === plotKey ? { ...plot, [key]: value } : plot))
    );
    markDirty("farm");
  };

  const updateFeature = <K extends keyof FarmPlotFeature>(
    featureKey: string,
    key: K,
    value: FarmPlotFeature[K]
  ) => {
    setFeatureDrafts((current) =>
      current.map((feature) =>
        feature.feature_key === featureKey ? { ...feature, [key]: value } : feature
      )
    );
    markDirty("farm");
  };

  const addPlotDraft = () => {
    setPlotDrafts((current) => [
      ...current,
      {
        plot_key: makeDraftKey("plot"),
        heading: "",
        description: null,
        rental_price_inr: null,
        rental_duration: null,
        display_order: current.length,
        is_available: true,
      },
    ]);
    markDirty("farm");
  };

  const addFeatureDraft = () => {
    setFeatureDrafts((current) => [
      ...current,
      {
        feature_key: makeDraftKey("feature"),
        heading: "",
        description: "",
        display_order: current.length,
      },
    ]);
    markDirty("farm");
  };

  const removePlotDraft = (plot: FarmPlotOption) => {
    if (plot.plot_key.startsWith("draft-")) {
      setPlotDrafts((current) => current.filter((item) => item.plot_key !== plot.plot_key));
    } else {
      setRemovedPlotKeys((current) => [...new Set([...current, plot.plot_key])]);
    }
    markDirty("farm");
  };

  const removeFeatureDraft = (feature: FarmPlotFeature) => {
    if (feature.feature_key.startsWith("draft-")) {
      setFeatureDrafts((current) =>
        current.filter((item) => item.feature_key !== feature.feature_key)
      );
    } else {
      setRemovedFeatureKeys((current) => [...new Set([...current, feature.feature_key])]);
    }
    markDirty("farm");
  };

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-16 text-forest-900/65">
        <LoaderCircle className="h-5 w-5 animate-spin" />
        Loading website settings...
      </div>
    );
  }

  const visiblePlots = plotDrafts.filter((plot) => !removedPlotKeys.includes(plot.plot_key));
  const visibleFeatures = featureDrafts.filter(
    (feature) => !removedFeatureKeys.includes(feature.feature_key)
  );

  return (
    <section className="admin-settings space-y-6" aria-labelledby="website-settings-title">
      <div className="rounded-[22px] border border-[#10382B]/10 bg-white p-5 shadow-[0_12px_36px_rgba(16,56,43,0.07)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold">
              Website configuration
            </p>
            <h1
              id="website-settings-title"
              className="font-serif-display mt-2 text-[30px] leading-tight text-forest-900 sm:text-[38px]"
            >
              Manage your website
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-forest-900/60">
              Update public details and ordering rules. Changes appear on the website after saving.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-sage/45 px-3.5 py-2 text-[12px] font-semibold text-forest-900">
            <ShieldCheck className="h-4 w-4" />
            Admin only
          </span>
        </div>

        {(error || publicSettingsStatus === "error") && (
          <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
            {error ?? publicSettingsError}
            {publicSettingsStatus === "error" && !error && (
              <span className="mt-1 block">
                The public site will use its existing content fallback; placing orders is paused until settings load.
              </span>
            )}
          </div>
        )}
        {notice && (
          <div
            role={notice.kind === "error" ? "alert" : "status"}
            className={`mt-5 flex items-start gap-2 rounded-xl px-4 py-3 text-[13px] ${
              notice.kind === "success"
                ? "border border-green-200 bg-green-50 text-green-800"
                : "border border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            {notice.message}
          </div>
        )}

        <div className="mt-6 grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
          <nav
            aria-label="Website settings sections"
            className="grid grid-cols-2 gap-2 rounded-2xl bg-[#10382B] p-2 shadow-[0_10px_28px_rgba(16,56,43,0.12)] sm:grid-cols-4 lg:flex lg:flex-col"
          >
            {SETTINGS_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={activeTab === id ? "page" : undefined}
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-left text-[13px] font-semibold transition-colors [transition-duration:250ms] ${
                  activeTab === id
                    ? "bg-[#C3A66B] text-[#10382B] shadow-sm"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {dirtySections.has(id) && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-[#C3A66B]" aria-label="Unsaved changes" />
                )}
              </button>
            ))}
          </nav>

          <div className="min-w-0 rounded-2xl border border-[#10382B]/8 bg-[#F8F7F2] p-4 sm:p-6">
            {!settingsDraft && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[14px] text-amber-900">
                Settings could not be loaded. Confirm the Supabase connection and that the migration tables are available, then try again.
                <button
                  type="button"
                  onClick={() => void loadSettings()}
                  className="ml-2 font-semibold underline underline-offset-2"
                >
                  Try again
                </button>
              </div>
            )}

            {settingsDraft && activeTab === "contact" && (
              <form onSubmit={handleSaveContact} className="space-y-6">
                <div>
                  <h2 className="font-serif-display text-[25px] text-forest-900">Contact details</h2>
                  <p className="mt-1 text-[13px] text-forest-900/55">
                    These details appear in the website header, footer and contact section.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Phone number" help="Include the country calling code, for example +91.">
                    <input
                      required
                      type="tel"
                      autoComplete="tel"
                      value={settingsDraft.phone_number}
                      onChange={(event) => updateSetting("phone_number", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Phone display format">
                    <input
                      required
                      value={settingsDraft.phone_display}
                      onChange={(event) => updateSetting("phone_display", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="WhatsApp number" help="Used by general enquiry links.">
                    <input
                      required
                      type="tel"
                      value={settingsDraft.whatsapp_number}
                      onChange={(event) => updateSetting("whatsapp_number", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Public email address">
                    <input
                      type="email"
                      value={settingsDraft.public_email ?? ""}
                      onChange={(event) => updateSetting("public_email", event.target.value || null, "contact")}
                      className={INPUT_CLASS}
                      placeholder="name@example.com"
                    />
                  </Field>
                  <Field label="Instagram profile URL" help="HTTPS link to instagram.com only.">
                    <input
                      required
                      type="url"
                      value={settingsDraft.instagram_url}
                      onChange={(event) => updateSetting("instagram_url", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Google Maps location / address">
                    <input
                      required
                      value={settingsDraft.map_location}
                      onChange={(event) => updateSetting("map_location", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Google Maps Plus Code">
                    <input
                      required
                      value={settingsDraft.map_plus_code}
                      onChange={(event) => updateSetting("map_plus_code", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Google Maps directions link" help="Use maps.app.goo.gl or an official Google Maps URL.">
                    <input
                      required
                      type="url"
                      value={settingsDraft.map_directions_url}
                      onChange={(event) =>
                        updateSetting("map_directions_url", event.target.value, "contact")
                      }
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Google Maps embed URL" help="Use the HTTPS maps.google.com embed URL.">
                    <input
                      required
                      type="url"
                      value={settingsDraft.map_embed_url}
                      onChange={(event) => updateSetting("map_embed_url", event.target.value, "contact")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                </div>

                <div className="border-t border-forest-900/10 pt-5">
                  <h3 className="font-serif-display text-[21px] text-forest-900">Opening hours and weekly closing days</h3>
                  <p className="mt-1 text-[13px] text-forest-900/55">
                    Mark closed days or set opening and closing times. Leave both times blank if not yet configured.
                  </p>
                  <div className="mt-4 space-y-2">
                    {hoursDraft.map((row) => (
                      <div
                        key={row.day_of_week}
                        className="grid items-center gap-3 rounded-xl bg-white p-3 sm:grid-cols-[1fr_auto_1fr_1fr]"
                      >
                        <span className="text-[14px] font-semibold text-forest-900">
                          {DAYS[row.day_of_week]}
                        </span>
                        <div className="flex items-center gap-2 text-[13px] text-forest-900/70">
                          <ToggleSwitch
                            checked={row.is_closed}
                            label={`Mark ${DAYS[row.day_of_week]} closed`}
                            onChange={(isClosed) =>
                              updateHour(row.day_of_week, {
                                is_closed: isClosed,
                                opens_at: isClosed ? null : row.opens_at,
                                closes_at: isClosed ? null : row.closes_at,
                              })
                            }
                          />
                          Closed
                        </div>
                        <input
                          aria-label={`${DAYS[row.day_of_week]} opening time`}
                          type="time"
                          disabled={row.is_closed}
                          value={row.opens_at?.slice(0, 5) ?? ""}
                          onChange={(event) =>
                            updateHour(row.day_of_week, { opens_at: event.target.value || null })
                          }
                          className={`${INPUT_CLASS} mt-0 disabled:opacity-45`}
                        />
                        <input
                          aria-label={`${DAYS[row.day_of_week]} closing time`}
                          type="time"
                          disabled={row.is_closed}
                          value={row.closes_at?.slice(0, 5) ?? ""}
                          onChange={(event) =>
                            updateHour(row.day_of_week, { closes_at: event.target.value || null })
                          }
                          className={`${INPUT_CLASS} mt-0 disabled:opacity-45`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end border-t border-forest-900/10 pt-5">
                  <SaveButton busy={saving} />
                </div>
              </form>
            )}

            {settingsDraft && activeTab === "orders" && (
              <div className="space-y-7">
                <form onSubmit={handleSaveOrders} className="space-y-5">
                  <div>
                    <h2 className="font-serif-display text-[25px] text-forest-900">Order settings</h2>
                    <p className="mt-1 text-[13px] text-forest-900/55">
                      Cart messages always include the current products, quantities and calculated total.
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Order WhatsApp number" help="Kept separate from the general WhatsApp contact number.">
                      <input
                        required
                        type="tel"
                        value={settingsDraft.order_whatsapp_number}
                        onChange={(event) =>
                          updateSetting("order_whatsapp_number", event.target.value, "orders")
                        }
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <Field label="Minimum order amount (INR)">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={settingsDraft.minimum_order_amount_inr ?? ""}
                        onChange={(event) =>
                          updateSetting(
                            "minimum_order_amount_inr",
                            event.target.value ? Number(event.target.value) : null,
                            "orders"
                          )
                        }
                        className={INPUT_CLASS}
                        placeholder="Leave blank while disabled"
                      />
                    </Field>
                  </div>
                  <Field
                    label="Custom WhatsApp order introduction"
                    help="This text is placed before the automatically generated cart lines, quantities and total."
                  >
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={settingsDraft.custom_order_message ?? ""}
                      onChange={(event) =>
                        updateSetting("custom_order_message", event.target.value || null, "orders")
                      }
                      className={TEXTAREA_CLASS}
                      placeholder="Hello Mann Organiculture, I would like to place an order:"
                    />
                  </Field>
                  <div className="rounded-xl border border-[#10382B]/8 bg-white p-4 shadow-[0_6px_18px_rgba(16,56,43,0.04)]">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[14px] font-semibold text-[#202B26]">Enforce minimum order</p>
                        <p className="mt-1 text-[12px] text-[#202B26]/60">
                          Orders below the configured amount will be paused.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settingsDraft.minimum_order_enabled}
                        label="Enforce minimum order"
                        onChange={(enabled) =>
                          updateSetting("minimum_order_enabled", enabled, "orders")
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-end border-t border-forest-900/10 pt-5">
                    <SaveButton busy={saving} />
                  </div>
                </form>

                <section className="rounded-2xl border border-[#10382B]/10 bg-white p-5 shadow-[0_10px_28px_rgba(16,56,43,0.06)] sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C3A66B]">
                        Local delivery
                      </p>
                      <h3 className="font-serif-display mt-1 text-[24px] text-[#10382B]">
                        Available Delivery Areas
                      </h3>
                      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#202B26]/60">
                        Add the six-digit Indian PIN codes you serve. Customers can check their area without seeing this private list.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#F8F7F2] px-3.5 py-2 text-[12px] font-semibold text-[#10382B]">
                      <MapPin className="h-4 w-4 text-[#C3A66B]" />
                      {pinCodes.length} {pinCodes.length === 1 ? "area" : "areas"}
                    </span>
                  </div>

                  {pinError && (
                    <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
                      {pinError}
                      {!authLoading && isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => void loadPinCodes()}
                          className="ml-2 font-semibold underline underline-offset-2"
                        >
                          Try again
                        </button>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleAddPins} className="mt-5">
                    <label htmlFor="delivery-pin-codes" className="text-[13px] font-semibold text-[#202B26]">
                      Add one or more PIN codes
                    </label>
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end">
                      <textarea
                        id="delivery-pin-codes"
                        inputMode="numeric"
                        rows={2}
                        value={newPinCode}
                        onChange={(event) => setNewPinCode(event.target.value)}
                        className={`${TEXTAREA_CLASS} mt-0 min-h-[72px] flex-1`}
                        placeholder={"Example: 141401, 141402\nSeparate each code with a comma or a new line"}
                        aria-describedby="delivery-pin-hint"
                      />
                      <button
                        type="submit"
                        disabled={pinBusy || pinLoading || authLoading || !isAuthenticated}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#10382B] px-5 text-[13px] font-semibold text-white shadow-sm transition-colors [transition-duration:250ms] hover:bg-[#1B5341] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {pinBusy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                        {pinBusy ? "Saving areas..." : "Add areas"}
                      </button>
                    </div>
                    <p id="delivery-pin-hint" className="mt-2 text-[12px] text-[#202B26]/55">
                      Use six digits per code. Separate codes with commas, spaces, semicolons or new lines.
                    </p>
                  </form>

                  <div className="mt-5 border-t border-[#10382B]/8 pt-4">
                    {pinLoading ? (
                      <p role="status" className="flex items-center gap-2 text-[13px] text-[#202B26]/60">
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                        Loading delivery areas...
                      </p>
                    ) : pinCodes.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {pinCodes.map((pin) => (
                          <span
                            key={pin.pin_code}
                            className="inline-flex items-center gap-2 rounded-full border border-[#C3A66B]/35 bg-[#F8F7F2] px-3.5 py-2 text-[13px] font-semibold text-[#10382B] shadow-sm"
                          >
                            {pin.pin_code}
                            <button
                              type="button"
                              disabled={pinBusy}
                              onClick={() => void handleRemovePin(pin.pin_code)}
                              aria-label={`Remove delivery area ${pin.pin_code}`}
                              className="rounded-full p-0.5 text-[#10382B]/55 transition-colors [transition-duration:250ms] hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-[#F8F7F2] px-4 py-3 text-[13px] text-[#202B26]/60">
                        No delivery areas have been added yet. Customers will be asked to confirm availability through WhatsApp.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}

            {settingsDraft && activeTab === "content" && (
              <form onSubmit={handleSaveContent} className="space-y-5">
                <div>
                  <h2 className="font-serif-display text-[25px] text-forest-900">Website content</h2>
                  <p className="mt-1 text-[13px] text-forest-900/55">
                    Update the homepage hero and About Us introduction without redeploying.
                  </p>
                </div>
                <Field label="Homepage headline">
                  <textarea
                    required
                    rows={2}
                    maxLength={500}
                    value={settingsDraft.homepage_headline}
                    onChange={(event) =>
                      updateSetting("homepage_headline", event.target.value, "content")
                    }
                    className={TEXTAREA_CLASS}
                  />
                </Field>
                <Field label="Homepage description">
                  <textarea
                    required
                    rows={4}
                    maxLength={3000}
                    value={settingsDraft.homepage_description}
                    onChange={(event) =>
                      updateSetting("homepage_description", event.target.value, "content")
                    }
                    className={TEXTAREA_CLASS}
                  />
                </Field>
                <Field label="Homepage primary button text">
                  <input
                    required
                    maxLength={120}
                    value={settingsDraft.homepage_button_text}
                    onChange={(event) =>
                      updateSetting("homepage_button_text", event.target.value, "content")
                    }
                    className={INPUT_CLASS}
                  />
                </Field>
                <div className="grid gap-4 border-t border-forest-900/10 pt-5 sm:grid-cols-2">
                  <Field label="About Us heading">
                    <input
                      required
                      value={settingsDraft.about_heading}
                      onChange={(event) => updateSetting("about_heading", event.target.value, "content")}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="About Us description">
                    <textarea
                      required
                      rows={4}
                      maxLength={3000}
                      value={settingsDraft.about_description}
                      onChange={(event) =>
                        updateSetting("about_description", event.target.value, "content")
                      }
                      className={TEXTAREA_CLASS}
                    />
                  </Field>
                </div>
                <div className="flex justify-end border-t border-forest-900/10 pt-5">
                  <SaveButton busy={saving} />
                </div>
              </form>
            )}

            {settingsDraft && activeTab === "farm" && (
              <form onSubmit={handleSaveFarm} className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-serif-display text-[25px] text-forest-900">Farm plots and features</h2>
                    <p className="mt-1 text-[13px] text-forest-900/55">
                      Keep pricing blank until you have confirmed the rental terms.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addPlotDraft}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border border-forest-900/20 px-4 text-[13px] font-semibold text-forest-900 hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                    Add plot
                  </button>
                </div>
                <div className="space-y-3">
                  {visiblePlots.map((plot) => (
                    <div key={plot.plot_key} className="rounded-xl bg-white p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Plot name">
                          <input
                            required
                            value={plot.heading}
                            onChange={(event) =>
                              updatePlot(plot.plot_key, "heading", event.target.value)
                            }
                            className={INPUT_CLASS}
                          />
                        </Field>
                        <Field label="Rental price (INR)">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={plot.rental_price_inr ?? ""}
                            onChange={(event) =>
                              updatePlot(
                                plot.plot_key,
                                "rental_price_inr",
                                event.target.value ? Number(event.target.value) : null
                              )
                            }
                            className={INPUT_CLASS}
                            placeholder="Not set"
                          />
                        </Field>
                        <Field label="Rental duration">
                          <input
                            value={plot.rental_duration ?? ""}
                            onChange={(event) =>
                              updatePlot(plot.plot_key, "rental_duration", event.target.value || null)
                            }
                            className={INPUT_CLASS}
                            placeholder="Not set"
                          />
                        </Field>
                        <div className="flex items-center justify-between gap-3 self-end pb-3 text-[13px] font-semibold text-forest-900/75">
                          <span>Available to customers</span>
                          <ToggleSwitch
                            checked={plot.is_available}
                            label={`Make ${plot.heading} available to customers`}
                            onChange={(isAvailable) =>
                              updatePlot(plot.plot_key, "is_available", isAvailable)
                            }
                          />
                        </div>
                        <Field label="Description">
                          <textarea
                            rows={2}
                            value={plot.description ?? ""}
                            onChange={(event) =>
                              updatePlot(plot.plot_key, "description", event.target.value || null)
                            }
                            className={TEXTAREA_CLASS}
                          />
                        </Field>
                        <div className="flex items-end justify-end">
                          <button
                            type="button"
                            onClick={() => removePlotDraft(plot)}
                            className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove plot
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {removedPlotKeys.map((key) => (
                    <p key={key} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
                      Plot removal pending
                      <button
                        type="button"
                        onClick={() => setRemovedPlotKeys((current) => current.filter((item) => item !== key))}
                        className="font-semibold underline"
                      >
                        Undo
                      </button>
                    </p>
                  ))}
                  {visiblePlots.length === 0 && removedPlotKeys.length === 0 && (
                    <p className="rounded-xl bg-white p-4 text-[13px] text-forest-900/55">
                      No plot options added yet.
                    </p>
                  )}
                </div>

                <div className="border-t border-forest-900/10 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif-display text-[21px] text-forest-900">Farm plot features</h3>
                      <p className="mt-1 text-[13px] text-forest-900/55">
                        These appear as the benefit cards on the farm plots page.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addFeatureDraft}
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-forest-900/20 px-4 text-[13px] font-semibold text-forest-900 hover:bg-white"
                    >
                      <Plus className="h-4 w-4" />
                      Add feature
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {visibleFeatures.map((feature) => (
                      <div key={feature.feature_key} className="grid gap-3 rounded-xl bg-white p-4 sm:grid-cols-2">
                        <Field label="Feature heading">
                          <input
                            required
                            value={feature.heading}
                            onChange={(event) =>
                              updateFeature(feature.feature_key, "heading", event.target.value)
                            }
                            className={INPUT_CLASS}
                          />
                        </Field>
                        <Field label="Feature description">
                          <textarea
                            required
                            rows={2}
                            value={feature.description}
                            onChange={(event) =>
                              updateFeature(feature.feature_key, "description", event.target.value)
                            }
                            className={TEXTAREA_CLASS}
                          />
                        </Field>
                        <div className="sm:col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeFeatureDraft(feature)}
                            className="inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove feature
                          </button>
                        </div>
                      </div>
                    ))}
                    {removedFeatureKeys.map((key) => (
                      <p key={key} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
                        Feature removal pending
                        <button
                          type="button"
                          onClick={() =>
                            setRemovedFeatureKeys((current) => current.filter((item) => item !== key))
                          }
                          className="font-semibold underline"
                        >
                          Undo
                        </button>
                      </p>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end border-t border-forest-900/10 pt-5">
                  <SaveButton busy={saving} />
                </div>
              </form>
            )}

          </div>
        </div>
      </div>
    </section>
  );
}
