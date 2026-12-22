import { DAYS, defaultHours } from "../constants/business";
import { CITY, PROVINCE } from "../constants/lucena";
import { EMAIL_PATTERN, validatePhone } from "./validators";
import { to12Hour } from "./time";

export const emptyDetails = () => ({
  name: "",
  business_type: "CAFE",
  price_range: "₱₱",
  phone_number: "",
  email: "",
  description: "",
  features: [], // feature ids
});

export const emptyLocation = () => ({
  street_address: "",
  barangay: "",
  latitude: null,
  longitude: null,
});

export const MIN_DESCRIPTION = 20;
export const MAX_DESCRIPTION = 500;

// contactOptional: admins can list a place without a phone number or email.
// Whatever IS typed must still be valid.
export function validateDetails(values, { contactOptional = false } = {}) {
  const errors = {};

  if (!values.name.trim()) errors.name = "Enter your business name.";
  else if (values.name.length > 150) errors.name = "Keep the name under 150 characters.";

  if (!(contactOptional && !values.phone_number.trim())) {
    const phoneProblem = validatePhone(values.phone_number);
    if (phoneProblem) errors.phone_number = phoneProblem;
  }

  if (!(contactOptional && !values.email.trim())) {
    if (!values.email.trim()) errors.email = "Enter a contact email.";
    else if (!EMAIL_PATTERN.test(values.email.trim())) {
      errors.email = "Enter a valid email address.";
    }
  }

  const length = values.description.trim().length;
  if (length < MIN_DESCRIPTION) {
    errors.description = `Write at least ${MIN_DESCRIPTION} characters about your place.`;
  } else if (length > MAX_DESCRIPTION) {
    errors.description = `Keep it under ${MAX_DESCRIPTION} characters.`;
  }

  return errors;
}

export function validateLocation(values) {
  const errors = {};
  if (!values.street_address.trim()) errors.street_address = "Enter your street address.";
  if (!values.barangay) errors.barangay = "Choose your barangay.";
  return errors;
}

// Returns { [dayIndex]: message }
export function validateHours(hours) {
  const errors = {};

  hours.forEach((entry) => {
    if (entry.is_closed) return;

    if (!entry.opening || !entry.closing) {
      errors[entry.day] = "Set both times.";
    } else if (entry.opening >= entry.closing) {
      errors[entry.day] = "Closing time must be after opening time.";
    }
  });

  if (hours.every((entry) => entry.is_closed)) {
    errors.all = "Open at least one day.";
  }

  return errors;
}

export function hoursToPayload(hours) {
  return hours.map((entry) =>
    entry.is_closed
      ? { day: entry.day, is_closed: true, opening: null, closing: null }
      : {
          day: entry.day,
          is_closed: false,
          opening: entry.opening,
          closing: entry.closing,
        },
  );
}

// API gives "07:00:00" strings and may skip days. Returns all 7 days.
export function hoursFromApi(list = []) {
  return defaultHours().map((fallback) => {
    const found = list.find((item) => item.day === fallback.day);

    if (!found) return { ...fallback, is_closed: true };

    return {
      day: found.day,
      is_closed: found.is_closed,
      opening: found.opening ? found.opening.slice(0, 5) : fallback.opening,
      closing: found.closing ? found.closing.slice(0, 5) : fallback.closing,
    };
  });
}

export function locationToPayload(location) {
  const hasPin = location.latitude !== null && location.longitude !== null;

  return {
    street_address: location.street_address.trim(),
    barangay: location.barangay,
    city: CITY,
    province: PROVINCE,
    // Backend allows 6 decimal places.
    latitude: hasPin ? Number(location.latitude).toFixed(6) : null,
    longitude: hasPin ? Number(location.longitude).toFixed(6) : null,
  };
}

export function locationFromApi(locations = []) {
  const first = locations[0];
  if (!first) return emptyLocation();

  return {
    street_address: first.street_address ?? "",
    barangay: first.barangay ?? "",
    latitude: first.latitude === null ? null : Number(first.latitude),
    longitude: first.longitude === null ? null : Number(first.longitude),
  };
}

export function detailsToPayload(details) {
  return {
    name: details.name.trim(),
    business_type: details.business_type,
    price_range: details.price_range,
    phone_number: details.phone_number.trim(),
    email: details.email.trim(),
    description: details.description.trim(),
    features: details.features,
  };
}

// "Mon–Fri 7:00 AM–9:00 PM · Sat 8:00 AM–10:00 PM · Sun closed"
export function summarizeHours(hours) {
  const short = DAYS.map((day) => day.slice(0, 3));
  const label = (entry) =>
    entry.is_closed
      ? "closed"
      : `${to12Hour(entry.opening)}–${to12Hour(entry.closing)}`;

  const groups = [];

  hours.forEach((entry) => {
    const last = groups[groups.length - 1];

    if (last && last.text === label(entry)) last.end = entry.day;
    else groups.push({ start: entry.day, end: entry.day, text: label(entry) });
  });

  return groups
    .map((group) => {
      const days =
        group.start === group.end
          ? short[group.start]
          : `${short[group.start]}–${short[group.end]}`;
      return `${days} ${group.text}`;
    })
    .join(" · ");
}

// What the shared editor starts from. `business.features` must be feature IDS.
export function editorStateFromBusiness(business) {
  return {
    details: {
      name: business.name,
      business_type: business.business_type,
      price_range: business.price_range,
      phone_number: business.phone_number,
      email: business.email,
      description: business.description,
      features: business.features,
    },
    location: locationFromApi(business.locations),
    hours: hoursFromApi(business.operating_hours),
  };
}

export const emptyEditorState = () => ({
  details: emptyDetails(),
  location: emptyLocation(),
  hours: defaultHours(),
});

// The request body the API expects for create / edit.
export const editorPayload = ({ details, location, hours }) => ({
  ...detailsToPayload(details),
  operating_hours: hoursToPayload(hours),
  location: locationToPayload(location),
});
