import {
  Archive,
  Bird,
  Copy as CopyIcon,
  Ellipsis,
  Pause,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Band } from "../components/band";
import { Button, type ButtonKind, IconButton } from "../components/button";
import { BarChart, LineChart } from "../components/charts";
import { Checkbox, RadioGroup, SegmentedControl, Slider, Switch } from "../components/choice";
import { CommandPalette } from "../components/command-palette";
import { DateField } from "../components/date-field";
import { Confirm, Dialog } from "../components/dialog";
import {
  CodeField,
  Field,
  NumberField,
  PasswordField,
  Search,
  TextArea,
  TextField,
} from "../components/field";
import { FileField } from "../components/file-field";
import { Heartbeat } from "../components/heartbeat";
import { Kbd } from "../components/kbd";
import { Mark } from "../components/mark";
import { Menu } from "../components/menu";
import { Meter, Progress } from "../components/meter";
import { Counts, Figures } from "../components/numbers";
import { People, Person } from "../components/person";
import { Popover } from "../components/popover";
import {
  BackLink,
  Callout,
  Copy,
  Disclosure,
  Empty,
  Facts,
  Panel,
  Skeleton,
  Timeline,
} from "../components/record";
import { Combobox, Select } from "../components/select";
import { State, type Tone } from "../components/state";
import { Name, Pagination, Table } from "../components/table";
import { Tabs } from "../components/tabs";
import { Tag, Tags } from "../components/tag";
import { toast } from "../components/toast";
import { Tooltip } from "../components/tooltip";

/**
 * Every component of Ledger in every state, on one page. The checks go through it, and it shows what a
 * change of a value does. It is not part of the example application.
 */
const kinds: ButtonKind[] = ["main", "plain", "quiet", "danger"];
const tones: Tone[] = ["success", "warning", "danger", "info", "neutral"];
const hues = [262, 230, 200, 165, 75, 45, 335, 300];
const names = [
  "Amara Okonkwo",
  "Pavel Drozd",
  "林若溪",
  "Chloe Marchetti",
  "Søren Bakke",
  "Leila Farahani",
];
const options = ["Wool", "Down", "Fleece", "Silk"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const start = Date.UTC(2026, 10, 1);
const hour = 3_600_000;
const time = (at: number) => new Date(at).toISOString().slice(11, 16);

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <Panel title={title}>
    <div className="ledger-parts">{children}</div>
  </Panel>
);

export function Parts() {
  const [on, setOn] = useState(true);
  const [choice, setChoice] = useState("down");
  const [person, setPerson] = useState<string | null>(null);
  const [count, setCount] = useState<string | null>("good");
  const [number, setNumber] = useState<number | null>(12);
  const [level, setLevel] = useState(40);
  const [words, setWords] = useState("");
  const [code, setCode] = useState("");
  const [day, setDay] = useState<Date | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [tab, setTab] = useState("one");
  const [open, setOpen] = useState<"dialog" | "confirm" | "palette" | null>(null);
  const close = () => setOpen(null);
  return (
    <main className="ledger-parts-page">
      <h1>Parts of Ledger</h1>
      <Part title="Button">
        {kinds.map((kind) => (
          <Button key={kind} kind={kind} icon={Plus}>
            {kind}
          </Button>
        ))}
        <Button disabled>disabled</Button>
        <Button busy>busy</Button>
        <Button small icon={Pencil}>
          small
        </Button>
        <IconButton label="Star" icon={Star} />
        <IconButton edged label="Archive" icon={Archive} />
        <Menu
          trigger={<IconButton edged label="More actions" icon={Ellipsis} />}
          entries={[
            { label: "Duplicate", icon: CopyIcon, onChoose: () => toast("Duplicated") },
            { label: "Pause", icon: Pause, disabled: true, onChoose: () => undefined },
            "line",
            { label: "Remove", icon: Trash2, danger: true, onChoose: () => setOpen("confirm") },
          ]}
        />
        <Popover trigger={<Button>Popover</Button>} label="Popover">
          <Field label="Note">
            <TextField value={words} onChange={setWords} />
          </Field>
        </Popover>
        <Tooltip words="Opens the dialog">
          <Button onClick={() => setOpen("dialog")}>Dialog</Button>
        </Tooltip>
        <Button onClick={() => setOpen("confirm")}>Confirm</Button>
        <Button onClick={() => setOpen("palette")}>Palette</Button>
        <Button
          onClick={() => toast("Saved", { undo: { label: "Undo", onUndo: () => undefined } })}
        >
          Message
        </Button>
        <Button onClick={() => toast("Could not be saved", { tone: "danger" })}>Fault</Button>
        <Kbd>⌘K</Kbd>
        <BackLink to="/">Back</BackLink>
      </Part>
      <Panel title="Fields">
        <div className="ledger-parts-fields">
          <Field label="Text" help="Help under a field.">
            <TextField value={words} onChange={setWords} placeholder="Placeholder" />
          </Field>
          <Field label="With an error" error="Enter a name.">
            <TextField value={words} onChange={setWords} />
          </Field>
          <Field label="Disabled">
            <TextField value="Cannot be changed" onChange={setWords} disabled />
          </Field>
          <Field label="Code">
            <TextField code value="GLA-06" onChange={setWords} />
          </Field>
          <Field label="Number">
            <NumberField value={number} onChange={setNumber} min={0} max={100} unit="hours" />
          </Field>
          <Field label="Password">
            <PasswordField value={words} onChange={setWords} showLabel="Show password" />
          </Field>
          <Field label="One of a few" group>
            <Select value={choice} onChange={setChoice} options={options} />
          </Field>
          <Field label="One of many">
            <Combobox
              value={person}
              onChange={setPerson}
              options={names.map((name) => ({
                value: name,
                label: name,
                lead: <Person name={name} short />,
              }))}
              placeholder="Search"
              empty="Nothing found"
              openLabel="Open the list"
            />
          </Field>
          <Field label="Day" group>
            <DateField
              value={day}
              onChange={setDay}
              write={(value) => value.toISOString().slice(0, 10)}
              placeholder="Choose a day"
              today={new Date(start)}
            />
          </Field>
          <Field label="Search">
            <Search label="Search parts" value={words} onChange={setWords} />
          </Field>
          <Field label="Code from a message">
            <CodeField value={code} onChange={setCode} place={(index) => `Digit ${index} of 6`} />
          </Field>
          <Field label="Level" group>
            <Slider
              value={level}
              onChange={setLevel}
              min={0}
              max={100}
              words={(value) => `${value}%`}
              label="Level"
            />
          </Field>
          <Field label="Longer text">
            <TextArea value={words} onChange={setWords} />
          </Field>
          <Field label="Files" group>
            <FileField
              files={files}
              onChange={setFiles}
              action="Choose files"
              drop="or drop them here"
              removeLabel={(name) => `Remove ${name}`}
            />
          </Field>
        </div>
      </Panel>
      <Part title="Choices">
        <Checkbox checked={on} onChange={setOn} label="Checked" />
        <Checkbox checked={false} partly onChange={setOn} label="Partly" />
        <Checkbox
          checked={!on}
          onChange={(value) => setOn(!value)}
          label="With help"
          help="A sentence about it."
        />
        <Switch checked={on} onChange={setOn} label="Switch" />
        <RadioGroup
          value={choice}
          onChange={setChoice}
          options={options.slice(0, 3)}
          label="Material"
        />
        <SegmentedControl value={choice} onChange={setChoice} options={options} label="Material" />
        <SegmentedControl
          small
          value={choice}
          onChange={setChoice}
          options={options}
          label="Material, small"
        />
      </Part>
      <Part title="Kinds, people and states">
        {hues.map((hue) => (
          <Mark key={hue} icon={Bird} hue={hue} />
        ))}
        <Mark icon={Bird} />
        <Mark icon={Bird} hue={45} size="large" />
        {names.map((name) => (
          <Person key={name} name={name} />
        ))}
        <Person name="Report writer" program />
        <People names={names} />
        {tones.map((tone) => (
          <State key={tone} tone={tone} label={tone} />
        ))}
        <State tone="info" label="live" live />
        <State tone="success" label="only a dot" dot />
        <Tags>
          <Tag>Sea ice</Tag>
          <Tag>Fire team</Tag>
        </Tags>
        <Copy value="GLA-01" label="Copy" copied="Copied" />
      </Part>
      <Counts
        label="By state"
        chosen={count}
        onChoose={setCount}
        counts={[
          { key: "good", label: "Good", value: 128, tone: "success" },
          { key: "slow", label: "Slow", value: 4, tone: "warning" },
          { key: "bad", label: "Bad", value: 1, tone: "danger" },
          { key: "new", label: "New", value: 9, tone: "info" },
          { key: "none", label: "None", value: 0 },
        ]}
      />
      <Panel flush>
        <Figures
          figures={[
            { label: "Plain", value: "61,400", unit: "litres", note: "of 240,000" },
            { label: "Low", value: "12%", tone: "warning" },
            { label: "Out", value: "0", tone: "danger" },
          ]}
        />
      </Panel>
      <Panel title="Time and amounts">
        <div className="ledger-parts-stack">
          <Heartbeat
            large
            label="Two days"
            ends={["1 Nov", "Now"]}
            beats={Array.from({ length: 96 }, (_, index) => ({
              id: index,
              tone:
                index === 40
                  ? "wrong"
                  : index % 31 === 7
                    ? "partly"
                    : index < 6
                      ? "none"
                      : index > 88
                        ? "paused"
                        : "fine",
              words: `${index}`,
            }))}
          />
          <Band
            label="A year"
            bars={Array.from({ length: 180 }, (_, index) => ({
              id: index,
              share: (1 + Math.sin(index / 28)) / 2,
              words: `Day ${index + 1}`,
            }))}
            ticks={[
              { at: 0, label: "Jan" },
              { at: 90, label: "Apr" },
            ]}
            now={{ at: 120, label: "Now" }}
          />
          <Meter value={0.62} limit={0.3} label="Level" words="62 of 100" />
          <Meter value={0.22} limit={0.3} tone="warning" label="Low level" words="22 of 100" />
          <Progress value={0.4} label="Sending" />
          <Progress value={null} label="Waiting" />
          <LineChart
            label="Six lines"
            times={Array.from({ length: 49 }, (_, index) => start + index * hour)}
            series={["One", "Two", "Three", "Four", "Five", "Six"].map((label, line) => ({
              key: label,
              label,
              values: Array.from(
                { length: 49 },
                (_, index) => 10 + line * 6 + Math.sin(index / 5 + line) * 2,
              ),
            }))}
            gaps={[{ from: start + 20 * hour, to: start + 23 * hour }]}
            gapLabel="No values"
            write={(value) => value.toFixed(0)}
            writeTime={time}
            writeTick={time}
          />
          <BarChart
            label="Two parts"
            parts={["Day", "Night"]}
            bars={Array.from({ length: 24 }, (_, index) => ({
              from: start + index * hour,
              values: [30 + ((index * 7) % 20), 10 + ((index * 3) % 9)],
            }))}
            write={(value) => value.toFixed(0)}
            writeTime={time}
            writeTick={time}
          />
        </div>
      </Panel>
      <Panel title="List" flush>
        <Table
          label="Parts"
          rows={names.map((name, index) => ({ name, index }))}
          rowId={(one) => one.name}
          columns={[
            {
              key: "name",
              label: "Name",
              sort: (one) => one.name,
              cell: (one) => (
                <Name
                  name={one.name}
                  note={`Row ${one.index + 1}`}
                  state={
                    <State
                      tone={tones[one.index % 5] ?? "neutral"}
                      label={tones[one.index % 5] ?? ""}
                    />
                  }
                />
              ),
            },
            {
              key: "number",
              label: "Number",
              align: "end",
              phone: "beside",
              sort: (one) => one.index,
              cell: (one) => one.index * 120,
            },
          ]}
          unfold={{
            label: (one) => one.name,
            content: (one) => <Facts facts={[{ label: "Row", value: one.index + 1 }]} />,
          }}
          actions={() => <IconButton label="Edit" icon={Pencil} />}
        />
        <Pagination
          words="1–6 of 48"
          previousLabel="Previous page"
          nextLabel="Next page"
          onNext={() => undefined}
        />
      </Panel>
      <Tabs
        label="Tabs"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "one", label: "First", content: <p>What the first tab holds.</p> },
          { value: "two", label: "Second", count: 3, content: <p>What the second tab holds.</p> },
        ]}
      />
      <Callout>Something to know.</Callout>
      <Callout tone="warning">Something to look at.</Callout>
      <Callout tone="danger" action={<Button>Try again</Button>}>
        Something went wrong.
      </Callout>
      <Panel title="A record">
        <Facts
          line
          facts={[
            { label: "Place", value: "North ridge" },
            { label: "Lead", value: <Person name="Pavel Drozd" /> },
          ]}
        />
        <Facts
          facts={[
            { label: "Interval", value: "10 min" },
            { label: "Started", value: "22 October 2025" },
          ]}
        />
        <Timeline
          entries={tones.map((tone, index) => ({
            id: tone,
            time: `1${index}:00`,
            what: `Entry ${index + 1}`,
            detail: "What came of it",
            tone,
            who: names[index],
          }))}
        />
        <Disclosure title="More" note="closed until it is asked for">
          What few people need.
        </Disclosure>
      </Panel>
      <Panel flush>
        <Skeleton rows={3} label="Loading" />
        <Empty
          icon={Bird}
          title="Nothing here"
          what="One sentence says what will be here."
          action={<Button icon={Plus}>Add one</Button>}
        />
      </Panel>
      <Dialog
        open={open === "dialog"}
        onClose={close}
        title="Dialog"
        note="A note under the title."
        foot={
          <Button kind="main" onClick={close}>
            Done
          </Button>
        }
      >
        What the dialog holds.
      </Dialog>
      <Confirm
        open={open === "confirm"}
        onClose={close}
        title="Remove this part?"
        what="It cannot be brought back."
        confirm="Remove"
        cancel="Cancel"
        onConfirm={() => toast("Removed")}
      />
      <CommandPalette
        open={open === "palette"}
        onClose={close}
        label="Palette"
        placeholder="Search"
        empty="Nothing found"
        groups={[
          {
            heading: "Parts",
            entries: options.map((one) => ({
              id: one.value,
              label: one.label,
              onChoose: () => toast(one.label),
            })),
          },
        ]}
      />
    </main>
  );
}
