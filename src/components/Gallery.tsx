import { useEffect, useState } from "react";
import { X } from "lucide-react";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";
import { fetchPublishedGallery, type GalleryImage } from "../lib/supabase";

export default function Gallery() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activeRequest = true;
    const loadImages = async () => {
      try {
        const result = await fetchPublishedGallery();
        if (!activeRequest) return;
        if (result.error) {
          setError(result.error);
          return;
        }
        setImages(result.data ?? []);
      } catch (loadError) {
        if (!activeRequest) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load gallery photographs."
        );
      } finally {
        if (activeRequest) setLoading(false);
      }
    };
    void loadImages();
    return () => {
      activeRequest = false;
    };
  }, []);

  return (
    <section className="bg-offwhite px-5 py-24 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading
          label="Gallery"
          heading="Life at Mann Organiculture"
          subtitle="Real moments from the fields, the people and the farm."
        />

        {loading && (
          <p role="status" className="mt-10 text-center text-sm text-forest-900/55">
            Loading gallery photographs...
          </p>
        )}
        {error && (
          <p role="alert" className="mt-10 text-center text-sm text-red-700">
            Gallery photographs could not be loaded: {error}
          </p>
        )}
        {!loading && !error && images.length === 0 && (
          <p className="mt-10 text-center text-sm text-forest-900/55">
            No gallery photographs are currently published.
          </p>
        )}

        <div className="mt-14 columns-1 gap-4 sm:columns-2 lg:columns-4 [&>*]:mb-4">
          {images.map((image, index) => (
            <Reveal key={image.image_key} delay={index * 0.1} scaleFrom={1.04}>
              <button
                type="button"
                onClick={() => setActive(index)}
                className="group relative block w-full overflow-hidden rounded-[18px]"
                aria-label={`View ${image.alt_text || "gallery photograph"}`}
              >
                <img
                  src={image.image_url}
                  alt={image.alt_text}
                  loading="lazy"
                  className="w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-forest-950/0 transition-colors group-hover:bg-forest-950/10" />
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {active !== null && images[active] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/92 p-6"
          onClick={() => setActive(null)}
        >
          <button
            type="button"
            className="absolute right-6 top-6 text-cream/80 hover:text-cream"
            onClick={() => setActive(null)}
            aria-label="Close"
          >
            <X className="h-8 w-8" />
          </button>
          <img
            src={images[active].image_url}
            alt={images[active].alt_text}
            className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
