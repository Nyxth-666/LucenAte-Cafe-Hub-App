import FormField from "./FormField";
import Chip from "./Chip";
import { inputClass } from "./styles";
import { BUSINESS_TYPES, PRICE_RANGES } from "../../constants/business";
import { MAX_DESCRIPTION } from "../../utils/businessForm";

// Used by the registration wizard (step 1) and the dashboard editor.
function BusinessDetailsFields({
  values,
  errors = {},
  onChange,
  featureOptions = [],
  featuresLoading = false,
  featuresFailed = false,
  ownerName,
  contactOptional = false,
}) {
  const set = (key) => (event) => onChange({ [key]: event.target.value });

  function toggleFeature(id) {
    const next = values.features.includes(id)
      ? values.features.filter((item) => item !== id)
      : [...values.features, id];
    onChange({ features: next });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <FormField id="biz-name" label="Business name" error={errors.name}>
          <input
            id="biz-name"
            value={values.name}
            onChange={set("name")}
            placeholder="e.g. Daily Joe"
            aria-invalid={Boolean(errors.name)}
            className={inputClass(Boolean(errors.name))}
          />
        </FormField>

        {ownerName !== undefined && (
          <FormField id="biz-owner" label="Owner name" hint="From your account.">
            <input
              id="biz-owner"
              value={ownerName}
              readOnly
              className={inputClass()}
            />
          </FormField>
        )}

        <FormField id="biz-type" label="Business type">
          <select
            id="biz-type"
            value={values.business_type}
            onChange={set("business_type")}
            className={inputClass()}
          >
            {BUSINESS_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </FormField>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-text-secondary">
            Price range
          </span>
          <div className="flex gap-2" role="group" aria-label="Price range">
            {PRICE_RANGES.map((range) => (
              <Chip
                key={range}
                selected={values.price_range === range}
                onClick={() => onChange({ price_range: range })}
              >
                {range}
              </Chip>
            ))}
          </div>
        </div>

        <FormField id="biz-phone" label={contactOptional ? "Contact number (optional)" : "Contact number"} error={errors.phone_number}>
          <input
            id="biz-phone"
            type="tel"
            value={values.phone_number}
            onChange={set("phone_number")}
            placeholder="0917 123 4567"
            aria-invalid={Boolean(errors.phone_number)}
            className={inputClass(Boolean(errors.phone_number))}
          />
        </FormField>

        <FormField id="biz-email" label={contactOptional ? "Email address (optional)" : "Email address"} error={errors.email}>
          <input
            id="biz-email"
            type="email"
            value={values.email}
            onChange={set("email")}
            placeholder="hello@yourplace.com"
            aria-invalid={Boolean(errors.email)}
            className={inputClass(Boolean(errors.email))}
          />
        </FormField>
      </div>

      <FormField
        id="biz-description"
        label="Short description"
        error={errors.description}
        hint={`${values.description.trim().length}/${MAX_DESCRIPTION}`}
      >
        <textarea
          id="biz-description"
          rows={4}
          value={values.description}
          onChange={set("description")}
          placeholder="Tell customers what makes your place special"
          aria-invalid={Boolean(errors.description)}
          className={`${inputClass(Boolean(errors.description))} resize-y`}
        />
      </FormField>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-text-secondary">
          Features
        </span>

        {featuresLoading && (
          <p className="text-sm text-text-secondary">Loading features…</p>
        )}

        {featuresFailed && (
          <p className="text-sm text-error">
            Couldn’t load features. You can add them later from your dashboard.
          </p>
        )}

        {!featuresLoading && !featuresFailed && featureOptions.length === 0 && (
          <p className="text-sm text-text-secondary">No features available yet.</p>
        )}

        <div className="flex flex-wrap gap-2" role="group" aria-label="Features">
          {featureOptions.map((feature) => (
            <Chip
              key={feature.id}
              selected={values.features.includes(feature.id)}
              onClick={() => toggleFeature(feature.id)}
            >
              {feature.name}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}

export default BusinessDetailsFields;
