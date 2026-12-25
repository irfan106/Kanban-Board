import React from "react";

const Svg = ({ size = 16, children, ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    {children}
  </svg>
);

export const PlusIcon = () => (
  <Svg>
    <path d="M8 3.25v9.5M3.25 8h9.5" />
  </Svg>
);

export const SearchIcon = () => (
  <Svg>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </Svg>
);

export const MoreIcon = () => (
  <Svg fill="currentColor" stroke="none">
    <circle cx="3.25" cy="8" r="1.35" />
    <circle cx="8" cy="8" r="1.35" />
    <circle cx="12.75" cy="8" r="1.35" />
  </Svg>
);

export const CloseIcon = () => (
  <Svg>
    <path d="m4 4 8 8M12 4l-8 8" />
  </Svg>
);

export const CalendarIcon = () => (
  <Svg size={14}>
    <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="2" />
    <path d="M2.25 6.75h11.5M5.25 1.75v3M10.75 1.75v3" />
  </Svg>
);

export const NoteIcon = () => (
  <Svg size={14}>
    <path d="M2.75 4h10.5M2.75 8h10.5M2.75 12h6" />
  </Svg>
);

export const ExpandIcon = () => (
  <Svg>
    <path d="M6 4 2.5 8 6 12M10 4l3.5 4L10 12" />
  </Svg>
);

// A status fills up as work moves along: dashed, empty, half, ticked, crossed.
export const StatusIcon = ({ status }) => {
  switch (status) {
    case "Backlog":
      return (
        <Svg>
          <circle cx="8" cy="8" r="5.75" strokeDasharray="2 2.5" />
        </Svg>
      );
    case "In progress":
      return (
        <Svg>
          <circle cx="8" cy="8" r="5.75" />
          <path d="M8 5a3 3 0 0 1 0 6z" fill="currentColor" stroke="none" />
        </Svg>
      );
    case "Done":
      return (
        <Svg>
          <circle cx="8" cy="8" r="6.5" fill="currentColor" stroke="none" />
          <path d="m5.25 8.25 1.9 1.9 3.6-4" stroke="#fff" />
        </Svg>
      );
    case "Cancelled":
      return (
        <Svg>
          <circle cx="8" cy="8" r="6.5" fill="currentColor" stroke="none" />
          <path d="m5.9 5.9 4.2 4.2M10.1 5.9l-4.2 4.2" stroke="#fff" />
        </Svg>
      );
    default:
      return (
        <Svg>
          <circle cx="8" cy="8" r="5.75" />
        </Svg>
      );
  }
};

export const PriorityIcon = ({ priority }) => {
  if (priority === 4) {
    return (
      <Svg stroke="none">
        <rect x="1" y="1" width="14" height="14" rx="3.5" fill="#c23a22" />
        <path d="M8 4.25v4.5M8 11.6v.05" stroke="#fff" strokeWidth="1.9" />
      </Svg>
    );
  }

  if (priority === 0) {
    return (
      <Svg>
        <path d="M2.75 8h2M7 8h2M11.25 8h2" opacity="0.6" />
      </Svg>
    );
  }

  return (
    <Svg fill="currentColor" stroke="none">
      <rect x="1.5" y="9.5" width="3.25" height="5" rx="1" />
      <rect x="6.4" y="6" width="3.25" height="8.5" rx="1" opacity={priority >= 2 ? 1 : 0.25} />
      <rect x="11.3" y="2.5" width="3.25" height="12" rx="1" opacity={priority >= 3 ? 1 : 0.25} />
    </Svg>
  );
};

export const ChecklistIcon = () => (
  <Svg size={14}>
    <path d="m2 4.5 1.25 1.25L5.5 3M2 11l1.25 1.25L5.5 9.5M8.5 4.5h5.5M8.5 11h5.5" />
  </Svg>
);

export const PeopleIcon = () => (
  <Svg>
    <circle cx="6.25" cy="5" r="2.5" />
    <path d="M1.75 13.25c0-2.5 2-4 4.5-4 1.2 0 2.3.35 3.1 1M12.25 9.5v4.5M10 11.75h4.5" />
  </Svg>
);

export const FilterIcon = () => (
  <Svg>
    <path d="M2.5 4.5h11M4.75 8h6.5M6.75 11.5h2.5" />
  </Svg>
);

export const BrandMark = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <rect width="24" height="24" rx="5" fill="#2456d6" />
    <path d="M7 6.5v11M12 6.5v7M17 6.5v9" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
