import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import { primaryButton } from "../../components/forms/styles";
import {
  deleteImage,
  getUploadSignature,
  saveImage,
  setCoverImage,
  uploadToCloudinary,
} from "../../api/photos";
import { flattenErrors } from "../../utils/auth";
import { cardImage, validateImageFile } from "../../utils/cloudinary";

const MAX_PHOTOS = 8;

const messageFrom = (error) =>
  flattenErrors(error.response?.data)[0] || error.message || "Something went wrong.";

function PhotosTab() {
  const { business } = useBusiness();
  const queryClient = useQueryClient();
  const inputRef = useRef(null);

  // { done, total } while uploading, otherwise null
  const [uploading, setUploading] = useState(null);

  const images = business.images;
  const slotsLeft = MAX_PHOTOS - images.length;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["my-businesses"] }); // owner dashboard
    queryClient.invalidateQueries({ queryKey: ["admin-business"] }); // admin edit screen
  };

  async function handleFiles(fileList) {
    const chosen = Array.from(fileList);
    if (chosen.length === 0) return;

    if (chosen.length > slotsLeft) {
      toast.error(`You can add ${slotsLeft} more photo${slotsLeft === 1 ? "" : "s"}. Extra files were skipped.`);
    }

    const files = [];
    for (const file of chosen.slice(0, slotsLeft)) {
      const problem = validateImageFile(file);
      if (problem) toast.error(`${file.name}: ${problem}`);
      else files.push(file);
    }
    if (files.length === 0) return;

    let added = 0;
    setUploading({ done: 0, total: files.length });

    for (const [index, file] of files.entries()) {
      try {
        const signature = await getUploadSignature(business.id); // 1. ask our server
        const uploaded = await uploadToCloudinary(file, signature); // 2. upload to Cloudinary
        await saveImage(business.id, uploaded); // 3. tell our server
        added += 1;
      } catch (error) {
        toast.error(`${file.name}: ${messageFrom(error)}`);
        if (error.response?.status === 503) break; // uploads aren't set up: stop trying
      }
      setUploading({ done: index + 1, total: files.length });
    }

    setUploading(null);
    if (added > 0) {
      toast.success(added === 1 ? "Photo added." : `${added} photos added.`);
      refresh();
    }
  }

  const makeCover = useMutation({
    mutationFn: (image) => setCoverImage(image.id),
    onSuccess: () => {
      toast.success("Cover photo updated.");
      refresh();
    },
    onError: (error) => toast.error(messageFrom(error)),
  });

  const remove = useMutation({
    mutationFn: (image) => deleteImage(image.id),
    onSuccess: () => {
      toast.success("Photo deleted.");
      refresh();
    },
    onError: (error) => toast.error(messageFrom(error)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">Photos</h1>
          <p className="mt-1 text-text-secondary">
            Good photos are the first thing visitors notice. The cover photo shows on your card and page header.
          </p>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={Boolean(uploading) || slotsLeft <= 0}
          className={primaryButton}
        >
          <ImagePlus size={16} aria-hidden="true" />
          {uploading ? `Uploading ${uploading.done + 1} of ${uploading.total}…` : "Add photos"}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {images.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-accent/50 bg-surface px-6 py-14 text-center">
          <ImagePlus size={30} className="mx-auto text-accent" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-text-dark">No photos yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Add your best shot first. It becomes your cover photo. JPG, PNG or WebP, up to 5 MB each.
          </p>
        </div>
      ) : (
        <Panel title={`${images.length} of ${MAX_PHOTOS} photos`}>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((image) => (
              <li key={image.id} className="overflow-hidden rounded-xl border border-border bg-background">
                <div className="relative">
                  <img
                    src={cardImage(image.url, 480)}
                    alt=""
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  {image.is_cover && (
                    <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-surface/95 px-2.5 py-1 text-xs font-semibold text-text-dark">
                      <Star size={12} className="fill-warning text-warning" aria-hidden="true" />
                      Cover
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 p-2.5">
                  {image.is_cover ? (
                    <span className="px-1 text-xs text-text-secondary">Cover photo</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makeCover.mutate(image)}
                      disabled={makeCover.isPending}
                      className="px-1 text-xs font-semibold text-accent hover:underline"
                    >
                      Make cover
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Delete this photo?")) remove.mutate(image);
                    }}
                    disabled={remove.isPending}
                    aria-label="Delete photo"
                    className="rounded-lg p-1.5 text-text-secondary transition hover:bg-error/10 hover:text-error"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

export default PhotosTab;
