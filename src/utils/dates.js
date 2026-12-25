const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (value) => String(value).padStart(2, "0");

// Dates are stored as local calendar days ("2026-01-31"), never as timestamps.
export const toISODate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const addDays = (days, from = new Date()) => {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return toISODate(date);
};

const parseISODate = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const isISODate = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  toISODate(parseISODate(value)) === value;

export const daysUntil = (value, now = new Date()) =>
  Math.round((parseISODate(value) - parseISODate(toISODate(now))) / DAY_MS);

export const isClosed = (ticket) => ticket.status === "Done" || ticket.status === "Cancelled";

export const isOverdue = (ticket) =>
  Boolean(ticket.dueDate) && !isClosed(ticket) && daysUntil(ticket.dueDate) < 0;

/** Short label for an ISO day, for example "6 Jan". The year shows only when it is far away. */
export const formatDay = (value) => {
  const needsYear = Math.abs(daysUntil(value)) > 180;
  return parseISODate(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(needsYear ? { year: "numeric" } : {}),
  });
};

export const getDueInfo = (ticket) => {
  if (!ticket.dueDate) {
    return null;
  }

  const days = daysUntil(ticket.dueDate);
  const dateLabel = formatDay(ticket.dueDate);

  if (isClosed(ticket)) {
    return { label: dateLabel, tone: "quiet", title: `Due ${dateLabel}` };
  }

  const title = `Due ${dateLabel}`;

  if (days < 0) {
    return { label: days === -1 ? "1 day late" : `${-days} days late`, tone: "late", title };
  }
  if (days === 0) {
    return { label: "Today", tone: "soon", title };
  }
  if (days === 1) {
    return { label: "Tomorrow", tone: "soon", title };
  }
  return { label: dateLabel, tone: "quiet", title };
};
