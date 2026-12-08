// Cloudinary can resize on the fly by adding a transformation to the url:
//   .../upload/v123/pic.jpg  ->  .../upload/c_fill,w_600,h_450/v123/pic.jpg
// Smaller images = faster pages. Non-Cloudinary urls are returned unchanged.

const insert = (url, transformation) =>
  url && url.includes("/upload/")
    ? url.replace("/upload/", `/upload/${transformation}/`)
    : url;

// Cropped to a fixed ratio, for cards and thumbnails.
export const cardImage = (url, width = 640) =>
  insert(url, `c_fill,w_${width},h_${Math.round(width * 0.75)},q_auto,f_auto`);

// Not cropped, just shrunk, for galleries and the big header.
export const fitImage = (url, width = 1200) =>
  insert(url, `c_limit,w_${width},q_auto,f_auto`);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateImageFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP photo.";
  if (file.size > MAX_IMAGE_BYTES) return "That photo is over 5 MB.";
  return "";
}
