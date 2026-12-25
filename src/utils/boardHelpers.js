import { daysUntil, isOverdue } from "./dates";

export const STATUS_ORDER = ["Backlog", "Todo", "In progress", "Done", "Cancelled"];
export const PRIORITY_ORDER = [0, 4, 3, 2, 1];

export const GROUP_OPTIONS = [
  { label: "By status", value: "status" },
  { label: "By assignee", value: "user" },
  { label: "By priority", value: "priority" },
];

export const SORT_OPTIONS = [
  { label: "Manual order", value: "manual" },
  { label: "Priority", value: "priority" },
  { label: "Due date", value: "due" },
  { label: "Title", value: "title" },
];

export const EMPTY_FILTERS = { query: "", users: [], priority: "", tag: "", due: "" };

const STATUS_TONES = {
  Backlog: "stone",
  Todo: "blue",
  "In progress": "gold",
  Done: "green",
  Cancelled: "rose",
};

const PRIORITY_TONES = { 0: "stone", 4: "red", 3: "orange", 2: "gold", 1: "blue" };
const USER_TONES = ["blue", "green", "orange", "plum", "teal"];

export const getStatusTone = (status) => STATUS_TONES[status] || "stone";
export const isUserTone = (tone) => USER_TONES.includes(tone);

/** The least used colour, so a new person stands apart from the others. */
export const pickUserTone = (users) => {
  const uses = (tone) => users.filter((user) => user.tone === tone).length;
  return USER_TONES.reduce((best, tone) => (uses(tone) < uses(best) ? tone : best));
};

export const createId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

export const getUserTone = (index) => USER_TONES[Math.max(0, index) % USER_TONES.length];

export const getPriorityLabel = (priority) => {
  switch (priority) {
    case 4:
      return "Urgent";
    case 3:
      return "High";
    case 2:
      return "Medium";
    case 1:
      return "Low";
    case 0:
      return "No priority";
    default:
      return "Unknown priority";
  }
};

export const sortTickets = (tickets, sortBy) => {
  if (sortBy === "priority") {
    return tickets.slice().sort((a, b) => b.priority - a.priority);
  }

  if (sortBy === "title") {
    return tickets.slice().sort((a, b) => a.title.localeCompare(b.title));
  }

  if (sortBy === "due") {
    // ISO dates sort as text; tickets without a date go last.
    return tickets
      .slice()
      .sort((a, b) => (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99"));
  }

  return tickets;
};

const getGroupValue = (ticket, groupBy) => {
  if (groupBy === "status") {
    return ticket.status;
  }
  return groupBy === "priority" ? ticket.priority : ticket.userId;
};

export const applyGroupValue = (ticket, groupBy, value) => {
  if (groupBy === "status") {
    return { ...ticket, status: value };
  }
  if (groupBy === "priority") {
    return { ...ticket, priority: Number(value) };
  }
  return { ...ticket, userId: value };
};

export const countDoneSteps = (checklist) => checklist.filter((step) => step.done).length;

export const getColumns = (users, groupBy) => {
  if (groupBy === "status") {
    return STATUS_ORDER.map((status) => ({
      key: `status:${status}`,
      value: status,
      title: status,
      tone: getStatusTone(status),
    }));
  }

  if (groupBy === "priority") {
    return PRIORITY_ORDER.map((priority) => ({
      key: `priority:${priority}`,
      value: priority,
      title: getPriorityLabel(priority),
      tone: PRIORITY_TONES[priority],
    }));
  }

  return users.map((user) => ({
    key: `user:${user.id}`,
    value: user.id,
    title: user.name,
    tone: user.tone,
  }));
};

export const getColumnTickets = (tickets, groupBy, value) =>
  tickets.filter((ticket) => getGroupValue(ticket, groupBy) === value);

export const hasActiveFilters = (filters) =>
  Boolean(
    filters.query.trim() || filters.users.length || filters.priority || filters.tag || filters.due,
  );

const matchesDue = (ticket, due) => {
  if (due === "overdue") {
    return isOverdue(ticket);
  }
  if (due === "none") {
    return !ticket.dueDate;
  }
  // "week": due from today through the next 7 days.
  if (!ticket.dueDate) {
    return false;
  }
  const days = daysUntil(ticket.dueDate);
  return days >= 0 && days <= 7;
};

export const filterTickets = (tickets, users, filters) => {
  if (!hasActiveFilters(filters)) {
    return tickets;
  }

  const query = filters.query.trim().toLowerCase();
  const nameById = new Map(users.map((user) => [user.id, user.name]));

  return tickets.filter((ticket) => {
    if (filters.users.length && !filters.users.includes(ticket.userId)) {
      return false;
    }
    if (filters.priority && ticket.priority !== Number(filters.priority)) {
      return false;
    }
    if (filters.tag && ticket.tag !== filters.tag) {
      return false;
    }
    if (filters.due && !matchesDue(ticket, filters.due)) {
      return false;
    }
    if (!query) {
      return true;
    }
    return [
      ticket.id,
      ticket.title,
      ticket.tag,
      ticket.description,
      nameById.get(ticket.userId),
      ...ticket.checklist.map((step) => step.text),
    ]
      .filter(Boolean)
      .some((text) => text.toLowerCase().includes(query));
  });
};

/**
 * Moves a ticket to a column. In manual order it lands before `beforeId`, or
 * after the column's last ticket when `beforeId` is null. Any other sort decides
 * the position itself, so only the ticket's value changes.
 * Returns the same array when nothing changed.
 */
export const moveTicket = (tickets, { ticketId, groupBy, sortBy, toValue, beforeId = null }) => {
  const ticket = tickets.find((item) => item.id === ticketId);
  if (!ticket || beforeId === ticketId) {
    return tickets;
  }

  const sameColumn = getGroupValue(ticket, groupBy) === toValue;
  const moved = sameColumn ? ticket : applyGroupValue(ticket, groupBy, toValue);

  if (sortBy !== "manual") {
    return sameColumn ? tickets : tickets.map((item) => (item.id === ticketId ? moved : item));
  }

  const rest = tickets.filter((item) => item.id !== ticketId);
  let index = beforeId ? rest.findIndex((item) => item.id === beforeId) : -1;

  if (index === -1) {
    const columnTickets = getColumnTickets(rest, groupBy, toValue);
    const last = columnTickets[columnTickets.length - 1];
    index = last ? rest.indexOf(last) + 1 : rest.length;
  }

  const next = [...rest.slice(0, index), moved, ...rest.slice(index)];
  if (!sameColumn) {
    return next;
  }

  // Dropped back in its own place: other columns' tickets in between do not count.
  const before = getColumnTickets(tickets, groupBy, toValue);
  const after = getColumnTickets(next, groupBy, toValue);
  return after.every((item, position) => item === before[position]) ? tickets : next;
};
