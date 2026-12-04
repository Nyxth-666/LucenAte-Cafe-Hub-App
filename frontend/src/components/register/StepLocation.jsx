import LocationFields from "../forms/LocationFields";
import HoursEditor from "../forms/HoursEditor";
import WizardButtons from "./WizardButtons";

function StepLocation({
  location,
  locationErrors,
  onLocationChange,
  hours,
  hoursErrors,
  onHoursChange,
  onBack,
  onNext,
  onCancel,
}) {
  return (
    <>
      <LocationFields
        values={location}
        errors={locationErrors}
        onChange={onLocationChange}
      />

      <div className="mt-8">
        <span className="mb-1 block text-sm font-medium text-text-secondary">
          Opening hours
        </span>
        <HoursEditor hours={hours} errors={hoursErrors} onChange={onHoursChange} />
      </div>

      <WizardButtons onCancel={onCancel} onBack={onBack} onNext={onNext} />
    </>
  );
}

export default StepLocation;
