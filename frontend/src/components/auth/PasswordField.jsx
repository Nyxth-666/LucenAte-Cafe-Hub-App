import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { inputClass } from "../forms/styles";
import FormField from "../forms/FormField";

function PasswordField({
  id,
  placeholder,
  value,
  onChange,
  error,
  hint,
  autoComplete = "current-password",
}) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField id={id} error={error} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete={autoComplete}
          className={`${inputClass(Boolean(error))} pr-12`}
        />

        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-secondary transition hover:text-text-dark"
        >
          {visible ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      </div>
    </FormField>
  );
}

export default PasswordField;
