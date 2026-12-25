# Kanban Board

A kanban board for small teams that runs entirely in the browser. Plan work, assign it, track due dates and see how the week is going, with no account or server.

**[Open the live demo](https://quicksell-kanban-board-irfan.netlify.app)**

![Board with tickets grouped by status](docs/screenshots/board.png)

## Features

**Board**

- Group tickets by status, assignee or priority
- Drag and drop, with a line showing where the ticket will land
- Sort by manual order, priority, due date or title
- Search, and filter by person, priority, tag or due date
- Set a ticket limit on a column, or collapse it
- Undo for creating, editing, moving and deleting tickets

**Tickets**

- Due dates that show when work is late, due today or due tomorrow
- Checklists, with progress shown on the card
- Notes, tags and an activity history of what changed and when

![Ticket panel with a checklist and activity history](docs/screenshots/ticket.png)

**Insights**

- Tickets finished each week and the typical time to finish
- Open tickets by person, tickets by status, and an overdue list

![Insights page with weekly and per-person charts](docs/screenshots/insights.png)

**People and data**

- Add, rename and remove people. Removing someone hands their tickets to a person you choose.
- Export the board to a JSON file and import it on another computer
- Restore the sample tickets at any time

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `N` | New ticket |
| `/` | Search |
| `Enter` | Open the focused ticket |
| `Shift` + `←` or `→` | Move the focused ticket one column left or right |

## Run it locally

You need [Node.js](https://nodejs.org) and npm. Clone this repository, then run these in its folder:

```bash
npm install
npm start
```

The board opens at http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run build` | Builds the site into `build/` |

## Where your data lives

The board is saved in your browser and never sent anywhere. That also means it is not shared: each browser has its own board. To move one, export it from the menu and import it in the other browser.

The menu also lets you keep the board only until the tab is closed.

## Built with

React 18 and Create React App, with React Testing Library for tests. The styling, icons and charts are plain CSS and SVG, with no UI or chart library.

```
src/
  components/   Board, ticket panel, people, insights
  utils/        Moving, filtering, dates, history, storage
  data/         Sample tickets
```
