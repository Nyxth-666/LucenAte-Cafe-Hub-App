import { inputClass } from "../forms/styles";
import FormField from "../forms/FormField";
import PasswordField from "./PasswordField";

// first/last name, email, password, confirm, terms.
// Used by user registration AND the business-owner account step.
function AccountFields({ values, errors, onChange }) {
  const set = (key) => (event) => onChange({ [key]: event.target.value });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="first_name" error={errors.first_name}>
          <input
            id="first_name"
            value={values.first_name}
            onChange={set("first_name")}
            placeholder="First Name"
            aria-label="First name"
            aria-invalid={Boolean(errors.first_name)}
            autoComplete="given-name"
            className={inputClass(Boolean(errors.first_name))}
          />
        </FormField>

        <FormField id="last_name" error={errors.last_name}>
          <input
            id="last_name"
            value={values.last_name}
            onChange={set("last_name")}
            placeholder="Last Name"
            aria-label="Last name"
            aria-invalid={Boolean(errors.last_name)}
            autoComplete="family-name"
            className={inputClass(Boolean(errors.last_name))}
          />
        </FormField>
      </div>

      <FormField id="email" error={errors.email}>
        <input
          id="email"
          type="email"
          value={values.email}
          onChange={set("email")}
          placeholder="Email"
          aria-label="Email"
          aria-invalid={Boolean(errors.email)}
          autoComplete="email"
          className={inputClass(Boolean(errors.email))}
        />
      </FormField>

      <PasswordField
        id="password"
        placeholder="Password"
        value={values.password}
        onChange={set("password")}
        error={errors.password}
        hint="At least 8 characters, with a number and a symbol."
        autoComplete="new-password"
      />

      <PasswordField
        id="confirm"
        placeholder="Confirm Password"
        value={values.confirm}
        onChange={set("confirm")}
        error={errors.confirm}
        autoComplete="new-password"
      />

      <div>
        <label className="flex items-start gap-3 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={values.agree}
            onChange={(event) => onChange({ agree: event.target.checked })}
            className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
          />
          <span>I agree to the Terms and Conditions and Privacy Policy.</span>
        </label>
        {errors.agree && (
          <p role="alert" className="mt-1.5 text-xs text-error">
            {errors.agree}
          </p>
        )}
      </div>
    </div>
  );
}

export default AccountFields;
