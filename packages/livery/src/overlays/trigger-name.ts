import { type RefCallback, useCallback, useId, useState } from "react";

/**
 * Lets what opens be named by what opened it. The ID of a trigger can be its own or come from
 * elsewhere, such as the tooltip of an `IconButton`, so it is read from the element. The first value
 * is the ref of the trigger.
 */
export function useTriggerName(): readonly [RefCallback<HTMLElement>, string] {
  const id = useId();
  const [triggerId, setTriggerId] = useState(id);
  const note: RefCallback<HTMLElement> = useCallback(
    (element) => {
      if (!element) return;
      element.id ||= id;
      setTriggerId(element.id);
    },
    [id],
  );
  return [note, triggerId];
}
