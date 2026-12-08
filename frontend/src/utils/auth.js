// Where each kind of account lands after logging in.
export function homeFor(user) {
  if (user?.is_admin) return "/admin";
  if (user?.role === "BUSINESS_OWNER") return "/dashboard";
  return "/";
}

// Turn a Django REST error body into a list of readable sentences.
// Handles: {detail}, {field: ["msg"]}, nested {business: {name: ["msg"]}}.
export function flattenErrors(data) {
  if (!data) return [];
  if (typeof data === "string") return [data];
  if (Array.isArray(data)) return data.flatMap(flattenErrors);

  return Object.entries(data).flatMap(([key, value]) => {
    const messages = flattenErrors(value);
    if (key === "detail" || key === "non_field_errors") return messages;
    const label = key.replaceAll("_", " ");
    return messages.map((message) => `${label}: ${message}`);
  });
}

// Pull one field's first message out of a DRF error body.
export function fieldError(data, key) {
  const value = data?.[key];
  if (!value) return "";
  return Array.isArray(value) ? String(value[0]) : String(value);
}
