import React, { useEffect, useMemo, useRef, useState } from "react";
import Card from "./Card";
import { ExpandIcon, MoreIcon, PlusIcon, PriorityIcon, StatusIcon } from "./Icons";
import Popover from "./Popover";
import UserAvatar from "./UserAvatar";
import { getColumns, getColumnTickets, sortTickets } from "../utils/boardHelpers";

// The dragged ticket lands before the first card whose middle is below the pointer.
const findBeforeId = (listElement, pointerY, draggingId) => {
  const cards = Array.from(listElement.querySelectorAll("[data-ticket-id]"));
  const next = cards.find((card) => {
    const box = card.getBoundingClientRect();
    return card.dataset.ticketId !== draggingId && pointerY < box.top + box.height / 2;
  });
  return next ? next.dataset.ticketId : null;
};

const ColumnMark = ({ groupBy, column, user }) => {
  if (groupBy === "status") {
    return <StatusIcon status={column.value} />;
  }
  if (groupBy === "priority") {
    return <PriorityIcon priority={column.value} />;
  }
  return user ? <UserAvatar user={user} /> : null;
};

const ColumnMenu = ({ limit, onSetLimit, onCollapse, close }) => {
  const [value, setValue] = useState(limit ? String(limit) : "");

  const handleSubmit = (event) => {
    event.preventDefault();
    onSetLimit(Math.max(0, Math.floor(Number(value)) || 0));
    close();
  };

  return (
    <>
      <form className="limit-form" onSubmit={handleSubmit}>
        <label>
          Ticket limit
          <input
            type="number"
            min="0"
            max="99"
            placeholder="None"
            value={value}
            autoFocus
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <button type="submit" className="btn">
          Set
        </button>
      </form>
      <p className="menu-hint">The count turns red when the column goes over.</p>
      <button type="button" className="menu-item" onClick={onCollapse}>
        Collapse column
      </button>
    </>
  );
};

const BoardView = ({
  tickets,
  visibleTickets,
  isFiltered,
  users,
  groupBy,
  sortBy,
  limits,
  collapsed,
  onCreateInColumn,
  onOpenTicket,
  onMoveTicket,
  onSetLimit,
  onToggleCollapsed,
}) => {
  const [draggingId, setDraggingId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const boardRef = useRef(null);
  const refocusIdRef = useRef(null);

  const usersById = useMemo(() => new Map(users.map((user) => [user.id, user])), [users]);
  const columns = useMemo(() => getColumns(users, groupBy), [users, groupBy]);

  // A ticket moved by keyboard is re-created in its new column, so give it focus back.
  useEffect(() => {
    if (refocusIdRef.current) {
      boardRef.current?.querySelector(`[data-ticket-id="${refocusIdRef.current}"]`)?.focus();
      refocusIdRef.current = null;
    }
  }, [tickets]);

  const endDrag = () => {
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleDragStart = (ticketId) => (event) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", ticketId);
    setDraggingId(ticketId);
  };

  const handleDragOver = (column) => (event) => {
    if (!draggingId) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const beforeId =
      sortBy === "manual" ? findBeforeId(event.currentTarget, event.clientY, draggingId) : null;
    setDropTarget((prev) =>
      prev?.key === column.key && prev.beforeId === beforeId ? prev : { key: column.key, beforeId },
    );
  };

  const handleDragLeave = (column) => (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      // The next column may already be the target by the time this one is left.
      setDropTarget((prev) => (prev?.key === column.key ? null : prev));
    }
  };

  const handleDrop = (column) => (event) => {
    if (!draggingId) {
      return;
    }
    event.preventDefault();
    const beforeId =
      sortBy === "manual" ? findBeforeId(event.currentTarget, event.clientY, draggingId) : null;
    onMoveTicket({ ticketId: draggingId, toColumn: column, beforeId });
    endDrag();
  };

  const handleShift = (ticketId, columnIndex) => (step) => {
    const toColumn = columns[columnIndex + step];
    if (toColumn) {
      refocusIdRef.current = ticketId;
      onMoveTicket({ ticketId, toColumn, beforeId: null });
    }
  };

  return (
    <main className="board" ref={boardRef}>
      {columns.map((column, columnIndex) => {
        const allTickets = getColumnTickets(tickets, groupBy, column.value);
        const shown = sortTickets(getColumnTickets(visibleTickets, groupBy, column.value), sortBy);
        const limit = limits[column.key] || 0;
        const overLimit = limit > 0 && allTickets.length > limit;
        const isTarget = dropTarget?.key === column.key;
        const user = usersById.get(column.value);
        const dropProps = {
          onDragOver: handleDragOver(column),
          onDragLeave: handleDragLeave(column),
          onDrop: handleDrop(column),
        };

        let countLabel = String(allTickets.length);
        if (isFiltered) {
          countLabel = `${shown.length} of ${allTickets.length}`;
        } else if (limit) {
          countLabel = `${allTickets.length} / ${limit}`;
        }

        const count = (
          <span
            className={`column-count ${overLimit ? "is-over" : ""}`}
            title={overLimit ? `Over the limit of ${limit}` : undefined}
          >
            {countLabel}
          </span>
        );

        if (collapsed.includes(column.key)) {
          return (
            <section
              key={column.key}
              className={`column is-collapsed ${isTarget ? "is-target" : ""}`}
              data-tone={column.tone}
              {...dropProps}
            >
              <button
                type="button"
                className="column-expand"
                aria-label={`Expand ${column.title}, ${allTickets.length} tickets`}
                onClick={() => onToggleCollapsed(column.key)}
              >
                <ExpandIcon />
                {count}
                <span className="column-expand-title">{column.title}</span>
              </button>
            </section>
          );
        }

        return (
          <section
            key={column.key}
            className={`column ${isTarget ? "is-target" : ""}`}
            data-tone={column.tone}
            aria-label={column.title}
            {...dropProps}
          >
            <header className="column-header">
              <span className="column-mark">
                <ColumnMark groupBy={groupBy} column={column} user={user} />
              </span>
              <h2>{column.title}</h2>
              {count}
              <div className="column-actions">
                <Popover label={`${column.title} options`} icon={<MoreIcon />}>
                  {(close) => (
                    <ColumnMenu
                      limit={limit}
                      close={close}
                      onSetLimit={(value) => onSetLimit(column.key, value)}
                      onCollapse={() => onToggleCollapsed(column.key)}
                    />
                  )}
                </Popover>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Add ticket to ${column.title}`}
                  title="Add ticket"
                  onClick={() => onCreateInColumn(column.value)}
                >
                  <PlusIcon />
                </button>
              </div>
            </header>

            <div className="column-list">
              {shown.map((ticket) => (
                <Card
                  key={ticket.id}
                  ticket={ticket}
                  user={usersById.get(ticket.userId)}
                  groupBy={groupBy}
                  className={[
                    draggingId === ticket.id ? "is-dragging" : "",
                    isTarget && dropTarget.beforeId === ticket.id ? "is-drop-before" : "",
                  ].join(" ")}
                  draggable
                  onDragStart={handleDragStart(ticket.id)}
                  onDragEnd={endDrag}
                  onOpen={() => onOpenTicket(ticket.id)}
                  onShift={handleShift(ticket.id, columnIndex)}
                />
              ))}
              {isTarget && sortBy === "manual" && !dropTarget.beforeId && shown.length > 0 && (
                <div className="drop-end" />
              )}
              {shown.length === 0 && (
                <p className="column-empty">
                  {isFiltered && allTickets.length > 0
                    ? "No tickets match your filters."
                    : "Drag a ticket here, or add one with +."}
                </p>
              )}
            </div>
          </section>
        );
      })}
    </main>
  );
};

export default BoardView;
