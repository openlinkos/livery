import "@openlinkos/livery/base.css";
import { Table } from "@openlinkos/livery";
import type { TerminalRecording } from "@openlinkos/livery-spec";
import { Terminal as XTerm } from "@xterm/xterm";
import { StrictMode } from "react";
import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { filmOf } from "../dist/components/terminal/recording.js";
import { usePlayer } from "../dist/components/terminal/use-player.js";

test("the columns of a long table are measured again when a font has arrived", async () => {
  const rows = Array.from({ length: 200 }, (_, index) => ({
    id: String(index),
    name: `machine-${index}`,
  }));
  await render(
    <Table
      label="Machines"
      rows={rows}
      columns={[
        { id: "name", label: "Name", cell: ({ name }) => name },
        { id: "key", label: "Key", cell: ({ id }) => id },
      ]}
    />,
  );
  const width = () =>
    document.querySelector("[data-livery='table.head']")?.getBoundingClientRect().width ?? 0;
  await expect.poll(width).toBeGreaterThan(0);
  const before = width();
  // As if a wider font had come for the names.
  const wider = document.createElement("style");
  wider.textContent = "[data-livery='table.name'] { letter-spacing: 8px }";
  document.head.append(wider);
  document.fonts.dispatchEvent(new Event("loadingdone"));
  await expect.poll(width).toBeGreaterThan(before + 5);
  wider.remove();
});

const start: TerminalRecording = { columns: 40, rows: 5, events: [[0, "start"]] };
const film = filmOf(start);

function Player(props: { terminal: XTerm }) {
  if (!film) throw new Error("a recording as data can always be read");
  usePlayer(props.terminal, film, {
    position: undefined,
    defaultPosition: undefined,
    onPositionChange: undefined,
    idleLimit: undefined,
  });
  return null;
}

test("a recording that starts twice at once is written once", async () => {
  // What is written waits for its turn. A terminal that is emptied out of turn shows it twice.
  const terminal = new XTerm({ allowProposedApi: true });
  terminal.open(document.body.appendChild(document.createElement("div")));
  await render(
    <StrictMode>
      <Player terminal={terminal} />
    </StrictMode>,
  );
  await new Promise<void>((resolve) => terminal.write("", resolve));
  expect(terminal.buffer.active.getLine(0)?.translateToString(true)).toBe("start");
  terminal.dispose();
});
