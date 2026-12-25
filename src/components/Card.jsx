import React from "react";
import "./Card.css";
import { CalendarIcon, ChecklistIcon, NoteIcon, PriorityIcon, StatusIcon } from "./Icons";
import UserAvatar from "./UserAvatar";
import { countDoneSteps, getPriorityLabel, getStatusTone } from "../utils/boardHelpers";
import { getDueInfo } from "../utils/dates";

/** `groupBy` hides whatever the column heading already says. */
const Card = ({ ticket, user, groupBy, className = "", onOpen, onShift, ...dragProps }) => {
  const due = getDueInfo(ticket);
  const closed = ticket.status === "Done" || ticket.status === "Cancelled";
  const stepsLabel =
    ticket.checklist.length > 0 &&
    `${countDoneSteps(ticket.checklist)} of ${ticket.checklist.length} steps done`;
  const summary = [
    ticket.id,
    ticket.title,
    ticket.status,
    getPriorityLabel(ticket.priority),
    user?.name,
    stepsLabel,
    due && `${due.title}${due.tone === "late" ? `, ${due.label}` : ""}`,
  ]
    .filter(Boolean)
    .join(", ");

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen();
    } else if (event.shiftKey && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      onShift(event.key === "ArrowLeft" ? -1 : 1);
    }
  };

  return (
    <div
      {...dragProps}
      className={`card ${closed ? "is-closed" : ""} ${className}`}
      data-ticket-id={ticket.id}
      role="button"
      tabIndex={0}
      aria-label={summary}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
    >
      <div className="card-top">
        {groupBy !== "status" && (
          <span
            className="card-mark"
            data-tone={getStatusTone(ticket.status)}
            title={ticket.status}
          >
            <StatusIcon status={ticket.status} />
          </span>
        )}
        <span className="card-id">{ticket.id}</span>
        {stepsLabel && (
          <span className="card-steps" title={stepsLabel}>
            <ChecklistIcon />
            {countDoneSteps(ticket.checklist)}/{ticket.checklist.length}
          </span>
        )}
        {groupBy !== "priority" && (
          <span className="card-priority" title={getPriorityLabel(ticket.priority)}>
            <PriorityIcon priority={ticket.priority} />
          </span>
        )}
      </div>

      <p className="card-title">{ticket.title}</p>

      <div className="card-details">
        <span className="card-tag">{ticket.tag}</span>
        {due && (
          <span className={`card-due is-${due.tone}`} title={due.title}>
            <CalendarIcon />
            {due.label}
          </span>
        )}
        {ticket.description && (
          <span className="card-note" title="Has notes">
            <NoteIcon />
          </span>
        )}
        {groupBy !== "user" && user && <UserAvatar user={user} />}
      </div>
    </div>
  );
};

export default Card;
