import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import CartDrawer from "./CartDrawer";

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const searchTargetId =
    typeof location.state === "object" &&
    location.state !== null &&
    "searchTargetId" in location.state &&
    typeof location.state.searchTargetId === "string"
      ? location.state.searchTargetId
      : null;

  useEffect(() => {
    if (!searchTargetId) return;

    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        document.getElementById(searchTargetId)?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "start",
        });
      });
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [location.key, searchTargetId]);

  return (
    <div className="min-h-screen bg-offwhite">
      <Navbar />
      <main>{children}</main>
      <Footer />
      <WhatsAppButton />
      <CartDrawer />
    </div>
  );
}
