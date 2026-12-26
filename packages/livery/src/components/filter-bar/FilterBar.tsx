"use client";

import {
  type FilterBarProps,
  type FilterValue,
  filterBar,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useImperativeHandle, useRef } from "react";
import { KeepsOrder, useArrange, useControllable, useMessages } from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { SearchInput } from "../search-input/SearchInput.tsx";
import { Filter } from "./Filter.tsx";

const nothing: FilterValue = {};

export function FilterBar(props: FilterBarProps) {
  const {
    label,
    searchLabel,
    onSearchCommit,
    items = [],
    children,
    count,
    ref,
  } = withDefaults(filterBar, props);
  const message = useMessages(filterBar);
  const arrange = useArrange(filterBar);
  const [search, setSearch] = useControllable(
    props.search,
    props.defaultSearch ?? "",
    props.onSearchChange,
  );
  const [value, setValue] = useControllable<FilterValue>(
    props.value,
    props.defaultValue ?? nothing,
    // Every list in it is a new one, see `change`.
    props.onValueChange as ((value: FilterValue) => void) | undefined,
  );
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  const chosenIn = (id: string) => value[id] ?? [];
  const change = (id: string, chosen: readonly string[]) => {
    const { [id]: _, ...others } = value;
    setValue(chosen.length > 0 ? { ...others, [id]: [...chosen] } : others);
  };
  const isSet = search !== "" || Object.values(value).some((chosen) => chosen.length > 0);
  const clear = () => {
    if (search !== "") {
      setSearch("");
      onSearchCommit?.("");
    }
    if (Object.keys(value).length > 0) setValue(nothing);
    // The button goes away. Whoever pressed it goes on with the first control.
    root.current?.querySelector<HTMLElement>("input, button")?.focus();
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: not every screen reader knows the element
    <div {...rootAttributes(filterBar, {})} ref={root} role="search" aria-label={label}>
      {arrange("root", {
        search: searchLabel && (
          <div {...partAttributes(filterBar, "search")}>
            <SearchInput
              label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onValueChange={setSearch}
              onValueCommit={onSearchCommit}
            />
          </div>
        ),
        filters: items.map((filter) => (
          <Filter
            key={filter.id}
            filter={filter}
            chosen={chosenIn(filter.id)}
            onChosenChange={(chosen) => change(filter.id, chosen)}
          />
        )),
        children,
        clear: isSet && (
          <Button emphasis="quiet" onPress={clear}>
            {message("clear")}
          </Button>
        ),
        count: count !== undefined && (
          <span {...partAttributes(filterBar, "count")} role="status">
            {message("count", { count })}
          </span>
        ),
      })}
      <KeepsOrder list={root} of={isSet} />
    </div>
  );
}
