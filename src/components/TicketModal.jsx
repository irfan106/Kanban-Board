import React, { useEffect, useMemo, useState } from "react";
import { PRIORITY_ORDER, STATUS_ORDER } from "../utils/boardHelpers";

const DEFAULT_VALUES = {
  title: "",
  tag: "",
  userId: "",
  status: "Todo",
  priority: 2,
};

const TicketModal = ({ users, initialValues, mode, onClose, onSubmit }) => {
  const [form, setForm] = useState(DEFAULT_VALUES);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const nextValues = {
      ...DEFAULT_VALUES,
      ...initialValues,
    };
    setForm(nextValues);
    setErrors({});
  }, [initialValues]);

  const userOptions = useMemo(() => users.map((user) => ({ value: user.id, label: user.name })), [users]);

  const validate = () => {
    const nextErrors = {};
    const title = form.title.trim();

    if (!title) {
      nextErrors.title = "Title is required.";
    }

    if (!userOptions.some((option) => option.value === form.userId)) {
      nextErrors.userId = "Please select a valid user.";
    }

    if (!STATUS_ORDER.includes(form.status)) {
      nextErrors.status = "Please select a valid status.";
    }

    if (!PRIORITY_ORDER.includes(Number(form.priority))) {
      nextErrors.priority = "Please select a valid priority.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) {
      return;
    }

    onSubmit({
      ...form,
      title: form.title.trim(),
      tag: form.tag.trim() || "General",
      priority: Number(form.priority),
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="ticket-modal" onClick={(event) => event.stopPropagation()}>
        <div className="ticket-modal-header">
          <h3>{mode === "edit" ? "Edit Ticket" : "Create Ticket"}</h3>
        </div>
        <form onSubmit={handleSubmit} className="ticket-form">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            type="text"
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            placeholder="Describe the task"
          />
          {errors.title && <p className="field-error">{errors.title}</p>}

          <label htmlFor="tag">Tag</label>
          <input
            id="tag"
            type="text"
            value={form.tag}
            onChange={(event) => setForm((prev) => ({ ...prev, tag: event.target.value }))}
            placeholder="Feature, Bug, Ops..."
          />

          <label htmlFor="assignee">Assignee</label>
          <select
            id="assignee"
            value={form.userId}
            onChange={(event) => setForm((prev) => ({ ...prev, userId: event.target.value }))}
          >
            <option value="">Select user</option>
            {userOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.userId && <p className="field-error">{errors.userId}</p>}

          <label htmlFor="status">Status</label>
          <select
            id="status"
            value={form.status}
            onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
          >
            {STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {errors.status && <p className="field-error">{errors.status}</p>}

          <label htmlFor="priority">Priority</label>
          <select
            id="priority"
            value={form.priority}
            onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value }))}
          >
            <option value={4}>Urgent</option>
            <option value={3}>High</option>
            <option value={2}>Medium</option>
            <option value={1}>Low</option>
            <option value={0}>No priority</option>
          </select>
          {errors.priority && <p className="field-error">{errors.priority}</p>}

          <div className="ticket-form-actions">
            <button type="button" className="ghost-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="solid-btn">
              {mode === "edit" ? "Save Changes" : "Create Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TicketModal;
