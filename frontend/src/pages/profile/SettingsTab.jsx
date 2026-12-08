import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";

import Panel from "../../components/dashboard/Panel";
import PasswordField from "../../components/auth/PasswordField";
import FormField from "../../components/forms/FormField";
import { inputClass, primaryButton } from "../../components/forms/styles";
import { changePassword, updateMe } from "../../api/profile";
import { useAuth } from "../../context/useAuth";
import { fieldError, flattenErrors } from "../../utils/auth";
import { validatePassword } from "../../utils/validators";

function NameForm() {
  const { user, updateUser } = useAuth();
  const [first, setFirst] = useState(user.first_name);
  const [last, setLast] = useState(user.last_name);
  const [errors, setErrors] = useState({});

  const save = useMutation({
    mutationFn: () => updateMe({ first_name: first.trim(), last_name: last.trim() }),
    onSuccess: (updated) => {
      updateUser(updated);
      toast.success("Profile updated.");
    },
    onError: (error) => {
      const data = error.response?.data;
      setErrors({ first_name: fieldError(data, "first_name"), last_name: fieldError(data, "last_name") });
      if (!data?.first_name && !data?.last_name) toast.error("Couldn’t save. Try again.");
    },
  });

  function handleSubmit(event) {
    event.preventDefault();

    const next = {};
    if (!first.trim()) next.first_name = "Enter your first name.";
    if (!last.trim()) next.last_name = "Enter your last name.";
    setErrors(next);
    if (Object.keys(next).length) return;

    save.mutate();
  }

  const unchanged = first.trim() === user.first_name && last.trim() === user.last_name;

  return (
    <Panel title="Your details">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="settings-first" label="First name" error={errors.first_name}>
            <input id="settings-first" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" className={inputClass(Boolean(errors.first_name))} />
          </FormField>
          <FormField id="settings-last" label="Last name" error={errors.last_name}>
            <input id="settings-last" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" className={inputClass(Boolean(errors.last_name))} />
          </FormField>
        </div>

        <FormField id="settings-email" label="Email" hint="Your email is your login and can’t be changed here.">
          <input id="settings-email" value={user.email} readOnly className={inputClass()} />
        </FormField>

        <button type="submit" disabled={unchanged || save.isPending} className={primaryButton}>
          {save.isPending ? "Saving…" : "Save changes"}
        </button>
      </form>
    </Panel>
  );
}

function PasswordForm() {
  const [values, setValues] = useState({ old_password: "", new_password: "", confirm: "" });
  const [errors, setErrors] = useState({});

  const update = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  const save = useMutation({
    mutationFn: () => changePassword({ old_password: values.old_password, new_password: values.new_password }),
    onSuccess: () => {
      toast.success("Password changed.");
      setValues({ old_password: "", new_password: "", confirm: "" });
      setErrors({});
    },
    onError: (error) => {
      const data = error.response?.data;
      setErrors({
        old_password: fieldError(data, "old_password"),
        new_password: fieldError(data, "new_password"),
      });
      if (!data?.old_password && !data?.new_password) {
        toast.error(flattenErrors(data)[0] || "Couldn’t change the password.");
      }
    },
  });

  function handleSubmit(event) {
    event.preventDefault();

    const next = {};
    if (!values.old_password) next.old_password = "Enter your current password.";
    const problem = validatePassword(values.new_password);
    if (problem) next.new_password = problem;
    else if (values.new_password !== values.confirm) next.confirm = "Passwords don’t match.";
    setErrors(next);
    if (Object.keys(next).length) return;

    save.mutate();
  }

  return (
    <Panel title="Change password">
      <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-4">
        <PasswordField id="old_password" placeholder="Current password" value={values.old_password} onChange={update("old_password")} error={errors.old_password} />
        <PasswordField
          id="new_password"
          placeholder="New password"
          value={values.new_password}
          onChange={update("new_password")}
          error={errors.new_password}
          hint="At least 8 characters, with a number and a symbol."
          autoComplete="new-password"
        />
        <PasswordField id="confirm_password" placeholder="Confirm new password" value={values.confirm} onChange={update("confirm")} error={errors.confirm} autoComplete="new-password" />

        <button type="submit" disabled={save.isPending} className={primaryButton}>
          {save.isPending ? "Updating…" : "Update password"}
        </button>
      </form>
    </Panel>
  );
}

function SettingsTab() {
  return (
    <div className="space-y-6">
      <NameForm />
      <PasswordForm />
    </div>
  );
}

export default SettingsTab;
