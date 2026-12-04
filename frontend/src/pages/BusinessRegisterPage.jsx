import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";

import AuthShell from "../components/auth/AuthShell";
import RoleSwitch from "../components/auth/RoleSwitch";
import AccountFields from "../components/auth/AccountFields";
import GoogleButton from "../components/auth/GoogleButton";
import StepDetails from "../components/register/StepDetails";
import StepLocation from "../components/register/StepLocation";
import StepReview from "../components/register/StepReview";
import SubmittedCard from "../components/register/SubmittedCard";
import WizardLayout from "../components/register/WizardLayout";
import { registerBusinessOwner } from "../api/auth";
import { getFeatures, uploadVerificationDocument } from "../api/owner";
import { defaultHours } from "../constants/business";
import { useAuth } from "../context/useAuth";
import {
  detailsToPayload,
  emptyDetails,
  emptyLocation,
  hoursToPayload,
  locationToPayload,
  validateDetails,
  validateHours,
  validateLocation,
} from "../utils/businessForm";
import { fieldError, flattenErrors, homeFor } from "../utils/auth";
import { validateAccount } from "../utils/validators";

const EMPTY_ACCOUNT = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  confirm: "",
  agree: false,
};

const hasErrors = (errors) => Object.keys(errors).length > 0;


function BusinessRegisterPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("account");

  const [account, setAccount] = useState(EMPTY_ACCOUNT);
  const [accountErrors, setAccountErrors] = useState({});

  const [details, setDetails] = useState(emptyDetails);
  const [detailErrors, setDetailErrors] = useState({});

  const [location, setLocation] = useState(emptyLocation);
  const [locationErrors, setLocationErrors] = useState({});
  const [hours, setHours] = useState(defaultHours);
  const [hoursErrors, setHoursErrors] = useState({});

  const [file, setFile] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [reviewErrors, setReviewErrors] = useState({});
  const [submitErrors, setSubmitErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  if (user && !submitting && step !== "done") {
    return <Navigate to={homeFor(user)} replace />;
  }

  const ownerName = `${account.first_name} ${account.last_name}`.trim();

  const updateAccount = (patch) => setAccount((current) => ({ ...current, ...patch }));
  const updateDetails = (patch) => setDetails((current) => ({ ...current, ...patch }));
  const updateLocation = (patch) => setLocation((current) => ({ ...current, ...patch }));

  function cancel() {
    if (window.confirm("Discard your application? Nothing has been saved yet.")) {
      navigate("/");
    }
  }

  function continueFromAccount(event) {
    event.preventDefault();

    const errors = validateAccount(account);
    setAccountErrors(errors);
    if (hasErrors(errors)) return;

    if (!details.email) updateDetails({ email: account.email.trim() });
    setStep(1);
  }

  function continueFromDetails() {
    const errors = validateDetails(details);
    setDetailErrors(errors);
    if (!hasErrors(errors)) setStep(2);
  }

  function continueFromLocation() {
    const locErrors = validateLocation(location);
    const hrsErrors = validateHours(hours);
    setLocationErrors(locErrors);
    setHoursErrors(hrsErrors);
    if (!hasErrors(locErrors) && !hasErrors(hrsErrors)) setStep(3);
  }

  async function submit() {
    const errors = {};
    if (!file) errors.file = "Upload a verification document.";
    if (!confirmed) errors.confirmed = "Please confirm before submitting.";
    setReviewErrors(errors);
    if (hasErrors(errors)) return;

    setSubmitErrors([]);
    setSubmitting(true);

    let registered;

    try {
      registered = await registerBusinessOwner({
        first_name: account.first_name.trim(),
        last_name: account.last_name.trim(),
        email: account.email.trim(),
        password: account.password,
        business: {
          ...detailsToPayload(details),
          operating_hours: hoursToPayload(hours),
        },
        location: locationToPayload(location),
      });
    } catch (error) {
      const data = error.response?.data;

      if (!error.response) {
        setSubmitErrors(["Can’t reach the server. Check your connection and try again."]);
      } else if (data?.email || data?.password || data?.first_name || data?.last_name) {
        setAccountErrors({
          first_name: fieldError(data, "first_name"),
          last_name: fieldError(data, "last_name"),
          email: fieldError(data, "email"),
          password: fieldError(data, "password"),
        });
        setStep("account");
        toast.error("Please fix your account details.");
      } else {
        setSubmitErrors(flattenErrors(data));
      }

      setSubmitting(false);
      return;
    }

    let documentFailed = false;

    try {
      await login(account.email.trim(), account.password);
      await uploadVerificationDocument(registered.business_id, file);
    } catch {
      documentFailed = true;
    }

    setResult({
      businessName: details.name.trim(),
      submittedAt: new Date().toLocaleTimeString("en-PH", {
        hour: "numeric",
        minute: "2-digit",
      }),
      documentFailed,
    });
    setStep("done");
    setSubmitting(false);
  }

  if (step === "done" && result) {
    return (
      <SubmittedCard
        businessName={result.businessName}
        submittedAt={result.submittedAt}
        documentFailed={result.documentFailed}
      />
    );
  }

  if (step === "account") {
    return (
      <AuthShell
        title="Create business"
        subtitle="Register your business, let it discover through LucenAte."
      >
        <div className="space-y-6">
          <RoleSwitch active="business" />

          <form onSubmit={continueFromAccount} noValidate className="space-y-5">
            <AccountFields
              values={account}
              errors={accountErrors}
              onChange={updateAccount}
            />

            <button
              type="submit"
              className="w-full rounded-full bg-primary-dark px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-accent"
            >
              Continue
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

  if (step === 1) {
    return (
      <WizardLayout step={1} title="Business details">
        <StepDetails
          values={details}
          errors={detailErrors}
          onChange={updateDetails}
          ownerName={ownerName}
          featureOptions={features.data ?? []}
          featuresLoading={features.isLoading}
          featuresFailed={features.isError}
          onBack={() => setStep("account")}
          onNext={continueFromDetails}
          onCancel={cancel}
        />
      </WizardLayout>
    );
  }

  if (step === 2) {
    return (
      <WizardLayout step={2} title="Location and opening hours">
        <StepLocation
          location={location}
          locationErrors={locationErrors}
          onLocationChange={updateLocation}
          hours={hours}
          hoursErrors={hoursErrors}
          onHoursChange={setHours}
          onBack={() => setStep(1)}
          onNext={continueFromLocation}
          onCancel={cancel}
        />
      </WizardLayout>
    );
  }

  return (
    <WizardLayout step={3} title="Review & Submit">
      <StepReview
        ownerName={ownerName}
        details={details}
        location={location}
        hours={hours}
        file={file}
        onFileChange={setFile}
        confirmed={confirmed}
        onConfirmedChange={setConfirmed}
        errors={reviewErrors}
        submitErrors={submitErrors}
        submitting={submitting}
        onEditDetails={() => setStep(1)}
        onEditLocation={() => setStep(2)}
        onBack={() => setStep(2)}
        onSubmit={submit}
        onCancel={cancel}
      />
    </WizardLayout>
  );
}

export default BusinessRegisterPage;
