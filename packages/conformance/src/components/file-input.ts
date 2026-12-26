import { fileInput, progress } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { controlChecks, fieldStates, sentBy } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { label: "Files" };
const file = (name: string, type: string, size = 5) =>
  new File(["x".repeat(size)], name, { type, lastModified: 0 });
const notes = file("notes.txt", "text/plain");
const logo = file("logo.png", "image/png", 2000);
const movie = file("a-very-long-name-of-a-movie-that-somebody-recorded.mp4", "video/mp4", 90_000);

const control = () => getPart(fileInput, "control") as HTMLInputElement;
const names = () => findParts(fileInput, "name").map(({ textContent }) => textContent);
const refused = () => findParts(fileInput, "refused")[0]?.textContent ?? "";
const removeButtons = () =>
  findParts(fileInput, "file").map((entry) => entry.querySelector<HTMLButtonElement>("button"));

/** What the browser does when files are dragged from another window. */
function drag(type: "dragenter" | "dragover" | "dragleave" | "drop", ...files: File[]): void {
  const dataTransfer = new DataTransfer();
  for (const one of files) dataTransfer.items.add(one);
  const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer });
  getPart(fileInput, "zone").dispatchEvent(event);
}
const drop = (...files: File[]) => {
  drag("dragenter", ...files);
  drag("dragover", ...files);
  drag("drop", ...files);
};

const filled = { props: { defaultValue: [notes, movie], multiple: true } };

export const fileInputSuite = defineSuite(fileInput, {
  base,
  reach: {
    ...fieldStates,
    refused: {
      props: { accept: ["image/*"] },
      act: async () => {
        drop(notes);
        await poll(refused).not.toBe("");
      },
    },
    files: filled,
    name: filled,
    size: filled,
    progress: { props: { ...filled.props, progress: new Map([[movie, 0.4]]) } },
    error: { props: { ...filled.props, errors: new Map([[notes, "The file is damaged."]]) } },
    dropping: {
      act: async () => {
        drag("dragenter", notes);
        await poll(() => getPart(fileInput, "zone").dataset).toHaveProperty("dropping");
      },
    },
  },
  checks: {
    label: controlChecks(fileInput, { base, filled: {}, sends: [], named: control }).label,
    choosing: {
      requires: "is a control for files that Tab reaches, and lists what is chosen with its size",
      async run(target) {
        const given = recorder<readonly File[]>();
        await mount(target, "FileInput", { ...base, onValueChange: given.call });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(control());
        expect(control().type).toBe("file");
        await userEvent.upload(control(), logo);
        await poll(names).toEqual(["logo.png"]);
        expect(given.values.map((files) => files.map(({ name }) => name))).toEqual([["logo.png"]]);
        expect(getPart(fileInput, "size").textContent).toMatch(/2\s*kB/i);
      },
    },
    dropping: {
      requires: "takes files that are dropped, and shows that it will while they are held over it",
      async run(target) {
        await mount(target, "FileInput", { ...base, multiple: true });
        drag("dragenter", notes);
        await poll(() => getPart(fileInput, "zone").dataset).toHaveProperty("dropping");
        drag("dragleave", notes);
        await poll(() => getPart(fileInput, "zone").dataset).not.toHaveProperty("dropping");
        drop(notes, logo);
        await poll(names).toEqual(["notes.txt", "logo.png"]);
      },
    },
    several: {
      requires: "adds files with `multiple`, each once, and replaces the file without it",
      async run(target) {
        await mount(target, "FileInput", { ...base, multiple: true, defaultValue: [notes] });
        drop(logo);
        await poll(names, { message: "added" }).toEqual(["notes.txt", "logo.png"]);
        drop(file("notes.txt", "text/plain"), movie);
        await poll(names).toEqual(["notes.txt", "logo.png", movie.name]);
        await mount(target, "FileInput", { ...base, defaultValue: [notes] });
        drop(logo);
        await poll(names, { message: "replaced" }).toEqual(["logo.png"]);
        drop(notes, movie);
        await poll(refused, { message: "two files where one fits" }).not.toBe("");
        expect(names()).toEqual(["logo.png"]);
      },
    },
    refusing: {
      requires: "refuses files of another kind and files that are too large, and says so by name",
      async run(target) {
        const given = recorder<readonly File[]>();
        await mount(target, "FileInput", {
          ...base,
          multiple: true,
          accept: [".TXT", "image/*"],
          maxSize: 3000,
          onValueChange: given.call,
        });
        const live = document.querySelector('[role="status"]');
        drop(notes, logo, movie);
        await poll(names).toEqual(["notes.txt", "logo.png"]);
        expect(refused(), "after a movie").toContain(movie.name);
        expect(live?.textContent, "what is read out").toContain(movie.name);
        const poster = file("poster.png", "image/png", 4000);
        drop(poster);
        await poll(refused, { message: "after a large file" }).toContain("poster.png");
        expect(refused(), "how large a file can be").toMatch(/3\s*kB/i);
        expect(given.count, "times that files were given").toBe(1);
        drop(file("small.png", "image/png"));
        await poll(refused, { message: "after one that fits" }).toBe("");
      },
    },
    removing: {
      requires: "removes a file with a button that says which, and keeps the focus nearby",
      async run(target) {
        const given = recorder<readonly File[]>();
        await mount(target, "FileInput", {
          ...base,
          multiple: true,
          defaultValue: [notes, logo],
          onValueChange: given.call,
        });
        const [first] = removeButtons();
        if (!first) throw new Error("there is no button to remove a file");
        expect(first).toHaveAccessibleName(expect.stringContaining("notes.txt"));
        first.focus();
        await userEvent.keyboard("{Enter}");
        await settled();
        expect(names(), "after removing one").toEqual(["logo.png"]);
        expect(given.values.at(-1)).toEqual([logo]);
        expect(document.activeElement, "focus after removing one").toBe(removeButtons()[0]);
        await userEvent.keyboard("{Enter}");
        await settled();
        expect(findParts(fileInput, "files")).toHaveLength(0);
        expect(document.activeElement, "focus after removing the last").toBe(control());
      },
    },
    controlled: {
      requires: "shows the files the project gives, whatever is dropped",
      async run(target) {
        const given = recorder<readonly File[]>();
        const props = { ...base, multiple: true, value: [notes], onValueChange: given.call };
        const { update } = await mount(target, "FileInput", props);
        drop(logo);
        await poll(() => given.values).toEqual([[notes, logo]]);
        expect(names(), "after dropping").toEqual(["notes.txt"]);
        await update({ ...props, value: [] });
        expect(names(), "after it was emptied").toEqual([]);
      },
    },
    form: {
      requires: "is sent with a form under its name, with every file, and without those refused",
      async run(target) {
        const send = async (disabled: boolean) => {
          const props = {
            ...base,
            name: "sent",
            multiple: true,
            accept: [".txt", ".png"],
            defaultValue: [notes],
            disabled,
          };
          const entries = await sentBy(target, "FileInput", props, async () => {
            if (disabled) return;
            drop(logo, movie);
            await poll(names).toHaveLength(2);
          });
          return entries.map(([key, value]) => [key, (value as File).name]);
        };
        expect(await send(false)).toEqual([
          ["sent", "notes.txt"],
          ["sent", "logo.png"],
        ]);
        expect(await send(true), "when disabled").toEqual([]);
      },
    },
    condition: {
      requires: "says how far each file is, and what is wrong with it",
      async run(target) {
        await mount(target, "FileInput", {
          ...base,
          multiple: true,
          value: [notes, movie],
          progress: new Map([[movie, 0.4]]),
          errors: new Map([[notes, "The file is damaged."]]),
        });
        const bars = findParts(progress, "root");
        expect(bars, "files that say how far they are").toHaveLength(1);
        const bar = bars[0]?.querySelector('[role="progressbar"]') ?? bars[0];
        expect(bar).toHaveRole("progressbar");
        expect(bar).toHaveAccessibleName(expect.stringContaining(movie.name));
        expect(bar?.getAttribute("aria-valuetext"), "what it says").toContain("40");
        const [entry] = findParts(fileInput, "file");
        expect(entry?.textContent).toContain("The file is damaged.");
      },
    },
    unavailable: {
      requires: "cannot be focused and takes nothing when it is disabled",
      async run(target) {
        const props = { ...base, multiple: true, defaultValue: [notes], disabled: true };
        await mount(target, "FileInput", props);
        expect(control()).toBeDisabled();
        expect(removeButtons()[0], "the button that removes").toBeDisabled();
        drop(logo);
        await settled();
        expect(names(), "after dropping").toEqual(["notes.txt"]);
      },
    },
  },
});
