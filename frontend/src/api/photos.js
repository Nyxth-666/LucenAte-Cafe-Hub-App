import api from "./axios";

// Step 1: ask OUR server for a signature (the secret stays on the server).
// folder: "" for the business's own photos, "menu" for product photos.
export const getUploadSignature = async (businessId, folder = "") =>
  (
    await api.get(`businesses/${businessId}/images/signature/`, {
      params: folder ? { folder } : {},
    })
  ).data;

// Step 2: upload straight to Cloudinary. We use plain fetch on purpose:
// our axios instance would attach the login token, which Cloudinary rejects.
export async function uploadToCloudinary(file, signature) {
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signature.api_key);
  body.append("timestamp", signature.timestamp);
  body.append("signature", signature.signature);
  body.append("folder", signature.folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloud_name}/image/upload`,
    { method: "POST", body },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || "Upload to Cloudinary failed.");
  }

  return { url: data.secure_url, public_id: data.public_id };
}

// Step 3: tell OUR server about it so it's attached to the business.
export const saveImage = async (businessId, image) =>
  (await api.post(`businesses/${businessId}/images/`, image)).data;

export const setCoverImage = async (imageId) =>
  (await api.patch(`businesses/images/${imageId}/`, { is_cover: true })).data;

export const deleteImage = async (imageId) => {
  await api.delete(`businesses/images/${imageId}/`);
};
