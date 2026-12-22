import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Leaf, Sprout } from "lucide-react";
import Reveal from "./Reveal";
import { FAQ_ITEMS } from "../data/faq";
import { waMessages } from "../lib/whatsapp";
import { useWhatsAppLink } from "../context/SiteSettingsContext";

export default function FAQSection() {
  const whatsappLink = useWhatsAppLink();
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <Reveal>
      <section
        id="faq-section"
        className="relative scroll-mt-20 overflow-hidden bg-cream px-5 py-24 sm:px-8 lg:px-12"
      >
        <Leaf
          aria-hidden="true"
          className="pointer-events-none absolute -right-7 top-16 h-40 w-40 text-forest-900/[0.045]"
          strokeWidth={0.8}
        />
        <Sprout
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 left-[42%] h-36 w-36 text-gold/[0.07]"
          strokeWidth={0.8}
        />

        <div className="relative mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <Reveal className="self-start lg:sticky lg:top-28">
            <span className="label-tag">Need Help?</span>
            <h2 className="font-serif-display mt-4 text-[38px] leading-[1.08] font-medium text-forest-900 sm:text-[46px] md:text-[56px]">
              Frequently Asked Questions
            </h2>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-forest-900/70 sm:text-[18px]">
              Everything you need to know about our fresh produce, farming practices,
              deliveries and farm plot rentals.
            </p>
            <p className="font-serif-display mt-8 text-[22px] italic text-forest-900">
              Still have questions?
            </p>
            <a
              href={whatsappLink(waMessages.general)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-forest-900 px-6 py-3.5 text-[14px] font-semibold text-cream transition-colors hover:bg-forest-700"
            >
              Chat With Us on WhatsApp
              <ArrowRight className="h-4 w-4" />
            </a>
          </Reveal>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openQuestion === item.id;
              const questionId = `faq-question-${item.id}`;
              const answerId = `faq-answer-${item.id}`;

              return (
                <Reveal key={item.id} delay={index * 0.06}>
                  <div
                    onClick={() =>
                      setOpenQuestion((current) => (current === item.id ? null : item.id))
                    }
                    className={`cursor-pointer rounded-[18px] border p-1 shadow-[0_6px_24px_rgba(15,47,33,0.05)] ${
                      isOpen
                        ? "border-gold/65 bg-sage/35 shadow-[0_10px_28px_rgba(15,47,33,0.08)]"
                        : "border-forest-900/10 bg-white/85"
                    } ${
                      shouldReduceMotion
                        ? "transition-colors duration-300 hover:border-gold/45"
                        : "transition-[transform,border-color,background-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-gold/45 hover:shadow-[0_12px_30px_rgba(15,47,33,0.09)]"
                    }`}
                  >
                    <h3>
                      <button
                        id={questionId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={answerId}
                        className="flex w-full items-center justify-between gap-5 rounded-[14px] px-5 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:px-6"
                      >
                        <span className="font-serif-display text-[20px] leading-snug font-semibold text-forest-900 sm:text-[22px]">
                          {item.question}
                        </span>
                      </button>
                    </h3>

                    <motion.div
                      id={answerId}
                      role="region"
                      aria-labelledby={questionId}
                      aria-hidden={!isOpen}
                      initial={false}
                      animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-6 text-[14px] leading-relaxed text-forest-900/70 sm:px-6 sm:text-[15px]">
                        {item.answer}
                      </p>
                    </motion.div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    </Reveal>
  );
}
