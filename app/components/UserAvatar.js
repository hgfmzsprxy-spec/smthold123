"use client";

import { useState } from "react";

/** The Discord picture, or the first letters of the name when there is none or it does not load. */
export default function UserAvatar({ profile, className }) {
  const [isBroken, setIsBroken] = useState(false);
  if (profile.avatar && !isBroken) {
    return <img className={className} src={profile.avatar} alt="" onError={() => setIsBroken(true)} />;
  }

  const words = profile.name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const initials = words.slice(0, 2).map((word) => word[0]).join("");
  return (
    <span className={className} aria-hidden="true">
      {initials.toUpperCase()}
    </span>
  );
}
