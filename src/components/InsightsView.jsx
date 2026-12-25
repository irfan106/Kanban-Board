import React, { useMemo } from "react";
import "./InsightsView.css";
import { StatusIcon } from "./Icons";
import UserAvatar from "./UserAvatar";
import { getStatusTone } from "../utils/boardHelpers";
import { getDueInfo } from "../utils/dates";
import { getInsights } from "../utils/insights";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const formatDate = (date) => date.toLocaleDateString(undefined, { day: "numeric", month: "short" });

const formatDuration = (days) => {
  if (days === null) {
    return "No data yet";
  }
  return days < 1 ? "Under a day" : plural(Math.round(days), "day");
};

const Bar = ({ value, max }) => (
  <span className="bar-track">
    {value > 0 && <span className="bar-fill" style={{ width: `${(value / max) * 100}%` }} />}
  </span>
);

const WeeklyChart = ({ weeks }) => {
  const max = Math.max(...weeks.map((week) => week.tickets.length));

  return (
    <ol className="weeks">
      {weeks.map((week) => {
        const count = week.tickets.length;
        const range = `${formatDate(week.start)} to ${formatDate(week.lastDay)}`;
        return (
          <li
            key={week.start.toISOString()}
            tabIndex={0}
            aria-label={`${range}: ${count} finished`}
          >
            <span className="week-plot">
              <span className="week-value">{count}</span>
              {count > 0 && (
                <span className="week-bar" style={{ height: `${(count / max) * 100}%` }} />
              )}
            </span>
            <span className="week-label">
              {week.isCurrent ? "This week" : formatDate(week.start)}
            </span>
            <span className="week-tip">
              <strong>{count} finished</strong>
              <span>{range}</span>
              {week.tickets.slice(0, 4).map((ticket) => (
                <span key={ticket.id} className="week-tip-ticket">
                  {ticket.id} {ticket.title}
                </span>
              ))}
              {count > 4 && <span>and {count - 4} more</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

const InsightsView = ({ tickets, users, onOpenTicket, onShowPerson }) => {
  const insights = useMemo(() => getInsights(tickets, users), [tickets, users]);
  const { weeks, overdue, byPerson, byStatus, undatedDoneCount } = insights;
  const maxPerson = Math.max(...byPerson.map((row) => row.count), 1);
  const maxStatus = Math.max(...byStatus.map((row) => row.count), 1);
  const usersById = new Map(users.map((user) => [user.id, user]));
  const hasFinished = weeks.some((week) => week.tickets.length > 0);

  return (
    <main className="insights">
      <dl className="insight-stats">
        <div>
          <dt>Open tickets</dt>
          <dd>{insights.openCount}</dd>
        </div>
        <div>
          <dt>Overdue</dt>
          <dd>{overdue.length}</dd>
        </div>
        <div>
          <dt>Finished in the last 7 days</dt>
          <dd>{insights.finishedLast7Days}</dd>
        </div>
        <div>
          <dt>Typical time to finish</dt>
          <dd>{formatDuration(insights.medianDaysToFinish)}</dd>
        </div>
      </dl>

      <div className="insight-grid">
        <section className="panel">
          <h2>Finished each week</h2>
          {hasFinished ? (
            <WeeklyChart weeks={weeks} />
          ) : (
            <p className="panel-empty">
              Nothing finished in the last 8 weeks. Tickets you move to Done are counted here.
            </p>
          )}
          {undatedDoneCount > 0 && (
            <p className="panel-note">
              {plural(undatedDoneCount, "done ticket")} not counted: finished before dates were
              recorded.
            </p>
          )}
        </section>

        <section className="panel">
          <h2>Open tickets by person</h2>
          <ul className="bars">
            {byPerson.map(({ user, count, overdueCount }) => (
              <li key={user.id}>
                <button
                  type="button"
                  title={`Show ${user.name}’s tickets on the board`}
                  onClick={() => onShowPerson(user.id)}
                >
                  <span className="bar-label">
                    <UserAvatar user={user} />
                    <span className="bar-name">{user.name}</span>
                    {overdueCount > 0 && <span className="bar-late">{overdueCount} overdue</span>}
                  </span>
                  <Bar value={count} max={maxPerson} />
                  <span className="bar-value">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Overdue tickets</h2>
          {overdue.length === 0 ? (
            <p className="panel-empty">Nothing is overdue.</p>
          ) : (
            <ul className="overdue-list">
              {overdue.map((ticket) => (
                <li key={ticket.id}>
                  <button type="button" onClick={() => onOpenTicket(ticket.id)}>
                    <span className="overdue-title">{ticket.title}</span>
                    <span className="overdue-late">{getDueInfo(ticket).label}</span>
                    <UserAvatar user={usersById.get(ticket.userId)} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <h2>All tickets by status</h2>
          <ul className="bars">
            {byStatus.map(({ status, count }) => (
              <li key={status} className="bar-row">
                <span className="bar-label">
                  <span className="bar-mark" data-tone={getStatusTone(status)}>
                    <StatusIcon status={status} />
                  </span>
                  <span className="bar-name">{status}</span>
                </span>
                <Bar value={count} max={maxStatus} />
                <span className="bar-value">{count}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
};

export default InsightsView;
