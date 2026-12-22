import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { getUploadSignature, uploadToCloudinary } from "../../api/photos";
import { flattenErrors } from "../../utils/auth";
import { cardImage, validateImageFile } from "../../utils/cloudinary";

// One product photo for a menu item. Uploads to Cloudinary as soon as a file
// is chosen, then reports { image_url, image_public_id } to the form.
// (The item itself is only saved when the form is submitted.)
function MenuItemImageField({ businessId, value, onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(file) {
    if (!file) return;

    const problem = validateImageFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }

    setUploading(true);

    try {
      const signature = await getUploadSignature(businessId, "menu");
      const uploaded = await uploadToCloudinary(file, signature);
      onChange({ image_url: uploaded.url, image_public_id: uploaded.public_id });
    } catch (error) {
      toast.error(flattenErrors(error.response?.data)[0] || error.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-text-secondary">Product photo (optional)</span>

      <div className="flex items-center gap-4">
        {value.image_url ? (
          <img
            src={cardImage(value.image_url, 240)}
            alt="Product preview"
            className="h-20 w-28 rounded-xl border border-border object-cover"
          />
        ) : (
          <div className="flex h-20 w-28 items-center justify-center rounded-xl border border-dashed border-accent/50 bg-background text-text-secondary">
            <ImagePlus size={22} aria-hidden="true" />
          </div>
        )}

        <div className="flex flex-col items-start gap-1.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="text-sm font-semibold text-accent hover:underline disabled:opacity-60"
          >
            {uploading ? "Uploading…" : value.image_url ? "Replace photo" : "Add photo"}
          </button>

          {value.image_url && !uploading && (
            <button
              type="button"
              onClick={() => onChange({ image_url: "", image_public_id: "" })}
              className="flex items-center gap-1 text-xs text-text-secondary hover:text-error"
            >
              <Trash2 size={13} aria-hidden="true" />
              Remove
            </button>
          )}

          <span className="text-xs text-text-secondary">JPG, PNG or WebP, up to 5 MB.</span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            handleFile(event.target.files[0]);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

export default MenuItemImageField;
