import { Select } from "@base-ui/react/select";
import { type FilterBarProps, filterBar, partAttributes } from "@openlinkos/livery-spec/runtime";
import { type ReactNode, useId, useState } from "react";
import {
  Apart,
  beside,
  keepInside,
  Rolling,
  Trigger,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { Icon } from "../icon/Icon.tsx";

type FilterItem = NonNullable<FilterBarProps["items"]>[number];

/** With more options than this, one of them is found faster by typing. */
const fewOptions = 7;

interface FilterProps {
  readonly filter: FilterItem;
  readonly chosen: readonly string[];
  readonly onChosenChange: (chosen: readonly string[]) => void;
}

/** The field that Select keeps for a form around it. A filter is not sent with a form. */
const keepOutOfForms = (input: HTMLInputElement | null) => {
  if (input) input.disabled = true;
};

/**
 * One filter with its list. Neither `Select` nor `Combobox`: the name of a filter stays in its
 * button, several options can be picked in the room of one, and each says how many things it leaves.
 */
export function Filter({ filter, chosen, onChosenChange }: FilterProps) {
  const { label, options, single = false } = filter;
  const { locale } = useLivery();
  const [open, setOpen] = useState(false);
  const name = useId();
  const known = options.filter(({ id }) => chosen.includes(id));
  const number = (value: number) => new Intl.NumberFormat(locale).format(value);

  const trigger = (
    <span {...partAttributes(filterBar, "filter", { open })}>
      <Select.Trigger
        render={(props) => (
          <Trigger {...props} aria-labelledby={name}>
            <Button>
              <span {...partAttributes(filterBar, "content")}>
                <span id={name}>{label}</span>
                {known.length > 0 && (
                  <span {...partAttributes(filterBar, "value")}>
                    {known.length === 1 ? known[0]?.label : number(known.length)}
                  </span>
                )}
                <span {...partAttributes(filterBar, "mark")}>
                  <Icon name="chevron-down" />
                </span>
              </span>
            </Button>
          </Trigger>
        )}
      />
    </span>
  );

  const list = options.map((option) => (
    <Select.Item
      key={option.id}
      {...partAttributes(filterBar, "option", {
        selected: chosen.includes(option.id),
        disabled: option.disabled ?? false,
      })}
      value={option.id}
      label={option.label}
      disabled={option.disabled ?? false}
    >
      <Check chosen={chosen.includes(option.id)} />
      <Select.ItemText>{option.label}</Select.ItemText>
      {option.count !== undefined && (
        <span {...partAttributes(filterBar, "amount")}>
          <Rolling value={option.count} text={number(option.count)} />
        </span>
      )}
    </Select.Item>
  ));

  const popup = <Options filter={filter} list={list} chosen={chosen} />;
  const root = single ? (
    <Select.Root
      inputRef={keepOutOfForms}
      modal={false}
      open={open}
      onOpenChange={setOpen}
      value={chosen[0] ?? null}
      onValueChange={(id: string | null) => onChosenChange(id === null ? [] : [id])}
    >
      {trigger}
      {popup}
    </Select.Root>
  ) : (
    <Select.Root
      inputRef={keepOutOfForms}
      modal={false}
      open={open}
      onOpenChange={setOpen}
      multiple
      value={[...chosen]}
      onValueChange={(ids: string[]) => onChosenChange(ids)}
    >
      {trigger}
      {popup}
    </Select.Root>
  );
  if (options.length <= fewOptions) return root;
  return (
    <Select.FilterProvider autoHighlight locale={locale}>
      {root}
    </Select.FilterProvider>
  );
}

interface OptionsProps {
  readonly filter: FilterItem;
  readonly list: ReactNode;
  readonly chosen: readonly string[];
}

function Options({ filter: { label, options, single }, list, chosen }: OptionsProps) {
  const message = useMessages(filterBar);
  const [text, setText] = useState("");
  const findable = options.length > fewOptions;
  return (
    <Select.Portal>
      <Select.Positioner {...beside} alignItemWithTrigger={false}>
        <Apart>
          <Select.Popup {...partAttributes(filterBar, "popup")} {...keepInside}>
            {findable && (
              <Select.Input
                {...partAttributes(filterBar, "find")}
                aria-label={message("find", { filter: label })}
                placeholder={message("find", { filter: label })}
                onChange={({ target }) => setText(target.value.trim())}
              />
            )}
            {findable && (
              <Select.Empty>
                <div {...partAttributes(filterBar, "empty")}>{message("noMatch", { text })}</div>
              </Select.Empty>
            )}
            <Select.List aria-label={label}>
              {single && (
                <Select.Item
                  {...partAttributes(filterBar, "option", { selected: chosen.length === 0 })}
                  value={null}
                >
                  <Check chosen={chosen.length === 0} />
                  <Select.ItemText>{message("any")}</Select.ItemText>
                </Select.Item>
              )}
              {list}
            </Select.List>
          </Select.Popup>
        </Apart>
      </Select.Positioner>
    </Select.Portal>
  );
}

const Check = ({ chosen }: { readonly chosen: boolean }) => (
  <span {...partAttributes(filterBar, "check")}>{chosen && <Icon name="check" />}</span>
);
