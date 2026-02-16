export const STATUS_ORDER = ["Backlog", "Todo", "In progress", "Done", "Cancelled"];
export const PRIORITY_ORDER = [0, 4, 3, 2, 1];
export const ORDERING_OPTIONS = ["manual", "priority", "title"];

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
      return "Unknown Priority";
  }
};

export const sortTickets = (tickets, sortBy) => {
  if (sortBy === "manual") {
    return tickets;
  }

  if (sortBy === "priority") {
    return tickets.slice().sort((a, b) => b.priority - a.priority);
  }

  if (sortBy === "title") {
    return tickets.slice().sort((a, b) => a.title.localeCompare(b.title));
  }

  return tickets;
};

export const groupTickets = (tickets, users, groupBy) => {
  if (groupBy === "status") {
    return STATUS_ORDER.map((status) => ({
      key: status,
      value: status,
      tickets: tickets.filter((ticket) => ticket.status === status),
    }));
  }

  if (groupBy === "priority") {
    return PRIORITY_ORDER.map((priority) => ({
      key: String(priority),
      value: priority,
      tickets: tickets.filter((ticket) => ticket.priority === priority),
    }));
  }

  return users.map((user) => ({
    key: user.id,
    value: user.id,
    tickets: tickets.filter((ticket) => ticket.userId === user.id),
  }));
};

export const getColumnMeta = (column, groupBy, usersById) => {
  if (groupBy === "status") {
    return {
      title: column.value,
      count: column.tickets.length,
    };
  }

  if (groupBy === "priority") {
    return {
      title: getPriorityLabel(column.value),
      count: column.tickets.length,
    };
  }

  return {
    title: usersById[column.value]?.name || "Unknown User",
    count: column.tickets.length,
  };
};
