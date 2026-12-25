import React, { useEffect, useRef, useState } from "react";

/** Button that opens a small panel. Shows only the icon unless `text` is given. */
const Popover = ({ label, icon, text, active = false, children }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="popover" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={text ? `btn ${active ? "is-active" : ""}` : "icon-btn"}
        aria-label={text ? undefined : label}
        title={text ? undefined : label}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {icon}
        {text}
      </button>
      {open && <div className="popover-panel">{children(() => setOpen(false))}</div>}
    </div>
  );
};

export default Popover;
