import type { ReactNode } from "react";
import "./room.css";

/** All the width of the stage, for components that fill what they stand in. */
export const Room = ({ children, tight }: { children: ReactNode; tight?: boolean }) => (
  <div className={tight ? "room tight-room" : "room"}>{children}</div>
);

/** Something to lay out. */
export const Block = ({ children }: { children: ReactNode }) => (
  <div className="block">{children}</div>
);
