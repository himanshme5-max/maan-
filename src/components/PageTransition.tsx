import { useEffect, useState } from "react";

const TRANSITION_DURATION = 2000;

export default function PageTransition() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = performance.now();
    let frameId = 0;

    const animateProgress = (timestamp: number) => {
      const elapsed = timestamp - startTime;
      const nextProgress = Math.min((elapsed / TRANSITION_DURATION) * 100, 100);
      setProgress(nextProgress);

      if (elapsed < TRANSITION_DURATION) {
        frameId = window.requestAnimationFrame(animateProgress);
      } else {
        setVisible(false);
      }
    };

    frameId = window.requestAnimationFrame(animateProgress);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-forest-950 transition-opacity duration-500 ${
        visible ? "loader-overlay-enter opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div className="loader-content flex flex-col items-center">
        <img
          src="/mann-organiculture-logo.png"
          alt="Mann Organiculture logo"
          className="loader-logo h-24 w-24 rounded-full object-cover shadow-[0_8px_32px_rgba(0,0,0,0.22)] sm:h-28 sm:w-28"
        />
        <p className="loader-title font-serif-display mt-6 text-[30px] leading-none text-cream sm:text-[36px]">
          Mann Organiculture
        </p>
        <div className="mt-8 flex w-[min(220px,calc(100vw-48px))] flex-col items-center gap-2">
          <div
            role="progressbar"
            aria-label="Loading"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-[3px] w-full overflow-hidden rounded-full bg-cream/15"
          >
            <div
              className="h-full rounded-full bg-gold shadow-[0_0_10px_rgba(201,154,61,0.65)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="font-sans text-xs tabular-nums tracking-wide text-gold">
            {Math.round(progress)}%
          </span>
        </div>
      </div>
    </div>
  );
}