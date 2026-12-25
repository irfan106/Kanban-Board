import { STATUS_ORDER } from "./boardHelpers";
import { isClosed, isOverdue } from "./dates";
import { getCreatedAt, getFinishedAt } from "./history";

const DAY_MS = 24 * 60 * 60 * 1000;

// Weeks run Monday to Sunday.
const startOfWeek = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));

const shiftDays = (date, days) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const median = (values) => {
  if (values.length === 0) {
    return null;
  }
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export const getFinishedByWeek = (tickets, weekCount = 8, now = new Date()) => {
  const thisWeek = startOfWeek(now);
  return Array.from({ length: weekCount }, (_, index) => {
    const start = shiftDays(thisWeek, (index - weekCount + 1) * 7);
    const end = shiftDays(start, 7);
    return {
      start,
      lastDay: shiftDays(start, 6),
      isCurrent: index === weekCount - 1,
      tickets: tickets.filter((ticket) => {
        const finishedAt = getFinishedAt(ticket);
        return finishedAt && finishedAt >= start && finishedAt < end;
      }),
    };
  });
};

export const getInsights = (tickets, users, now = new Date()) => {
  const open = tickets.filter((ticket) => !isClosed(ticket));
  const done = tickets.filter((ticket) => ticket.status === "Done");
  const finished = done.filter(getFinishedAt);
  const daysToFinish = finished
    .filter(getCreatedAt)
    .map((ticket) => (getFinishedAt(ticket) - getCreatedAt(ticket)) / DAY_MS);

  return {
    openCount: open.length,
    finishedLast7Days: finished.filter((ticket) => now - getFinishedAt(ticket) < 7 * DAY_MS).length,
    medianDaysToFinish: median(daysToFinish),
    undatedDoneCount: done.length - finished.length,
    weeks: getFinishedByWeek(tickets, 8, now),
    overdue: tickets.filter(isOverdue).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    byStatus: STATUS_ORDER.map((status) => ({
      status,
      count: tickets.filter((ticket) => ticket.status === status).length,
    })),
    byPerson: users
      .map((user) => {
        const own = open.filter((ticket) => ticket.userId === user.id);
        return { user, count: own.length, overdueCount: own.filter(isOverdue).length };
      })
      .sort((a, b) => b.count - a.count),
  };
};
