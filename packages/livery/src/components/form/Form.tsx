"use client";

import {
  type FormProps,
  form,
  partAttributes,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import {
  type SubmitEvent,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  FormContext,
  NoteForm,
  showOutcome,
  useArrange,
  useMessages,
  useOrder,
  type WrongField,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { Callout } from "../callout/Callout.tsx";
import { focusControl, useWrongFields } from "./wrong-fields.ts";

/** What was wrong already when a person sent the form. */
interface Waiting {
  readonly wrong: readonly WrongField[];
  readonly error: string | undefined;
  /** The project has not said yet what came of it. */
  pending: boolean;
  /** The button shows that the work is under way. */
  sending: boolean;
  /** Somebody has said when the work is done: a promise, or the button. */
  awaited: boolean;
  failed: boolean;
}

/** The button that sends it, which can stand in the dialog around it. */
const submitOf = (root: HTMLFormElement | null, state = "") =>
  [...(root?.elements ?? [])].find((element) => element.matches(`button[type="submit"]${state}`)) ??
  null;

/** Whether the button that sent it shows that the work is under way. */
const isSending = (root: HTMLFormElement | null) => submitOf(root, '[aria-busy="true"]') !== null;

/**
 * Not built on the `Form` of Base UI: that one does not call `onSubmit` while any field has an
 * error. A project that looks for mistakes only on sending could then never send again.
 */
export function Form({ children, actions, error, onSubmit, ref }: FormProps) {
  const arrange = useArrange(form);
  const message = useMessages(form);
  const id = useId();
  const [list, order] = useOrder<HTMLDivElement>(children);
  const root = useRef<HTMLFormElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLFormElement);
  const notice = useRef<HTMLDivElement>(null);
  const [wrong, noteWrong] = useWrongFields();
  const [sent, setSent] = useState(0);
  /** The person has sent the form, and waits for what it says. */
  const waiting = useRef<Waiting>(undefined);
  const [, setAnswers] = useState(0);
  /** Since it was sent, a field was wrong. */
  const answered = useRef(false);

  // The buttons of a dialog around it stand outside of it, and send it by its id.
  const noteForm = useContext(NoteForm);
  useLayoutEffect(() => {
    noteForm?.(id);
    return () => noteForm?.(undefined);
  }, [noteForm, id]);

  // After every drawing: the answer is another error, or the end of the work with the old ones.
  useEffect(() => {
    const [first] = wrong;
    if (first) answered.current = true;
    const asked = waiting.current;
    if (!asked) return;
    const isOld = wrong === asked.wrong && error === asked.error;
    if (isSending(root.current)) {
      asked.sending = true;
      asked.awaited = true;
    } else if (asked.sending) {
      asked.sending = false;
      settle(asked);
    }
    if (isOld && (asked.pending || asked.sending)) return;
    const outcome = first || error || asked.failed ? "failure" : "success";
    if (outcome === "success" && (!asked.awaited || asked.pending || asked.sending)) return;
    if (first) focusControl(first);
    else if (error) notice.current?.scrollIntoView({ block: "nearest" });
    // Without words of its own nothing but the button can say it.
    showOutcome(root.current, outcome);
    showOutcome(submitOf(root.current), outcome);
    waiting.current = undefined;
  });

  /** What the project has set by then is what came of it, although the fields say it a little later. */
  const settle = (asked: Waiting) => {
    asked.pending = true;
    setTimeout(() => {
      asked.pending = false;
      setAnswers((times) => times + 1);
    });
  };

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    // React also passes on what happens in a dialog that is opened from within the form.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    const asked: Waiting = {
      wrong,
      error,
      pending: true,
      sending: false,
      awaited: false,
      failed: false,
    };
    waiting.current = asked;
    answered.current = false;
    setSent((times) => times + 1);
    const answer = onSubmit?.(new FormData(event.currentTarget));
    // An error from the last time is no answer yet. A project that checks at once has said by the
    // next task what is wrong. One that asks a server gives a promise, or its button is `busy`.
    asked.awaited = (answer as unknown) instanceof Promise;
    void Promise.resolve(answer)
      .catch((reason) => {
        asked.failed = true;
        throw reason;
      })
      .finally(() => settle(asked));
  };
  /**
   * Whoever goes on working is not called back. When everything is corrected, the sending is over,
   * and errors found from now on are not summed up before the next one.
   */
  const goOn = () => {
    waiting.current = undefined;
    if (answered.current && wrong.length === 0) setSent(0);
  };

  const summed = sent > 0 && wrong.length > 0;
  return (
    // Without a method a form that is sent before the page is ready puts its values into the address.
    <form
      {...rootAttributes(form, {})}
      ref={root}
      id={id}
      method="post"
      noValidate
      onSubmit={send}
      onInput={goOn}
      onFocus={goOn}
    >
      {arrange("root", {
        notice: (summed || error) && (
          <div {...partAttributes(form, "problem")} ref={notice}>
            <Callout
              status="danger"
              title={summed ? message("problems", { count: wrong.length }) : undefined}
            >
              {error}
              {summed && (
                <ul {...partAttributes(form, "list")}>
                  {wrong.map((problem, index) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: two fields can have one label
                    <li key={index} data-livery-own="">
                      <Button onPress={() => focusControl(problem)}>{problem.label}</Button>
                    </li>
                  ))}
                </ul>
              )}
            </Callout>
          </div>
        ),
        fields: (
          <div {...partAttributes(form, "fields")} ref={list}>
            <FormContext value={noteWrong}>{children}</FormContext>
          </div>
        ),
        actions: actions && <div {...partAttributes(form, "actions")}>{actions}</div>,
      })}
      {order}
    </form>
  );
}
