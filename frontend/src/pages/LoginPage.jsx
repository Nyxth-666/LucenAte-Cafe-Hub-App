import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import AuthShell from "../components/auth/AuthShell";
import PasswordField from "../components/auth/PasswordField";
import GoogleButton from "../components/auth/GoogleButton";
import FormField from "../components/forms/FormField";
import { inputClass } from "../components/forms/styles";
import { useAuth } from "../context/useAuth";
import { EMAIL_PATTERN } from "../utils/validators";
import { flattenErrors } from "../utils/auth";

function LoginPage() {
  const { login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "Enter your email.";
    else if (form.email.includes("@") && !EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!form.password) nextErrors.password = "Enter your password.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);

    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.first_name || "friend"}!`);
    } catch (error) {
      if (!error.response) {
        setFormError("Can’t reach the server. Check your connection and try again.");
      } else if (error.response.status === 401) {
        setFormError("Incorrect email or password.");
      } else {
        setFormError(
          flattenErrors(error.response.data)[0] ||
            "Something went wrong. Please try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="Welcome!" subtitle="Sign in to your account.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-sm text-error"
          >
            {formError}
          </p>
        )}

        <FormField id="email" error={errors.email}>
          <input
            id="email"
            type="text"
            inputMode="email"
            value={form.email}
            onChange={set("email")}
            placeholder="Email"
            aria-label="Email"
            aria-invalid={Boolean(errors.email)}
            autoComplete="username"
            className={inputClass(Boolean(errors.email))}
          />
        </FormField>

        <PasswordField
          id="password"
          placeholder="Password"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
        />

        <div className="text-right">
          <button
            type="button"
            onClick={() => toast("Password reset isn’t available yet.")}
            className="text-xs text-text-secondary transition hover:text-accent"
          >
            Forgot your password?
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-primary-dark px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="my-4 text-center font-display text-sm text-text-secondary">OR</p>

      <GoogleButton />

      <p className="mt-6 text-center font-display text-sm text-text-secondary">
        Don’t have an account?{" "}
        <Link to="/register" className="font-semibold text-accent hover:underline">
          Sign up here.
        </Link>
      </p>
    </AuthShell>
  );
}

export default LoginPage;
