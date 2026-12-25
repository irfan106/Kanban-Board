import { pickUserTone } from "./boardHelpers";
import {
  createSeedBoardState,
  loadBoardState,
  parseBoardFile,
  serializeBoard,
} from "./boardStorage";
import { createdEntry, describeEntry, getFinishedAt, recordChanges } from "./history";
import { getFinishedByWeek, getInsights } from "./insights";

const users = [
  { id: "u1", name: "Asha", tone: "blue" },
  { id: "u2", name: "Ben", tone: "green" },
];
const make = (extra) => ({
  id: "KB-1",
  title: "Task",
  tag: "Ops",
  status: "Todo",
  priority: 2,
  userId: "u1",
  dueDate: "",
  description: "",
  checklist: [],
  history: [],
  ...extra,
});
const moved = (at, to, from = "Todo") => ({ at, field: "status", from, to });

test("records one entry per change, in words", () => {
  const before = make({ checklist: [{ id: "s", text: "Call", done: false }] });
  const after = recordChanges(
    before,
    {
      ...before,
      status: "Done",
      userId: "u2",
      priority: 4,
      checklist: [{ id: "s", text: "Call", done: true }],
    },
    users,
  );
  expect(after.history.map(describeEntry)).toEqual([
    "Moved from Todo to Done",
    "Changed priority from Medium to Urgent",
    "Reassigned from Asha to Ben",
    "Completed “Call”",
  ]);
});

test("returns the original ticket when nothing changed", () => {
  const ticket = make();
  expect(recordChanges(ticket, { ...ticket }, users)).toBe(ticket);
});

test("finish date follows the last move into Done and disappears on reopening", () => {
  const history = [
    moved("2026-03-02T10:00:00.000Z", "Done"),
    moved("2026-03-03T10:00:00.000Z", "Todo", "Done"),
    moved("2026-03-05T10:00:00.000Z", "Done"),
  ];
  expect(getFinishedAt(make({ status: "Done", history })).toISOString()).toBe(history[2].at);
  expect(getFinishedAt(make({ status: "Todo", history }))).toBeNull();
  expect(getFinishedAt(make({ status: "Done" }))).toBeNull();
});

test("weeks start on Monday and end with the current one", () => {
  // 11 March 2026 is a Wednesday.
  const now = new Date(2026, 2, 11, 12);
  const at = (day, hour) => new Date(2026, 2, day, hour).toISOString();
  const done = (day, hour) => make({ status: "Done", history: [moved(at(day, hour), "Done")] });
  const weeks = getFinishedByWeek([done(9, 0), done(8, 23), done(2, 0), done(1, 23)], 2, now);
  expect(weeks.map((week) => week.tickets.length)).toEqual([2, 1]);
  expect(weeks[1].isCurrent).toBe(true);
  expect(weeks[1].start.getDate()).toBe(9);
});

test("insights count open work per person and typical time to finish", () => {
  const now = new Date(2026, 2, 11, 12);
  const finishedAfter = (days) => {
    const start = new Date(2026, 2, 1, 12);
    const end = new Date(2026, 2, 1 + days, 12);
    return make({
      status: "Done",
      history: [createdEntry("Todo", start), moved(end.toISOString(), "Done")],
    });
  };
  const result = getInsights(
    [
      make({ dueDate: "2020-01-01" }),
      make({ userId: "u2" }),
      make(),
      make({ status: "Done" }),
      finishedAfter(2),
      finishedAfter(6),
    ],
    users,
    now,
  );
  expect(result.openCount).toBe(3);
  expect(result.byPerson.map((row) => [row.user.name, row.count, row.overdueCount])).toEqual([
    ["Asha", 2, 1],
    ["Ben", 1, 0],
  ]);
  expect(result.medianDaysToFinish).toBe(4);
  expect(result.undatedDoneCount).toBe(1);
});

test("a new person gets the least used colour", () => {
  expect(pickUserTone(users)).toBe("orange");
  expect(pickUserTone([])).toBe("blue");
});

test("damaged checklist and history entries are dropped on import", () => {
  const { tickets, users: people } = createSeedBoardState();
  const [ticket] = parseBoardFile(
    serializeBoard({
      users: people,
      tickets: [
        {
          ...tickets[0],
          checklist: [null, { text: "Ok" }, { text: 5 }],
          history: [
            { at: "x", field: "status" },
            { at: "2026-01-01", field: "tag", from: {}, to: "Bug" },
          ],
        },
      ],
    }),
  ).tickets;
  expect(ticket.checklist).toEqual([{ id: expect.any(String), text: "Ok", done: false }]);
  expect(ticket.history).toEqual([{ at: "2026-01-01", field: "tag", from: "", to: "Bug" }]);
});

test("boards saved without history, checklists or colours still load", () => {
  const { history, checklist, ...old } = make();
  localStorage.setItem(
    "kanban:v1",
    JSON.stringify({ tickets: [old], users: [{ id: "u1", name: "Asha" }], boardSettings: {} }),
  );
  const state = loadBoardState("local");
  expect(state.tickets[0]).toMatchObject({ checklist: [], history: [] });
  expect(state.users[0].tone).toBe("blue");
  localStorage.clear();
});
