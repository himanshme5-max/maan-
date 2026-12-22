import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";

type GrowingSeason = "summer" | "winter";

export default function SeasonalVegetablesBanner() {
  const [season, setSeason] = useState<GrowingSeason>("summer");
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <section className="bg-offwhite px-4 py-6 sm:px-8 sm:py-8 lg:px-12">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduceMotion ? 0 : 0.65, ease: "easeOut" }}
        className="mx-auto max-w-[1400px]"
      >
        <div className="grid items-center gap-5 rounded-[32px] bg-gradient-to-r from-[#2D5638] to-[#0D291E] p-6 text-[#FFFDF6] shadow-[0_16px_40px_rgba(13,41,30,0.2)] sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10 lg:px-10 lg:py-9">
          <div className="max-w-2xl">
            <h2 className="font-serif-display text-[25px] font-medium leading-tight sm:text-[30px] lg:text-[34px]">
              Seasonal Vegetables &amp; Salads
            </h2>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[#F6F5E9]/78 sm:mt-3 sm:text-[16px]">
              Discover fresh summer and winter picks, chosen to match the natural rhythm of Punjab farming.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-3">
            {(["summer", "winter"] as const).map((value) => {
              const selected = season === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSeason(value)}
                  className={`relative inline-flex min-h-12 min-w-0 items-center justify-center overflow-hidden whitespace-nowrap rounded-full border px-1 text-[10px] font-semibold tracking-[0.08em] transition-colors duration-300 sm:min-w-[116px] sm:px-5 sm:text-[12px] sm:tracking-[0.12em] ${
                    selected
                      ? "border-[#B8D3A9]/30 text-[#E3F0D8]"
                      : "border-[#EAF1E6]/30 text-[#F6F5E9]/85 hover:border-[#EAF1E6]/55 hover:text-white"
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="seasonal-banner-selection"
                      className="absolute inset-0 rounded-full bg-[#B8D3A9]/20"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 360, damping: 30 }
                      }
                    />
                  )}
                  <span className="relative z-10 uppercase">{value}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => navigate(`/seasonal-vegetables?season=${season}`)}
              className="group inline-flex min-h-12 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[#FFFDF6] px-1 text-[9px] font-semibold tracking-[0.04em] text-[#173D2B] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:min-w-[132px] sm:gap-2 sm:px-5 sm:text-[12px] sm:tracking-[0.1em]"
            >
              EXPLORE
              <ArrowRight
                aria-hidden="true"
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 sm:h-4 sm:w-4"
              />
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
