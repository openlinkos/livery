import { codeBlock } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { withClipboard } from "../shared/clipboard.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const file = "services:\n  api:\n\n    image: api:2.4\n";
const command = "curl -fsSL https://get.example.com/install.sh | sh\n";
const wide = `token: ${"a".repeat(400)}\n`;

const copyButton = () => {
  const button = getPart(codeBlock, "copy").querySelector("button");
  if (!button) throw new Error("no button that copies");
  return button;
};

export const codeBlockSuite = defineSuite(codeBlock, {
  base: { code: file },
  reach: { overflowing: { props: { code: wide } } },
  checks: {
    semantics: {
      requires: "is a figure named by its title, or by what it is, with a button that says Copy",
      async run(target) {
        const { update } = await mount(target, "CodeBlock", { code: file, title: "compose.yml" });
        expect(getPart(codeBlock, "root")).toHaveRole("figure");
        expect(getPart(codeBlock, "root")).toHaveAccessibleName("compose.yml");
        expect(copyButton()).toHaveAccessibleName("Copy");
        await update({ code: command, kind: "command" });
        expect(getPart(codeBlock, "root"), "without a title").toHaveAccessibleName("Command");
      },
    },
    copying: {
      requires: "copies a file as it is and a command without its last line break",
      async run(target) {
        await withClipboard(async (written) => {
          const { update } = await mount(target, "CodeBlock", { code: file });
          await userEvent.click(copyButton());
          await update({ code: command, kind: "command" });
          await userEvent.click(copyButton());
          await poll(() => written, { message: "what it copies" }).toEqual([file, command.trim()]);
        });
      },
    },
    selecting: {
      requires: "leaves numbers and the sign of the shell out of a selection",
      async run(target) {
        const { update } = await mount(target, "CodeBlock", { code: file });
        const select = () => {
          getSelection()?.selectAllChildren(getPart(codeBlock, "scroll"));
          return getSelection()?.toString().trim();
        };
        expect(select(), "a file").toBe(file.trim());
        await update({ code: command, kind: "command" });
        expect(select(), "a command").toBe(command.trim());
      },
    },
    numbers: {
      requires: "numbers the lines of a file, empty ones too, and those of a command not",
      async run(target) {
        const { update } = await mount(target, "CodeBlock", { code: file });
        const lines = findParts(codeBlock, "line");
        expect(lines, "lines").toHaveLength(4);
        for (const line of lines) {
          expect(getComputedStyle(line, "::before").content, "a number").toContain("counter");
          expect(line.getBoundingClientRect().height, "the height of a line").toBeGreaterThan(10);
        }
        await update({ code: command, kind: "command" });
        expect(findParts(codeBlock, "line"), "lines of a command").toHaveLength(0);
      },
    },
    "long lines": {
      requires: "scrolls a file within the block, with the keyboard too, and wraps a command",
      async run(target) {
        const { update } = await mount(target, "CodeBlock", { code: file, title: "short.yml" });
        const box = getPart(codeBlock, "scroll");
        expect(box.tabIndex, "a stop where nothing scrolls").toBe(-1);
        await update({ code: wide, title: "wide.yml" });
        await poll(() => box.tabIndex, { message: "a stop where it scrolls" }).toBe(0);
        expect(box).toHaveAccessibleName("wide.yml");
        await userEvent.tab();
        await userEvent.tab();
        expect(document.activeElement, "the focus").toBe(box);
        expect(getComputedStyle(box).outlineStyle, "it shows the focus").toBe("solid");
        await userEvent.keyboard("{ArrowRight}");
        await poll(() => box.scrollLeft, { message: "after ArrowRight" }).toBeGreaterThan(0);
        await update({ code: wide, kind: "command" });
        await poll(() => box.scrollWidth - box.clientWidth, { message: "a command" }).toBe(0);
      },
    },
  },
});
