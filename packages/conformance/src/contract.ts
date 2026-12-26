import type { ComponentDefinition, Family } from "@openlinkos/livery-spec";
import {
  components,
  constants,
  hyphenate,
  partSelector,
  type StateWord,
  statesOf,
  stateWords,
} from "@openlinkos/livery-spec";
import axe from "axe-core";
import { createElement, createRef, type ElementType } from "react";
import { expect } from "vitest";
import { contrast, difference, paintedText, type Rgb } from "./color.ts";
import { expectNone } from "./findings.ts";
import { neighbours } from "./lines.ts";
import { inEachLook, inForcedColors } from "./looks.ts";
import {
  type AnyProps,
  atRest,
  findParts,
  focusByKeyboard,
  inEach,
  mount,
  narrowWindow,
  settled,
} from "./mount.ts";
import { movementChecks } from "./movement.ts";
import { type Area, changedPixels, picture, pixelAt, visible } from "./picture.ts";
import { pointAt, pointAway } from "./pointer.ts";
import { controlsCutOff, smallText, unseenBecause } from "./sight.ts";
import { baseProps, type ComponentSuite } from "./suite.ts";
import type { Check, ConformanceTarget } from "./target.ts";
import { chosen, holds, type Variant, variants, withLongText } from "./variants.ts";

/**
 * The checks that follow from a definition, for any component. Nobody writes them for a component,
 * and no component is excused from one.
 */
export function contractChecks(suite: ComponentSuite): readonly Check[] {
  const { definition } = suite;
  const { name } = definition;
  const parts = Object.entries(definition.parts);
  const states = statesOf(definition);
  /** How a scenario names a state: with its part, when several parts can have it. */
  const placeOf = (state: string, on: string) =>
    states.filter(([other]) => other === state).length > 1 ? `${on}.${state}` : state;
  const interactive = parts.filter(([, part]) => part.interactive);
  const partChoices = parts.flatMap(([part, { choices = {} }]) =>
    Object.entries(choices).map(([choice, words]) => [part, choice, words] as const),
  );
  /** Lists in which one entry can be picked while another, or the same, is the one to take. */
  const lists = parts
    .filter(([part, { family }]) => {
      const shown = states.filter(([, { on }]) => on === part).map(([state]) => state);
      return family === "option" && shown.includes("selected") && shown.includes("highlighted");
    })
    .map(([part]) => part);
  const all = (target: ConformanceTarget) => variants(suite, baseProps(suite, target));

  const show = async (target: ConformanceTarget, variant: Variant, narrow = false) => {
    const around = variant.around ?? suite.around;
    await mount(target, name, variant.props, { around, narrow, terminal: variant.terminal });
    await variant.act?.();
    await settled();
  };

  /** Runs the callback for every variant and says in a failure which one it was. */
  const forEachVariant = async (
    target: ConformanceTarget,
    callback: (variant: Variant) => Promise<void> | void,
  ) => {
    for (const variant of all(target)) {
      await show(target, variant);
      try {
        await callback(variant);
      } catch (error) {
        throw new Error(`with ${variant.name}: ${(error as Error).message}`, { cause: error });
      }
    }
  };

  /** The entries of the list that a part stands for. */
  const entriesOf = (part: string, props: AnyProps) => {
    const list = Object.entries(definition.props).find(
      ([, prop]) => prop.type === "items" && prop.part === part,
    );
    return list && ((props[list[0]] ?? []) as readonly AnyProps[]);
  };

  /** A part that may hide takes along what is in it. */
  const mayHide = (element: Element | null): boolean =>
    element !== null &&
    (parts.some(
      ([part, { mayHide }]) =>
        mayHide &&
        element.matches(partSelector(definition, part)) &&
        unseenBecause(element as HTMLElement),
    ) ||
      mayHide(element.parentElement));

  const checks: Record<string, Omit<Check, "id">> = {
    parts: {
      requires: "shows every part exactly when the interface says so, in its place and family",
      async run(target) {
        const seen = new Set<string>();
        // Whether a sentence holds is for people to say. At least it does not hold everywhere.
        const absent = new Set<string>();
        await forEachVariant(target, ({ props, reaches, lacks }) => {
          for (const [part, { when, many, family, in: container = "root" }] of parts) {
            const found = findParts(definition, part);
            (found.length > 0 ? seen : absent).add(part);
            let expected = reaches.includes(part) || holds(definition, props, when);
            if (many && expected) {
              const entries = entriesOf(part, props);
              expected = entries ? entries.length > 0 : undefined;
            }
            // Its condition is about being in the container, and that has one of its own.
            const held = container === "document" || findParts(definition, container).length > 0;
            if (!held || lacks.includes(part)) expected = false;
            if (expected !== undefined) expect(found.length > 0, `part "${part}"`).toBe(expected);
            for (const element of found) {
              expect(element.dataset.family, `family of "${part}"`).toBe(family);
              if (part === "root") continue;
              const place = container === "document" ? "root" : container;
              const inside = element.closest(partSelector(definition, place)) !== null;
              expect(inside, `part "${part}" inside "${place}"`).toBe(container !== "document");
            }
          }
        });
        const never = parts.map(([part]) => part).filter((part) => !seen.has(part));
        expectNone(never, "parts that no props and no scenario bring about");
        const always = parts.flatMap(([part, { when }]) =>
          typeof when === "string" && !when.startsWith("always") && !absent.has(part)
            ? [`"${part}", said to be there when ${when}`]
            : [],
        );
        expectNone(always, "parts that are always there. Say in `without` how to be without them");
      },
    },
    choices: {
      requires: "shows the value of every choice, and its default when it is left out",
      async run(target) {
        const seen = new Set<string>();
        await forEachVariant(target, ({ props }) => {
          const [root] = findParts(definition, "root");
          for (const [prop, { type }] of Object.entries(definition.props)) {
            if (type !== "enum" || !root) continue;
            const wanted = chosen(definition, props, prop) ?? null;
            expect(root.getAttribute(`data-${hyphenate(prop)}`), prop).toBe(wanted);
          }
          for (const [prop, list] of Object.entries(definition.props)) {
            if (list.type !== "items") continue;
            const entries = (props[prop] ?? []) as readonly AnyProps[];
            // Not every entry has an element: a long list ends, a closed one has none.
            for (const [index, element] of findParts(definition, list.part).entries()) {
              const entry = entries[index];
              if (!entry) break;
              for (const [field, { type, ...rest }] of Object.entries(list.fields)) {
                if (type !== "enum") continue;
                const preset = "default" in rest ? rest.default : null;
                const shown = element.getAttribute(`data-${hyphenate(field)}`);
                expect(shown, `${field} of entry ${index + 1}`).toBe(entry[field] ?? preset);
              }
            }
          }
          for (const [part, choice, words] of partChoices) {
            for (const element of findParts(definition, part)) {
              const shown = element.getAttribute(`data-${hyphenate(choice)}`);
              if (shown === null) continue;
              expect(Object.keys(words), `${choice} of "${part}"`).toContain(shown);
              seen.add(`${choice} of "${part}"`);
            }
          }
        });
        const never = partChoices
          .map(([part, choice]) => `${choice} of "${part}"`)
          .filter((choice) => !seen.has(choice));
        expectNone(never, "choices that no props and no scenario bring about");
      },
    },
    states: {
      requires: "shows every state while it holds, and not otherwise",
      async run(target) {
        const seen = new Set<string>();
        const absent = new Set<string>();
        await forEachVariant(target, ({ props, reaches, lacks }) => {
          for (const [state, { when, on }] of states) {
            const place = placeOf(state, on);
            const elements = findParts(definition, on);
            const having = elements.filter((element) => element.hasAttribute(`data-${state}`));
            const shown = having.length > 0;
            if (shown) seen.add(place);
            if (having.length < elements.length) absent.add(place);
            expectNone(
              having.flatMap((element) => heardOtherwise(element, state)),
              place,
            );
            const expected =
              !lacks.includes(place) && (reaches.includes(place) || holds(definition, props, when));
            if (expected !== undefined && elements.length > 0) {
              expect(shown, `state "${place}"`).toBe(expected);
            }
          }
        });
        const never = states
          .map(([state, { on }]) => placeOf(state, on))
          .filter((place) => !seen.has(place));
        expectNone(never, "states that no props and no scenario bring about");
        const always = states.flatMap(([state, { on, when }]) =>
          typeof when === "string" && !absent.has(placeOf(state, on))
            ? [`"${placeOf(state, on)}", said to hold when ${when}`]
            : [],
        );
        expectNone(
          always,
          "states that every element has at all times. Say in `without` how to be without them",
        );
      },
    },
    closed: {
      requires:
        "ignores everything the interface does not name: className, style, id, data-*, aria-*",
      async run(target) {
        const clicks: unknown[] = [];
        await mount(
          target,
          name,
          {
            ...baseProps(suite, target),
            className: "conformance-probe",
            style: { rotate: "1deg" },
            id: "conformance-probe",
            "data-testid": "conformance-probe",
            "aria-description": "conformance-probe",
            onClick: () => clicks.push(true),
          },
          { around: suite.around },
        );
        for (const [prop, selector] of [
          ["className", ".conformance-probe"],
          ["style", '[style*="rotate"]'],
          ["id", "#conformance-probe"],
          ["data-testid", '[data-testid="conformance-probe"]'],
          ["aria-description", '[aria-description="conformance-probe"]'],
        ] as const) {
          expect(document.querySelector(selector), prop).toBeNull();
        }
        const click = new MouseEvent("click", { bubbles: true, cancelable: true });
        findParts(definition, "root")[0]?.dispatchEvent(click);
        expect(clicks, "onClick").toEqual([]);
      },
    },
    ref: {
      requires: "gives a ref the element that the interface names, with what it says it can do",
      async run(target) {
        const place = definition.ref;
        const ref = createRef<HTMLElement>();
        const props = { ...baseProps(suite, target), ref };
        await mount(target, name, props, { around: suite.around });
        await settled();
        expect(ref.current, "ref").toBeInstanceOf(globalThis[place.element]);
        if ("part" in place) {
          const [part] = findParts(definition, place.part);
          expect(ref.current, `ref is the part "${place.part}"`).toBe(part);
          const functions = "functions" in place ? Object.keys(place.functions ?? {}) : [];
          const missing = functions.filter(
            (name) => typeof (ref.current as unknown as AnyProps)[name] !== "function",
          );
          expectNone(missing, "functions that the element does not have");
          return;
        }
        const roots = place.contains.map(hyphenate);
        expect(roots, "ref is the root of a contained component").toContain(
          ref.current?.dataset.livery,
        );
        const inside = ref.current?.parentElement?.closest(partSelector(definition, "root"));
        expect(inside, "ref is inside the root").toBeTruthy();
      },
    },
    "no-injected-styles": {
      requires: "adds no style sheet, so that it works under style-src 'self'",
      async run(target) {
        const count = () =>
          document.querySelectorAll("style").length + document.adoptedStyleSheets.length;
        const before = count();
        await forEachVariant(target, () => {
          expect(count(), "style sheets").toBe(before);
        });
      },
    },
    accessibility: {
      requires:
        "has no axe violation in any variant, in light and dark, and no two words that stand apart and are read out as one",
      async run(target) {
        await inEach("mode", async (mode) => {
          await forEachVariant(target, async () => {
            const { violations } = await axe.run(
              // Base UI puts hidden elements around what is open that take the focus only to pass it
              // on. Nobody stays on one.
              { include: [document.body], exclude: ["[data-base-ui-focus-guard]"] },
              // Rules about whole pages say nothing about one component.
              { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
            );
            const found = violations.map(
              ({ id, nodes }) => `${id}: ${nodes.map((node) => node.failureSummary).join("; ")}`,
            );
            expectNone(found, mode);
            expectNone(
              neighbours().flatMap(({ words, gap = 0, joined }) =>
                joined && gap > 1 ? [`${words} have ${Math.round(gap)} pixels between them`] : [],
              ),
              "words without a space between them in the text",
            );
          });
        });
      },
    },
    contrast: {
      requires:
        "has text of at least 4.5:1, or 3:1 when large, and icons of 3:1, in light and dark, also under the pointer",
      async run(target) {
        await inEach("mode", async (mode) => {
          await forEachVariant(target, async () => {
            expectNone(weakText(), mode);
            for (const [part] of interactive) {
              const [element] = findParts(definition, part);
              if (!element || !available(element)) continue;
              await pointAt(element);
              await settled();
              expectNone(weakText(), `${mode}, pointer on "${part}"`);
            }
            await pointAway();
          });
        });
      },
    },
    focus: {
      requires:
        "shows the focus at the part that has it: a change of at least 3:1, as large as a line of one pixel around it, also in forced colours",
      async run(target) {
        const wanted = interactive.filter(([, part]) => part.interactive !== "pointer");
        for (const [part] of wanted) {
          const takesFocus = (element: HTMLElement) => available(element) && focusTarget(element);
          await firstWith(target, part, takesFocus);
          const element = findParts(definition, part).find(takesFocus);
          const inner = element && focusTarget(element);
          if (!inner) throw new Error(`"${part}" does not take the focus, whatever the props`);
          await inEachLook(async (look) => {
            (document.activeElement as HTMLElement | null)?.blur();
            await settled();
            const before = await picture();
            await focusByKeyboard(inner);
            await settled();
            const { width, height } = element.getBoundingClientRect();
            const within = areaOf([element, ...coveredBy(element)]);
            const changed = changedPixels(before, await picture(), { contrast: 3, within });
            // Round corners take a little of the line away.
            const line = Math.floor(0.9 * 2 * (width + height));
            expect(
              changed,
              `${look}, pixels changed by the focus on "${part}"`,
            ).toBeGreaterThanOrEqual(line);
          });
        }
      },
    },
    visible: {
      requires:
        "lets a person see every part that is there, in forced colours too, and at least the beginning of its text",
      async run(target) {
        const seen = new Set<string>();
        const look = (where: string, variant: string) => {
          const unseen = parts.flatMap(([part, { unseen }]) =>
            findParts(definition, part).flatMap((element) => {
              const why = unseenBecause(element);
              if (!why) seen.add(part);
              return why && !unseen && !mayHide(element) ? [`"${part}": ${why}`] : [];
            }),
          );
          expectNone([...new Set(unseen)], `${where}, with ${variant}, parts that nobody sees`);
          const cutOff = parts.flatMap(([part]) =>
            findParts(definition, part)
              .flatMap(controlsCutOff)
              .filter((element) => !mayHide(element))
              .map((element) => `in "${part}": ${element.outerHTML.slice(0, 80)}`),
          );
          expectNone(cutOff, `${where}, with ${variant}, controls that nobody sees`);
        };
        await inEach("mode", async (mode) => {
          for (const variant of all(target)) {
            await show(target, variant);
            look(mode, variant.name);
          }
        });
        for (const variant of all(target)) {
          await show(target, variant, true);
          look("in a narrow window", variant.name);
        }
        const never = parts.flatMap(([part, { unseen }]) =>
          unseen || seen.has(part) ? [] : [part],
        );
        expectNone(never, "parts that nobody ever sees");
        // Forced colours take every ground away. What says something without words needs an edge there.
        // A part over the whole window only darkens it, and what lies on it has its own edge.
        const coversAll = (element: Element) => {
          const { width, height } = element.getBoundingClientRect();
          return width >= window.innerWidth && height >= window.innerHeight;
        };
        const wordless = (element: Element) =>
          !coversAll(element) &&
          !element.textContent?.trim() &&
          !element.querySelector("[data-livery]") &&
          element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        const lost: string[] = [];
        const looked = new Set<string>();
        for (const variant of all(target)) {
          await show(target, variant);
          const found = parts.flatMap(([part]) => {
            const element = looked.has(part)
              ? undefined
              : findParts(definition, part).find(wordless);
            return element ? [[part, element] as const] : [];
          });
          if (found.length === 0) continue;
          await pointAway();
          await settled();
          const plain = await drawnOf(found.map(([, element]) => element));
          const drawn = found.filter(([, element]) => plain.has(element));
          for (const [part] of drawn) looked.add(part);
          if (drawn.length === 0) continue;
          await inForcedColors(async () => {
            const forced = await drawnOf(drawn.map(([, element]) => element));
            for (const [part, element] of drawn) {
              if (!forced.has(element)) lost.push(`"${part}", with ${variant.name}`);
            }
          });
        }
        expectNone(lost, "parts that are gone in forced colours");
      },
    },
    "text-size": {
      requires: `writes nothing smaller than ${constants.smallestText} pixels, in both densities`,
      async run(target) {
        await inEach("density", async (density) => {
          await forEachVariant(target, () => {
            expectNone(smallText(), `${density}, text that is too small`);
          });
        });
      },
    },
    look: {
      requires:
        "looks different in every state and with every word of a choice, as far as the vocabulary asks for, in light, in dark and in forced colours",
      async run(target) {
        const alike: string[] = [];
        for (const [state, { on, shownBy }] of states) {
          const { seen } = stateWords[state as StateWord];
          if (seen === "free") continue;
          if (shownBy !== undefined) {
            if (shownBy in definition.parts && !(await saysIt(target, state, on, shownBy))) {
              alike.push(`"${shownBy}" is the same with and without "${state}" of "${on}"`);
            }
            continue;
          }
          const having = (element: Element) =>
            element.hasAttribute(`data-${state}`) &&
            element.checkVisibility({ visibilityProperty: true });
          // What hides something because of its state shows that too.
          (await firstWith(target, on, having)) ||
            (await firstWith(target, on, (element) => element.hasAttribute(`data-${state}`)));
          // What lies under the pointer looks different for that.
          if (state !== "highlighted") await pointAway();
          findParts(definition, on).find(having)?.scrollIntoView({ block: "center" });
          const signs = signsOf(definition, state, findParts(definition, on));
          await inEachLook(async (look) => {
            const shown = await picture();
            const back = takeAway(state, findParts(definition, on));
            const signsBack = [...signs].map(hide);
            await settled();
            const without = await picture();
            for (const putBack of signsBack) putBack();
            back();
            await settled();
            const changed = changedPixels(shown, without, seen === "clear" ? { contrast: 3 } : {});
            if (changed < enoughPixels) {
              const clearly = seen === "clear" ? " by 3:1" : "";
              alike.push(
                `${look}: "${on}" with and without "${state}", ${changed} pixels differ${clearly}`,
              );
            }
          });
        }
        for (const [prop, type] of Object.entries(definition.props)) {
          if (type.type !== "enum" || type.alike !== undefined) continue;
          const pictures = new Map<string, [word: string, seen: ImageData][]>();
          for (const variant of all(target).filter(({ name }) => name.startsWith(`${prop}="`))) {
            const { props, ...apart } = suite.apart?.[prop] ?? {};
            const word = { ...variant.props, ...props, [prop]: variant.props[prop] };
            await show(target, { ...variant, ...apart, props: word });
            await inEachLook(async (look) => {
              const shown = pictures.get(look) ?? [];
              shown.push([String(variant.props[prop]), await picture()]);
              pictures.set(look, shown);
            });
          }
          for (const [look, shown] of pictures) {
            if (look === "forced colours" && prop !== "status" && !type.withoutColor) continue;
            for (const [index, [word, one]] of shown.entries()) {
              for (const [other, two] of shown.slice(index + 1)) {
                const changed = changedPixels(one, two);
                if (changed < enoughPixels) {
                  alike.push(`${look}: ${prop} "${word}" and "${other}", ${changed} pixels differ`);
                }
              }
            }
          }
        }
        expectNone(alike, "what looks the same");
      },
    },
    edge: {
      requires:
        "shows where a person fills something in or ticks it, with an edge of 3:1 along at least one side of every field, box and track, and where something that lies above the page ends",
      async run(target) {
        const edged = parts.filter(([, { family, edge }]) => family === "field" || edge);
        for (const [part] of edged) {
          await firstWith(target, part);
          await inEachLook(async (look) => {
            const shown = await picture();
            for (const element of findParts(definition, part).filter(available)) {
              const best = Math.max(...edgesOf(element, shown, contrast));
              expect(best, `${look}, the contrast of the edge of "${part}"`).toBeGreaterThanOrEqual(
                3,
              );
            }
          });
        }
        const above = parts.filter(([, { family }]) => surfaces.has(family));
        for (const [part] of above) {
          await firstWith(target, part);
          await inEachLook(async (look) => {
            const shown = await picture();
            for (const element of findParts(definition, part)) {
              const least = Math.min(...edgesOf(element, shown, difference));
              expect(
                least,
                `${look}, how far "${part}" can be told from what is under it`,
              ).toBeGreaterThanOrEqual(visible);
            }
          });
        }
      },
    },
    ...(lists.length > 0 && {
      highlight: {
        requires: "shows which entry Enter would take, also when that one is picked already",
        async run(target: ConformanceTarget) {
          for (const part of lists) {
            await firstWith(target, part);
            const [entry] = findParts(definition, part).filter(available);
            if (!entry) throw new Error(`no "${part}" can be used, whatever the props`);
            const others = findParts(definition, part);
            await inEachLook(async (look) => {
              const looks = async (...shown: readonly string[]) => {
                for (const state of ["selected", "highlighted"]) {
                  for (const other of others) other.removeAttribute(`data-${state}`);
                  entry.toggleAttribute(`data-${state}`, shown.includes(state));
                }
                await settled();
                return picture();
              };
              const picked = await looks("selected");
              const both = await looks("selected", "highlighted");
              const changed = changedPixels(picked, both, { contrast: 3 });
              expect(
                changed,
                `${look}, pixels that tell a highlighted "${part}" that is picked`,
              ).toBeGreaterThanOrEqual(enoughPixels);
            });
          }
        },
      },
    }),
    target: {
      requires: `can be hit: ${constants.target} by ${constants.target} pixels for every part that takes a pointer, in both densities`,
      async run(target) {
        const wanted = interactive.filter(([, part]) => part.interactive !== "inline");
        await inEach("density", async (density) => {
          await forEachVariant(target, () => {
            for (const [part] of wanted) {
              for (const element of findParts(definition, part).filter(available)) {
                expectNone(missedBy(element), `${density}, misses around "${part}"`);
              }
            }
          });
        });
      },
    },
    mirror: {
      requires:
        "is its own mirror image from right to left, unless it is about code or time: every part stands at the same distance from the other side, and what stands apart in a line still does",
      async run(target) {
        const inside = parts.filter(([, part]) => part.in !== "document");
        const measure = () => {
          atRest();
          return inside.flatMap(([part]) =>
            findParts(definition, part)
              .filter((element) => element.checkVisibility() && !standsInText(element))
              .map((element) => ({ part, ...sidesOf(element) })),
          );
        };
        for (const variant of all(target)) {
          const { leftToRight } = definition;
          if (
            leftToRight === true ||
            (leftToRight && holds(definition, variant.props, leftToRight))
          ) {
            continue;
          }
          await show(target, variant);
          const before = measure();
          const apart = neighbours();
          await fromRightToLeft(async () => {
            await show(target, variant);
            const after = measure();
            const strange = before.flatMap(({ part, start, end }, index) => {
              const other = after[index];
              const off = other
                ? Math.max(Math.abs(other.start - start), Math.abs(other.end - end))
                : 0;
              return off > 2 ? [`"${part}" is ${Math.round(off)} pixels off`] : [];
            });
            expectNone(
              [...new Set(strange)],
              `with ${variant.name}, parts that do not turn around`,
            );
            const now = neighbours();
            expectNone(
              apart.flatMap(({ words, gap }, index) => {
                const left = now[index]?.gap;
                if (gap === undefined || left === undefined || gap - left <= 1) return [];
                return [
                  `${words} have ${Math.round(left)} pixels between them, not ${Math.round(gap)}`,
                ];
              }),
              `with ${variant.name}, words that lose the room between them`,
            );
          });
        }
      },
    },
    width: {
      requires: definition.ownWidth
        ? "is as wide as what is in it, in a `Stack`, a `Page`, a `Card` and a plain block alike"
        : "is as wide as the room it is given, in a `Stack`, a `Page`, a `Card` and a plain block alike",
      async run(target) {
        const strange: string[] = [];
        for (const around of ["div", "Stack", "Page", "Card"] as const) {
          await mount(target, name, baseProps(suite, target), {
            around: (element, components, functions) => {
              const inside = suite.around ? suite.around(element, components, functions) : element;
              const container = around === "div" ? "div" : (components[around] as ElementType);
              const room = { "data-room": "", style: { inlineSize: 620 } };
              return createElement("div", room, createElement(container, {}, inside));
            },
          });
          await settled();
          const [root] = findParts(definition, "root");
          const parent = root?.parentElement;
          // What lies above the page, or is the page, has nothing to do with this.
          if (!root || !parent?.closest("[data-room]") || name === around) continue;
          const { paddingLeft, paddingRight } = getComputedStyle(parent);
          const padding = Number.parseFloat(paddingLeft) + Number.parseFloat(paddingRight);
          const room = parent.clientWidth - padding;
          const { width } = root.getBoundingClientRect();
          const fills = width > room - 1;
          if (fills === Boolean(definition.ownWidth)) {
            strange.push(`in ${around}: ${Math.round(width)} of ${Math.round(room)} pixels`);
          }
        }
        expectNone(strange, "how wide it is");
      },
    },
    reflow: {
      requires: "fits into a window of 320 pixels with long words, a long name and Chinese",
      async run(target) {
        for (const variant of all(target)) {
          const props = withLongText(suite, baseProps(suite, target), variant.props);
          await show(target, { ...variant, props }, true);
          expectNone(cutOff(), `parts that stick out, with ${variant.name}`);
        }
      },
    },
  };

  /** Renders the first variant in which a part is there and can be used. Otherwise the last one. */
  async function firstWith(
    target: ConformanceTarget,
    part: string,
    usable: (element: HTMLElement) => unknown = available,
  ): Promise<boolean> {
    for (const variant of all(target)) {
      await show(target, variant);
      if (findParts(definition, part).some(usable)) return true;
    }
    return false;
  }

  /** Whether a part is there only with a state, or says something else with it. */
  async function saysIt(target: ConformanceTarget, state: string, on: string, by: string) {
    const is = (element: Element) => element.hasAttribute(`data-${state}`);
    const said = (element: Element) =>
      findParts(definition, by)
        .filter(
          (sign) =>
            !findParts(definition, on).some((one) => one.contains(sign)) || element.contains(sign),
        )
        .map((sign) => {
          const drawn = [...sign.querySelectorAll("path")].map((path) => path.getAttribute("d"));
          return [sign.textContent, ...drawn].join(" ");
        })
        .join(" | ");
    await firstWith(target, on, is);
    const [one] = findParts(definition, on).filter(is);
    if (!one) return false;
    const shown = said(one);
    const without = (element: Element) => !is(element);
    if (!findParts(definition, on).some(without)) await firstWith(target, on, without);
    const [other] = findParts(definition, on).filter(without);
    return other !== undefined && said(other) !== shown;
  }

  return Object.entries({ ...checks, ...movementChecks(suite) }).map(([key, check]) => ({
    id: `${name}/${key}`,
    ...check,
  }));
}

/**
 * Takes a state away from elements, and gives back how to undo it. What a browser draws for an
 * element that is switched off goes with it.
 */
function takeAway(state: string, elements: readonly HTMLElement[]): () => void {
  const attribute = `data-${state}`;
  const own = elements.filter((element) => element.hasAttribute(attribute));
  // What stands around one with the same state shows it for what is in it.
  const having = [...document.querySelectorAll<HTMLElement>(`[${attribute}]`)].filter((element) =>
    own.some((one) => element.contains(one)),
  );
  type Control = HTMLElement & { disabled: boolean };
  const off =
    state === "disabled"
      ? having.flatMap((element) => [
          ...(element.matches(":disabled") ? [element as Control] : []),
          ...element.querySelectorAll<Control>(":disabled"),
        ])
      : [];
  for (const element of having) element.removeAttribute(attribute);
  for (const element of off) element.disabled = false;
  return () => {
    for (const element of having) element.setAttribute(attribute, "");
    for (const element of off) element.disabled = true;
  };
}

/** Not switched off, so that the rules for controls apply. */
function available(element: Element): boolean {
  return (
    element.closest('[data-disabled], :disabled, [aria-disabled="true"]') === null &&
    element.checkVisibility()
  );
}

/**
 * What a part spreads over with something it draws beside its content: a link in a card that takes
 * the presses on the whole of it. The ring can stand around that as well.
 */
function coveredBy(element: HTMLElement): Element[] {
  const isCover = ["::before", "::after"].some((beside) => {
    const { content, position } = getComputedStyle(element, beside);
    return content !== "none" && position === "absolute";
  });
  if (!isCover) return [];
  let around: Element | null = element;
  while (around && getComputedStyle(around).position === "static") around = around.parentElement;
  return around ? [around] : [];
}

/**
 * What has the focus when a part has it: the part, or one element in it that cannot be seen itself,
 * such as the input of a terminal. Undefined while it takes none, as text that fits does not scroll.
 */
function focusTarget(element: HTMLElement): HTMLElement | undefined {
  const canFocus = "a[href], button, input, select, textarea, summary, [tabindex]";
  if (element.matches(canFocus)) return element;
  const inside = [...element.querySelectorAll<HTMLElement>(canFocus)];
  // A part before what only a library knows of.
  const named = inside.filter((inner) => inner.dataset.livery !== undefined);
  const own = inside.filter((inner) => inner.closest("[data-livery]") === element);
  const found = named.length > 0 ? named : own;
  return found.length === 1 ? found[0] : undefined;
}

/** Text and placeholders that are too weak for WCAG 1.4.3. Unavailable controls are left out. */
function weakText(): string[] {
  const weak: string[] = [];
  const measure = (element: Element, text: string, style: CSSStyleDeclaration) => {
    const size = Number.parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    for (const { ink, ground } of paintedText(element, style.color)) {
      const found = contrast(ink, ground);
      const needed = large ? 3 : 4.5;
      if (found < needed) weak.push(`“${text}” has ${found}:1, needs ${needed}:1`);
    }
  };
  const shown = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    // Text for screen readers only is clipped to one pixel.
    return width > 1 && height > 1 && available(element);
  };

  for (const icon of document.querySelectorAll<SVGElement>('[data-livery="icon"]')) {
    if (!shown(icon)) continue;
    for (const { ink, ground } of paintedText(icon, getComputedStyle(icon).color)) {
      const found = contrast(ink, ground);
      if (found < 3) weak.push(`an icon has ${found}:1, needs 3:1`);
    }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent?.trim();
    const element = walker.currentNode.parentElement;
    if (!text || !element || element.matches("script, style, option") || !shown(element)) continue;
    measure(element, text, getComputedStyle(element));
  }
  for (const input of document.querySelectorAll<HTMLInputElement>("input, textarea")) {
    if (!shown(input) || getComputedStyle(input).opacity === "0") continue;
    if (input.value) measure(input, input.value, getComputedStyle(input));
    else if (input.placeholder) {
      measure(input, input.placeholder, getComputedStyle(input, "::placeholder"));
    }
  }
  return weak;
}

/** Where some elements draw, with room for a ring or a shadow around them. */
function areaOf(elements: readonly Element[]): Area {
  const reach = 8;
  const boxes = elements.map((element) => element.getBoundingClientRect());
  return {
    left: Math.min(...boxes.map(({ left }) => left)) - reach,
    top: Math.min(...boxes.map(({ top }) => top)) - reach,
    right: Math.max(...boxes.map(({ right }) => right)) + reach,
    bottom: Math.max(...boxes.map(({ bottom }) => bottom)) + reach,
  };
}

/** As many as a small tick has. Fewer are chance. */
const enoughPixels = 16;

/**
 * What is there for the same reason as a state, and only then, shows the state as well. It can belong
 * to another component that this one is made of: a bar whose button waits.
 */
function signsOf(
  definition: ComponentDefinition,
  state: string,
  having: readonly HTMLElement[],
): ReadonlySet<HTMLElement> {
  const others = Object.values(components).filter(({ name }) => name !== definition.name);
  const signs = [definition, ...others].flatMap((one: ComponentDefinition) => {
    const reasons = statesOf(one).flatMap(([name, { when }]) =>
      name === state && typeof when === "object" ? [JSON.stringify(when)] : [],
    );
    return Object.entries(one.parts)
      .filter(([, { when }]) => reasons.includes(JSON.stringify(when)))
      .flatMap(([part]) => findParts(one, part))
      .filter((sign) => one === definition || having.some((element) => element.contains(sign)));
  });
  return new Set(signs);
}

/** Lets an element draw nothing, and leaves its place to it. Gives what brings it back. */
function hide(element: HTMLElement): () => void {
  const had = element.style.cssText;
  element.style.setProperty("transition", "none", "important");
  element.style.setProperty("opacity", "0", "important");
  return () => {
    element.style.opacity = "";
    // It is back before its transition is. Otherwise it would come slowly, and the next element would
    // seem to be what changes.
    getComputedStyle(element).opacity;
    element.style.cssText = had;
  };
}

/** The elements that leave a gap when they are taken away. Others are there and draw nothing. */
async function drawnOf(elements: readonly HTMLElement[]): Promise<ReadonlySet<Element>> {
  const shown = await picture();
  const drawn = new Set<Element>();
  for (const element of elements) {
    // Elsewhere the browser can draw something anew, such as the round corner of a button.
    const within = areaOf([element, ...element.querySelectorAll("*"), ...coveredBy(element)]);
    const back = hide(element);
    if (changedPixels(shown, await picture(), { within }) > 0) drawn.add(element);
    back();
  }
  return drawn;
}

/** What lies above the page, and has to be told from it. */
const surfaces: ReadonlySet<Family | undefined> = new Set(["overlay", "dialog", "tip", "reading"]);

/**
 * Along each side of an element, how far its edge is from what is outside, by the measure given. A
 * side at the edge of the window is left out.
 */
function edgesOf(
  element: HTMLElement,
  shown: ImageData,
  measure: (one: Rgb, other: Rgb) => number,
): number[] {
  const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
  const [outside, inside] = [3, 3];
  const at = (x: number, y: number) => pixelAt(shown, x, y);
  // Near the middle, because corners can be round.
  const shares = [0.4, 0.5, 0.6];
  const side = (point: (share: number, depth: number) => [x: number, y: number], across = false) =>
    Math.min(
      ...shares.map((share) => {
        const ground = at(...point(share, -outside));
        if (!ground) return Infinity;
        // From one pixel outside on, because an edge between two pixels is drawn on one of them.
        const band = Array.from({ length: inside + 2 }, (_, depth) => point(share, depth - 1));
        // To both sides as well, so that a line of dashes counts.
        const near = band.flatMap(([x, y]) =>
          [-4, -2, 0, 2, 4].map((step) => at(x + (across ? 0 : step), y + (across ? step : 0))),
        );
        return Math.max(0, ...near.map((ink) => (ink ? measure(ink, ground) : 0)));
      }),
    );
  return [
    side((share, depth) => [left + share * width, top + depth]),
    side((share, depth) => [left + share * width, bottom - 1 - depth]),
    side((share, depth) => [left + depth, top + share * height], true),
    side((share, depth) => [right - 1 - depth, top + share * height], true),
  ].filter(Number.isFinite);
}

/** What a screen reader says of a state, where it can say something else than what is seen. */
const heard: Partial<Record<string, string>> = {
  busy: "aria-busy",
  checked: "aria-checked",
  selected: "aria-selected",
  invalid: "aria-invalid",
  disabled: "aria-disabled",
};

function heardOtherwise(element: HTMLElement, state: string): string[] {
  const attribute = heard[state];
  if (!attribute || element.getAttribute(attribute) !== "false") return [];
  return [`is shown on an element with ${attribute}="false"`];
}

/** The sides on which a pointer near the middle of a part does not hit it. */
function missedBy(element: HTMLElement): string[] {
  element.scrollIntoView({ block: "center", inline: "center" });
  const { left, top, width, height } = element.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  const reach = constants.target / 2 - 0.5;
  const frame = element.closest('[data-family="field"]');
  const labels = "labels" in element ? [...(element.labels as NodeListOf<HTMLElement>)] : [];
  const hits = (at: Element | null) =>
    at !== null && [element, frame, ...labels].some((area) => area?.contains(at));
  return Object.entries({
    middle: [x, y],
    above: [x, y - reach],
    below: [x, y + reach],
    left: [x - reach, y],
    right: [x + reach, y],
  } as const).flatMap(([side, [atX, atY]]) =>
    hits(document.elementFromPoint(atX, atY)) ? [] : [side],
  );
}

/** How far an element is from the side where the text begins, and from the other one. */
function sidesOf(element: HTMLElement): { readonly start: number; readonly end: number } {
  const { left, right } = element.getBoundingClientRect();
  const rest = document.documentElement.clientWidth - right;
  return document.documentElement.dir === "rtl"
    ? { start: rest, end: left }
    : { start: left, end: rest };
}

/** In a line of text, where the letters decide which way it runs. */
const standsInText = (element: Element) => getComputedStyle(element).display.startsWith("inline");

async function fromRightToLeft(callback: () => Promise<void>): Promise<void> {
  const before = document.documentElement.dir;
  document.documentElement.dir = "rtl";
  try {
    await callback();
  } finally {
    document.documentElement.dir = before;
  }
}

/** What reaches over the edge of the window, unless something around it scrolls or cuts. */
function cutOff(): string[] {
  const cut = (element: Element | null): boolean =>
    element !== null &&
    element !== document.body &&
    (getComputedStyle(element).overflowX !== "visible" || cut(element.parentElement));
  return [...document.body.querySelectorAll<HTMLElement>("*")]
    .filter((element) => {
      const { left, right, width, height } = element.getBoundingClientRect();
      // What is there for assistive technology or for a form is one pixel large. Nobody sees it.
      const seen = width > 1 && height > 1;
      return seen && (left < -0.5 || right > narrowWindow + 0.5);
    })
    .filter((element) => !cut(element.parentElement))
    .map((element) => element.dataset.livery ?? element.tagName.toLowerCase());
}
