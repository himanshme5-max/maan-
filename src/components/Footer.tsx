import { Link } from "react-router-dom";
import { MapPin, Phone } from "lucide-react";
import InstagramIcon from "./icons/InstagramIcon";
import { waMessages, instagramHandleFromUrl } from "../lib/whatsapp";
import { useSiteSettings, useWhatsAppLink } from "../context/SiteSettingsContext";

const LINKS = [
  { label: "Home", to: "/" },
  { label: "Vegetables", to: "/vegetables" },
  { label: "Fruits", to: "/fruits" },
  { label: "Pulses", to: "/pulses" },
  { label: "Farm Plots", to: "/farm-plots" },
  { label: "About Us", to: "/about" },
  { label: "Our Farm", to: "/our-farm" },
  { label: "Contact", to: "/contact" },
];

export default function Footer() {
  const { settings } = useSiteSettings();
  const whatsappLink = useWhatsAppLink();
  const instagramHandle = instagramHandleFromUrl(settings.instagram_url);
  return (
    <footer className="bg-forest-950 text-cream/90">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/40 font-serif-display text-lg">
                M
              </span>
              <span className="font-serif-display text-2xl">Mann Organiculture</span>
            </div>
            <p className="mt-5 font-serif-display text-xl italic text-gold">
              Pure by Nature. Grown with Care.
            </p>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-cream/70">
              An established farming business in Punjab, growing seasonal vegetables, fruits
              and pulses with years of hands-on experience.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={whatsappLink(waMessages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#20D66B] px-5 py-2.5 text-[14px] font-semibold text-forest-950"
              >
                WhatsApp Us
              </a>
              <a
                href={`tel:${settings.phone_number}`}
                className="rounded-full border border-cream/30 px-5 py-2.5 text-[14px] font-medium text-cream hover:bg-cream/10"
              >
                Call Us
              </a>
            </div>
          </div>

          <div>
            <h4 className="label-tag text-gold">Quick Links</h4>
            <ul className="mt-5 space-y-3">
              {LINKS.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    state={{ pageTransition: true }}
                    className="text-[15px] text-cream/75 hover:text-cream"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="label-tag text-gold">Contact</h4>
            <ul className="mt-5 space-y-4 text-[15px] text-cream/80">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{settings.map_location}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-gold" />
                <a href={`tel:${settings.phone_number}`}>{settings.phone_display}</a>
              </li>
              {settings.public_email && (
                <li>
                  <a href={`mailto:${settings.public_email}`}>{settings.public_email}</a>
                </li>
              )}
              <li className="flex items-center gap-3">
                <InstagramIcon className="h-4 w-4 shrink-0 text-gold" />
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                  {instagramHandle}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-cream/15 pt-7 text-[13px] text-cream/55 sm:flex-row">
          <p>© 2026 Mann Organiculture. All rights reserved.</p>
          <Link to="/admin/login" state={{ pageTransition: true }} className="hover:text-cream/80">
            Admin Panel
          </Link>
        </div>
        <p className="mt-5 text-center font-serif-display text-sm italic tracking-wide text-cream/65">
          Built &amp; Designed by{" "}
          <span className="inline-block not-italic font-semibold text-gold transition-colors duration-300 hover:text-cream">
            JBD Technology
          </span>
        </p>
      </div>
    </footer>
  );
}
