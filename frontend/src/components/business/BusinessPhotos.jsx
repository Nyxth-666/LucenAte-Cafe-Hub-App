import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, ChevronLeft, ChevronRight, Image, X } from "lucide-react";

import { getMenu } from "../../api/owner";
import { menuCategoryLabel } from "../../constants/business";
import { cardImage, fitImage } from "../../utils/cloudinary";
import { peso } from "../../utils/menu";

// `photos` = [{ key, url, caption }]
function Lightbox({ photos, index, onChange, onClose }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onChange((index - 1 + photos.length) % photos.length);
      if (event.key === "ArrowRight") onChange((index + 1) % photos.length);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [index, photos.length, onChange, onClose]);

  const button =
    "absolute rounded-full bg-surface/90 p-2.5 text-text-dark transition hover:bg-surface";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[2000] flex flex-col items-center justify-center gap-3 bg-text-dark/90 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <img
        src={fitImage(photos[index].url, 1600)}
        alt={photos[index].caption || ""}
        className="max-h-[80vh] max-w-full rounded-xl object-contain"
      />

      {photos[index].caption && (
        <p className="rounded-full bg-surface/90 px-4 py-1.5 text-sm text-text-dark">
          {photos[index].caption}
        </p>
      )}

      <button type="button" onClick={onClose} aria-label="Close" className={`${button} right-4 top-4`}>
        <X size={20} />
      </button>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => onChange((index - 1 + photos.length) % photos.length)}
            aria-label="Previous photo"
            className={`${button} left-4 top-1/2 -translate-y-1/2`}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => onChange((index + 1) % photos.length)}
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

function PhotoGrid({ photos, offset, label, onOpen }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map((photo, i) => (
        <li key={photo.key}>
          <button
            type="button"
            onClick={() => onOpen(offset + i)}
            aria-label={`Open ${label} photo: ${photo.caption || i + 1}`}
            className="group relative block w-full overflow-hidden rounded-xl border border-border"
          >
            <img
              src={cardImage(photo.url, 480)}
              alt={photo.caption || `${label} photo ${i + 1}`}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
            />
            {photo.caption && (
              <span className="absolute inset-x-0 bottom-0 truncate bg-text-dark/60 px-3 py-1.5 text-left text-xs text-white">
                {photo.caption}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function BusinessPhotos({ business }) {
  const [selected, setSelected] = useState(null);

  // Product photos come from the menu (same request the Menu tab uses).
  const menu = useQuery({
    queryKey: ["menu", business.id],
    queryFn: () => getMenu(business.id),
  });

  const placePhotos = (business.images ?? []).map((image) => ({
    key: `place-${image.id}`,
    url: image.url,
    caption: "",
  }));

  const menuPhotos = (menu.data ?? [])
    .filter((item) => item.image_url)
    .map((item) => ({
      key: `menu-${item.id}`,
      url: item.image_url,
      caption: `${item.name} · ${menuCategoryLabel(item.category)} · ${peso(item.price)}`,
    }));

  // One list, so the viewer can move through everything with the arrows.
  const everything = [...placePhotos, ...menuPhotos];

  return (
    <section className="space-y-6">
      {/* Heading */}
      <div>
        <h2 className="text-xl font-bold text-text-dark">Photos</h2>

        <p className="mt-1 text-sm text-text-secondary">
          Take a look inside {business.name}.
        </p>
      </div>

      {placePhotos.length > 0 && (
        <div>
          {menuPhotos.length > 0 && (
            <h3 className="mb-3 font-display text-lg font-bold text-text-dark">The place</h3>
          )}
          <PhotoGrid photos={placePhotos} offset={0} label="place" onOpen={setSelected} />
        </div>
      )}

      {menuPhotos.length > 0 && (
        <div>
          <h3 className="mb-3 font-display text-lg font-bold text-text-dark">From the menu</h3>
          <PhotoGrid photos={menuPhotos} offset={placePhotos.length} label="menu" onOpen={setSelected} />
        </div>
      )}

      {everything.length === 0 && (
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
          photos={everything}
          index={selected}
          onChange={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}

export default BusinessPhotos;
