import React, { useEffect, useState } from "react";
import { CloseIcon } from "./Icons";

const VISIBLE_MS = 7000;

const Toast = ({ toast, onUndo, onDismiss }) => {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast || toast.sticky || paused) {
      return undefined;
    }
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast, paused, onDismiss]);

  // The live region stays mounted so screen readers announce each new message.
  return (
    <div className="toast-region" role="status">
      {toast && (
        <div
          key={toast.id}
          className={`toast ${toast.isError ? "is-error" : ""}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button type="button" className="toast-undo" onClick={onUndo}>
              Undo
            </button>
          )}
          <button type="button" className="toast-close" aria-label="Dismiss" onClick={onDismiss}>
            <CloseIcon />
          </button>
        </div>
      )}
    </div>
  );
};

export default Toast;
