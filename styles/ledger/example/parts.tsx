import {
  daylight,
  type Experiment,
  experiments,
  format,
  hour,
  href,
  now,
  people,
  text,
} from "@openlinkos/livery-example";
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
import { Fragment, type ReactNode, useState } from "react";
import { Band } from "../components/band";
import { Button, type ButtonKind, ButtonLink, IconButton } from "../components/button";
import { BarChart, LineChart } from "../components/charts";
import { Checkbox, RadioGroup, SegmentedControl, Slider, Switch } from "../components/choice";
import { CodeBlock, CodeWord, CopyCode } from "../components/code";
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
import { Gallery } from "../components/gallery";
import { Glide } from "../components/glide";
import { Heartbeat } from "../components/heartbeat";
import { Kbd } from "../components/kbd";
import { Link } from "../components/link";
import { Mark } from "../components/mark";
import { Menu } from "../components/menu";
import { Meter, Progress } from "../components/meter";
import { Counts, Figures } from "../components/numbers";
import { People, Person } from "../components/person";
import { Popover } from "../components/popover";
import { Prose, ProseHeading, ProseTable } from "../components/prose";
import {
  BackLink,
  Beside,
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
import { Stage } from "../components/stage";
import { State, type Tone } from "../components/state";
import { Steps } from "../components/steps";
import { Swatch } from "../components/swatch";
import { BulkBar, Name, Pagination, Table } from "../components/table";
import { Tabs } from "../components/tabs";
import { Tag, Tags } from "../components/tag";
import { toast } from "../components/toast";
import { Tooltip } from "../components/tooltip";
import { DocumentPage } from "../recipes/document-page";
import { StationMark } from "./brand";
import { calendar } from "./calendar";
import { experimentTones, fieldKinds } from "./kinds";

const kinds: { kind: ButtonKind; words: string }[] = [
  { kind: "main", words: "Add experiment" },
  { kind: "plain", words: "Edit" },
  { kind: "quiet", words: "Undo" },
  { kind: "danger", words: "Remove" },
];
const tones: { tone: Tone; words: string }[] = [
  { tone: "success", words: "Recording" },
  { tone: "warning", words: "Gaps" },
  { tone: "danger", words: "Stopped" },
  { tone: "info", words: "In the air" },
  { tone: "neutral", words: "Paused" },
];
const hues = [262, 230, 200, 165, 75, 45, 335, 300];
const names = people.slice(0, 6).map((one) => one.name);
const materials = ["Wool", "Down", "Fleece", "Silk"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const start = now - 48 * hour;
const time = (at: number) => format.time(at);
/** What a button of an example does: it says that it was pressed. */
const say = (words: string) => () => toast(words);

const Row = ({ children }: { children: ReactNode }) => (
  <div className="ledger-parts">{children}</div>
);
const Fields = ({ children }: { children: ReactNode }) => (
  <div className="ledger-parts-fields">{children}</div>
);

/** One component in its states. `alone` is set when nothing else is on the page, and what lies over a page is open then. */
type Sample = (props: { alone: boolean }) => ReactNode;

function LinkSample() {
  return (
    <p>
      Flights depend on the <Link to="/weather">weather</Link> on the ice.
    </p>
  );
}
function ButtonSample() {
  return (
    <Row>
      {kinds.map(({ kind, words }) => (
        <Button key={kind} kind={kind} onClick={say(words)}>
          {words}
        </Button>
      ))}
      <Button icon={Plus} onClick={say("With an icon")}>
        With an icon
      </Button>
      <Button small icon={Pencil} onClick={say("Small")}>
        Small
      </Button>
      <Button disabled>Disabled</Button>
      <Button busy>Busy</Button>
      <ButtonLink to="/flights">Goes to a page</ButtonLink>
    </Row>
  );
}
function IconButtonSample() {
  return (
    <Row>
      <IconButton label="Star" icon={Star} onClick={say("Star")} />
      <IconButton edged label="Archive" icon={Archive} onClick={say("Archive")} />
      <IconButton edged disabled label="Not now" icon={Archive} />
    </Row>
  );
}
function MenuSample() {
  return (
    <div data-press>
      <Menu
        align="start"
        trigger={<IconButton edged label="More actions" icon={Ellipsis} />}
        entries={[
          { label: "Duplicate", icon: CopyIcon, onChoose: () => toast("Duplicated") },
          { label: "Pause", icon: Pause, disabled: true, onChoose: say("Paused") },
          "line",
          { label: "Remove", icon: Trash2, danger: true, onChoose: () => toast("Removed") },
        ]}
      />
    </div>
  );
}
function SegmentedControlSample() {
  const [value, setValue] = useState("down");
  return (
    <Row>
      <SegmentedControl value={value} onChange={setValue} options={materials} label="Material" />
      <SegmentedControl
        small
        value={value}
        onChange={setValue}
        options={materials}
        label="Material, small"
      />
    </Row>
  );
}
function TabsSample() {
  const [value, setValue] = useState("readings");
  return (
    <Tabs
      label="About the experiment"
      value={value}
      onChange={setValue}
      tabs={[
        { value: "readings", label: "Readings", content: <p>One reading every ten minutes.</p> },
        { value: "visits", label: "Visits", count: 3, content: <p>Three visits this season.</p> },
      ]}
    />
  );
}
function CommandPaletteSample({ alone }: { alone: boolean }) {
  const [open, setOpen] = useState(alone);
  return (
    <>
      <Row>
        <Button onClick={() => setOpen(true)}>Search everything</Button>
      </Row>
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        label={text.search}
        placeholder={text.palette.placeholder}
        empty={text.palette.empty}
        groups={[
          {
            heading: text.palette.experiments,
            entries: experiments.slice(0, 5).map((one) => ({
              id: one.id,
              label: one.name,
              note: one.code,
              icon: fieldKinds[one.field].icon,
              onChoose: () => toast(one.name),
            })),
          },
        ]}
      />
    </>
  );
}
function FieldSample() {
  const [name, setName] = useState("");
  return (
    <Fields>
      <Field label="Name" help="It stands on the instrument as well.">
        <TextField value={name} onChange={setName} />
      </Field>
      <Field label="Name" error="Enter a name.">
        <TextField value={name} onChange={setName} />
      </Field>
    </Fields>
  );
}
function TextFieldSample() {
  const [name, setName] = useState("Firn temperature");
  const [place, setPlace] = useState("");
  const [code, setCode] = useState("GLA-01");
  return (
    <Fields>
      <Field label="Name">
        <TextField value={name} onChange={setName} />
      </Field>
      <Field label="Place">
        <TextField value={place} onChange={setPlace} placeholder="Borehole camp" />
      </Field>
      <Field label="Code">
        <TextField code value={code} onChange={setCode} />
      </Field>
      <Field label="Station">
        <TextField value="Fulmar" onChange={setName} disabled />
      </Field>
    </Fields>
  );
}
function TextAreaSample() {
  const [words, setWords] = useState("The cable at 40 metres is new since October.");
  return (
    <Fields>
      <Field label="Note">
        <TextArea value={words} onChange={setWords} />
      </Field>
    </Fields>
  );
}
function NumberFieldSample() {
  const [value, setValue] = useState<number | null>(12);
  const [sum, setSum] = useState<number | null>(1200);
  return (
    <Fields>
      <Field label="Interval">
        <NumberField
          value={value}
          onChange={setValue}
          min={0}
          max={100}
          unit="hours"
          steps={text.steps}
        />
      </Field>
      <Field label="Freight">
        <NumberField value={sum} onChange={setSum} min={0} step={100} sign="€" steps={text.steps} />
      </Field>
    </Fields>
  );
}
function PasswordFieldSample() {
  const [value, setValue] = useState("a long password");
  return (
    <Fields>
      <Field label="Password">
        <PasswordField value={value} onChange={setValue} showLabel="Show password" />
      </Field>
    </Fields>
  );
}
function CodeFieldSample() {
  const [value, setValue] = useState("204");
  return (
    <Field label="Code from the message">
      <CodeField value={value} onChange={setValue} place={(index) => `Digit ${index} of 6`} />
    </Field>
  );
}
function DateFieldSample() {
  const [day, setDay] = useState<Date | null>(null);
  return (
    <Fields>
      <div data-press>
        <Field label="Begins" group>
          <DateField
            value={day}
            onChange={setDay}
            write={(value) => format.longDate(value.getTime())}
            placeholder="Choose a day"
            today={new Date(now)}
            locale={calendar}
          />
        </Field>
      </div>
    </Fields>
  );
}
function FileFieldSample() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <Fields>
      <Field label="Readings" group>
        <FileField
          files={files}
          onChange={setFiles}
          action="Choose files"
          drop="or drop them here"
          removeLabel={(name) => `Remove ${name}`}
        />
      </Field>
    </Fields>
  );
}
function SearchSample() {
  const [words, setWords] = useState("");
  return (
    <Fields>
      <Search label={text.experiments.search} value={words} onChange={setWords} />
    </Fields>
  );
}
function SelectSample() {
  const [value, setValue] = useState("down");
  return (
    <Fields>
      <div data-press>
        <Field label="Material" group>
          <Select value={value} onChange={setValue} options={materials} />
        </Field>
      </div>
    </Fields>
  );
}
function ComboboxSample() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Fields>
      <div data-press>
        <Field label="Lead">
          <Combobox
            value={value}
            onChange={setValue}
            options={names.map((name) => ({
              value: name,
              label: name,
              lead: <Person name={name} short />,
            }))}
            placeholder={text.search}
            empty={text.palette.empty}
            openLabel={text.frame.open}
          />
        </Field>
      </div>
    </Fields>
  );
}
function CheckboxSample() {
  const [on, setOn] = useState(true);
  const [rows, setRows] = useState<boolean | null>(null);
  return (
    <Row>
      <Checkbox checked={on} onChange={setOn} label="Wake the leader" />
      <Checkbox
        checked={rows === true}
        partly={rows === null}
        onChange={setRows}
        label="Some of the rows"
      />
      <Checkbox
        checked={!on}
        onChange={(value) => setOn(!value)}
        label="Daily report"
        help="Sent at 07:00."
      />
    </Row>
  );
}
function RadioGroupSample() {
  const [value, setValue] = useState("always");
  return (
    <RadioGroup
      label="Announcements"
      value={value}
      onChange={setValue}
      options={[
        { value: "always", label: "At any hour" },
        {
          value: "day",
          label: "Not from 22:00 to 07:00",
          help: "A missed radio check is announced at any hour.",
        },
      ]}
    />
  );
}
function SwitchSample() {
  const [on, setOn] = useState(true);
  return (
    <Row>
      <Switch checked={on} onChange={setOn} label="Public page" />
      <Switch checked={!on} onChange={(value) => setOn(!value)} label="Live weather on it" />
    </Row>
  );
}
function SliderSample() {
  const [value, setValue] = useState(25);
  return (
    <Fields>
      <Field label="Largest wind for a flight" group>
        <Slider
          value={value}
          onChange={setValue}
          min={0}
          max={60}
          words={(now) => `${now} knots`}
          label="Largest wind for a flight"
        />
      </Field>
    </Fields>
  );
}
/** Rows without a page of their own. Each opens a dialog. */
function RowsWithoutPage() {
  const teams = Object.entries(text.team.teams).map(([key, name]) => ({
    name,
    members: people.filter((one) => one.team === key),
  }));
  const [open, setOpen] = useState<(typeof teams)[number] | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  return (
    <Panel flush>
      <Table
        label={text.team.columns.team}
        rows={teams}
        rowId={(one) => one.name}
        columns={[
          {
            key: "name",
            label: text.team.columns.team,
            cell: (one) => <Name name={one.name} onOpen={() => setOpen(one)} />,
          },
          {
            key: "members",
            label: "People",
            align: "end",
            phone: "beside",
            cell: (one) => one.members.length,
          },
          {
            key: "share",
            label: "Of all people",
            width: "40%",
            phone: "line",
            // A drawing of the project's own, which needs the width of the row on a phone.
            cell: (one) => (
              <svg width="100%" height="8" aria-hidden="true">
                <rect width="100%" height="8" rx="2" fill="var(--well)" />
                <rect
                  width={`${(100 * one.members.length) / people.length}%`}
                  height="8"
                  rx="2"
                  fill="var(--data-1)"
                />
              </svg>
            ),
          },
        ]}
        onOpen={setOpen}
        chosen={{
          ids: ticked,
          onChange: setTicked,
          allLabel: "All teams",
          label: (one) => one.name,
        }}
      />
      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.name ?? ""}
        closeLabel={text.close}
      >
        <People names={open?.members.map((one) => one.name) ?? []} />
      </Dialog>
    </Panel>
  );
}
function TableSample() {
  return (
    <div className="ledger-parts-stack">
      <ExperimentRows />
      <RowsWithoutPage />
    </div>
  );
}
function ExperimentRows() {
  return (
    <Panel flush>
      <Table
        label="Experiments"
        rows={experiments.slice(0, 5)}
        rowId={(one) => one.id}
        columns={[
          {
            key: "name",
            label: text.experiments.columns.name,
            sort: (one) => one.name,
            cell: (one) => (
              <Name
                name={one.name}
                mark={<Mark {...fieldKinds[one.field]} />}
                note={`${one.code} · ${one.place}`}
                state={
                  <State
                    tone={experimentTones[one.state]}
                    label={text.experiments.states[one.state]}
                    dot={one.state === "recording"}
                  />
                }
              />
            ),
          },
          {
            key: "every",
            label: text.experiments.columns.every,
            align: "end",
            phone: "beside",
            sort: (one) => one.every,
            cell: (one) => `${one.every} min`,
          },
        ]}
        unfold={{
          label: (one) => one.name,
          content: (one) => <Facts facts={[{ label: "Place", value: one.place }]} />,
        }}
        actions={(one) => (
          <IconButton label={`Edit ${one.name}`} icon={Pencil} onClick={say(`Edit ${one.name}`)} />
        )}
      />
    </Panel>
  );
}
function BulkBarSample() {
  const [count, setCount] = useState(3);
  return (
    <div className="ledger-parts-under">
      {count === 0 && <Button onClick={() => setCount(3)}>Tick three rows</Button>}
      <BulkBar
        count={count}
        words={(ticked) => `${ticked} ticked`}
        clearLabel="Clear"
        onClear={() => setCount(0)}
      >
        <Button
          small
          icon={Pause}
          onClick={() => {
            setCount(0);
            toast("Paused");
          }}
        >
          Pause
        </Button>
      </BulkBar>
    </div>
  );
}
function PaginationSample() {
  const [page, setPage] = useState(0);
  return (
    <Pagination
      words={`${page * 50 + 1}–${Math.min(284, page * 50 + 50)} of 284`}
      previousLabel={text.frame.previous}
      nextLabel={text.frame.next}
      onPrevious={page > 0 ? () => setPage(page - 1) : undefined}
      onNext={page < 5 ? () => setPage(page + 1) : undefined}
    />
  );
}
function MarkSample() {
  return (
    <Row>
      {hues.map((hue) => (
        <Mark key={hue} icon={Bird} hue={hue} />
      ))}
      <Mark icon={Bird} />
      <Mark icon={Bird} hue={45} size="large" />
    </Row>
  );
}
function PersonSample() {
  return (
    <Row>
      {names.slice(0, 4).map((name) => (
        <Person key={name} name={name} />
      ))}
      <Person name="Report writer" program />
    </Row>
  );
}
function StateSample() {
  return (
    <Row>
      {tones.map(({ tone, words }) => (
        <State key={tone} tone={tone} label={words} />
      ))}
      <State tone="info" label="Sending" live />
      <State tone="success" label="Recording, only the dot" dot />
    </Row>
  );
}
function TagSample() {
  return (
    <Tags>
      <Tag>Sea ice</Tag>
      <Tag>Fire team</Tag>
    </Tags>
  );
}
function CountsSample() {
  const [chosen, setChosen] = useState<string | null>("recording");
  const states = Object.entries(text.experiments.states) as [Experiment["state"], string][];
  return (
    <Counts
      label="By state"
      chosen={chosen}
      onChoose={setChosen}
      counts={states.map(([key, label]) => ({
        key,
        label,
        value: experiments.filter((one) => one.state === key).length,
        tone: experimentTones[key],
      }))}
    />
  );
}
function FiguresSample() {
  return (
    <Panel flush>
      <Figures
        figures={[
          { label: "Diesel", value: "61,400", unit: "litres", note: "of 240,000" },
          { label: "Coffee", value: "12%", tone: "warning" },
          { label: "Oil filters", value: "0", tone: "danger" },
          { label: "Power", value: "87,300", unit: "kilowatt hours", note: "in 30 days" },
        ]}
      />
    </Panel>
  );
}
function MeterSample() {
  return (
    <div className="ledger-parts-stack">
      <Meter value={0.62} limit={0.3} label="Water" words="62 of 100" />
      <Meter value={0.22} limit={0.3} tone="warning" label="Diesel" words="22 of 100" />
    </div>
  );
}
function ProgressSample() {
  return (
    <div className="ledger-parts-stack">
      <Progress value={0.4} label="Sending the readings" />
      <Progress value={null} label="Waiting for the satellite" />
    </div>
  );
}
function LineChartSample() {
  const lines = ["10 m", "20 m", "30 m", "40 m", "50 m", "60 m"];
  return (
    <LineChart
      label="Temperature by depth"
      times={Array.from({ length: 49 }, (_, index) => start + index * hour)}
      series={lines.map((label, line) => ({
        key: label,
        label,
        values: Array.from(
          { length: 49 },
          (_, index) => -34 + line * 2.4 + Math.sin(index / 5 + line) * 0.8,
        ),
      }))}
      gaps={[{ from: start + 20 * hour, to: start + 23 * hour }]}
      gapLabel="No readings"
      write={(value) => value.toFixed(0)}
      writeTime={time}
      writeTick={time}
    />
  );
}
function BarChartSample() {
  return (
    <BarChart
      label="Power, last 24 hours"
      parts={["Diesel", "Wind"]}
      bars={Array.from({ length: 24 }, (_, index) => ({
        from: start + (index + 24) * hour,
        values: [30 + ((index * 7) % 20), 10 + ((index * 3) % 9)],
      }))}
      write={(value) => value.toFixed(0)}
      writeTime={time}
      writeTick={time}
    />
  );
}
function FactsSample() {
  return (
    <div className="ledger-parts-stack">
      <Facts
        line
        facts={[
          { label: "Place", value: "North ridge" },
          { label: "Lead", value: <Person name={names[1] ?? ""} /> },
        ]}
      />
      <Facts
        facts={[
          { label: "Interval", value: "10 min" },
          { label: "Started", value: "22 October 2025" },
        ]}
      />
      <Facts
        wide
        facts={text.public.lifeFacts.slice(2).map(([label, value]) => ({ label, value }))}
      />
    </div>
  );
}
function TimelineSample() {
  return (
    <Timeline
      entries={[
        { id: 1, time: "06:12", what: "Stopped", detail: "No power", tone: "danger" },
        { id: 2, time: "05:40", what: "Gaps", detail: "4 readings missing", tone: "warning" },
        { id: 3, time: "Yesterday", what: "Battery changed", tone: "neutral", who: names[2] },
      ]}
    />
  );
}
function StepsSample() {
  const steps = Object.entries(text.orders.states).slice(0, 6);
  const [at, setAt] = useState(3);
  return (
    <div className="ledger-parts-stack">
      <Steps
        label={text.orders.course}
        current={steps[at]?.[0] ?? ""}
        steps={steps.map(([key, label], index) => ({
          key,
          label,
          time: index <= at ? format.date(now - (at - index) * 72 * hour) : undefined,
        }))}
      />
      <Row>
        <Button onClick={() => setAt(at < steps.length - 1 ? at + 1 : 0)}>
          {at < steps.length - 1 ? text.orders.moveOn : "Begin again"}
        </Button>
      </Row>
    </div>
  );
}
function TurnSample() {
  const order = experiments.slice(0, 5).map((one) => `/experiments/${one.id}`);
  return (
    <Row>
      <Beside
        order={order}
        current={order[1] ?? ""}
        previousLabel={text.frame.previous}
        nextLabel={text.frame.next}
      />
    </Row>
  );
}
function PanelSample() {
  return (
    <Panel
      title="Instrument"
      note="Read at 10:23"
      actions={<IconButton label="Edit" icon={Pencil} onClick={say("Edit")} />}
    >
      <Facts
        facts={[
          { label: "Battery", value: "12.6 V" },
          { label: "Signal", value: "−84 dBm" },
        ]}
      />
    </Panel>
  );
}
function DisclosureSample() {
  return (
    <div data-press>
      <Disclosure title="Calibration" note="last on 2 November">
        Compared with the reference thermometer at three depths.
      </Disclosure>
    </div>
  );
}
function PopoverSample() {
  const [words, setWords] = useState("");
  return (
    <div data-press>
      <Popover trigger={<Button icon={Pencil}>Add a note</Button>} label="Note" align="start">
        <Field label="Note">
          <TextField value={words} onChange={setWords} />
        </Field>
      </Popover>
    </div>
  );
}
function TooltipSample() {
  const [here, setHere] = useState(true);
  return (
    <Row>
      <Tooltip words={here ? "Station time, which is UTC" : "The time in Port Ansell"}>
        <Button onClick={() => setHere(!here)}>{here ? "10:24" : "22:24"}</Button>
      </Tooltip>
    </Row>
  );
}
function DialogSample({ alone }: { alone: boolean }) {
  const [open, setOpen] = useState(alone);
  const close = () => setOpen(false);
  return (
    <>
      <Row>
        <Button onClick={() => setOpen(true)}>Open the dialog</Button>
      </Row>
      <Dialog
        open={open}
        onClose={close}
        title="Radio check"
        closeLabel={text.close}
        note="Every party in the field is called at 10:00 and 20:00."
        foot={
          <Button kind="main" onClick={close}>
            Done
          </Button>
        }
      >
        Line A traverse has not answered since 10:00.
      </Dialog>
    </>
  );
}
function ConfirmSample({ alone }: { alone: boolean }) {
  const [open, setOpen] = useState(alone);
  return (
    <>
      <Row>
        <Button kind="danger" onClick={() => setOpen(true)}>
          {text.experiments.remove}
        </Button>
      </Row>
      <Confirm
        open={open}
        onClose={() => setOpen(false)}
        title={text.experiments.removeTitle}
        what={text.experiments.removeWhat}
        confirm={text.experiments.remove}
        cancel={text.cancel}
        onConfirm={() => toast("Removed")}
      />
    </>
  );
}
function ToastSample() {
  return (
    <Row>
      <span data-press>
        <Button
          onClick={() => toast("Paused", { undo: { label: text.undo, onUndo: say("Recording") } })}
        >
          Pause
        </Button>
      </span>
      <Button onClick={() => toast("The readings could not be sent", { tone: "danger" })}>
        Send readings
      </Button>
    </Row>
  );
}
function CalloutSample() {
  const [failed, setFailed] = useState(true);
  return (
    <div className="ledger-parts-stack">
      <Callout>Readings are published after 18 months.</Callout>
      <Callout tone="warning">Six of 40 stakes were not read.</Callout>
      {failed ? (
        <Callout
          tone="danger"
          action={<Button onClick={() => setFailed(false)}>{text.retry}</Button>}
        >
          The list could not be loaded. The last state is of 10:14.
        </Callout>
      ) : (
        <Callout>The list was loaded at 10:24.</Callout>
      )}
    </div>
  );
}
function EmptyStateSample() {
  return (
    <Empty
      icon={Bird}
      title={text.samples.empty}
      what={text.samples.emptyWhat}
      action={
        <ButtonLink icon={Plus} to="/samples/new">
          {text.samples.add}
        </ButtonLink>
      }
    />
  );
}
function HeartbeatSample() {
  return (
    <div className="ledger-parts-stack">
      <Heartbeat
        large
        label="Last 48 hours"
        ends={["12 Nov", "Now"]}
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
          words: time(start + index * (hour / 2)),
        }))}
      />
    </div>
  );
}
function BandSample() {
  const from = Date.UTC(2026, 0, 1);
  return (
    <Band
      label={text.public.year}
      bars={daylight.map((one) => ({
        id: one.day,
        share: one.hours / 24,
        words: `${format.date(one.day)} · ${format.number(one.hours, 1)} h`,
      }))}
      ticks={[0, 3, 6, 9].map((month) => ({
        at: Math.round((Date.UTC(2026, month, 1) - from) / (24 * hour)),
        label: ["Jan", "Apr", "Jul", "Oct"][month / 3] ?? "",
      }))}
      now={{ at: Math.floor((now - from) / (24 * hour)), label: format.date(now) }}
    />
  );
}
function GlideSample() {
  const [here, setHere] = useState("Now");
  return (
    <Row>
      <Glide className="ledger-segments" role="group" aria-label="Parts of the page">
        {["Now", "Light", "Science"].map((label) => (
          <button
            key={label}
            type="button"
            className="ledger-segment"
            data-checked={here === label || undefined}
            aria-current={here === label ? "true" : undefined}
            onClick={() => setHere(label)}
          >
            {label}
          </button>
        ))}
      </Glide>
    </Row>
  );
}
function ProseSample() {
  return (
    <Prose>
      <ProseHeading level={2} id="winter">
        Winter
      </ProseHeading>
      <p>{text.public.lifeFacts[1]?.[1]}</p>
      <ul>
        <li>The last flight leaves in February.</li>
        <li>
          The <a href="#winter">radio check</a> stays at 10:00 and 20:00.
        </li>
      </ul>
      <ProseTable label="Stores for the winter">
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col">Lasts until</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Diesel</th>
            <td>October, at 220 litres a day</td>
          </tr>
          <tr>
            <th scope="row">Coffee</th>
            <td>August</td>
          </tr>
        </tbody>
      </ProseTable>
    </Prose>
  );
}
function CodeBlockSample() {
  return (
    <CodeBlock
      name="GLA-01.csv"
      action={<CopyCode label={text.frame.copy} copied={text.frame.copied} />}
    >
      <CodeWord as="remark"># depth in metres, temperature in °C{"\n"}</CodeWord>
      {"time,depth,temperature\n"}
      <CodeWord as="text">2026-11-14T10:20Z</CodeWord>
      {",10,-31.4\n"}
      <CodeWord as="text">2026-11-14T10:20Z</CodeWord>
      {",20,-32.0"}
    </CodeBlock>
  );
}
function StageSample() {
  return (
    <div className="ledger-parts-under">
      <Stage src={href("/weather")} title="Weather" window={{ width: 1440, height: 900 }} />
    </div>
  );
}
function GallerySample() {
  return (
    <Gallery
      size="small"
      items={experiments.slice(0, 3).map((one) => ({
        to: `/experiments/${one.id}`,
        name: one.name,
        what: one.place,
        picture: (
          <span className="ledger-parts-picture">
            <Mark {...fieldKinds[one.field]} size="large" />
          </span>
        ),
      }))}
    />
  );
}
function SwatchSample() {
  return (
    <Row>
      <Swatch
        label="Danger, in light and in dark"
        light="var(--danger-mark)"
        dark="var(--danger-mark)"
        on={{ light: "var(--page)", dark: "var(--page)" }}
      />
      <Swatch
        label="Chosen, in light and in dark"
        light="var(--chosen)"
        dark="var(--chosen)"
        on={{ light: "var(--page)", dark: "var(--page)" }}
      />
    </Row>
  );
}
function DocumentPageSample() {
  const facts = text.public.lifeFacts;
  const [first, ...rest] = facts;
  const id = (label: string) => label.toLowerCase().replaceAll(" ", "-");
  return (
    <DocumentPage
      brand={{ name: text.public.title, mark: <StationMark /> }}
      parts={Object.entries(text.public.parts).map(([key, label]) => ({
        to: `${href("/about")}#${key}`,
        label,
        here: key === "life",
      }))}
      words={{ parts: text.public.title }}
      menu={{
        title: text.public.title,
        groups: [
          {
            places: [
              { to: href("/about"), label: text.account.about },
              { to: href("/parts/document-page"), label: text.public.life, here: true },
            ],
          },
        ],
      }}
      contents={{
        title: text.public.life,
        places: rest.map(([label]) => ({ id: id(label), label })),
      }}
      title={text.public.life}
      lead={first?.[1]}
      foot={text.public.foot}
    >
      <Prose>
        {rest.map(([label, words]) => (
          <Fragment key={label}>
            <ProseHeading level={2} id={id(label)}>
              {label}
            </ProseHeading>
            <p>{words}</p>
          </Fragment>
        ))}
      </Prose>
    </DocumentPage>
  );
}

/** Every name under `components` and `own` in style.json, in the order of the vocabulary. */
const samples: Record<string, Sample> = {
  link: LinkSample,
  button: ButtonSample,
  "icon-button": IconButtonSample,
  menu: MenuSample,
  "segmented-control": SegmentedControlSample,
  tabs: TabsSample,
  turn: TurnSample,
  "back-link": () => <BackLink to="/experiments">{text.experiments.title}</BackLink>,
  copy: () => <Copy value="GLA-01" label={text.frame.copy} copied={text.frame.copied} />,
  "command-palette": CommandPaletteSample,
  field: FieldSample,
  "text-field": TextFieldSample,
  "text-area": TextAreaSample,
  "number-field": NumberFieldSample,
  "password-field": PasswordFieldSample,
  "code-field": CodeFieldSample,
  "date-field": DateFieldSample,
  "file-field": FileFieldSample,
  search: SearchSample,
  select: SelectSample,
  combobox: ComboboxSample,
  checkbox: CheckboxSample,
  "radio-group": RadioGroupSample,
  switch: SwitchSample,
  slider: SliderSample,
  table: TableSample,
  "bulk-bar": BulkBarSample,
  pagination: PaginationSample,
  mark: MarkSample,
  person: PersonSample,
  people: () => <People names={names} />,
  state: StateSample,
  tag: TagSample,
  counts: CountsSample,
  figures: FiguresSample,
  meter: MeterSample,
  progress: ProgressSample,
  "line-chart": LineChartSample,
  "bar-chart": BarChartSample,
  facts: FactsSample,
  timeline: TimelineSample,
  steps: StepsSample,
  panel: PanelSample,
  disclosure: DisclosureSample,
  popover: PopoverSample,
  tooltip: TooltipSample,
  dialog: DialogSample,
  confirm: ConfirmSample,
  toast: ToastSample,
  callout: CalloutSample,
  "empty-state": EmptyStateSample,
  skeleton: () => <Skeleton rows={3} label="Loading" />,
  kbd: () => <Kbd>⌘K</Kbd>,
  heartbeat: HeartbeatSample,
  band: BandSample,
  glide: GlideSample,
  prose: ProseSample,
  "code-block": CodeBlockSample,
  stage: StageSample,
  gallery: GallerySample,
  swatch: SwatchSample,
  "document-page": DocumentPageSample,
};
/** They fill the window by themselves. */
const pages = ["document-page"];

/** Every component of Ledger in its states, each under its name in style.json. */
export function Parts() {
  return (
    <main className="ledger-parts-page">
      <h1>Components of Ledger</h1>
      {Object.entries(samples)
        .filter(([name]) => !pages.includes(name))
        .map(([name, Show]) => (
          <section key={name} data-part={name}>
            <h2>{name}</h2>
            <Show alone={false} />
          </section>
        ))}
    </main>
  );
}

/** One of them alone, for a page that says something about it. */
export function Part({ name }: { name: string }) {
  const Show = samples[name];
  if (!Show) return <Empty icon={Bird} title={text.missing.title} />;
  if (pages.includes(name)) return <Show alone />;
  return (
    <main className="ledger-part-page" data-part={name} aria-label={name}>
      <div>
        <Show alone />
      </div>
    </main>
  );
}
