import BusinessDetailsFields from "../forms/BusinessDetailsFields";
import WizardButtons from "./WizardButtons";

function StepDetails({
  values,
  errors,
  onChange,
  ownerName,
  featureOptions,
  featuresLoading,
  featuresFailed,
  onBack,
  onNext,
  onCancel,
}) {
  return (
    <>
      <BusinessDetailsFields
        values={values}
        errors={errors}
        onChange={onChange}
        ownerName={ownerName}
        featureOptions={featureOptions}
        featuresLoading={featuresLoading}
        featuresFailed={featuresFailed}
      />
      <WizardButtons onCancel={onCancel} onBack={onBack} onNext={onNext} />
    </>
  );
}

export default StepDetails;
