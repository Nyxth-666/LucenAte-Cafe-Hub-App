import { useEffect, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Image, X } from "lucide-react";

import { cardImage, fitImage } from "../../utils/cloudinary";

function Lightbox({ images, index, onChange, onClose }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onChange((index - 1 + images.length) % images.length);
      if (event.key === "ArrowRight") onChange((index + 1) % images.length);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [index, images.length, onChange, onClose]);

  const button =
    "absolute rounded-full bg-surface/90 p-2.5 text-text-dark transition hover:bg-surface";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-text-dark/90 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <img
        src={fitImage(images[index].url, 1600)}
        alt=""
        className="max-h-[85vh] max-w-full rounded-xl object-contain"
      />

      <button type="button" onClick={onClose} aria-label="Close" className={`${button} right-4 top-4`}>
        <X size={20} />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => onChange((index - 1 + images.length) % images.length)}
            aria-label="Previous photo"
            className={`${button} left-4 top-1/2 -translate-y-1/2`}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => onChange((index + 1) % images.length)}
            aria-label="Next photo"
            className={`${button} right-4 top-1/2 -translate-y-1/2`}
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}
    </div>
  );
}

function BusinessPhotos({ business }) {
  const images = business.images ?? [];
  const [selected, setSelected] = useState(null);

  return (
    <section className="space-y-6">
      {/* Heading */}
      <div>
        <h2 className="text-xl font-bold text-text-dark">Photos</h2>

        <p className="mt-1 text-sm text-text-secondary">
          Take a look inside {business.name}.
        </p>
      </div>

      {images.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setSelected(index)}
                aria-label={`Open photo ${index + 1} of ${images.length}`}
                className="block w-full overflow-hidden rounded-xl border border-border"
              >
                <img
                  src={cardImage(image.url, 480)}
                  alt={`${business.name}, photo ${index + 1}`}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition duration-300 hover:scale-105"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/30">
            <Image size={30} className="text-accent" />
          </div>

          <h3 className="mt-5 text-lg font-bold text-text-dark">No photos available yet</h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
            Photos of {business.name} will appear here once they become available.
          </p>

          <div className="mt-6 flex items-center gap-2 text-xs text-text-secondary">
            <Camera size={15} />
            <span>Business photo gallery</span>
          </div>
        </div>
      )}

      {selected !== null && (
        <Lightbox
          images={images}
          index={selected}
          onChange={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}

export default BusinessPhotos;
