import { getPriorityLabel } from "./boardHelpers";
import { formatDay } from "./dates";

/*
  A ticket's history is a list of entries, oldest first:
    { at: ISO timestamp, field, from, to }
  `from` and `to` are the words shown at the time, so later renames do not rewrite the past.
*/

export const createdEntry = (status, at = new Date()) => ({
  at: at.toISOString(),
  field: "created",
  from: "",
  to: status,
});

const getChecklistChanges = (before, after) => {
  const beforeById = new Map(before.map((step) => [step.id, step]));
  const changes = after
    .filter((step) => beforeById.has(step.id) && beforeById.get(step.id).done !== step.done)
    .map((step) => ({ field: step.done ? "stepDone" : "stepReopened", from: "", to: step.text }));

  const shape = (steps) => JSON.stringify(steps.map(({ id, text }) => [id, text]));
  if (shape(before) !== shape(after)) {
    changes.push({ field: "checklist", from: "", to: "" });
  }
  return changes;
};

/** Returns `after` with one history entry per change, or `before` itself when nothing changed. */
export const recordChanges = (before, after, users, at = new Date()) => {
  const nameOf = (id) => users.find((user) => user.id === id)?.name || "someone";
  const labels = {
    title: String,
    status: String,
    priority: getPriorityLabel,
    userId: nameOf,
    dueDate: String,
    tag: String,
    // Notes can be long, so only the fact that they changed is kept.
    description: () => "",
  };

  const changes = Object.keys(labels)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({
      field,
      from: labels[field](before[field]),
      to: labels[field](after[field]),
    }))
    .concat(getChecklistChanges(before.checklist, after.checklist));

  if (changes.length === 0) {
    return before;
  }

  const entries = changes.map((change) => ({ at: at.toISOString(), ...change }));
  return { ...after, history: [...before.history, ...entries] };
};

export const describeEntry = ({ field, from, to }) => {
  switch (field) {
    case "created":
      return `Created in ${to}`;
    case "status":
      return `Moved from ${from} to ${to}`;
    case "priority":
      return `Changed priority from ${from} to ${to}`;
    case "userId":
      return `Reassigned from ${from} to ${to}`;
    case "title":
      return `Renamed from “${from}”`;
    case "tag":
      return `Changed tag from ${from} to ${to}`;
    case "description":
      return "Updated notes";
    case "dueDate":
      if (!to) {
        return "Removed due date";
      }
      return from
        ? `Changed due date from ${formatDay(from)} to ${formatDay(to)}`
        : `Set due date to ${formatDay(to)}`;
    case "stepDone":
      return `Completed “${to}”`;
    case "stepReopened":
      return `Reopened “${to}”`;
    case "checklist":
      return "Edited checklist";
    default:
      return "Updated ticket";
  }
};

export const getCreatedAt = (ticket) => {
  const entry = ticket.history.find((item) => item.field === "created");
  return entry ? new Date(entry.at) : null;
};

/** When a Done ticket last entered Done. Null if it is not done or the date was never recorded. */
export const getFinishedAt = (ticket) => {
  if (ticket.status !== "Done") {
    return null;
  }
  const entry = ticket.history
    .filter((item) => (item.field === "status" || item.field === "created") && item.to === "Done")
    .pop();
  return entry ? new Date(entry.at) : null;
};
