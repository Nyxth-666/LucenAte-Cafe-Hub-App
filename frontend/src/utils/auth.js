export function homeFor(user) {
  if (user?.role === "BUSINESS_OWNER") return "/dashboard";
  return "/";
}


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

export function fieldError(data, key) {
  const value = data?.[key];
  if (!value) return "";
  return Array.isArray(value) ? String(value[0]) : String(value);
}
