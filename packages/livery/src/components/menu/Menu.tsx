"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import {
  type MenuProps,
  menu,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import {
  beside,
  keepInside,
  Trigger,
  useAddress,
  useArrange,
  useControllable,
  useKeyShortcuts,
  useMessages,
} from "../../foundation/index.ts";
import { inGroups } from "../../lists/groups.ts";
import { Hold, useTriggerName } from "../../overlays/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { Shortcut } from "../shortcut/Shortcut.tsx";

type Entry = MenuProps["items"][number];

export function Menu(props: MenuProps) {
  const { trigger, items = [], open, defaultOpen, onOpenChange, ref } = withDefaults(menu, props);
  const message = useMessages(menu);
  const arrange = useArrange(menu);
  const [shown, change] = useControllable(open, defaultOpen, onOpenChange);
  const [noteTrigger, triggerId] = useTriggerName();
  return (
    <BaseMenu.Root open={shown} onOpenChange={(next) => change(next)} modal={false}>
      <BaseMenu.Trigger
        ref={noteTrigger}
        render={(given) => <Trigger {...given}>{trigger}</Trigger>}
      />
      <BaseMenu.Portal>
        <BaseMenu.Positioner {...beside}>
          <BaseMenu.Popup
            {...rootAttributes(menu, {})}
            {...keepInside}
            ref={ref}
            aria-labelledby={triggerId}
          >
            <Hold still={!shown}>
              {arrange("root", {
                groups: inGroups(items, ({ group }) => group).map(({ heading, items }) => (
                  <BaseMenu.Group
                    key={heading ?? `:${items[0]?.id}`}
                    {...partAttributes(menu, "group")}
                  >
                    {arrange("group", {
                      heading: heading && (
                        <BaseMenu.GroupLabel {...partAttributes(menu, "heading")}>
                          {heading}
                        </BaseMenu.GroupLabel>
                      ),
                      items: items.map((entry) => <Item key={entry.id} entry={entry} />),
                    })}
                  </BaseMenu.Group>
                )),
                empty: items.length === 0 && (
                  // A menu without an entry is no menu to assistive technology.
                  <BaseMenu.Item {...partAttributes(menu, "empty")} disabled>
                    {message("nothing")}
                  </BaseMenu.Item>
                ),
              })}
            </Hold>
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

function Item({ entry }: { readonly entry: Entry }) {
  const { label, icon, description, intent = "neutral", toggle, disabled = false } = entry;
  const { shortcut, href, onPress } = entry;
  const arrange = useArrange(menu);
  const address = useAddress(href ?? "", { onPress });
  const id = useId();
  const keys = useKeyShortcuts(shortcut);
  const attributes = {
    ...partAttributes(menu, "entry", { intent, toggle, disabled }),
    // What is typed to find an entry is its label, without what else stands there.
    label,
    "aria-describedby": description ? id : undefined,
    "aria-keyshortcuts": keys,
    children: arrange("entry", {
      check: toggle && (
        <span {...partAttributes(menu, "check")}>{toggle === "on" && <Icon name="check" />}</span>
      ),
      icon: icon && (
        <span {...partAttributes(menu, "icon")}>
          <Icon name={icon} />
        </span>
      ),
      words: (
        <span {...partAttributes(menu, "words")}>
          {arrange("words", {
            label: <span {...partAttributes(menu, "label")}>{label}</span>,
            description: description && (
              // It is read as the description. Without this it would be part of the name as well.
              <span {...partAttributes(menu, "description")} id={id} aria-hidden="true">
                {description}
              </span>
            ),
          })}
        </span>
      ),
      shortcut: shortcut && (
        // It is read as `aria-keyshortcuts`, and not once more as a part of the name.
        <span {...partAttributes(menu, "shortcut")} aria-hidden="true">
          <Shortcut keys={shortcut} />
        </span>
      ),
    }),
  };
  if (toggle) {
    return (
      <BaseMenu.CheckboxItem
        {...attributes}
        disabled={disabled}
        checked={toggle === "on"}
        onCheckedChange={() => onPress?.()}
      />
    );
  }
  if (href !== undefined && !disabled) {
    return <BaseMenu.LinkItem {...attributes} {...address} closeOnClick />;
  }
  return <BaseMenu.Item {...attributes} disabled={disabled} onClick={() => onPress?.()} />;
}
