import { Link } from "react-router-dom";

import Footer from "../layout/Footer";

const STEPS = [
  { label: "Step 1", text: "Business details" },
  { label: "Step 2", text: "Location and opening hours" },
  { label: "Final", text: "Review & submit" },
];

const alignment = ["items-start text-left", "items-center text-center", "items-end text-right"];

function Stepper({ current }) {
  return (
    <ol className="relative flex justify-between" aria-label="Registration progress">
      {/* the line sits behind the dots */}
      <span aria-hidden="true" className="absolute left-0 right-0 top-[7px] h-px bg-border" />

      {STEPS.map((step, index) => {
        const reached = index + 1 <= current;

        return (
          <li
            key={step.label}
            aria-current={index + 1 === current ? "step" : undefined}
            className={`relative flex flex-1 flex-col ${alignment[index]}`}
          >
            <span
              className={`h-4 w-4 rounded-full border-2 border-accent ${
                reached ? "bg-accent" : "bg-background"
              }`}
            />
            <span className="mt-3 text-sm font-medium text-text-dark">{step.label}</span>
            <span className="text-xs text-text-secondary sm:text-sm">{step.text}</span>
          </li>
        );
      })}
    </ol>
  );
}

function WizardLayout({ step, title, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8">
        <Link to="/" className="font-display text-3xl font-bold text-text-dark">
          LucenAte
        </Link>

        <div className="mt-10">
          <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">
            Register Your Business
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Register your coffee shop or restaurant to get started
          </p>
        </div>

        <div className="mt-10">
          <Stepper current={step} />
        </div>

        <section className="mt-10 rounded-3xl bg-surface p-6 shadow-sm sm:p-10">
          <h2 className="mb-6 text-lg font-bold text-text-dark">{title}</h2>
          {children}
        </section>
      </div>

      <Footer />
    </div>
  );
}

export default WizardLayout;
