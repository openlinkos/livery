import "@openlinkos/livery/base.css";
import { Popover } from "@base-ui/react/popover";
import { Button, IconButton, LiveryProvider } from "@openlinkos/livery";
import { createRef, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Trigger } from "../dist/foundation/index.js";

/** How a component that opens something takes its button. */
function Opens({ trigger }: { readonly trigger: ReactNode }) {
  return (
    <LiveryProvider>
      <Popover.Root>
        <Popover.Trigger render={(props) => <Trigger {...props}>{trigger}</Trigger>} />
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup>Opened</Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </LiveryProvider>
  );
}

test("a button opens what it is the trigger of, and still does its own work", async () => {
  const onPress = vi.fn();
  const ref = createRef<HTMLElement>();
  await render(
    <Opens
      trigger={
        <Button ref={ref} onPress={onPress}>
          Filter
        </Button>
      }
    />,
  );
  const button = page.getByRole("button", { name: "Filter" });
  expect(ref.current).toBe(button.element());
  await expect.element(button).toHaveAttribute("aria-expanded", "false");
  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Opened")).toBeVisible();
  await expect.element(button).toHaveAttribute("aria-expanded", "true");
  expect(onPress).toHaveBeenCalledOnce();
});

test("an icon button has its own tip and can open something as well", async () => {
  await render(<Opens trigger={<IconButton icon="filter" label="Filter" />} />);
  const button = page.getByRole("button", { name: "Filter" });
  await userEvent.tab();
  await expect.poll(() => document.querySelector('[data-livery="tooltip"]')).not.toBeNull();
  await button.click();
  await expect.element(page.getByText("Opened")).toBeVisible();
});

test("a busy button opens nothing", async () => {
  await render(<Opens trigger={<Button busy>Filter</Button>} />);
  await userEvent.click(page.getByRole("button"), { force: true });
  await expect.element(page.getByText("Opened")).not.toBeInTheDocument();
});
