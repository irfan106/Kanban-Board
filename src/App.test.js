import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.location.hash = "";
});

const column = (name) => screen.getByRole("region", { name });
const card = (id) => screen.queryByRole("button", { name: new RegExp(`^${id},`) });

test("shows the sample tickets grouped by status", () => {
  render(<App />);
  expect(within(column("Backlog")).getAllByRole("button", { name: /^KB-/ })).toHaveLength(3);
});

test("search and assignee filters narrow the board and can be cleared", () => {
  render(<App />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "maya" } });
  expect(card("KB-102")).toBeInTheDocument();
  expect(card("KB-101")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));
  fireEvent.click(screen.getByRole("button", { name: "Aarav Shah" }));
  expect(card("KB-101")).toBeInTheDocument();
  expect(card("KB-102")).not.toBeInTheDocument();
});

test("creates a ticket in the chosen column and saves it", () => {
  const { unmount } = render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Add ticket to Done" }));
  fireEvent.click(screen.getByRole("button", { name: "Create ticket" }));
  expect(screen.getByText("Give the ticket a title.")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Call the notary" } });
  fireEvent.click(screen.getByRole("button", { name: "Create ticket" }));
  expect(within(column("Done")).getByText("Call the notary")).toBeInTheDocument();

  unmount();
  render(<App />);
  expect(within(column("Done")).getByText("Call the notary")).toBeInTheDocument();
});

test("a deleted ticket can be brought back", () => {
  render(<App />);
  fireEvent.click(card("KB-102"));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(card("KB-102")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(card("KB-102")).toBeInTheDocument();
});

test("shift and arrow keys move the focused ticket", () => {
  render(<App />);
  card("KB-103").focus();
  fireEvent.keyDown(card("KB-103"), { key: "ArrowRight", shiftKey: true });
  expect(within(column("In progress")).getByText(/add quick filter/i)).toBeInTheDocument();
  expect(card("KB-103")).toHaveFocus();
});

test("opens boards from earlier versions and renumbers their tickets", () => {
  localStorage.setItem(
    "kanban:v1",
    JSON.stringify({
      tickets: [
        { id: "QK-7", title: "Old ticket", tag: "Ops", userId: "u1", status: "Todo", priority: 1 },
      ],
      users: [{ id: "u1", name: "Asha" }],
      boardSettings: { groupBy: "status", sortBy: "manual" },
    }),
  );
  render(<App />);
  fireEvent.click(card("KB-7"));
  expect(screen.getByLabelText("Notes")).toHaveValue("");
  expect(screen.getByLabelText("Due date")).toHaveValue("");
});

test("checklist progress and history are saved with the ticket", () => {
  render(<App />);
  fireEvent.click(card("KB-107"));
  fireEvent.change(screen.getByLabelText("New step"), { target: { value: "Add the field" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  fireEvent.click(screen.getByLabelText("Done: Add the field"));
  // Typed but not added: must not be lost.
  fireEvent.change(screen.getByLabelText("New step"), { target: { value: "Test it" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(within(card("KB-107")).getByText("1/2")).toBeInTheDocument();

  fireEvent.keyDown(card("KB-107"), { key: "ArrowRight", shiftKey: true });
  fireEvent.click(card("KB-107"));
  expect(screen.getByText("Moved from Todo to In progress")).toBeInTheDocument();
  expect(screen.getByText("Edited checklist")).toBeInTheDocument();
});

test("people can be added, renamed and removed, and their tickets move", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Manage people" }));
  const dialog = within(screen.getByRole("dialog"));

  fireEvent.change(dialog.getByLabelText("New person's name"), { target: { value: "maya gupta" } });
  fireEvent.click(dialog.getByRole("button", { name: "Add" }));
  expect(dialog.getByRole("alert")).toHaveTextContent("already on the board");

  fireEvent.change(dialog.getByLabelText("New person's name"), { target: { value: "Zoe Lin" } });
  fireEvent.click(dialog.getByRole("button", { name: "Add" }));
  fireEvent.change(dialog.getByDisplayValue("Noah Carter"), { target: { value: "Noah C" } });
  fireEvent.click(dialog.getByRole("button", { name: "Remove Aarav Shah" }));
  fireEvent.change(dialog.getByRole("combobox"), {
    target: { value: dialog.getByRole("option", { name: "Zoe Lin" }).value },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Save changes" }));

  fireEvent.click(screen.getByRole("button", { name: "By assignee" }));
  expect(screen.queryByRole("region", { name: "Aarav Shah" })).not.toBeInTheDocument();
  expect(column("Noah C")).toBeInTheDocument();
  expect(within(column("Zoe Lin")).getByText(/Create onboarding checklist/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(within(column("Aarav Shah")).getByText(/Create onboarding checklist/)).toBeInTheDocument();
});

test("insights lead back to the matching tickets", () => {
  window.location.hash = "#insights";
  render(<App />);
  expect(screen.getByRole("heading", { name: "Finished each week" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Fix dashboard totals/ }));
  expect(screen.getByRole("heading", { name: "KB-102" })).toBeInTheDocument();
});

test("switching storage moves the board and leaves no copy behind", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Board menu" }));
  fireEvent.change(screen.getByLabelText("Keep this board"), { target: { value: "session" } });
  expect(localStorage.getItem("kanban:v1")).toBeNull();
  expect(JSON.parse(sessionStorage.getItem("kanban:v1")).tickets).toHaveLength(14);

  fireEvent.change(screen.getByLabelText("Keep this board"), { target: { value: "local" } });
  expect(sessionStorage.getItem("kanban:v1")).toBeNull();
  expect(JSON.parse(localStorage.getItem("kanban:v1")).tickets).toHaveLength(14);
});

test("a person whose id matches a built-in object property keeps their tickets", () => {
  localStorage.setItem(
    "kanban:v1",
    JSON.stringify({
      tickets: [
        {
          id: "KB-1",
          title: "Stay",
          tag: "Ops",
          userId: "constructor",
          status: "Todo",
          priority: 1,
        },
      ],
      users: [
        { id: "constructor", name: "Asha" },
        { id: "u2", name: "Ben" },
      ],
      boardSettings: { groupBy: "user" },
    }),
  );
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Manage people" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove Ben" }));
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(screen.queryByRole("region", { name: "Ben" })).not.toBeInTheDocument();
  expect(within(column("Asha")).getByText("Stay")).toBeInTheDocument();
});
