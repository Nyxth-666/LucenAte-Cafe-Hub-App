import { Check, Circle } from "lucide-react";
import { Link } from "react-router-dom";

function Row({ done, title, note }) {
  return (
    <li className="flex items-start gap-4 py-5">
      {done ? (
        <Check size={18} className="mt-0.5 shrink-0 text-text-dark" aria-hidden="true" />
      ) : (
        <Circle size={18} className="mt-0.5 shrink-0 text-text-secondary" aria-hidden="true" />
      )}
      <span className="flex-1 text-text-dark">{title}</span>
      <span className="max-w-[48%] text-right text-sm text-text-secondary">{note}</span>
    </li>
  );
}

function SubmittedCard({ businessName, submittedAt, documentFailed }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-xl rounded-3xl bg-surface p-8 shadow-xl shadow-border sm:p-12">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success/20">
          <Check size={36} className="text-success" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-center font-display text-3xl font-bold uppercase text-text-dark">
          Submitted!
        </h1>
        <p className="mt-1 text-center text-text-secondary">
          {businessName} is <span className="text-accent">pending review.</span>
        </p>

        {documentFailed && (
          <p role="alert" className="mt-6 rounded-xl border border-warning/50 bg-warning/10 px-4 py-3 text-sm text-text-dark">
            Your account was created, but the verification document didn’t upload.
            Add it from your dashboard so an admin can review your application.
          </p>
        )}

        <ul className="mt-8 divide-y divide-border rounded-2xl border border-border px-5">
          <Row done title="Submission received" note={`Today, ${submittedAt}`} />
          <Row title="Admin review" note="Usually 1–3 days. We may ask for more information." />
          <Row title="Go live" note="Your listing becomes visible on LucenAte." />
        </ul>

        <Link
          to="/dashboard"
          className="mt-8 block rounded-full bg-primary-dark px-5 py-3.5 text-center text-sm font-semibold text-white transition hover:bg-accent"
        >
          Go to my dashboard
        </Link>

        <p className="mt-3 text-center text-xs text-text-secondary">
          While you wait, you can prepare your menu.
        </p>
      </div>
    </div>
  );
}

export default SubmittedCard;
