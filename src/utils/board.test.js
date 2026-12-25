import { EMPTY_FILTERS, filterTickets, moveTicket, sortTickets } from "./boardHelpers";
import { createSeedBoardState, parseBoardFile, serializeBoard } from "./boardStorage";
import { addDays, getDueInfo, isISODate, isOverdue } from "./dates";

const ids = (tickets) => tickets.map((ticket) => ticket.id).join("");
const make = (id, status, extra) => ({ id, title: id, status, priority: 0, userId: "u", ...extra });
const board = [make("a", "Todo"), make("b", "Done"), make("c", "Todo"), make("d", "Done")];
const move = (changes) =>
  moveTicket(board, { groupBy: "status", sortBy: "manual", beforeId: null, ...changes });

describe("moveTicket", () => {
  test("places a ticket before the target", () => {
    const next = move({ ticketId: "a", toValue: "Done", beforeId: "d" });
    expect(ids(next)).toBe("bcad");
    expect(ids(next.filter((ticket) => ticket.status === "Done"))).toBe("bad");
  });

  test("places a ticket last when there is no target", () => {
    const next = move({ ticketId: "a", toValue: "Done" });
    expect(ids(next.filter((ticket) => ticket.status === "Done"))).toBe("bda");
  });

  test("returns the same array when nothing changes", () => {
    expect(move({ ticketId: "a", toValue: "Todo", beforeId: "c" })).toBe(board);
    expect(move({ ticketId: "c", toValue: "Todo" })).toBe(board);
    expect(move({ ticketId: "a", toValue: "Todo", sortBy: "title" })).toBe(board);
  });
});

test("due dates: late, today and closed tickets", () => {
  expect(getDueInfo(make("a", "Todo", { dueDate: addDays(-2) })).label).toBe("2 days late");
  expect(getDueInfo(make("a", "Todo", { dueDate: addDays(0) })).label).toBe("Today");
  expect(isOverdue(make("a", "Done", { dueDate: addDays(-2) }))).toBe(false);
  expect(isISODate("2026-02-30")).toBe(false);
});

test("sorting by due date puts undated tickets last", () => {
  const tickets = [
    make("a", "Todo", { dueDate: "" }),
    make("b", "Todo", { dueDate: "2026-05-02" }),
    make("c", "Todo", { dueDate: "2026-05-01" }),
  ];
  expect(ids(sortTickets(tickets, "due"))).toBe("cba");
});

test("the no priority filter is not treated as empty", () => {
  const tickets = [make("a", "Todo"), make("b", "Todo", { priority: 4 })];
  expect(ids(filterTickets(tickets, [], { ...EMPTY_FILTERS, priority: "0" }))).toBe("a");
});

test("an exported board imports unchanged, and bad files are rejected", () => {
  const { tickets, users } = createSeedBoardState();
  expect(parseBoardFile(serializeBoard({ tickets, users }))).toEqual({ tickets, users });
  expect(() => parseBoardFile("nope")).toThrow(/not valid JSON/);
  expect(() => parseBoardFile("{}")).toThrow(/no board/);
  expect(() =>
    parseBoardFile(JSON.stringify({ users, tickets: [{ ...tickets[0], status: "Lost" }] })),
  ).toThrow(/KB-101/);
});
