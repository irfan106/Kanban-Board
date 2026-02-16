import { seedTickets, seedUsers } from "../data/seedData";

export const BOARD_STORAGE_KEY = "kanban:v1";
export const PERSISTENCE_MODE_KEY = "kanban:v1:persistenceMode";
export const STORAGE_MODES = {
  LOCAL: "local",
  SESSION: "session",
};

const defaultBoardSettings = {
  groupBy: "status",
  sortBy: "manual",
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
  tickets: seedTickets.map((ticket) => ({ ...ticket })),
  users: seedUsers.map((user) => ({ ...user })),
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
