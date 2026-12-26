"use client";

import {
  type CopyButtonProps,
  copyButton,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useEffect, useRef, useState } from "react";
import { HiddenText, showOutcome, useArrange, useMessages } from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { writeClipboard } from "./clipboard.ts";

type Answer = "none" | "busy" | "copied" | "failed";

/** How long it says that it copied, in milliseconds. */
const shownFor = 2000;

const icons = { none: "copy", busy: "copy", copied: "check", failed: "copy" } as const;

export function CopyButton(props: CopyButtonProps) {
  const { text, label, emphasis, ref } = withDefaults(copyButton, props);
  const message = useMessages(copyButton);
  const arrange = useArrange(copyButton);
  const status = useRef<HTMLSpanElement>(null);
  const [answer, setAnswer] = useState<Answer>("none");
  // The press that the answer belongs to. An answer to an earlier one is out of date.
  const press = useRef(0);

  useEffect(() => {
    if (answer !== "copied") return;
    const timer = setTimeout(() => setAnswer("none"), shownFor);
    return () => clearTimeout(timer);
  }, [answer]);

  const copy = async () => {
    if (!status.current) return;
    press.current += 1;
    const current = press.current;
    // Empty first, so that copying a second time is said a second time.
    setAnswer(typeof text === "function" ? "busy" : "none");
    let next: Answer = "copied";
    try {
      await writeClipboard(text, status.current);
    } catch {
      next = "failed";
    }
    if (press.current !== current) return;
    setAnswer(next);
    const outcome = next === "copied" ? "success" : "failure";
    const root = status.current?.parentElement ?? null;
    showOutcome(root, outcome);
    showOutcome(root?.querySelector("button") ?? null, outcome);
  };

  const shared = {
    icon: icons[answer],
    busy: answer === "busy",
    disabled: text === "",
    emphasis,
    onPress: copy,
    ref,
  } as const;
  return (
    <span
      {...rootAttributes(copyButton, {
        emphasis,
        busy: answer === "busy",
        copied: answer === "copied",
      })}
    >
      {arrange("root", {
        button:
          emphasis === "normal" ? (
            <Button {...shared}>{label}</Button>
          ) : (
            <IconButton {...shared} label={label} />
          ),
        // Always there, because a region that is new is not listened to.
        problem: (
          <span role="status" ref={status}>
            {answer === "copied" && <HiddenText>{message("copied")}</HiddenText>}
            {answer === "failed" && (
              <span {...partAttributes(copyButton, "problem")}>{message("failed")}</span>
            )}
          </span>
        ),
      })}
    </span>
  );
}
