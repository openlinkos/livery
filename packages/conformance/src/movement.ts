import {
  type ComponentDefinition,
  components,
  type Moment,
  movements,
  partSelector,
  statesOf,
} from "@openlinkos/livery-spec";
import { userEvent } from "vitest/browser";
import { expectNone } from "./findings.ts";
import { withLessMovement } from "./looks.ts";
import { type AnyProps, findParts, isLeaving, mount, settled } from "./mount.ts";
import { baseProps, type ComponentSuite } from "./suite.ts";
import type { Check, ConformanceTarget } from "./target.ts";
import { type Variant, variants } from "./variants.ts";

/** In milliseconds. `docs/spec/motion.md` says what each is for. */
export const movementLimits = { leaving: 700, coming: 2000, anything: 5000 } as const;

export type Moves = Readonly<Partial<Record<Moment, readonly string[]>>>;

const endOf = ({ effect }: Animation) => Number(effect?.getComputedTiming().endTime ?? 0);
const targetOf = ({ effect }: Animation) =>
  effect instanceof KeyframeEffect ? effect.target : null;
const isEndless = (animation: Animation) => endOf(animation) === Number.POSITIVE_INFINITY;
/** Shorter than anybody sees: what is left of a movement that is switched off. */
const isSeen = ({ effect }: Animation) => Number(effect?.getComputedTiming().duration ?? 0) > 10;

const frames = async () => {
  for (let count = 0; count < 2; count++) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
};

/** The part that an element belongs to, as a person who reads the report knows it. */
const placeOf = (element: Element | null) =>
  `"${element?.closest("[data-livery]")?.getAttribute("data-livery") ?? "something without a part"}"`;

/** Parts that are only there while something is under way, in components without such a state. */
const working = new Set(
  Object.values(components).flatMap((definition: ComponentDefinition) => {
    const { load = [] } = (movements as Readonly<Record<string, Moves>>)[definition.name] ?? {};
    const says = statesOf(definition).some(([state]) => state === "busy");
    return says ? [] : load.map((part) => partSelector(definition, part));
  }),
);
const isUnderWay = (element: Element | null) =>
  element !== null &&
  (element.closest("[data-busy]") !== null ||
    [...working].some((selector) => element.closest("[data-livery]")?.matches(selector)));

/**
 * Moves what has one of the marks for a long time, so that it can be looked at. A style need not
 * have a rule for it, and without one a mark is gone at once.
 */
export async function probed(selector: string, callback: () => Promise<void>): Promise<void> {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    @keyframes livery-conformance-probe { from { --livery-conformance: 1 } }
    :is(${selector}) {
      animation: livery-conformance-probe 60s !important;
      transition: none !important;
    }
  `);
  const before = [...document.adoptedStyleSheets];
  document.adoptedStyleSheets = [...before, sheet];
  try {
    await callback();
  } finally {
    document.adoptedStyleSheets = before;
  }
}

/** Notes what is marked as coming, also when it has come long before anybody looks. */
class Marks {
  readonly #turns = new WeakMap<Element, string>();
  readonly #observer = new MutationObserver((records) => this.#note(records));

  constructor() {
    this.#observer.observe(document, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-entering"],
    });
  }

  #note(records: readonly MutationRecord[]): void {
    for (const { target, addedNodes } of records) {
      for (const node of [target, ...addedNodes]) {
        if (!(node instanceof HTMLElement || node instanceof SVGElement)) continue;
        for (const element of [node, ...node.querySelectorAll<HTMLElement>("[data-entering]")]) {
          if (!element.hasAttribute("data-entering") || this.#turns.has(element)) continue;
          this.#turns.set(element, element.style.getPropertyValue("--livery-index"));
        }
      }
    }
  }

  /** The place that it was given, nothing when it had none, and undefined without a mark. */
  turnOf(element: Element): string | undefined {
    this.#note(this.#observer.takeRecords());
    return this.#turns.get(element);
  }

  stop(): void {
    this.#observer.disconnect();
  }
}

/** Whether it has only other props. What a person has done cannot be undone by giving others. */
const isPlain = ({ act, around, reaches, lacks }: Variant) =>
  act === undefined && around === undefined && reaches.length + lacks.length === 0;

/** What a movement changes, without what the browser says about the frame itself. */
const changedBy = ({ effect }: Animation): string[] =>
  (effect instanceof KeyframeEffect ? effect.getKeyframes() : []).flatMap((frame) =>
    Object.keys(frame).filter(
      (name) => !["offset", "computedOffset", "easing", "composite"].includes(name),
    ),
  );

/** The checks of what moves in a component, which follow from the moments that it has. */
export function movementChecks(suite: ComponentSuite): Record<string, Omit<Check, "id">> {
  const { definition } = suite;
  const { name } = definition;
  const moves: Moves =
    suite.movements ?? (movements as Readonly<Record<string, Moves>>)[name] ?? {};
  const all = (target: ConformanceTarget) => variants(suite, baseProps(suite, target));

  const forEachVariant = async (
    target: ConformanceTarget,
    callback: (variant: Variant) => Promise<void>,
  ) => {
    for (const variant of all(target)) {
      try {
        await callback(variant);
      } catch (error) {
        throw new Error(`with ${variant.name}: ${(error as Error).message}`, { cause: error });
      }
    }
  };

  /** Closes what a scenario has opened, as a person would, or as the project does. */
  const close = async (
    { props, act }: Variant,
    update: (props: AnyProps) => Promise<void>,
  ): Promise<void> => {
    if ("open" in definition.props && props.open) await update({ ...props, open: false });
    else if (act) await userEvent.keyboard("{Escape}");
    await frames();
  };

  return {
    moments: {
      requires:
        "marks every part that comes or goes, gives it its turn, and keeps it until it has left",
      run: (target) =>
        probed("[data-entering], [data-ending-style]", async () => {
          const base = baseProps(suite, target);
          await forEachVariant(target, async (variant) => {
            const around = variant.around ?? suite.around;
            const first = isPlain(variant) ? base : variant.props;
            const marks = new Marks();
            const { update } = await mount(target, name, first, {
              around,
              terminal: variant.terminal,
            });
            const known = new WeakSet<Element>();
            const comes = () => {
              const missed: string[] = [];
              for (const moment of ["follow", "enter"] as const) {
                for (const part of moves[moment] ?? []) {
                  const isOverlay = definition.parts[part]?.in === "document";
                  for (const element of findParts(definition, part).slice(0, 40)) {
                    if (known.has(element) || !element.parentElement) continue;
                    // What has no room is there, and nobody sees it come.
                    const { mayHide } = definition.parts[part] ?? {};
                    if (mayHide && !element.checkVisibility()) continue;
                    // What comes with what is around it has its turn, and what comes alone has not.
                    const isAlone = isOverlay || known.has(element.parentElement);
                    if (isAlone !== (moment === "enter")) continue;
                    const turn = marks.turnOf(element);
                    if (turn === undefined) missed.push(`"${part}" comes unseen`);
                    else if (turn === "") missed.push(`"${part}" has no turn`);
                  }
                }
              }
              return missed;
            };
            expectNone(comes(), "marks that are missing");
            await settled();
            const stuck = document.querySelectorAll("[data-entering]").length;
            expectNone(stuck ? [`${stuck} parts`] : [], "still coming when nothing moves");
            for (const element of document.querySelectorAll("*")) known.add(element);

            if (first !== variant.props) await update(variant.props);
            await variant.act?.();
            // What a key has opened can come with the next frame.
            await frames();
            expectNone(comes(), "marks that are missing");
            marks.stop();
            await settled();

            const there = (moves.exit ?? []).flatMap((part) =>
              findParts(definition, part)
                .filter((element) => element.checkVisibility())
                .filter((element) => element.getBoundingClientRect().top < window.innerHeight)
                .filter((element) => !element.querySelector("iframe, video, audio"))
                .map((element) => ({ part, element, around: element.parentElement })),
            );
            await close(variant, update);
            if (first !== variant.props) await update(first);
            const left = there.filter(
              ({ element, around }) =>
                around?.isConnected &&
                !around.closest("[data-ending-style]") &&
                !(element.isConnected && !element.hasAttribute("data-ending-style")),
            );
            const cut = left.flatMap(({ part }) =>
              document.querySelector(`${partSelector(definition, part)}[data-ending-style]`)
                ? []
                : [`"${part}" is gone at once`],
            );
            expectNone(cut, "parts that do not leave");
            await settled();
            const stays = [...document.querySelectorAll(isLeaving)].map(placeOf);
            expectNone(stays, "parts that have left and are still there");
          });
        }),
    },
    movement: {
      requires:
        "is at its place soon, can be used on its way, leaves quickly, and repeats only while something is under way",
      async run(target) {
        const interactive = Object.entries(definition.parts)
          .filter(([, part]) => part.interactive)
          .map(([part]) => part);
        const base = baseProps(suite, target);
        await forEachVariant(target, async (variant) => {
          const around = variant.around ?? suite.around;
          const { update, remove } = await mount(target, name, variant.props, {
            around,
            terminal: variant.terminal,
          });
          await variant.act?.();

          const late: string[] = [];
          for (const element of document.querySelectorAll("[data-entering]")) {
            for (const animation of element.getAnimations()) {
              const end = endOf(animation);
              if (isEndless(animation) || end <= movementLimits.coming) continue;
              late.push(`${placeOf(element)}: ${Math.round(end)} ms`);
            }
          }
          expectNone(late, `at its place only after more than ${movementLimits.coming} ms`);

          const lasting = document.getAnimations().flatMap((animation) => {
            const element = targetOf(animation);
            const end = endOf(animation);
            if (end <= movementLimits.anything || isUnderWay(element)) return [];
            return [`${placeOf(element)}: ${isEndless(animation) ? "for ever" : `${end} ms`}`];
          });
          expectNone(lasting, `moves for more than ${movementLimits.anything} ms, for no reason`);

          const controls = interactive
            .flatMap((part) => findParts(definition, part))
            .map((element) => ({ element, before: usable(element) }));
          await settled();
          const blocked = controls
            .filter(({ element, before }) => element.isConnected && !before && usable(element))
            .map(({ element }) => placeOf(element));
          expectNone(blocked, "controls that cannot be used on their way");

          const goes = async () => {
            const slow = document
              .getAnimations()
              .filter(
                (animation) => !isEndless(animation) && endOf(animation) > movementLimits.leaving,
              )
              .filter((animation) => targetOf(animation)?.closest("[data-ending-style]"))
              .map(
                (animation) =>
                  `${placeOf(targetOf(animation))}: ${Math.round(endOf(animation))} ms`,
              );
            expectNone(slow, `leaves for more than ${movementLimits.leaving} ms`);
            await settled();
          };
          await close(variant, update);
          await goes();
          if (isPlain(variant)) {
            await update(base);
            await goes();
          }
          await remove();
          await goes();
        });
      },
    },
    less: {
      requires: "only fades when a person has asked for less movement",
      run: (target) =>
        withLessMovement(() =>
          forEachVariant(target, async (variant) => {
            const around = variant.around ?? suite.around;
            const { update } = await mount(target, name, variant.props, {
              around,
              terminal: variant.terminal,
            });
            await variant.act?.();
            const look = () => {
              const moving = document
                .getAnimations()
                .filter(isSeen)
                .flatMap((animation) =>
                  changedBy(animation)
                    .filter((property) => property !== "opacity")
                    .map((property) => `${placeOf(targetOf(animation))}: ${property}`),
                );
              expectNone(moving, "moves all the same");
            };
            look();
            await settled();
            await close(variant, update);
            look();
          }),
        ),
    },
    settles: {
      requires: "is at its end after `settle`, with nothing left that moves or is marked",
      async run(target) {
        await forEachVariant(target, async (variant) => {
          const around = variant.around ?? suite.around;
          await mount(target, name, variant.props, { around, terminal: variant.terminal });
          await variant.act?.();
          // The pointer can come to stand over something else, which then changes its colour.
          const before = document.getAnimations();
          await target.functions.settle();
          const running = before
            .filter(({ playState }) => playState === "running")
            .map((animation) => `${placeOf(targetOf(animation))} still moves`);
          const marks = "[data-entering], [data-moving], [data-selecting], [data-changing]";
          const marked = [...document.querySelectorAll(`${marks}, ${isLeaving}`)].map(
            (element) => `${placeOf(element)} is still marked`,
          );
          expectNone([...running, ...marked], "after `settle`");
        });
      },
    },
  };
}

function usable(element: HTMLElement): boolean {
  const { pointerEvents, visibility } = getComputedStyle(element);
  return pointerEvents !== "none" && visibility === "visible";
}
