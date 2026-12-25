import { seedTickets, seedUsers } from "../data/seedData";
import { createId, getUserTone, isUserTone, PRIORITY_ORDER, STATUS_ORDER } from "./boardHelpers";
import { addDays, isISODate } from "./dates";
import { createdEntry } from "./history";

export const BOARD_STORAGE_KEY = "kanban:v1";
export const PERSISTENCE_MODE_KEY = "kanban:v1:persistenceMode";
export const STORAGE_MODES = {
  LOCAL: "local",
  SESSION: "session",
};

const defaultBoardSettings = {
  groupBy: "status",
  sortBy: "manual",
  // Both keyed by column key, for example "status:In progress".
  limits: {},
  collapsed: [],
};

// Older boards numbered their tickets "QK-101".
const currentTicketId = (id) => String(id).replace(/^QK-(?=\d+$)/, "KB-");

const normalizeChecklist = (checklist) =>
  (Array.isArray(checklist) ? checklist : [])
    .filter((step) => step && typeof step.text === "string" && step.text.trim())
    .map((step) => ({
      id: typeof step.id === "string" && step.id ? step.id : createId("step"),
      text: step.text,
      done: step.done === true,
    }));

const normalizeHistory = (history) =>
  (Array.isArray(history) ? history : [])
    .filter((entry) => entry && typeof entry.field === "string" && !isNaN(Date.parse(entry.at)))
    .map(({ at, field, from, to }) => {
      const isDay = field === "dueDate";
      const clean = (value) =>
        typeof value === "string" && (!isDay || isISODate(value)) ? value : "";
      return { at, field, from: clean(from), to: clean(to) };
    });

// People saved before colours were stored get the one their position used to give them.
const normalizeUsers = (users) =>
  users.map(({ id, name, tone }, index) => ({
    id,
    name,
    tone: isUserTone(tone) ? tone : getUserTone(index),
  }));

// Older boards are missing some of these fields.
const normalizeTicket = (ticket) => ({
  ...ticket,
  id: currentTicketId(ticket.id),
  description: typeof ticket.description === "string" ? ticket.description : "",
  dueDate: isISODate(ticket.dueDate) ? ticket.dueDate : "",
  checklist: normalizeChecklist(ticket.checklist),
  history: normalizeHistory(ticket.history),
});

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const createSeedHistory = ({ status, createdDaysAgo, startedDaysAgo, closedDaysAgo }) => {
  const moved = (days, from, to) => ({
    at: daysAgo(days).toISOString(),
    field: "status",
    from,
    to,
  });
  const isStarted = startedDaysAgo !== undefined;
  const isClosed = closedDaysAgo !== undefined;
  return [
    createdEntry(isStarted || isClosed ? "Todo" : status, daysAgo(createdDaysAgo)),
    ...(isStarted ? [moved(startedDaysAgo, "Todo", "In progress")] : []),
    ...(isClosed ? [moved(closedDaysAgo, isStarted ? "In progress" : "Todo", status)] : []),
  ];
};

const isValidBoardState = (state) => {
  if (!state || typeof state !== "object") {
    return false;
  }

  if (!Array.isArray(state.tickets) || !Array.isArray(state.users)) {
    return false;
  }

  if (!state.boardSettings || typeof state.boardSettings !== "object") {
    return false;
  }

  return true;
};

export const createSeedBoardState = () => ({
  tickets: seedTickets.map(
    ({ dueInDays, createdDaysAgo, startedDaysAgo, closedDaysAgo, steps = [], ...ticket }) =>
      normalizeTicket({
        ...ticket,
        dueDate: dueInDays === undefined ? "" : addDays(dueInDays),
        checklist: steps.map(([text, done], index) => ({ id: `step-${index + 1}`, text, done })),
        history: createSeedHistory({
          status: ticket.status,
          createdDaysAgo,
          startedDaysAgo,
          closedDaysAgo,
        }),
      }),
  ),
  users: normalizeUsers(seedUsers),
  boardSettings: { ...defaultBoardSettings },
  lastUpdated: new Date().toISOString(),
});

const isValidStorageMode = (mode) => mode === STORAGE_MODES.LOCAL || mode === STORAGE_MODES.SESSION;

const getStorageEngine = (mode) => (mode === STORAGE_MODES.SESSION ? sessionStorage : localStorage);

export const getPersistenceMode = () => {
  try {
    const mode = localStorage.getItem(PERSISTENCE_MODE_KEY);
    return isValidStorageMode(mode) ? mode : STORAGE_MODES.LOCAL;
  } catch (error) {
    return STORAGE_MODES.LOCAL;
  }
};

export const setPersistenceMode = (mode) => {
  const nextMode = isValidStorageMode(mode) ? mode : STORAGE_MODES.LOCAL;
  localStorage.setItem(PERSISTENCE_MODE_KEY, nextMode);
};

export const loadBoardState = (mode = getPersistenceMode()) => {
  try {
    const engine = getStorageEngine(mode);
    const raw = engine.getItem(BOARD_STORAGE_KEY);

    if (!raw) {
      return createSeedBoardState();
    }

    const parsed = JSON.parse(raw);
    if (!isValidBoardState(parsed)) {
      return createSeedBoardState();
    }

    return {
      ...parsed,
      tickets: parsed.tickets.map(normalizeTicket),
      users: normalizeUsers(parsed.users),
      boardSettings: {
        ...defaultBoardSettings,
        ...parsed.boardSettings,
      },
    };
  } catch (error) {
    return createSeedBoardState();
  }
};

export const saveBoardState = (state, mode = getPersistenceMode()) => {
  const stateToPersist = {
    ...state,
    lastUpdated: new Date().toISOString(),
  };
  const engine = getStorageEngine(mode);
  engine.setItem(BOARD_STORAGE_KEY, JSON.stringify(stateToPersist));
};

export const resetBoardState = (mode = getPersistenceMode()) => {
  const engine = getStorageEngine(mode);
  engine.removeItem(BOARD_STORAGE_KEY);
};

export const serializeBoard = ({ tickets, users }) => JSON.stringify({ tickets, users }, null, 2);

/** Reads an exported board file. Throws an Error with a message meant for the user. */
export const parseBoardFile = (text) => {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error("That file is not valid JSON. Choose a file exported from this board.");
  }

  if (!data || !Array.isArray(data.tickets) || !Array.isArray(data.users)) {
    throw new Error("That file has no board in it. Choose a file exported from this board.");
  }

  const isText = (value) => typeof value === "string" && value.trim() !== "";
  const userIds = new Set();
  data.users.forEach((user) => {
    if (!user || !isText(user.id) || !isText(user.name) || userIds.has(user.id)) {
      throw new Error("Import stopped: a person in the file has a missing or repeated id or name.");
    }
    userIds.add(user.id);
  });

  const ticketIds = new Set();
  data.tickets.forEach((ticket, index) => {
    const valid =
      ticket &&
      isText(ticket.id) &&
      !ticketIds.has(currentTicketId(ticket.id)) &&
      isText(ticket.title) &&
      STATUS_ORDER.includes(ticket.status) &&
      PRIORITY_ORDER.includes(ticket.priority) &&
      userIds.has(ticket.userId);
    if (!valid) {
      throw new Error(
        `Import stopped: ticket ${ticket?.id || index + 1} has a missing or unknown value.`,
      );
    }
    ticketIds.add(currentTicketId(ticket.id));
  });

  return {
    users: normalizeUsers(data.users),
    tickets: data.tickets.map((ticket) =>
      normalizeTicket({
        id: ticket.id,
        title: ticket.title,
        tag: isText(ticket.tag) ? ticket.tag : "General",
        userId: ticket.userId,
        status: ticket.status,
        priority: ticket.priority,
        description: ticket.description,
        dueDate: ticket.dueDate,
        checklist: ticket.checklist,
        history: ticket.history,
      }),
    ),
  };
};
