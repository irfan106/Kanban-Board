import React, { useRef } from "react";
import Dropdown from "./Dropdown";
import { BrandMark, FilterIcon, MoreIcon, PeopleIcon, PlusIcon, SearchIcon } from "./Icons";
import Popover from "./Popover";
import UserAvatar from "./UserAvatar";
import { getPriorityLabel, GROUP_OPTIONS, SORT_OPTIONS } from "../utils/boardHelpers";
import { STORAGE_MODES } from "../utils/boardStorage";
import { isOverdue } from "../utils/dates";

// More people than this go into a menu, so the toolbar stays on one line.
const MAX_AVATARS = 6;

const PRIORITY_FILTERS = [
  { label: "Any priority", value: "" },
  ...[4, 3, 2, 1, 0].map((value) => ({ label: getPriorityLabel(value), value: String(value) })),
];

const DUE_FILTERS = [
  { label: "Any due date", value: "" },
  { label: "Overdue", value: "overdue" },
  { label: "Due in 7 days", value: "week" },
  { label: "No due date", value: "none" },
];

const STORAGE_OPTIONS = [
  { label: "Until I clear it", value: STORAGE_MODES.LOCAL },
  { label: "Until I close this tab", value: STORAGE_MODES.SESSION },
];

const Summary = ({ tickets, onShowOverdue }) => {
  const done = tickets.filter((ticket) => ticket.status === "Done").length;
  const overdue = tickets.filter(isOverdue).length;

  return (
    <p className="summary">
      {done} of {tickets.length} done
      {overdue > 0 && (
        <button type="button" onClick={onShowOverdue}>
          {overdue} overdue
        </button>
      )}
    </p>
  );
};

const BoardHeader = ({
  view,
  tickets,
  users,
  tags,
  groupBy,
  sortBy,
  storageMode,
  filters,
  isFiltered,
  searchRef,
  onFiltersChange,
  onClearFilters,
  onGroupByChange,
  onSortByChange,
  onStorageModeChange,
  onCreate,
  onShowOverdue,
  onManagePeople,
  onExport,
  onImport,
  onReset,
}) => {
  const fileRef = useRef(null);
  const setFilter = (field) => (value) => onFiltersChange({ ...filters, [field]: value });

  const toggleUser = (userId) =>
    setFilter("users")(
      filters.users.includes(userId)
        ? filters.users.filter((id) => id !== userId)
        : [...filters.users, userId],
    );

  const shownUsers = users.length > MAX_AVATARS ? users.slice(0, MAX_AVATARS - 1) : users;
  const moreUsers = users.slice(shownUsers.length);
  const menuFilterCount = [filters.priority, filters.tag, filters.due].filter(Boolean).length;

  // Keep the chosen tag listed even after its last ticket is gone.
  const tagOptions = filters.tag && !tags.includes(filters.tag) ? [...tags, filters.tag] : tags;

  return (
    <header className="board-header">
      <div className="header-row">
        <div className="brand">
          <BrandMark />
          <h1>Kanban Board</h1>
        </div>
        <nav className="views" aria-label="Views">
          <a href="#board" aria-current={view === "board" ? "page" : undefined}>
            Board
          </a>
          <a href="#insights" aria-current={view === "insights" ? "page" : undefined}>
            Insights
          </a>
        </nav>
        <Summary tickets={tickets} onShowOverdue={onShowOverdue} />

        {view === "board" && (
          <label className="search">
            <SearchIcon />
            <input
              ref={searchRef}
              type="search"
              aria-label="Search tickets"
              placeholder="Search tickets"
              value={filters.query}
              onChange={(event) => setFilter("query")(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setFilter("query")("");
                  event.currentTarget.blur();
                }
              }}
            />
            <kbd>/</kbd>
          </label>
        )}

        <div className="header-actions">
          <Popover label="Board menu" icon={<MoreIcon />}>
            {(close) => {
              const run = (action) => () => {
                close();
                action();
              };
              return (
                <>
                  <div className="menu-field">
                    <span>Keep this board</span>
                    <Dropdown
                      label="Keep this board"
                      options={STORAGE_OPTIONS}
                      selectedValue={storageMode}
                      onChange={onStorageModeChange}
                    />
                  </div>
                  <hr />
                  <button type="button" className="menu-item" onClick={run(onManagePeople)}>
                    Manage people
                  </button>
                  <button type="button" className="menu-item" onClick={run(onExport)}>
                    Export board
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    onClick={run(() => fileRef.current.click())}
                  >
                    Import board
                  </button>
                  <button type="button" className="menu-item" onClick={run(onReset)}>
                    Restore sample tickets
                  </button>
                  <hr />
                  <dl className="shortcuts">
                    <dt>New ticket</dt>
                    <dd>
                      <kbd>N</kbd>
                    </dd>
                    <dt>Search</dt>
                    <dd>
                      <kbd>/</kbd>
                    </dd>
                    <dt>Move focused ticket</dt>
                    <dd>
                      <kbd>Shift</kbd> <kbd>←</kbd> <kbd>→</kbd>
                    </dd>
                  </dl>
                </>
              );
            }}
          </Popover>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            aria-label="Board file"
            hidden
            onChange={(event) => {
              const file = event.target.files[0];
              event.target.value = "";
              if (file) {
                onImport(file);
              }
            }}
          />
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            <PlusIcon /> New ticket
          </button>
        </div>
      </div>

      {view === "board" && (
        <div className="header-row header-controls">
          <div className="tabs" role="group" aria-label="Group tickets">
            {GROUP_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={groupBy === option.value}
                onClick={() => onGroupByChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="toolbar">
            {isFiltered && (
              <button type="button" className="link-btn" onClick={onClearFilters}>
                Clear filters
              </button>
            )}
            <div className="people" role="group" aria-label="Filter by assignee">
              {shownUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  aria-pressed={filters.users.includes(user.id)}
                  aria-label={user.name}
                  title={user.name}
                  onClick={() => toggleUser(user.id)}
                >
                  <UserAvatar user={user} />
                </button>
              ))}
              {moreUsers.length > 0 && (
                <Popover
                  label="More people"
                  text={`+${moreUsers.length}`}
                  active={moreUsers.some((user) => filters.users.includes(user.id))}
                >
                  {() =>
                    moreUsers.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        className="menu-item menu-person"
                        aria-pressed={filters.users.includes(user.id)}
                        onClick={() => toggleUser(user.id)}
                      >
                        <UserAvatar user={user} />
                        {user.name}
                      </button>
                    ))
                  }
                </Popover>
              )}
              <button
                type="button"
                className="icon-btn people-manage"
                aria-label="Manage people"
                title="Manage people"
                onClick={onManagePeople}
              >
                <PeopleIcon />
              </button>
            </div>
            <Popover
              label="Filter"
              icon={<FilterIcon />}
              text={menuFilterCount ? `Filter (${menuFilterCount})` : "Filter"}
              active={menuFilterCount > 0}
            >
              {() => (
                <>
                  <div className="menu-field">
                    <span>Priority</span>
                    <Dropdown
                      label="Filter by priority"
                      options={PRIORITY_FILTERS}
                      selectedValue={filters.priority}
                      active={Boolean(filters.priority)}
                      onChange={setFilter("priority")}
                    />
                  </div>
                  <div className="menu-field">
                    <span>Tag</span>
                    <Dropdown
                      label="Filter by tag"
                      options={[
                        { label: "Any tag", value: "" },
                        ...tagOptions.map((tag) => ({ label: tag, value: tag })),
                      ]}
                      selectedValue={filters.tag}
                      active={Boolean(filters.tag)}
                      onChange={setFilter("tag")}
                    />
                  </div>
                  <div className="menu-field">
                    <span>Due date</span>
                    <Dropdown
                      label="Filter by due date"
                      options={DUE_FILTERS}
                      selectedValue={filters.due}
                      active={Boolean(filters.due)}
                      onChange={setFilter("due")}
                    />
                  </div>
                </>
              )}
            </Popover>
            <Dropdown
              label="Sort by"
              options={SORT_OPTIONS}
              selectedValue={sortBy}
              onChange={onSortByChange}
            />
          </div>
        </div>
      )}
    </header>
  );
};

export default BoardHeader;
