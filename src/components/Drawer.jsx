import React, { useLayoutEffect, useRef } from "react";
import { CloseIcon } from "./Icons";

/** Side panel holding a form. Asks before throwing away changes when `isDirty`. */
const Drawer = ({
  title,
  isDirty,
  discardMessage,
  submitLabel,
  extraAction,
  initialFocusRef,
  onClose,
  onSubmit,
  children,
}) => {
  const dialogRef = useRef(null);

  // A native modal dialog keeps focus inside and returns it to where it was on close.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const field = initialFocusRef.current;
    dialog.showModal();
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
    return () => dialog.close();
  }, [initialFocusRef]);

  const requestClose = () => {
    if (!isDirty || window.confirm(discardMessage)) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-labelledby="drawer-heading"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={() => {
        // The browser can force a close on a repeated Escape.
        if (dialogRef.current && !dialogRef.current.open) {
          onClose();
        }
      }}
      onMouseDown={(event) => {
        if (event.target === dialogRef.current) {
          requestClose();
        }
      }}
    >
      <form
        className="drawer-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <header className="drawer-header">
          <h2 id="drawer-heading">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={requestClose}>
            <CloseIcon />
          </button>
        </header>
        <div className="drawer-body">{children}</div>
        <footer className="drawer-footer">
          {extraAction}
          <button type="button" className="btn drawer-cancel" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {submitLabel}
          </button>
        </footer>
      </form>
    </dialog>
  );
};

export default Drawer;
