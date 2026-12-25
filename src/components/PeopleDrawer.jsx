import React, { useRef, useState } from "react";
import Drawer from "./Drawer";
import { CloseIcon } from "./Icons";
import UserAvatar from "./UserAvatar";
import { createId, pickUserTone } from "../utils/boardHelpers";

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Edits a copy of the team. Nothing changes on the board until it is saved. */
const PeopleDrawer = ({ users, tickets, onClose, onSave }) => {
  // Each person also carries `removed` and `moveTo`, who takes over their tickets.
  const [people, setPeople] = useState(() =>
    users.map((user) => ({ ...user, removed: false, moveTo: "" })),
  );
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const newNameRef = useRef(null);

  const remaining = people.filter((person) => !person.removed);
  const isDirty =
    newName.trim() !== "" ||
    people.length !== users.length ||
    people.some((person, index) => person.removed || person.name !== users[index].name);

  const countTickets = (id) => tickets.filter((ticket) => ticket.userId === id).length;

  // The chosen person may have been removed since, so fall back to the first one left.
  const getMoveTarget = (person) =>
    remaining.some((item) => item.id === person.moveTo) ? person.moveTo : remaining[0].id;

  const updatePerson = (id, changes) => {
    setError("");
    setPeople((prev) =>
      prev.map((person) => (person.id === id ? { ...person, ...changes } : person)),
    );
  };

  const removePerson = (person) => {
    if (users.some((user) => user.id === person.id)) {
      updatePerson(person.id, { removed: true });
    } else {
      setPeople((prev) => prev.filter((item) => item.id !== person.id));
    }
  };

  const createPerson = () => ({
    id: createId("usr"),
    name: newName.trim(),
    tone: pickUserTone(remaining),
    removed: false,
    moveTo: "",
  });

  const addPerson = () => {
    if (!newName.trim()) {
      return;
    }
    if (remaining.some((person) => sameName(person.name, newName))) {
      setError(`${newName.trim()} is already on the board.`);
      return;
    }
    setPeople((prev) => [...prev, createPerson()]);
    setNewName("");
    setError("");
    newNameRef.current.focus();
  };

  const handleSubmit = () => {
    // A name typed but not added yet still counts.
    const team = newName.trim() ? [...remaining, createPerson()] : remaining;

    if (team.some((person) => !person.name.trim())) {
      setError("Every person needs a name.");
      return;
    }
    const repeated = team.find((person, index) =>
      team.some((other, otherIndex) => otherIndex < index && sameName(person.name, other.name)),
    );
    if (repeated) {
      setError(`Two people are called ${repeated.name.trim()}. Give each a different name.`);
      return;
    }

    onSave({
      users: team.map(({ id, name, tone }) => ({ id, name: name.trim(), tone })),
      // A Map, because ids can come from an imported file.
      moves: new Map(
        people
          .filter((person) => person.removed)
          .map((person) => [person.id, getMoveTarget(person)]),
      ),
    });
  };

  return (
    <Drawer
      title="People"
      isDirty={isDirty}
      discardMessage="Discard your changes to people?"
      submitLabel="Save changes"
      initialFocusRef={newNameRef}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <ul className="people-list">
        {people.map((person) => {
          const ticketCount = countTickets(person.id);
          const ticketLabel = `${ticketCount} ${ticketCount === 1 ? "ticket" : "tickets"}`;

          if (person.removed) {
            return (
              <li key={person.id} className="is-removed">
                <span className="people-removed-name">{person.name}</span>
                {ticketCount > 0 ? (
                  <label>
                    Move {ticketLabel} to
                    <select
                      className="select"
                      value={getMoveTarget(person)}
                      onChange={(event) => updatePerson(person.id, { moveTo: event.target.value })}
                    >
                      {remaining.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span className="people-count">No tickets to move</span>
                )}
                <button
                  type="button"
                  className="link-btn"
                  aria-label={`Keep ${person.name}`}
                  onClick={() => updatePerson(person.id, { removed: false })}
                >
                  Keep
                </button>
              </li>
            );
          }

          return (
            <li key={person.id}>
              <UserAvatar user={person} />
              <input
                type="text"
                aria-label="Name"
                value={person.name}
                onChange={(event) => updatePerson(person.id, { name: event.target.value })}
              />
              <span className="people-count">{ticketLabel}</span>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Remove ${person.name}`}
                title={
                  remaining.length === 1 ? "A board needs at least one person" : "Remove from board"
                }
                disabled={remaining.length === 1}
                onClick={() => removePerson(person)}
              >
                <CloseIcon />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="add-row">
        <input
          ref={newNameRef}
          type="text"
          aria-label="New person's name"
          placeholder="Add a person"
          value={newName}
          onChange={(event) => {
            setError("");
            setNewName(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && newName.trim()) {
              event.preventDefault();
              addPerson();
            }
          }}
        />
        <button type="button" className="btn" disabled={!newName.trim()} onClick={addPerson}>
          Add
        </button>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </Drawer>
  );
};

export default PeopleDrawer;
