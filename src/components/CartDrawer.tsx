import { useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, MapPin, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { checkDeliveryArea } from "../lib/supabase";
import { waMessages } from "../lib/whatsapp";
import { useSiteSettings, useWhatsAppLink } from "../context/SiteSettingsContext";

const formatPrice = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export default function CartDrawer() {
  const { settings, status: settingsStatus, error: settingsError } = useSiteSettings();
  const whatsappLink = useWhatsAppLink();
  const {
    cartLines,
    itemCount,
    total,
    hasUnavailableRates,
    addItem,
    removeItem,
    removeProduct,
    clearCart,
  } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [pinCode, setPinCode] = useState("");
  const [pinStatus, setPinStatus] = useState<
    "idle" | "checking" | "available" | "unavailable" | "unconfigured" | "error"
  >("idle");
  const [pinMessage, setPinMessage] = useState("");

  const checkPinCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPinMessage("");
    if (!/^[1-9][0-9]{5}$/.test(pinCode)) {
      setPinStatus("error");
      setPinMessage("Enter a valid six-digit Indian PIN code.");
      return;
    }

    setPinStatus("checking");
    try {
      const result = await checkDeliveryArea(pinCode);
      if (result.error || result.data === null) {
        setPinStatus("error");
        setPinMessage("Delivery availability could not be checked. Please contact us on WhatsApp.");
        return;
      }
      setPinStatus(result.data);
    } catch {
      setPinStatus("error");
      setPinMessage("Delivery availability could not be checked. Please contact us on WhatsApp.");
    }
  };

  const orderMessage = [
    settings.custom_order_message?.trim() || waMessages.order,
    "",
    ...cartLines.map((line) => {
      const lineTotal = line.lineTotal == null
        ? "Rate on enquiry"
        : formatPrice(line.lineTotal);
      const rate = line.rate == null ? "Rate on enquiry" : `${formatPrice(line.rate)} / ${line.unit}`;
      return `${line.product.name} — ${line.quantity} ${line.product.unit} × ${rate} = ${lineTotal}`;
    }),
    "",
    `Total: ${hasUnavailableRates ? "Rate on enquiry" : formatPrice(total)}`,
    ...(/^[1-9][0-9]{5}$/.test(pinCode) ? [`Delivery PIN: ${pinCode}`] : []),
    "",
    "Please confirm availability and delivery details.",
  ].join("\n");
  const minimumAmount = settings.minimum_order_amount_inr;
  const minimumNotMet =
    settings.minimum_order_enabled &&
    (minimumAmount === null || hasUnavailableRates || total < minimumAmount);
  const settingsUnavailable = settingsStatus !== "ready";
  const orderBlocked =
    settingsUnavailable || minimumNotMet || itemCount === 0;
  const orderBlockMessage = settingsUnavailable
    ? settingsError ?? "Order settings are loading. Please try again shortly."
    : minimumNotMet
      ? hasUnavailableRates
        ? "A minimum order is enabled, but some item prices are unavailable. Please contact us to confirm your order."
        : `The minimum order is ${formatPrice(minimumAmount ?? 0)}.`
      : "";
  const deliveryEnquiryLink = whatsappLink(
    `Hello Mann Organiculture, please confirm delivery availability for PIN code ${pinCode || "my area"}.`
  );
  return (
    <>
      {itemCount > 0 && (
        <>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="fixed bottom-24 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-forest-900 px-5 py-3 text-[14px] font-semibold text-cream shadow-[0_8px_24px_rgba(15,47,33,0.24)] transition-transform hover:-translate-y-0.5 hover:bg-forest-700 sm:right-8"
            aria-label={`Open cart with ${itemCount} items`}
          >
            <ShoppingCart className="h-4 w-4" />
            Cart ({itemCount} {itemCount === 1 ? "item" : "items"})
          </button>
        </>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-forest-950/35 sm:p-5" onClick={() => setIsOpen(false)}>
          <aside
            className="flex max-h-[90vh] w-full flex-col rounded-t-[24px] bg-cream shadow-[0_18px_60px_rgba(15,47,33,0.28)] sm:max-w-[440px] sm:rounded-[24px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-forest-900/10 px-5 py-4 sm:px-6">
              <div>
                <p className="label-tag">Your Order</p>
                <h2 id="cart-title" className="font-serif-display mt-1 text-[28px] text-forest-900">
                  Cart ({itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-forest-900/65 hover:bg-forest-900/8 hover:text-forest-900"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4 sm:px-6">
              {cartLines.length === 0 ? (
                <p className="py-10 text-center text-[15px] text-forest-900/55">Your cart is empty.</p>
              ) : (
                <div className="space-y-3">
                  {cartLines.map((line) => (
                    <div key={line.product.id} className="border-b border-forest-900/10 pb-3 last:border-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-serif-display text-[21px] leading-tight text-forest-900">
                            {line.product.name}
                          </h3>
                          <p className="mt-1 text-[13px] text-forest-900/60">
                            {line.rate == null ? "Rate on enquiry" : `${formatPrice(line.rate)} / ${line.unit}`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeProduct(line.product.id)}
                          className="shrink-0 rounded-full p-1.5 text-forest-900/45 hover:bg-forest-900/8 hover:text-forest-900"
                          aria-label={`Remove ${line.product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-full border border-forest-900/20">
                          <button
                            type="button"
                            onClick={() => removeItem(line.product.id)}
                            className="p-2 text-forest-900/70 hover:text-forest-900"
                            aria-label={`Decrease ${line.product.name} quantity`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[58px] text-center text-[13px] font-semibold text-forest-900">
                            {line.quantity} {line.product.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => addItem(line.product.id)}
                            className="p-2 text-forest-900/70 hover:text-forest-900"
                            aria-label={`Increase ${line.product.name} quantity`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="font-serif-display text-[20px] text-forest-900">
                          {line.rate == null
                            ? "Rate on enquiry"
                            : line.lineTotal == null
                              ? "Rate on enquiry"
                              : formatPrice(line.lineTotal)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cartLines.length > 0 && (
              <div className="border-t border-forest-900/10 px-5 py-4 sm:px-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[14px] font-medium text-forest-900/65">Grand total</span>
                  <span className="font-serif-display text-[24px] text-forest-900">
                    {hasUnavailableRates ? "Rate on enquiry" : formatPrice(total)}
                  </span>
                </div>
                {settings.minimum_order_enabled && minimumAmount !== null && (
                  <p className="mt-2 text-right text-[12px] text-forest-900/55">
                    Minimum order: {formatPrice(minimumAmount)}
                  </p>
                )}
                <form onSubmit={checkPinCode} className="mt-4 rounded-2xl border border-[#10382B]/10 bg-white p-4 shadow-[0_6px_18px_rgba(16,56,43,0.05)]">
                  <label
                    htmlFor="cart-delivery-pin"
                    className="flex items-center gap-2 text-[13px] font-semibold text-[#10382B]"
                  >
                    <MapPin className="h-4 w-4 text-[#C3A66B]" />
                    Check Delivery Availability
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="cart-delivery-pin"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={6}
                      disabled={pinStatus === "checking"}
                      value={pinCode}
                      onChange={(event) => {
                        setPinCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                        setPinStatus("idle");
                        setPinMessage("");
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-[#10382B]/15 px-3 py-2 text-[14px] text-[#202B26] outline-none transition focus:border-[#C3A66B] focus:ring-2 focus:ring-[#C3A66B]/20"
                      placeholder="6-digit PIN"
                    />
                    <button
                      type="submit"
                      disabled={pinStatus === "checking"}
                      className="inline-flex min-w-[78px] items-center justify-center gap-1.5 rounded-full bg-[#10382B] px-4 text-[13px] font-semibold text-white transition-colors [transition-duration:250ms] hover:bg-[#1B5341] disabled:cursor-wait disabled:opacity-50"
                    >
                      {pinStatus === "checking" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Check"}
                    </button>
                  </div>
                  <p aria-live="polite" className="mt-2 text-[12px] leading-relaxed text-[#202B26]/65">
                    {pinStatus === "available" && (
                      <span className="flex items-center gap-1.5 font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Great news! We deliver to your area.
                      </span>
                    )}
                    {pinStatus === "unavailable" && (
                      <span className="text-amber-900">
                        Delivery is currently unavailable in your area. Contact us on WhatsApp for enquiries.
                      </span>
                    )}
                    {pinStatus === "unconfigured" && (
                      <span className="text-[#202B26]/70">
                        Delivery areas have not been configured yet. Contact us on WhatsApp to confirm availability.
                      </span>
                    )}
                    {pinStatus === "error" && (
                      <span className="text-amber-900">
                        {pinMessage || "Delivery availability could not be checked. Please contact us on WhatsApp."}
                      </span>
                    )}
                    {pinStatus === "idle" && "Enter your six-digit PIN to check whether delivery is available nearby."}
                  </p>
                  {(pinStatus === "unavailable" ||
                    pinStatus === "unconfigured" ||
                    pinStatus === "error") && (
                    <a
                      href={deliveryEnquiryLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex text-[12px] font-semibold text-[#1B5341] underline decoration-[#C3A66B] underline-offset-4 hover:text-[#10382B]"
                    >
                      Confirm availability on WhatsApp
                    </a>
                  )}
                </form>
                {orderBlocked ? (
                  <div
                    role="status"
                    className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900"
                  >
                    {orderBlockMessage}
                  </div>
                ) : (
                  <a
                    href={whatsappLink(orderMessage, true)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-[#20D66B] px-5 py-3.5 text-[14px] font-semibold text-forest-950 hover:bg-[#35e47d]"
                  >
                    Place Order on WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={clearCart}
                  className="mt-3 inline-flex w-full items-center justify-center text-[13px] font-medium text-forest-900/55 hover:text-forest-900"
                >
                  Clear cart
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
