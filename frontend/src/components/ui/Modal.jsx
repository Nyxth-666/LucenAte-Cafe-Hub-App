import { useEffect } from "react";

// A simple centered dialog. Closes on Escape or a click on the dark backdrop.
function Modal({ title, children, onClose }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-text-dark/50 px-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"
      >
        <h2 className="font-display text-xl font-bold text-text-dark">{title}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export default Modal;
