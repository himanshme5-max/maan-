import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  ADDRESS,
  INSTAGRAM_URL,
  MAP_DIRECTIONS_URL,
  MAP_EMBED_URL,
  PHONE_DISPLAY,
  PHONE_TEL,
  PLUS_CODE,
  WHATSAPP_NUMBER,
  waLink,
} from "../lib/whatsapp";
import {
  fetchBusinessHours,
  fetchFarmPlotFeatures,
  fetchFarmPlotOptions,
  fetchWebsiteSettings,
  type BusinessHours,
  type FarmPlotFeature,
  type FarmPlotOption,
  type WebsiteSettings,
} from "../lib/supabase";

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  settings_id: 1,
  phone_number: PHONE_TEL,
  phone_display: PHONE_DISPLAY,
  whatsapp_number: WHATSAPP_NUMBER,
  public_email: null,
  instagram_url: INSTAGRAM_URL,
  map_location: ADDRESS,
  map_plus_code: PLUS_CODE,
  map_directions_url: MAP_DIRECTIONS_URL,
  map_embed_url: MAP_EMBED_URL,
  homepage_headline: "Grown Naturally.\nFresh From Our Farm.",
  homepage_description:
    "Seasonal vegetables, fruits, pulses and farm-grown produce from our 50-acre farm in Punjab.",
  homepage_button_text: "Explore Our Produce",
  about_heading: "An Established Farm in Punjab",
  about_description:
    "Years of hands-on farming experience across 50 acres of land in Salodi, Punjab.",
  order_whatsapp_number: WHATSAPP_NUMBER,
  custom_order_message: null,
  minimum_order_amount_inr: null,
  minimum_order_enabled: false,
  delivery_restrictions_enabled: false,
};

const DEFAULT_FARM_PLOT_OPTIONS: FarmPlotOption[] = [
  {
    plot_key: "one-biswa",
    heading: "1 Biswa",
    description: null,
    rental_price_inr: null,
    rental_duration: null,
    display_order: 0,
    is_available: true,
  },
  {
    plot_key: "two-biswas",
    heading: "2 Biswas",
    description: null,
    rental_price_inr: null,
    rental_duration: null,
    display_order: 1,
    is_available: true,
  },
  {
    plot_key: "larger-plots",
    heading: "Larger Plots",
    description: null,
    rental_price_inr: null,
    rental_duration: null,
    display_order: 2,
    is_available: true,
  },
];

const DEFAULT_FARM_PLOT_FEATURES: FarmPlotFeature[] = [
  {
    feature_key: "grow-vegetables",
    heading: "Grow Your Own Vegetables",
    description: "Plant and grow seasonal vegetables on your own plot, at your own pace.",
    display_order: 0,
  },
  {
    feature_key: "grow-fruits-kitchen-gardens",
    heading: "Grow Fruits & Kitchen Gardens",
    description: "Set up a kitchen garden or grow fruit-bearing plants suited to the season.",
    display_order: 1,
  },
  {
    feature_key: "spend-time-on-farm",
    heading: "Spend Time on the Farm",
    description: "Bring your family and experience real farm life across our 50-acre land.",
    display_order: 2,
  },
  {
    feature_key: "guided-farming",
    heading: "Guided Farming Experience",
    description: "Learn hands-on farming with support available whenever you need it.",
    display_order: 3,
  },
];

type SettingsStatus = "loading" | "ready" | "error";

interface SiteSettingsContextValue {
  settings: WebsiteSettings;
  businessHours: BusinessHours[];
  farmPlotOptions: FarmPlotOption[];
  farmPlotFeatures: FarmPlotFeature[];
  status: SettingsStatus;
  error: string | null;
  refreshSettings: () => Promise<string | null>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Website settings could not be loaded.";
}

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_WEBSITE_SETTINGS);
  const [businessHours, setBusinessHours] = useState<BusinessHours[]>([]);
  const [farmPlotOptions, setFarmPlotOptions] = useState(DEFAULT_FARM_PLOT_OPTIONS);
  const [farmPlotFeatures, setFarmPlotFeatures] = useState(DEFAULT_FARM_PLOT_FEATURES);
  const [status, setStatus] = useState<SettingsStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  const refreshSettings = useCallback(async () => {
    setStatus("loading");
    try {
      const [settingsResult, hoursResult, optionsResult, featuresResult] =
        await Promise.all([
          fetchWebsiteSettings(),
          fetchBusinessHours(),
          fetchFarmPlotOptions(),
          fetchFarmPlotFeatures(),
        ]);

      if (settingsResult.data) setSettings(settingsResult.data);
      if (hoursResult.data) setBusinessHours(hoursResult.data);
      if (optionsResult.data) setFarmPlotOptions(optionsResult.data);
      if (featuresResult.data) setFarmPlotFeatures(featuresResult.data);

      const errors = [
        settingsResult.error,
        hoursResult.error,
        optionsResult.error,
        featuresResult.error,
      ].filter((message): message is string => message !== null);
      const combinedError = errors.length > 0 ? errors.join(" ") : null;
      setError(combinedError);
      setStatus(combinedError ? "error" : "ready");
      return combinedError;
    } catch (loadError) {
      const message = errorText(loadError);
      setError(message);
      setStatus("error");
      return message;
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SiteSettingsContext.Provider
      value={{
        settings,
        businessHours,
        farmPlotOptions,
        farmPlotFeatures,
        status,
        error,
        refreshSettings,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) {
    throw new Error("useSiteSettings must be used within SiteSettingsProvider");
  }
  return context;
}

export function useWhatsAppLink() {
  const { settings } = useSiteSettings();
  return useCallback(
    (message: string, order = false) =>
      waLink(message, order ? settings.order_whatsapp_number : settings.whatsapp_number),
    [settings.order_whatsapp_number, settings.whatsapp_number]
  );
}
