import { primaryButton, secondaryButton } from "../forms/styles";

function WizardButtons({
  onCancel,
  onBack,
  onNext,
  nextLabel = "Next",
  busy = false,
}) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <button type="button" onClick={onCancel} disabled={busy} className={secondaryButton}>
        Cancel
      </button>

      {onBack && (
        <button type="button" onClick={onBack} disabled={busy} className={secondaryButton}>
          Back
        </button>
      )}

      <button type="button" onClick={onNext} disabled={busy} className={primaryButton}>
        {nextLabel}
      </button>
    </div>
  );
}

export default WizardButtons;
