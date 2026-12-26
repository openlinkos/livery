import { IconButton } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Toggle() {
  const [following, setFollowing] = useState(true);
  return (
    <IconButton
      icon="down"
      label="Follow the end of the log"
      toggle={following ? "on" : "off"}
      onPress={() => setFollowing(!following)}
    />
  );
}

export const examples: readonly Example[] = [
  {
    title: "Quiet, as in a toolbar or a row",
    Show: () => (
      <>
        <IconButton icon="edit" label="Edit api-gateway" />
        <IconButton icon="refresh" label="Restart api-gateway" busy />
        <IconButton icon="download" label="Download the log" disabled />
        <IconButton icon="delete" label="Delete api-gateway" intent="danger" />
        <IconButton icon="add" label="Add a machine" intent="primary" />
      </>
    ),
  },
  {
    title: "Normal, standing alone",
    Show: () => (
      <>
        <IconButton icon="more" label="More actions" emphasis="normal" />
        <IconButton icon="add" label="Add a machine" emphasis="normal" intent="primary" />
        <IconButton icon="stop" label="Stop api-gateway" emphasis="normal" intent="danger" />
      </>
    ),
  },
  { title: "Turned on and off", Show: Toggle },
  {
    title: "With how many wait behind it",
    Show: () => (
      <>
        <IconButton icon="notification" label="Notifications" count={3} />
        <IconButton icon="notification" label="Notifications" count={1284} />
        <IconButton icon="filter" label="Filters" count={2} emphasis="normal" />
        <IconButton icon="notification" label="Notifications" count={0} />
      </>
    ),
  },
];
