import React from "react";

/** Compact select. `active` marks it as currently narrowing the board. */
const Dropdown = ({ label, options, selectedValue, onChange, active = false }) => (
  <select
    className={`select ${active ? "is-active" : ""}`}
    aria-label={label}
    value={selectedValue}
    onChange={(event) => onChange(event.target.value)}
  >
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

export default Dropdown;
