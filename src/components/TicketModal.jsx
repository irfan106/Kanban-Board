import React, { useRef, useState } from "react";
import Activity from "./Activity";
import Checklist from "./Checklist";
import Drawer from "./Drawer";
import { createId, getPriorityLabel, STATUS_ORDER } from "../utils/boardHelpers";

const PRIORITY_CHOICES = [4, 3, 2, 1, 0];

const TicketModal = ({
  ticketId,
  users,
  tags,
  initialValues,
  history,
  onClose,
  onSubmit,
  onDelete,
}) => {
  const [form, setForm] = useState(initialValues);
  const [newStep, setNewStep] = useState("");
  const [titleError, setTitleError] = useState("");
  const titleRef = useRef(null);
  const isEdit = Boolean(ticketId);
  const isDirty =
    newStep.trim() !== "" ||
    Object.keys(initialValues).some((key) => form[key] !== initialValues[key]);

  const setField = (field) => (event) => {
    const { value } = event.target;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const setSteps = (checklist) => setForm((prev) => ({ ...prev, checklist }));

  // A step typed but not added yet still counts when the ticket is saved.
  const getStepsWithDraft = () =>
    newStep.trim()
      ? [...form.checklist, { id: createId("step"), text: newStep.trim(), done: false }]
      : form.checklist;

  const addStep = () => {
    setSteps(getStepsWithDraft());
    setNewStep("");
  };

  const handleSubmit = () => {
    const title = form.title.trim();
    if (!title) {
      setTitleError("Give the ticket a title.");
      titleRef.current.focus();
      return;
    }

    onSubmit({
      ...form,
      title,
      tag: form.tag.trim() || "General",
      description: form.description.trim(),
      priority: Number(form.priority),
      checklist: getStepsWithDraft()
        .map((step) => ({ ...step, text: step.text.trim() }))
        .filter((step) => step.text),
    });
  };

  return (
    <Drawer
      title={isEdit ? ticketId : "New ticket"}
      isDirty={isDirty}
      discardMessage="Discard your changes to this ticket?"
      submitLabel={isEdit ? "Save changes" : "Create ticket"}
      extraAction={
        isEdit && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            Delete
          </button>
        )
      }
      initialFocusRef={titleRef}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="field">
        <label htmlFor="title">Title</label>
        <textarea
          id="title"
          ref={titleRef}
          className="title-input"
          rows={2}
          value={form.title}
          placeholder="What needs doing?"
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? "title-error" : undefined}
          onChange={(event) => {
            setTitleError("");
            setField("title")(event);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }}
        />
        {titleError && (
          <p className="field-error" id="title-error">
            {titleError}
          </p>
        )}
      </div>

      <div className="field-grid">
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" value={form.status} onChange={setField("status")}>
            {STATUS_ORDER.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="priority">Priority</label>
          <select id="priority" value={form.priority} onChange={setField("priority")}>
            {PRIORITY_CHOICES.map((priority) => (
              <option key={priority} value={priority}>
                {getPriorityLabel(priority)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="assignee">Assignee</label>
          <select id="assignee" value={form.userId} onChange={setField("userId")}>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="dueDate">Due date</label>
          <input id="dueDate" type="date" value={form.dueDate} onChange={setField("dueDate")} />
        </div>

        <div className="field">
          <label htmlFor="tag">Tag</label>
          <input
            id="tag"
            type="text"
            list="known-tags"
            value={form.tag}
            placeholder="General"
            onChange={setField("tag")}
          />
          <datalist id="known-tags">
            {tags.map((tag) => (
              <option key={tag} value={tag} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">Notes</label>
        <textarea
          id="description"
          rows={5}
          value={form.description}
          placeholder="Context, links, what done looks like"
          onChange={setField("description")}
        />
      </div>

      <Checklist
        steps={form.checklist}
        draft={newStep}
        onChange={setSteps}
        onDraftChange={setNewStep}
        onAdd={addStep}
      />

      {isEdit && <Activity history={history} />}
    </Drawer>
  );
};

export default TicketModal;
