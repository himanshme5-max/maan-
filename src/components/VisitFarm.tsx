import { MapPin, Navigation, Phone } from "lucide-react";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import { waMessages } from "../lib/whatsapp";
import { useSiteSettings, useWhatsAppLink } from "../context/SiteSettingsContext";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function VisitFarm() {
  const { settings, businessHours } = useSiteSettings();
  const whatsappLink = useWhatsAppLink();
  const configuredHours = businessHours.filter(
    (hours) => hours.is_closed || (hours.opens_at !== null && hours.closes_at !== null)
  );
  return (
    <section id="visit-farm" className="scroll-mt-20 bg-cream px-5 py-24 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading label="Come See Us" heading="Visit Our Farm" />

        <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <Reveal direction="left">
            <div className="flex h-full flex-col justify-between rounded-[24px] bg-forest-900 p-9 text-cream">
              <div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-gold" />
                  <div>
                    <p className="text-[16px] leading-relaxed">{settings.map_location}</p>
                    <p className="mt-1 text-[13px] text-cream/60">
                      Plus Code: {settings.map_plus_code}
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex items-center gap-3">
                  <Phone className="h-5 w-5 shrink-0 text-gold" />
                  <a href={`tel:${settings.phone_number}`} className="text-[16px]">
                    {settings.phone_display}
                  </a>
                </div>
                {configuredHours.length > 0 && (
                  <div className="mt-6 border-t border-cream/15 pt-5">
                    <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-gold">
                      Business Hours
                    </p>
                    <ul className="space-y-1 text-[13px] text-cream/75">
                      {configuredHours.map((hours) => (
                        <li key={hours.day_of_week} className="flex justify-between gap-4">
                          <span>{DAY_NAMES[hours.day_of_week]}</span>
                          <span>
                            {hours.is_closed
                              ? "Closed"
                              : hours.opens_at !== null && hours.closes_at !== null
                                ? `${hours.opens_at.slice(0, 5)} – ${hours.closes_at.slice(0, 5)}`
                                : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {settings.public_email && (
                  <a
                    href={`mailto:${settings.public_email}`}
                    className="mt-4 inline-block text-[14px] text-cream/80 underline underline-offset-2"
                  >
                    {settings.public_email}
                  </a>
                )}
              </div>

              <div className="mt-10 flex flex-col gap-3">
                <a
                  href={settings.map_directions_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-cream px-6 py-3.5 text-[14px] font-semibold text-forest-950 hover:bg-white"
                >
                  <Navigation className="h-4 w-4" />
                  Get Directions
                </a>
                <a
                  href={`tel:${settings.phone_number}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-cream/40 px-6 py-3.5 text-[14px] font-semibold text-cream hover:bg-cream/10"
                >
                  Call the Farm
                </a>
                <a
                  href={whatsappLink(waMessages.general)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#20D66B] px-6 py-3.5 text-[14px] font-semibold text-forest-950"
                >
                  WhatsApp Us
                </a>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.15} direction="right">
            <div className="h-[380px] w-full overflow-hidden rounded-[24px] shadow-[0_10px_30px_rgba(15,47,33,0.12)] lg:h-full">
              <iframe
                title="Mann Organiculture Farm Location"
                src={settings.map_embed_url}
                className="h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
