import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import AuthShell from "../components/auth/AuthShell";
import RoleSwitch from "../components/auth/RoleSwitch";
import AccountFields from "../components/auth/AccountFields";
import GoogleButton from "../components/auth/GoogleButton";
import { useAuth } from "../context/useAuth";
import { registerUser } from "../api/auth";
import { validateAccount } from "../utils/validators";
import { fieldError, flattenErrors } from "../utils/auth";

const EMPTY = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  confirm: "",
  agree: false,
};

function RegisterPage() {
  const { login } = useAuth();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (patch) => setForm((current) => ({ ...current, ...patch }));

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const nextErrors = validateAccount(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);

    try {
      await registerUser({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
    } catch (error) {
      const data = error.response?.data;

      if (!error.response) {
        setFormError("Can’t reach the server. Check your connection and try again.");
      } else {
        setErrors({
          first_name: fieldError(data, "first_name"),
          last_name: fieldError(data, "last_name"),
          email: fieldError(data, "email"),
          password: fieldError(data, "password"),
        });
        const knownFields = ["first_name", "last_name", "email", "password"];
        if (!knownFields.some((key) => data?.[key])) {
          setFormError(flattenErrors(data)[0] || "Something went wrong. Please try again.");
        }
      }
      setSubmitting(false);
      return;
    }

    try {
      await login(form.email.trim(), form.password);
      toast.success("Account created. Welcome to LucenAte!");
    } catch {
      setSubmitting(false);
      toast.success("Account created. Please sign in.");
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Sign up to save and review your favorite places"
    >
      <div className="space-y-6">
        <RoleSwitch active="user" />

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error"
            >
              {formError}
            </p>
          )}

          <AccountFields values={form} errors={errors} onChange={update} />

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-primary-dark px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating account…" : "Create Account"}
          </button>
        </form>
      </div>

      <p className="my-4 text-center font-display text-sm text-text-secondary">OR</p>

      <GoogleButton />

      <p className="mt-6 text-center font-display text-sm text-text-secondary">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-accent hover:underline">
          Log in here.
        </Link>
      </p>
    </AuthShell>
  );
}

export default RegisterPage;
