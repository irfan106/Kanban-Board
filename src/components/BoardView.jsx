import React, { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAdd,
  faAddressBook,
  faCircle,
  faCircleCheck,
  faCircleHalfStroke,
  faCircleXmark,
  faEllipsis,
  faExclamation,
} from "@fortawesome/free-solid-svg-icons";
import Card from "./Card";
import { getColumnMeta, groupTickets, sortTickets } from "../utils/boardHelpers";
import pHigh from "../assets/sig-high.png";
import pMed from "../assets/sig-med.png";
import pLow from "../assets/sig-low.png";

const getStatusIcon = (status) => {
  switch (status) {
    case "Backlog":
      return <FontAwesomeIcon className="backlog-icon" icon={faAddressBook} />;
    case "Todo":
      return <FontAwesomeIcon className="todo-icon" icon={faCircle} />;
    case "In progress":
      return <FontAwesomeIcon className="in-progress-icon" icon={faCircleHalfStroke} />;
    case "Done":
      return <FontAwesomeIcon className="done-icon" icon={faCircleCheck} />;
    case "Cancelled":
      return <FontAwesomeIcon className="cancelled-icon" icon={faCircleXmark} />;
    default:
      return null;
  }
};

const getPriorityIcon = (priority) => {
  if (priority === 0) {
    return <FontAwesomeIcon icon={faEllipsis} />;
  }

  if (priority === 1) {
    return <img src={pLow} alt="Low Priority" />;
  }

  if (priority === 2) {
    return <img src={pMed} alt="Medium Priority" />;
  }

  if (priority === 3) {
    return <img src={pHigh} alt="High Priority" />;
  }

  if (priority === 4) {
    return <FontAwesomeIcon className="priotity-urgent-icon" icon={faExclamation} />;
  }

  return null;
};

const BoardView = ({
  tickets,
  users,
  groupBy,
  sortBy,
  onCreateInColumn,
  onEditTicket,
  onDeleteTicket,
  onMoveTicket,
}) => {
  const [draggingTicketId, setDraggingTicketId] = useState(null);
  const [dragOverColumnKey, setDragOverColumnKey] = useState(null);

  const usersById = useMemo(
    () =>
      users.reduce((acc, user) => {
        acc[user.id] = user;
        return acc;
      }, {}),
    [users]
  );

  const columns = useMemo(() => groupTickets(tickets, users, groupBy), [tickets, users, groupBy]);

  const handleDragStart = (ticketId, columnValue, index) => (event) => {
    setDraggingTicketId(ticketId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", ticketId);
    event.dataTransfer.setData(
      "application/json",
      JSON.stringify({
        ticketId,
        fromColumnValue: columnValue,
        fromIndex: index,
      })
    );
  };

  const handleDragEnd = () => {
    setDraggingTicketId(null);
    setDragOverColumnKey(null);
  };

  const handleDrop = (toColumnValue, toIndex) => (event) => {
    event.preventDefault();
    setDragOverColumnKey(null);
    const payload = event.dataTransfer.getData("application/json");
    if (!payload) {
      return;
    }

    try {
      const parsed = JSON.parse(payload);
      onMoveTicket({
        ...parsed,
        toColumnValue,
        toIndex,
      });
    } catch (error) {
      // Invalid payload should be ignored.
    }
  };

  const allowDrop = (columnKey) => (event) => {
    event.preventDefault();
    setDragOverColumnKey(columnKey);
    event.dataTransfer.dropEffect = "move";
  };

  return (
    <div className="horizontal-columns">
      {columns.map((column) => {
        const meta = getColumnMeta(column, groupBy, usersById);
        const columnTickets = sortTickets(column.tickets, sortBy);

        return (
          <section
            key={column.key}
            className={`column ${dragOverColumnKey === column.key ? "column-drag-over" : ""}`}
            onDragOver={allowDrop(column.key)}
            onDrop={handleDrop(column.value, columnTickets.length)}
            onDragLeave={() => setDragOverColumnKey((prev) => (prev === column.key ? null : prev))}
          >
            <div className="column-header">
              {groupBy === "status" && <div className="status-icon">{getStatusIcon(column.value)}</div>}
              {groupBy === "priority" && <div className="priority-icon">{getPriorityIcon(column.value)}</div>}
              {groupBy === "user" && (
                <p className="column-title">
                  <span className="column-avatar">{usersById[column.value]?.avatar}</span>
                  {meta.title}
                  <span className="column-count">{meta.count}</span>
                </p>
              )}
              {groupBy !== "user" && (
                <p className="column-title">
                  {meta.title}
                  <span className="column-count">{meta.count}</span>
                </p>
              )}
              <div className="column-header-icons column-header-icons-right">
                <button type="button" className="column-icon-btn" onClick={() => onCreateInColumn(column.value)}>
                  <FontAwesomeIcon icon={faAdd} />
                </button>
                <FontAwesomeIcon icon={faEllipsis} />
              </div>
            </div>
            <div className="column-dropzone" onDragOver={allowDrop(column.key)} onDrop={handleDrop(column.value, 0)} />
            {columnTickets.length === 0 && <div className="column-empty">Drop a ticket here or use + to add one.</div>}
            {columnTickets.map((ticket, index) => {
              const ticketUser = usersById[ticket.userId];
              const cardProps = {
                id: ticket.id,
                title: ticket.title,
                tag: ticket.tag,
                onEdit: () => onEditTicket(ticket.id),
                onDelete: () => onDeleteTicket(ticket.id),
              };

              if (groupBy === "status") {
                cardProps.avatar = ticketUser?.avatar || null;
                cardProps.priority = ticket.priority;
              }

              if (groupBy === "priority") {
                cardProps.avatar = ticketUser?.avatar || null;
                cardProps.status = ticket.status;
              }

              if (groupBy === "user") {
                cardProps.priority = ticket.priority;
                cardProps.status = ticket.status;
              }

              return (
                <React.Fragment key={ticket.id}>
                  <div
                    className={`ticket-draggable ${draggingTicketId === ticket.id ? "ticket-is-dragging" : ""}`}
                    draggable
                    onDragStart={handleDragStart(ticket.id, column.value, index)}
                    onDragEnd={handleDragEnd}
                  >
                    <Card {...cardProps} />
                  </div>
                  <div
                    className="column-dropzone"
                    onDragOver={allowDrop(column.key)}
                    onDrop={handleDrop(column.value, index + 1)}
                  />
                </React.Fragment>
              );
            })}
          </section>
        );
      })}
    </div>
  );
};

export default BoardView;
