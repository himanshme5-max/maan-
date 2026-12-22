import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FocusEvent, PointerEvent } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import type { CustomerReview } from "../data/customerReviews";
import { GOOGLE_REVIEW_URL, GOOGLE_REVIEWS } from "../data/googleCustomerReviews";

const SLIDE_INTERVAL = 1000;
const SLIDE_DURATION = 0.6;
const CARD_GAP = 20;
const QUICK_TAP_MAX_DURATION = 300;
const QUICK_TAP_PAUSE_DURATION = 3000;

function getVisibleCount() {
  if (typeof window === "undefined") return 1;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function getLanguageClass(language: CustomerReview["language"]) {
  if (language === "pa") return "review-text-punjabi";
  if (language === "hi") return "review-text-hindi";
  return "";
}

export default function CustomerReviews() {
  const [sampleReviews, setSampleReviews] = useState<CustomerReview[]>([]);
  const reviews = import.meta.env.DEV ? sampleReviews : GOOGLE_REVIEWS;
  const [visibleCount, setVisibleCount] = useState(getVisibleCount);
  const [containerWidth, setContainerWidth] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(getVisibleCount);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [isPressPaused, setIsPressPaused] = useState(false);
  const [isTapPaused, setIsTapPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const trackX = useMotionValue(0);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartTime = useRef<number | null>(null);
  const tapPauseTimeout = useRef<number | null>(null);
  const previousVisibleCount = useRef(visibleCount);
  const isInView = useInView(sectionRef, { amount: 0.15 });
  const shouldReduceMotion = useReducedMotion();
  const isPaused =
    isFocused || isPressPaused || isTapPaused || !isInView || shouldReduceMotion;

  useEffect(() => {
    if (!import.meta.env.DEV) return;

    let active = true;
    import("../data/customerReviews")
      .then(({ SAMPLE_REVIEWS }) => {
        if (active) setSampleReviews(SAMPLE_REVIEWS);
      })
      .catch((error: unknown) => {
        console.error("Unable to load development sample reviews.", error);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (tapPauseTimeout.current !== null) {
        window.clearTimeout(tapPauseTimeout.current);
      }
    },
    []
  );

  const cardWidth = Math.max(
    0,
    (containerWidth - CARD_GAP * (visibleCount - 1)) / visibleCount
  );
  const slideDistance = cardWidth + CARD_GAP;
  const previousTrackLayout = useRef({ visibleCount, slideDistance });

  const carouselReviews = useMemo(() => {
    if (reviews.length === 0) return [];
    const leadingClones = Array.from(
      { length: visibleCount },
      (_, index) =>
        reviews[
          ((index - visibleCount) % reviews.length + reviews.length) % reviews.length
        ]
    );
    const trailingClones = Array.from(
      { length: visibleCount },
      (_, index) => reviews[index % reviews.length]
    );
    return [...leadingClones, ...reviews, ...trailingClones];
  }, [reviews, visibleCount]);

  useEffect(() => {
    const updateVisibleCount = () => setVisibleCount(getVisibleCount());
    window.addEventListener("resize", updateVisibleCount);
    return () => window.removeEventListener("resize", updateVisibleCount);
  }, []);

  useLayoutEffect(() => {
    if (previousVisibleCount.current === visibleCount || reviews.length === 0) return;

    const previousCount = previousVisibleCount.current;
    previousVisibleCount.current = visibleCount;
    setCurrentIndex((index) => {
      const selectedReview =
        ((index - previousCount) % reviews.length + reviews.length) % reviews.length;
      return visibleCount + selectedReview;
    });
  }, [reviews.length, visibleCount]);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateWidth = () => setContainerWidth(element.clientWidth);
    updateWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, [reviews.length]);

  useEffect(() => {
    if (isPaused || reviews.length < 2) return;

    const interval = window.setInterval(() => {
      setCurrentIndex((index) => Math.min(index + 1, visibleCount + reviews.length));
    }, SLIDE_INTERVAL);

    return () => window.clearInterval(interval);
  }, [isPaused, reviews.length, visibleCount]);

  useEffect(() => {
    const targetX = -(currentIndex * slideDistance);
    const layoutChanged =
      previousTrackLayout.current.visibleCount !== visibleCount ||
      previousTrackLayout.current.slideDistance !== slideDistance;
    previousTrackLayout.current = { visibleCount, slideDistance };

    if (containerWidth === 0 || layoutChanged) {
      trackX.set(targetX);
      return;
    }

    if (isPaused) return;

    const animation = animate(trackX, targetX, {
      duration: transitionEnabled && !shouldReduceMotion ? SLIDE_DURATION : 0,
      ease: "easeInOut",
    });

    return () => animation.stop();
  }, [
    containerWidth,
    currentIndex,
    isPaused,
    shouldReduceMotion,
    slideDistance,
    trackX,
    transitionEnabled,
    visibleCount,
  ]);

  useEffect(() => {
    if (reviews.length === 0) return;

    const firstReviewIndex = visibleCount;
    const afterLastReviewIndex = firstReviewIndex + reviews.length;
    const isAfterLastReview = currentIndex === afterLastReviewIndex;
    const isBeforeFirstReview = currentIndex === firstReviewIndex - 1;
    if (!isAfterLastReview && !isBeforeFirstReview) return;

    const timeout = window.setTimeout(() => {
      setTransitionEnabled(false);
      setCurrentIndex(
        isAfterLastReview ? firstReviewIndex : firstReviewIndex + reviews.length - 1
      );
      window.requestAnimationFrame(() => setTransitionEnabled(true));
    }, shouldReduceMotion ? 0 : SLIDE_DURATION * 1000);

    return () => window.clearTimeout(timeout);
  }, [currentIndex, reviews.length, shouldReduceMotion, visibleCount]);

  const changeReview = (direction: -1 | 1) => {
    setCurrentIndex((index) => {
      if (direction === -1) return Math.max(index - 1, visibleCount - 1);
      return Math.min(index + 1, visibleCount + reviews.length);
    });
  };

  const activeReviewIndex =
    reviews.length > 0
      ? ((currentIndex - visibleCount) % reviews.length + reviews.length) % reviews.length
      : 0;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX;
    pointerStartTime.current = performance.now();
    setIsPressPaused(true);
    setIsTapPaused(false);
    if (tapPauseTimeout.current !== null) {
      window.clearTimeout(tapPauseTimeout.current);
      tapPauseTimeout.current = null;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null || pointerStartTime.current === null) return;

    const swipeDistance = event.clientX - pointerStartX.current;
    const pressDuration = performance.now() - pointerStartTime.current;
    pointerStartX.current = null;
    pointerStartTime.current = null;
    setIsPressPaused(false);

    if (Math.abs(swipeDistance) >= 40) changeReview(swipeDistance > 0 ? -1 : 1);
    else if (pressDuration <= QUICK_TAP_MAX_DURATION) {
      setIsTapPaused(true);
      tapPauseTimeout.current = window.setTimeout(() => {
        setIsTapPaused(false);
        tapPauseTimeout.current = null;
      }, QUICK_TAP_PAUSE_DURATION);
    }
  };

  const handleFocusCapture = () => setIsFocused(true);
  const handleBlurCapture = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsFocused(false);
    }
  };

  return (
    <Reveal>
      <section
        ref={sectionRef}
        className="bg-forest-950 px-5 py-24 sm:px-8 lg:px-12"
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
      >
        <div className="mx-auto max-w-[1400px]">
          <SectionHeading
            label="Customer Reviews"
            heading="What Our Customers Say"
            subtitle="Experiences shared by our farming community."
            light
          />

          {import.meta.env.DEV && reviews.length > 0 && (
            <p className="mt-5 text-center text-xs font-medium uppercase tracking-[0.16em] text-gold/80">
              Sample reviews · Development preview only
            </p>
          )}

          {reviews.length > 0 ? (
            <>
              <div
                ref={containerRef}
                className="mt-12 overflow-hidden touch-pan-y"
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                  pointerStartX.current = null;
                  pointerStartTime.current = null;
                  setIsPressPaused(false);
                }}
              >
                <motion.div
                  className="flex items-stretch"
                  style={{ x: trackX }}
                >
                  {carouselReviews.map((review, index) => (
                    <article
                      key={`${review.id}-${index}`}
                      className="group relative flex shrink-0 flex-col overflow-hidden rounded-[22px] bg-white p-7 text-forest-900 shadow-[0_10px_30px_rgba(0,0,0,0.12)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(0,0,0,0.2)] sm:p-8"
                      style={{
                        width: cardWidth,
                        marginRight: CARD_GAP,
                        minHeight: 280,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-5 top-1 font-serif-display text-[88px] leading-none text-gold/15"
                      >
                        “
                      </span>
                      <div className="relative flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest-900 text-sm font-semibold tracking-wide text-gold">
                          {getInitials(review.name)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-serif-display truncate text-xl font-semibold text-forest-900">
                            {review.name}
                          </h3>
                          {review.date && (
                            <p className="mt-0.5 text-xs text-forest-900/50">{review.date}</p>
                          )}
                        </div>
                      </div>

                      <div
                        className="mt-5 flex gap-1 text-gold"
                        role="img"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }, (_, starIndex) => (
                          <Star
                            key={starIndex}
                            className="h-4 w-4"
                            fill={starIndex < review.rating ? "currentColor" : "none"}
                          />
                        ))}
                      </div>

                      <p
                        lang={review.language}
                        className={`mt-4 flex-1 text-[15px] leading-relaxed text-forest-900/75 ${getLanguageClass(review.language)}`}
                      >
                        “{review.text}”
                      </p>

                      {review.source === "google" && (
                        <p className="mt-5 text-xs font-medium text-forest-900/50">Google review</p>
                      )}
                    </article>
                  ))}
                </motion.div>
              </div>

              <div className="mt-8 flex justify-center">
                <div className="flex items-center justify-center gap-2" aria-label="Review pages">
                  {reviews.map((review, index) => (
                    <button
                      key={review.id}
                      type="button"
                      onClick={() => setCurrentIndex(visibleCount + index)}
                      aria-label={`Go to review ${index + 1}`}
                      aria-current={index === activeReviewIndex ? "true" : undefined}
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        index === activeReviewIndex
                          ? "w-7 bg-gold"
                          : "w-2.5 bg-cream/35 hover:bg-cream/70"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {GOOGLE_REVIEW_URL && (
                <div className="mt-6 text-center">
                  <a
                    href={GOOGLE_REVIEW_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-gold underline-offset-4 transition-colors hover:text-cream hover:underline"
                  >
                    View on Google
                  </a>
                </div>
              )}
            </>
          ) : (
            <p className="mt-10 text-center text-sm text-cream/65">
              Customer reviews will appear here as verified feedback becomes available.
            </p>
          )}
        </div>
      </section>
    </Reveal>
  );
}
