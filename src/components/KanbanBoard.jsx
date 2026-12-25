import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./KanbanBoard.css";
import BoardHeader from "./BoardHeader";
import BoardView from "./BoardView";
import InsightsView from "./InsightsView";
import PeopleDrawer from "./PeopleDrawer";
import TicketModal from "./TicketModal";
import Toast from "./Toast";
import {
  applyGroupValue,
  EMPTY_FILTERS,
  filterTickets,
  hasActiveFilters,
  moveTicket,
} from "../utils/boardHelpers";
import {
  createSeedBoardState,
  getPersistenceMode,
  loadBoardState,
  parseBoardFile,
  resetBoardState,
  saveBoardState,
  serializeBoard,
  setPersistenceMode,
} from "../utils/boardStorage";
import { toISODate } from "../utils/dates";
import { createdEntry, recordChanges } from "../utils/history";

const getNextTicketId = (tickets) => {
  const maxNumber = tickets.reduce((maxId, ticket) => {
    const match = ticket.id.match(/^KB-(\d+)$/);
    return match ? Math.max(maxId, Number(match[1])) : maxId;
  }, 100);

  return `KB-${maxNumber + 1}`;
};

// The view lives in the address, so Back, reload and bookmarks work.
const getView = () => (window.location.hash === "#insights" ? "insights" : "board");

const KanbanBoard = () => {
  const [view, setView] = useState(getView);
  const [storageMode, setStorageMode] = useState(() => getPersistenceMode());
  const [boardState, setBoardState] = useState(() => loadBoardState(getPersistenceMode()));
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  // null when closed, otherwise { ticketId, initialValues, history }; ticketId is null for a new ticket.
  const [editor, setEditor] = useState(null);
  const [isPeopleOpen, setIsPeopleOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);

  const { tickets, users, boardSettings } = boardState;
  const { groupBy, sortBy, limits, collapsed } = boardSettings;

  const tags = useMemo(
    () => [...new Set(tickets.map((ticket) => ticket.tag).filter(Boolean))].sort(),
    [tickets],
  );
  const visibleTickets = useMemo(
    () => filterTickets(tickets, users, filters),
    [tickets, users, filters],
  );
  const isFiltered = hasActiveFilters(filters);

  useEffect(() => {
    saveBoardState(boardState, storageMode);
  }, [boardState, storageMode]);

  useEffect(() => {
    const handleHashChange = () => setView(getView());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const showOnBoard = (nextFilters) => {
    setFilters({ ...EMPTY_FILTERS, ...nextFilters });
    window.location.hash = "board";
  };

  const dismissToast = useCallback(() => setToast(null), []);

  const updateSettings = (changes) =>
    setBoardState((prev) => ({
      ...prev,
      boardSettings: { ...prev.boardSettings, ...changes },
    }));

  // Every change to the board's content goes through here, so every one can be undone.
  const commit = (changes, message, { sticky = false } = {}) => {
    const undo = { tickets, users };
    setBoardState((prev) => ({ ...prev, ...changes }));
    setToast({ id: Date.now(), message, undo, sticky });
  };

  const showError = (message) => setToast({ id: Date.now(), message, isError: true, sticky: true });

  const handleUndo = () => {
    const { undo } = toast;
    setBoardState((prev) => ({ ...prev, ...undo }));
    setToast(null);
  };

  const openCreate = (columnValue) => {
    const defaults = {
      title: "",
      description: "",
      tag: "",
      userId: users[0]?.id || "",
      status: "Todo",
      priority: 2,
      dueDate: "",
      checklist: [],
    };
    setEditor({
      ticketId: null,
      initialValues:
        columnValue === undefined ? defaults : applyGroupValue(defaults, groupBy, columnValue),
    });
  };

  const openEdit = (ticketId) => {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (ticket) {
      const { id, history, ...initialValues } = ticket;
      setEditor({ ticketId, initialValues, history });
    }
  };

  const closeEditor = () => setEditor(null);

  const handleSubmitTicket = (values) => {
    if (editor.ticketId) {
      const before = tickets.find((ticket) => ticket.id === editor.ticketId);
      const after = recordChanges(before, { ...before, ...values }, users);
      if (after !== before) {
        commit(
          { tickets: tickets.map((ticket) => (ticket === before ? after : ticket)) },
          `Saved ${editor.ticketId}`,
        );
      }
    } else {
      const ticket = {
        id: getNextTicketId(tickets),
        ...values,
        history: [createdEntry(values.status)],
      };
      const isHidden = filterTickets([ticket], users, filters).length === 0;
      commit(
        { tickets: [...tickets, ticket] },
        `Created ${ticket.id}${isHidden ? ". Your filters are hiding it." : ""}`,
      );
    }
    closeEditor();
  };

  const handleDeleteTicket = () => {
    const { ticketId } = editor;
    commit({ tickets: tickets.filter((ticket) => ticket.id !== ticketId) }, `Deleted ${ticketId}`);
    closeEditor();
  };

  const handleMoveTicket = ({ ticketId, toColumn, beforeId }) => {
    const next = moveTicket(tickets, {
      ticketId,
      groupBy,
      sortBy,
      toValue: toColumn.value,
      beforeId,
    });
    if (next !== tickets) {
      const before = tickets.find((ticket) => ticket.id === ticketId);
      const withHistory = next.map((ticket) =>
        ticket.id === ticketId ? recordChanges(before, ticket, users) : ticket,
      );
      commit({ tickets: withHistory }, `Moved ${ticketId} to ${toColumn.title}`);
    }
  };

  const handleSavePeople = ({ users: nextUsers, moves }) => {
    const isSame =
      nextUsers.length === users.length &&
      nextUsers.every(
        (user, index) => user.id === users[index].id && user.name === users[index].name,
      );
    setIsPeopleOpen(false);
    if (isSame) {
      return;
    }

    const everyone = [...nextUsers, ...users];
    const nextTickets = tickets.map((ticket) =>
      moves.has(ticket.userId)
        ? recordChanges(ticket, { ...ticket, userId: moves.get(ticket.userId) }, everyone)
        : ticket,
    );
    // A filter on someone who left would hide everything.
    setFilters((prev) => ({ ...prev, users: prev.users.filter((id) => !moves.has(id)) }));
    commit({ users: nextUsers, tickets: nextTickets }, "Updated people");
  };

  const handleSetStorageMode = (mode) => {
    if (mode === storageMode) {
      return;
    }
    // Move the board: copy it over, then clear the old place so nothing is left behind.
    saveBoardState(boardState, mode);
    setPersistenceMode(mode);
    resetBoardState(storageMode);
    setStorageMode(mode);
  };

  const handleExport = () => {
    const url = URL.createObjectURL(
      new Blob([serializeBoard(boardState)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `kanban-board-${toISODate(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file) => {
    try {
      const board = parseBoardFile(await file.text());
      setFilters(EMPTY_FILTERS);
      commit(
        board,
        `Imported ${board.tickets.length} ${board.tickets.length === 1 ? "ticket" : "tickets"}`,
        { sticky: true },
      );
    } catch (error) {
      showError(error.message);
    }
  };

  const handleReset = () => {
    if (window.confirm("Replace every ticket on this board with the sample tickets?")) {
      const seed = createSeedBoardState();
      setFilters(EMPTY_FILTERS);
      commit({ tickets: seed.tickets, users: seed.users }, "Restored sample tickets", {
        sticky: true,
      });
    }
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isTyping = event.target.closest?.("input, textarea, select, dialog");
      if (isTyping || editor || isPeopleOpen || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (event.key === "/" && view === "board") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        openCreate();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  });

  return (
    <div className="shell">
      <BoardHeader
        view={view}
        tickets={tickets}
        users={users}
        tags={tags}
        groupBy={groupBy}
        sortBy={sortBy}
        storageMode={storageMode}
        filters={filters}
        isFiltered={isFiltered}
        searchRef={searchRef}
        onFiltersChange={setFilters}
        onClearFilters={() => setFilters(EMPTY_FILTERS)}
        onGroupByChange={(value) => updateSettings({ groupBy: value })}
        onSortByChange={(value) => updateSettings({ sortBy: value })}
        onStorageModeChange={handleSetStorageMode}
        onCreate={() => openCreate()}
        onShowOverdue={() => showOnBoard({ due: "overdue" })}
        onManagePeople={() => setIsPeopleOpen(true)}
        onExport={handleExport}
        onImport={handleImport}
        onReset={handleReset}
      />
      {view === "board" ? (
        <BoardView
          tickets={tickets}
          visibleTickets={visibleTickets}
          isFiltered={isFiltered}
          users={users}
          groupBy={groupBy}
          sortBy={sortBy}
          limits={limits}
          collapsed={collapsed}
          onCreateInColumn={openCreate}
          onOpenTicket={openEdit}
          onMoveTicket={handleMoveTicket}
          onSetLimit={(key, value) => updateSettings({ limits: { ...limits, [key]: value } })}
          onToggleCollapsed={(key) =>
            updateSettings({
              collapsed: collapsed.includes(key)
                ? collapsed.filter((item) => item !== key)
                : [...collapsed, key],
            })
          }
        />
      ) : (
        <InsightsView
          tickets={tickets}
          users={users}
          onOpenTicket={openEdit}
          onShowPerson={(userId) => showOnBoard({ users: [userId] })}
        />
      )}
      {isPeopleOpen && (
        <PeopleDrawer
          users={users}
          tickets={tickets}
          onClose={() => setIsPeopleOpen(false)}
          onSave={handleSavePeople}
        />
      )}
      {editor && (
        <TicketModal
          ticketId={editor.ticketId}
          users={users}
          tags={tags}
          initialValues={editor.initialValues}
          history={editor.history}
          onClose={closeEditor}
          onSubmit={handleSubmitTicket}
          onDelete={handleDeleteTicket}
        />
      )}
      <Toast toast={toast} onUndo={handleUndo} onDismiss={dismissToast} />
    </div>
  );
};

export default KanbanBoard;
