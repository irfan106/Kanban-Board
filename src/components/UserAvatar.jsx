import React from "react";

const getInitials = (name) => {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (words[0][0] + last).toUpperCase();
};

const UserAvatar = ({ user }) => (
  <span className="avatar" data-tone={user.tone} title={user.name} aria-hidden="true">
    {getInitials(user.name)}
  </span>
);

export default UserAvatar;
