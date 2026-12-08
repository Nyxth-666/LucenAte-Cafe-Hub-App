import { useState } from "react";

import Modal from "../ui/Modal";
import FormField from "../forms/FormField";
import { inputClass, primaryButton, secondaryButton } from "../forms/styles";

// Asks the admin WHY (reject / suspend). The owner is shown this text.
function ReasonDialog({ title, description, confirmLabel, busy, onConfirm, onClose }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (reason.trim().length < 5) {
      setError("Write at least 5 characters so the owner knows what to fix.");
      return;
    }

    onConfirm(reason.trim());
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-text-secondary">{description}</p>

        <FormField id="reason" label="Reason" error={error}>
          <textarea
            id="reason"
            rows={4}
            autoFocus
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. The permit photo is blurry. Please upload a clearer copy."
            className={`${inputClass(Boolean(error))} resize-y`}
          />
        </FormField>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Saving…" : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default ReasonDialog;
