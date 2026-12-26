import "@openlinkos/livery/base.css";
import { Button } from "@openlinkos/livery";
import { button, partSelector } from "@openlinkos/livery-spec";
import { afterEach, beforeEach, expect, test } from "vitest";
import { render } from "vitest-browser-react";

const sheets: HTMLStyleElement[] = [];
afterEach(() => {
  for (const sheet of sheets.splice(0)) sheet.remove();
});

function addSheet(css: string, where: "append" | "prepend" = "append"): void {
  const sheet = document.createElement("style");
  sheet.textContent = css;
  document.head[where](sheet);
  sheets.push(sheet);
}

async function renderButton(): Promise<CSSStyleDeclaration> {
  await render(<Button intent="primary">Save</Button>);
  const root = document.querySelector(partSelector(button, "root"));
  if (!root) throw new Error("no button");
  return getComputedStyle(root);
}

// The selector of the style is weaker than the base's selector for an intent: the order of the
// layers has to decide, not the weight.
beforeEach(() => {
  addSheet(`@layer livery.style {
    :root { --lv-space-tight: 3px }
    [data-livery="button"] { background: rgb(1 2 3) }
  }`);
});

test("a style wins over the base", async () => {
  const style = await renderButton();
  expect(style.backgroundColor).toBe("rgb(1, 2, 3)");
  expect(style.columnGap).toBe("3px");
  expect(style.display).toBe("inline-flex");
});

test("a brand wins over a style", async () => {
  addSheet("@layer livery.brand { :root { --lv-space-tight: 5px } }");
  expect((await renderButton()).columnGap).toBe("5px");
});

test("a project wins over a brand, wherever its sheet stands", async () => {
  addSheet("@layer livery.brand { :root { --lv-space-tight: 5px } }");
  const order =
    "@layer livery.reset, livery.legacy, livery.own, livery.tokens, livery.components, livery.style, livery.brand, livery.project;";
  addSheet(`${order} @layer livery.project { :root { --lv-space-tight: 7px } }`, "prepend");
  expect((await renderButton()).columnGap).toBe("7px");
});

test("density changes the base's own values", async () => {
  const style = await renderButton();
  expect(style.minHeight).toBe("36px");
  document.documentElement.dataset.density = "compact";
  expect(style.minHeight).toBe("28px");
  delete document.documentElement.dataset.density;
});

test("an element can be denser than the page around it", async () => {
  await render(
    <div data-density="compact">
      <Button>Save</Button>
    </div>,
  );
  const root = document.querySelector(partSelector(button, "root"));
  expect(root && getComputedStyle(root).minHeight).toBe("28px");
});
