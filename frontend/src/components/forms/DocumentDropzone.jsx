import { useRef, useState } from "react";
import { Upload } from "lucide-react";

import { validateDocument } from "../../utils/validators";

// Click or drag a file in. Validates type and size, then calls onSelect(file).
function DocumentDropzone({ onSelect, disabled = false, error }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");

  function handleFile(file) {
    if (!file) return;

    const problem = validateDocument(file);
    setLocalError(problem);

    if (!problem) onSelect(file);
  }

  const message = localError || error;

  return (
    <div>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) handleFile(event.dataTransfer.files[0]);
        }}
        className={`rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragging ? "border-accent bg-primary/20" : "border-accent/60 bg-background"
        }`}
      >
        <Upload size={22} className="mx-auto mb-2 text-accent" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="text-sm font-semibold text-text-dark hover:underline disabled:opacity-60"
        >
          Choose a file
        </button>
        <span className="text-sm text-text-secondary"> or drag it here</span>

        <p className="mt-1 text-xs text-text-secondary">
          Business permit, DTI/SEC registration, or barangay clearance · PDF, JPG, PNG up to 5 MB
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            handleFile(event.target.files[0]);
            event.target.value = ""; // allow picking the same file again
          }}
        />
      </div>

      {message && (
        <p role="alert" className="mt-1.5 text-xs text-error">
          {message}
        </p>
      )}
    </div>
  );
}

export default DocumentDropzone;
