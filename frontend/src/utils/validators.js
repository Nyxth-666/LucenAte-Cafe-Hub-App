export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePassword(password) {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/\d/.test(password)) return "Add at least one number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Add at least one symbol.";
  return "";
}

export function validatePhone(value) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 13) {
    return "Enter a valid contact number.";
  }
  if (!/^[\d\s()+-]+$/.test(value)) return "Use digits, spaces, + or - only.";
  return "";
}

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];

export function validateDocument(file) {
  const extension = file.name.split(".").pop().toLowerCase();

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return "Upload a PDF, JPG or PNG file.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "That file is over 5 MB. Choose a smaller one.";
  }
  return "";
}

export function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateAccount(values) {
  const errors = {};

  if (!values.first_name.trim()) errors.first_name = "Enter your first name.";
  if (!values.last_name.trim()) errors.last_name = "Enter your last name.";

  if (!values.email.trim()) errors.email = "Enter your email.";
  else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  const passwordProblem = validatePassword(values.password);
  if (passwordProblem) errors.password = passwordProblem;

  if (!errors.password && values.password !== values.confirm) {
    errors.confirm = "Passwords don't match.";
  }

  if (!values.agree) errors.agree = "Agree to the terms to continue.";

  return errors;
}
