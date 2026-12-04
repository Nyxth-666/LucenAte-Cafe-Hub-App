import FormField from "./FormField";
import LocationPicker from "./LocationPicker";
import { inputClass } from "./styles";
import { CITY, LUCENA_BARANGAYS } from "../../constants/lucena";

function LocationFields({ values, errors = {}, onChange }) {
  return (
    <div className="space-y-5">
      <FormField id="loc-street" label="Street address" error={errors.street_address}>
        <input
          id="loc-street"
          value={values.street_address}
          onChange={(event) => onChange({ street_address: event.target.value })}
          placeholder="e.g. Block 1, Purok 3"
          aria-invalid={Boolean(errors.street_address)}
          className={inputClass(Boolean(errors.street_address))}
        />
      </FormField>

      <div className="grid gap-5 md:grid-cols-2">
        <FormField id="loc-barangay" label="Barangay" error={errors.barangay}>
          <select
            id="loc-barangay"
            value={values.barangay}
            onChange={(event) => onChange({ barangay: event.target.value })}
            aria-invalid={Boolean(errors.barangay)}
            className={inputClass(Boolean(errors.barangay))}
          >
            <option value="">Select barangay</option>
            {LUCENA_BARANGAYS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="loc-city" label="City" hint="LucenAte covers Lucena City only.">
          <input id="loc-city" value={CITY} readOnly className={inputClass()} />
        </FormField>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-text-secondary">
          Pin your entrance on the map
        </span>
        <LocationPicker
          latitude={values.latitude}
          longitude={values.longitude}
          onChange={onChange}
        />
      </div>
    </div>
  );
}

export default LocationFields;
