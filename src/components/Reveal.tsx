import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

export default function Reveal({
  children,
  delay = 0,
  y = 30,
  scaleFrom = 1,
  direction = "up",
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  scaleFrom?: number;
  direction?: "up" | "left" | "right";
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches
  );
  const reduceMotion = shouldReduceMotion ?? false;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    const updateIsMobile = () => setIsMobile(mediaQuery.matches);

    mediaQuery.addEventListener("change", updateIsMobile);
    return () => mediaQuery.removeEventListener("change", updateIsMobile);
  }, []);

  const verticalOffset = reduceMotion ? 0 : isMobile ? Math.min(y, 14) : y;
  const horizontalOffset = reduceMotion ? 0 : isMobile ? 12 : 30;
  const initialScale = reduceMotion ? 1 : isMobile ? 1 + (scaleFrom - 1) * 0.6 : scaleFrom;
  const animateOnScroll = !reduceMotion && typeof IntersectionObserver !== "undefined";
  const initialX =
    direction === "left" ? -horizontalOffset : direction === "right" ? horizontalOffset : 0;
  const initialY = direction === "up" ? verticalOffset : 0;

  return (
    <motion.div
      className={className}
      initial={animateOnScroll ? { opacity: 0, x: initialX, y: initialY, scale: initialScale } : false}
      whileInView={animateOnScroll ? { opacity: 1, x: 0, y: 0, scale: 1 } : undefined}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: animateOnScroll ? 0.7 : 0,
        delay: animateOnScroll ? delay : 0,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
