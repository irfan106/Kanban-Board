import React, { useState } from "react";
import { describeEntry } from "../utils/history";

const SHORT_LENGTH = 5;

const formatTime = (at) =>
  new Date(at).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const Activity = ({ history }) => {
  const [showAll, setShowAll] = useState(false);
  const newestFirst = history.slice().reverse();
  const shown = showAll ? newestFirst : newestFirst.slice(0, SHORT_LENGTH);

  return (
    <section className="activity" aria-labelledby="activity-heading">
      <h3 id="activity-heading">Activity</h3>
      {history.length === 0 && <p>Changes from now on are listed here.</p>}
      <ol>
        {shown.map((entry, index) => (
          <li key={newestFirst.length - index}>
            <span>{describeEntry(entry)}</span>
            <time dateTime={entry.at}>{formatTime(entry.at)}</time>
          </li>
        ))}
      </ol>
      {!showAll && history.length > SHORT_LENGTH && (
        <button type="button" className="link-btn" onClick={() => setShowAll(true)}>
          Show all {history.length}
        </button>
      )}
    </section>
  );
};

export default Activity;
