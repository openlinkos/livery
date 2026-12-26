import "@openlinkos/livery/base.css";
import {
  Button,
  Dialog,
  IconButton,
  LiveryProvider,
  Menu,
  Pagination,
  Table,
} from "@openlinkos/livery";
import { type ReactNode, StrictMode, useState } from "react";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

const show = (children: ReactNode) =>
  render(
    <StrictMode>
      <LiveryProvider>
        <main>{children}</main>
      </LiveryProvider>
    </StrictMode>,
  );
const button = (name: string) => {
  const all = [...document.querySelectorAll<HTMLElement>("button")];
  const found = all.find((one) => (one.ariaLabel ?? one.textContent) === name);
  if (!found) throw new Error(`no button “${name}”`);
  return found;
};
const place = () => document.activeElement?.id || document.activeElement?.tagName;
const frames = async () => {
  for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
};

function Notes({ asks = false }: { asks?: boolean }) {
  const [notes, setNotes] = useState(["one", "two", "three"]);
  const remove = (...names: string[]) =>
    setNotes((all) => all.filter((note) => !names.includes(note)));
  return (
    <>
      <ul id="list">
        {notes.map((note) => (
          <li key={note} id={note}>
            {asks ? (
              <Menu
                trigger={<IconButton icon="more" label={`More ${note}`} />}
                items={[{ id: "delete", label: "Delete", onPress: () => remove(note) }]}
              />
            ) : (
              <Button onPress={() => remove(note)}>{`Delete ${note}`}</Button>
            )}
          </li>
        ))}
      </ul>
      <Button onPress={() => remove("one", "two")}>Delete two</Button>
      <Button onPress={() => remove("one", "two", "three")}>Delete all</Button>
    </>
  );
}

function Pages() {
  const [current, setCurrent] = useState(1);
  return (
    <Pagination
      label="Machines"
      page={current}
      count={20}
      pageSize={10}
      onPageChange={setCurrent}
    />
  );
}

function Both() {
  const [open, setOpen] = useState(false);
  const [there, setThere] = useState(true);
  return (
    <>
      {there && (
        <p id="first">
          <Button onPress={() => setOpen(true)}>Open</Button>
        </p>
      )}
      <p id="second">What follows</p>
      <Dialog
        title="Notes"
        open={open}
        onOpenChange={setOpen}
        actions={
          <Button
            onPress={() => {
              setThere(false);
              setOpen(false);
            }}
          >
            Done
          </Button>
        }
      >
        <Notes />
      </Dialog>
    </>
  );
}

test("what takes the place of an entry gets the focus, then what stands before it, then the list", async () => {
  await show(<Notes />);
  button("Delete two").focus();
  button("Delete two").blur();
  for (const [name, wanted] of [
    ["Delete one", "two"],
    ["Delete three", "two"],
    ["Delete two", "list"],
  ] as const) {
    button(name).focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(place, { message: `after ${name}` }).toBe(wanted);
  }
});

test("a menu that goes with its entry gives the focus to the next one", async () => {
  await show(<Notes asks />);
  button("More two").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector("[role=menuitem]")).toBeTruthy();
  await frames();
  await userEvent.keyboard("{Enter}");
  await expect.poll(place).toBe("three");
});

test("a button that is switched off by its own press leaves the focus beside it", async () => {
  await show(<Pages />);
  const next = [...document.querySelectorAll<HTMLElement>("nav button")].at(-1);
  next?.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => next?.matches(":disabled, [aria-disabled=true]")).toBe(true);
  await frames();
  expect(document.querySelector("nav")?.contains(document.activeElement), String(place())).toBe(
    true,
  );
});

test("whoever has pressed beside everything is not called back", async () => {
  const { rerender } = await show(
    <p id="with">
      <Button>Gone soon</Button>
    </p>,
  );
  button("Gone soon").focus();
  button("Gone soon").blur();
  await frames();
  const without = (
    <StrictMode>
      <LiveryProvider>
        <main>
          <p id="with">Nothing</p>
        </main>
      </LiveryProvider>
    </StrictMode>
  );
  await rerender(without);
  await frames();
  expect(document.activeElement).toBe(document.body);
});

test("a dialog keeps the focus when an entry in it goes, and the page gets it after that", async () => {
  await show(<Both />);
  button("Open").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector("[role=dialog]")).toBeTruthy();
  await frames();
  button("Delete one").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(place, { message: "in the dialog" }).toBe("two");
  button("Done").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(place, { message: "on the page" }).toBe("second");
});

test("a table under a row of another one has keys of its own, and is one stop of what is open", async () => {
  const machines = ["web-1", "web-2"].map((name) => ({ id: name, name }));
  const groups = ["Shop", "Depot"].map((name) => ({ id: name, name }));
  const columns = [
    { id: "name", label: "Name", cell: ({ name }: { name: string }) => name },
    { id: "size", label: "Letters", cell: ({ name }: { name: string }) => name.length },
  ];
  await show(
    <>
      <Table
        label="Groups"
        rows={groups}
        columns={columns}
        defaultOpenRows={["Shop"]}
        rowDetail={({ name }) => (
          <>
            <Table label={`Machines of ${name}`} rows={machines} columns={columns} selectable />
            <Button>Add a machine</Button>
          </>
        )}
      />
      <Button>After</Button>
    </>,
  );
  const [outer, inner] = document.querySelectorAll("table");
  const at = () => {
    const { activeElement: element } = document;
    const table = element?.closest("table");
    const words = element?.matches("[data-livery='table.content']")
      ? "what is open"
      : element?.matches("[role=checkbox]")
        ? "box"
        : element?.textContent;
    return table === inner ? `inner ${words}` : table === outer ? `outer ${words}` : words;
  };
  const steps = [
    ["{Tab}", "outer Name"],
    ["{ArrowDown}", "outer Shop"],
    ["{Tab}", "inner box"],
    ["{ArrowDown}{ArrowRight}", "inner web-1"],
    [" ", "inner web-1"],
    ["{ArrowDown}", "inner web-2"],
    ["{Tab}", "outer Add a machine"],
    ["{Shift>}{Tab}{/Shift}", "inner web-2"],
    ["{Escape}", "outer what is open"],
    ["{ArrowDown}", "outer Depot"],
    ["{ArrowUp}", "outer what is open"],
    ["{Tab}{Tab}", "outer Add a machine"],
    ["{Tab}", "After"],
  ] as const;
  for (const [index, [key, place]] of steps.entries()) {
    await userEvent.keyboard(key);
    await frames();
    expect(at(), `step ${index + 1}, ${key}`).toBe(place);
  }
  expect(
    inner?.querySelectorAll("tbody [role=checkbox][aria-checked=true]"),
    "rows chosen in there",
  ).toHaveLength(1);
});
