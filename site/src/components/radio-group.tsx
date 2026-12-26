import { Field, RadioGroup } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const answers = [
  { id: "wait", label: "Wait", description: "The run goes on when a machine is free." },
  { id: "move", label: "换一台机器", description: "在另一台机器上重新开始，已完成的部分会丢失。" },
  { id: "stop", label: "Stop", description: "No run can be stopped now.", disabled: true },
] as const;
const places = [
  {
    id: "cloud",
    label: "In the cloud",
    description: "Ready in a minute, paid by the hour.",
    icon: "cloud",
  },
  {
    id: "own",
    label: "On your own machine",
    description: "You install an agent on it, and it needs a way out to the internet.",
    icon: "machine",
  },
  {
    id: "container",
    label: "In a container",
    description: "Not in this region yet.",
    icon: "container",
    disabled: true,
  },
] as const;
const short = [
  { id: "me", label: "Only me" },
  { id: "team", label: "My team" },
  { id: "all", label: "Everybody" },
] as const;

export const examples: readonly Example[] = [
  {
    title: "A question in a form",
    Show: () => (
      <Field label="When the machine is needed" help="It can be changed while a run waits.">
        <RadioGroup items={answers} defaultValue="wait" />
      </Field>
    ),
  },
  {
    title: "The one choice of a page",
    Show: () => (
      <Field label="Where the new server runs">
        <RadioGroup items={places} defaultValue="own" emphasis="normal" />
      </Field>
    ),
  },
  {
    title: "Nothing picked, and not accepted",
    Show: () => (
      <Field label="Who can see it" error="Choose who can see it." required>
        <RadioGroup items={short} />
      </Field>
    ),
  },
  {
    title: "Read-only, and not available",
    Show: () => (
      <>
        <RadioGroup label="Read-only" items={short} defaultValue="team" readOnly />
        <RadioGroup label="Not available" items={short} defaultValue="team" disabled />
      </>
    ),
  },
];
