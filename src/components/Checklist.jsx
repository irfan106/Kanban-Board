import React from "react";
import { CloseIcon } from "./Icons";
import { countDoneSteps } from "../utils/boardHelpers";

/** Editable list of steps. `draft` is the text of a step that has not been added yet. */
const Checklist = ({ steps, draft, onChange, onDraftChange, onAdd }) => {
  const updateStep = (id, changes) =>
    onChange(steps.map((step) => (step.id === id ? { ...step, ...changes } : step)));

  return (
    <fieldset className="checklist">
      <legend>
        Checklist
        {steps.length > 0 && (
          <span>
            {countDoneSteps(steps)} of {steps.length} done
          </span>
        )}
      </legend>
      {steps.map((step) => (
        <div key={step.id} className="checklist-step">
          <input
            type="checkbox"
            aria-label={`Done: ${step.text}`}
            checked={step.done}
            onChange={(event) => updateStep(step.id, { done: event.target.checked })}
          />
          <input
            type="text"
            className={step.done ? "is-done" : ""}
            aria-label="Step"
            value={step.text}
            onChange={(event) => updateStep(step.id, { text: event.target.value })}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={`Remove step: ${step.text}`}
            onClick={() => onChange(steps.filter((item) => item.id !== step.id))}
          >
            <CloseIcon />
          </button>
        </div>
      ))}
      <div className="add-row">
        <input
          type="text"
          aria-label="New step"
          placeholder="Add a step"
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onAdd();
            }
          }}
        />
        <button type="button" className="btn" disabled={!draft.trim()} onClick={onAdd}>
          Add
        </button>
      </div>
    </fieldset>
  );
};

export default Checklist;
