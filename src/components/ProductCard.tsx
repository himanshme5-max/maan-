import { ArrowRight, Bell } from "lucide-react";
import { motion } from "framer-motion";
import type { Product } from "../data/products";
import { useProducts } from "../context/ProductsContext";
import { waMessages } from "../lib/whatsapp";
import { useWhatsAppLink } from "../context/SiteSettingsContext";
import { cn } from "../utils/cn";
import { useCart } from "../context/CartContext";
import { isOrderable } from "../data/products";

const STATUS_STYLE = {
  available: "bg-forest-900 text-cream",
  out_of_stock: "bg-red-700 text-white",
  coming_soon: "bg-gold text-forest-950 shadow-[0_4px_14px_rgba(201,154,61,0.28)]",
  seasonal: "bg-gold text-forest-950",
};

export default function ProductCard({
  product,
  highlighted = false,
}: {
  product: Product;
  highlighted?: boolean;
}) {
  const { getRate } = useProducts();
  const { getQuantity, addItem, removeItem } = useCart();
  const whatsappLink = useWhatsAppLink();
  const rateEntry = getRate(product.id);
  const quantity = getQuantity(product.id);
  const quantityStep = product.quantityStep;
  const isComingSoon = product.status === "coming_soon";
  const canOrder = isOrderable(product.status);
  const notifyMessage = `Hello Mann Organiculture, I am interested in ${product.name.trim()}. Please notify me when it becomes available. Thank you!`;

  return (
    <div
      id={`product-card-${product.id}`}
      className={cn(
        "group scroll-mt-24 flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_6px_28px_rgba(15,47,33,0.07)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(15,47,33,0.14)]",
        highlighted && "ring-2 ring-gold ring-offset-4 ring-offset-cream"
      )}
    >
      <div className="relative h-56 overflow-hidden bg-sage/35">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className={cn(
              "h-full w-full object-cover transition-[filter,transform] duration-700 group-hover:scale-110",
              (isComingSoon || product.status === "out_of_stock") && "brightness-[0.84]"
            )}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-forest-900/35">
            <span className="font-serif-display text-lg">Photo coming soon</span>
          </div>
        )}
        <span
          className={cn(
            "absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider",
            STATUS_STYLE[product.status]
          )}
        >
          {product.status === "out_of_stock"
            ? "Out of Stock"
            : product.status === "coming_soon"
              ? "Coming Soon"
              : product.status === "seasonal"
                ? "Seasonal"
                : "Available Now"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-serif-display text-[26px] leading-tight text-forest-900">
            {product.name}
          </h3>
          {rateEntry?.rate != null ? (
            <span className="whitespace-nowrap font-serif-display text-xl text-forest-900">
              ₹{rateEntry.rate}{" "}
              <span className="font-sans text-[13px] font-medium text-forest-900/55">
                / {rateEntry.unit || product.unit}
              </span>
            </span>
          ) : null}
        </div>
        {product.seasonInfo && (
          <p className="mt-1 text-[12px] font-medium uppercase tracking-wider text-forest-700/70">
            {product.seasonInfo}
          </p>
        )}
        <p className="mt-3 flex-1 text-[15px] leading-relaxed text-forest-900/65">
          {product.description}
        </p>

        {rateEntry?.rate == null && (
          <div className="mt-5 flex items-center justify-between border-t border-beige pt-4">
            <span className="text-[13px] text-forest-900/45">Rate on enquiry</span>
          </div>
        )}

        {isComingSoon ? (
          <motion.a
            href={whatsappLink(notifyMessage)}
            target="_blank"
            rel="noopener noreferrer"
            initial="idle"
            whileHover="notify"
            whileFocus="notify"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-5 py-3 text-[14px] font-semibold text-forest-950 transition-colors hover:bg-[#d8ad58]"
          >
            <motion.span
              variants={{
                idle: { rotate: 0 },
                notify: { rotate: [0, -14, 12, -9, 6, 0] },
              }}
              transition={{ duration: 0.55, ease: "easeInOut" }}
              className="inline-flex origin-top"
            >
              <Bell className="h-4 w-4" />
            </motion.span>
            Notify Me
          </motion.a>
        ) : canOrder ? (
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-forest-900/60">
              {quantity > 0
                ? quantityStep > 1
                  ? `${quantity / quantityStep} × ${quantityStep} ${product.unit}`
                  : `${quantity} ${product.unit} selected`
                : "Add to cart"}
            </span>
            <div className="inline-flex shrink-0 items-center rounded-full border border-forest-900/20">
              <button
                type="button"
                onClick={() => removeItem(product.id)}
                disabled={quantity === 0}
                className="p-2 text-forest-900/70 transition-colors hover:text-forest-900 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label={`Decrease ${product.name} quantity`}
              >
                <span aria-hidden="true" className="text-[17px] leading-none">−</span>
              </button>
              <span className="min-w-[30px] text-center text-[13px] font-semibold text-forest-900">
                {quantity / quantityStep}
              </span>
              <button
                type="button"
                onClick={() => addItem(product.id)}
                className="p-2 text-forest-900/70 transition-colors hover:text-forest-900"
                aria-label={`Increase ${product.name} quantity`}
              >
                <span aria-hidden="true" className="text-[17px] leading-none">+</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-center text-[14px] font-medium text-red-800">
            This product is currently unavailable to order.
          </p>
        )}

        {!isComingSoon && (
          <a
            href={whatsappLink(waMessages.product(product.name))}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-forest-900 transition-colors hover:text-[#159a4f]"
          >
            Enquire on WhatsApp
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </a>
        )}
      </div>
    </div>
  );
}
