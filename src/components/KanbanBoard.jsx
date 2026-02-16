import React, { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "react-avatar";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faPlus, faSlidersH } from "@fortawesome/free-solid-svg-icons";
import "./KanbanBoard.css";
import Dropdown from "./Dropdown";
import BoardView from "./BoardView";
import TicketModal from "./TicketModal";
import { groupTickets, sortTickets } from "../utils/boardHelpers";
import {
  getPersistenceMode,
  loadBoardState,
  saveBoardState,
  setPersistenceMode,
  STORAGE_MODES,
} from "../utils/boardStorage";

const getNextTicketId = (tickets) => {
  const maxNumber = tickets.reduce((maxId, ticket) => {
    const match = ticket.id.match(/^QK-(\d+)$/);
    if (!match) {
      return maxId;
    }
    return Math.max(maxId, Number(match[1]));
  }, 100);

  return `QK-${maxNumber + 1}`;
};

const applyColumnGroupValue = (ticket, groupBy, columnValue) => {
  if (groupBy === "status") {
    return { ...ticket, status: columnValue };
  }
  if (groupBy === "priority") {
    return { ...ticket, priority: Number(columnValue) };
  }
  if (groupBy === "user") {
    return { ...ticket, userId: columnValue };
  }
  return ticket;
};

const toTitleCase = (value) => {
  if (!value) {
    return "";
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
};

const KanbanBoard = () => {
  const [storageMode, setStorageMode] = useState(() => getPersistenceMode());
  const [boardState, setBoardState] = useState(() => loadBoardState(getPersistenceMode()));
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [ticketModalState, setTicketModalState] = useState({
    open: false,
    mode: "create",
    initialValues: null,
    ticketId: null,
  });
  const buttonRef = useRef(null);
  const popupRef = useRef(null);

  useEffect(() => {
    saveBoardState(boardState, storageMode);
  }, [boardState, storageMode]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setShowFilterPopup(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const usersWithAvatars = useMemo(
    () =>
      boardState.users.map((user) => ({
        ...user,
        avatar: <Avatar name={user.name} size="25" round />,
      })),
    [boardState.users]
  );

  const handleSetGroupBy = (value) => {
    setShowFilterPopup(false);
    setBoardState((prev) => ({
      ...prev,
      boardSettings: {
        ...prev.boardSettings,
        groupBy: value,
      },
    }));
  };

  const handleSetSortBy = (value) => {
    setShowFilterPopup(false);
    setBoardState((prev) => ({
      ...prev,
      boardSettings: {
        ...prev.boardSettings,
        sortBy: value,
      },
    }));
  };

  const handleSetStorageMode = (value) => {
    if (value !== STORAGE_MODES.LOCAL && value !== STORAGE_MODES.SESSION) {
      return;
    }

    if (value === storageMode) {
      setShowFilterPopup(false);
      return;
    }

    // Keep current board state when switching storage providers.
    saveBoardState(boardState, value);
    setPersistenceMode(value);
    setStorageMode(value);
    setBoardState(loadBoardState(value));
    setShowFilterPopup(false);
  };

  const openCreateModal = (columnValue) => {
    const defaultUser = boardState.users[0]?.id || "";
    const defaults = {
      title: "",
      tag: "",
      userId: defaultUser,
      status: "Todo",
      priority: 2,
    };
    const columnAdjusted = applyColumnGroupValue(defaults, groupBy, columnValue);

    setTicketModalState({
      open: true,
      mode: "create",
      initialValues: columnAdjusted,
      ticketId: null,
    });
  };

  const openEditModal = (ticketId) => {
    const ticket = boardState.tickets.find((item) => item.id === ticketId);
    if (!ticket) {
      return;
    }

    setTicketModalState({
      open: true,
      mode: "edit",
      initialValues: {
        title: ticket.title,
        tag: ticket.tag,
        userId: ticket.userId,
        status: ticket.status,
        priority: ticket.priority,
      },
      ticketId,
    });
  };

  const closeModal = () => {
    setTicketModalState({
      open: false,
      mode: "create",
      initialValues: null,
      ticketId: null,
    });
  };

  const handleSubmitTicket = (formValues) => {
    if (ticketModalState.mode === "create") {
      setBoardState((prev) => ({
        ...prev,
        tickets: [
          ...prev.tickets,
          {
            id: getNextTicketId(prev.tickets),
            ...formValues,
          },
        ],
      }));
    }

    if (ticketModalState.mode === "edit" && ticketModalState.ticketId) {
      setBoardState((prev) => ({
        ...prev,
        tickets: prev.tickets.map((ticket) =>
          ticket.id === ticketModalState.ticketId ? { ...ticket, ...formValues } : ticket
        ),
      }));
    }

    closeModal();
  };

  const handleDeleteTicket = (ticketId) => {
    const confirmed = window.confirm("Delete this ticket permanently?");
    if (!confirmed) {
      return;
    }

    setBoardState((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((ticket) => ticket.id !== ticketId),
    }));
  };

  const handleMoveTicket = ({ ticketId, toColumnValue, toIndex }) => {
    setBoardState((prev) => {
      const ticketMap = new Map(prev.tickets.map((ticket) => [ticket.id, ticket]));
      const movingTicket = ticketMap.get(ticketId);

      if (!movingTicket) {
        return prev;
      }

      const columns = groupTickets(prev.tickets, prev.users, groupBy).map((column) => ({
        ...column,
        tickets: sortTickets(column.tickets, sortBy),
      }));

      const idsByColumn = new Map(
        columns.map((column) => [String(column.value), column.tickets.map((ticket) => ticket.id)])
      );

      idsByColumn.forEach((ids, key) => {
        idsByColumn.set(
          key,
          ids.filter((id) => id !== ticketId)
        );
      });

      const destinationKey = String(toColumnValue);
      const destinationIds = idsByColumn.get(destinationKey);
      if (!destinationIds) {
        return prev;
      }

      const targetIndex = Math.max(0, Math.min(toIndex, destinationIds.length));
      destinationIds.splice(targetIndex, 0, ticketId);

      ticketMap.set(ticketId, applyColumnGroupValue(movingTicket, groupBy, toColumnValue));

      const orderedIds = columns.flatMap((column) => idsByColumn.get(String(column.value)) || []);
      const seen = new Set();
      const nextTickets = [];

      orderedIds.forEach((id) => {
        if (!seen.has(id) && ticketMap.has(id)) {
          nextTickets.push(ticketMap.get(id));
          seen.add(id);
        }
      });

      prev.tickets.forEach((ticket) => {
        if (!seen.has(ticket.id) && ticketMap.has(ticket.id)) {
          nextTickets.push(ticketMap.get(ticket.id));
          seen.add(ticket.id);
        }
      });

      return {
        ...prev,
        tickets: nextTickets,
      };
    });
  };

  const groupBy = boardState.boardSettings.groupBy;
  const sortBy = boardState.boardSettings.sortBy;
  const totalTickets = boardState.tickets.length;
  const lastUpdatedLabel = boardState.lastUpdated
    ? new Date(boardState.lastUpdated).toLocaleString()
    : "Not available";
  const storageModeLabel = storageMode === STORAGE_MODES.SESSION ? "Session storage" : "Local storage";
  const groupByLabel = toTitleCase(groupBy);
  const sortByLabel = toTitleCase(sortBy);

  return (
    <div className="kanban-shell">
      <div className="board-topbar">
        <div className="board-title-block">
          <p className="board-eyebrow">Quick Sell Workspace</p>
          <h1>Kanban Control Center</h1>
          <p className="board-meta">
            {totalTickets} tickets, {storageModeLabel}, last updated {lastUpdatedLabel}
          </p>
          <div className="board-chips">
            <span className="board-chip">Group: {groupByLabel}</span>
            <span className="board-chip">Sort: {sortByLabel}</span>
            <span className="board-chip">Mode: {storageModeLabel}</span>
          </div>
        </div>
        <button type="button" className="create-ticket-btn" onClick={() => openCreateModal()}>
          <FontAwesomeIcon icon={faPlus} /> New Ticket
        </button>
      </div>

      <div className="kanban-board">
        <div className="navbar">
          <button ref={buttonRef} className="display-button" onClick={() => setShowFilterPopup((prev) => !prev)}>
            <FontAwesomeIcon icon={faSlidersH} /> Display
            <FontAwesomeIcon icon={faChevronDown} />
          </button>
          {showFilterPopup && (
            <div className="filter-popup" ref={popupRef}>
              <Dropdown
                label="Grouping"
                options={[
                  { label: "Status", value: "status" },
                  { label: "User", value: "user" },
                  { label: "Priority", value: "priority" },
                ]}
                selectedValue={groupBy}
                onChange={handleSetGroupBy}
              />
              <Dropdown
                label="Ordering"
                options={[
                  { label: "Manual", value: "manual" },
                  { label: "Priority", value: "priority" },
                  { label: "Title", value: "title" },
                ]}
                selectedValue={sortBy}
                onChange={handleSetSortBy}
              />
              <Dropdown
                label="Persistence"
                options={[
                  { label: "Local storage", value: STORAGE_MODES.LOCAL },
                  { label: "Session storage", value: STORAGE_MODES.SESSION },
                ]}
                selectedValue={storageMode}
                onChange={handleSetStorageMode}
              />
            </div>
          )}
        </div>
        <BoardView
          tickets={boardState.tickets}
          users={usersWithAvatars}
          groupBy={groupBy}
          sortBy={sortBy}
          onCreateInColumn={openCreateModal}
          onEditTicket={openEditModal}
          onDeleteTicket={handleDeleteTicket}
          onMoveTicket={handleMoveTicket}
        />
      </div>
      {ticketModalState.open && (
        <TicketModal
          users={boardState.users}
          initialValues={ticketModalState.initialValues}
          mode={ticketModalState.mode}
          onClose={closeModal}
          onSubmit={handleSubmitTicket}
        />
      )}
    </div>
  );
};

export default KanbanBoard;
