import {
  conditions,
  coursesOf,
  type Experiment,
  experiments,
  format,
  hour,
  hoursOf,
  now,
  people,
  personOf,
  seriesOf,
  text,
  useAddress,
} from "@openlinkos/livery-example";
import {
  AirplaneTiltIcon,
  ArchiveIcon,
  CloudSunIcon,
  CopyIcon,
  DotsThreeOutlineIcon,
  GearSixIcon,
  MapPinLineIcon,
  PackageIcon,
  PencilSimpleIcon,
  PulseIcon,
  SquaresFourIcon,
  TestTubeIcon,
  TrashIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { type ReactNode, useEffect, useState } from "react";
import { BackLink } from "../components/back-link";
import { Button, type ButtonProps, IconButton } from "../components/button";
import { Callout } from "../components/callout";
import { BarChart, LineChart } from "../components/charts";
import { Checkbox, RadioGroup, SegmentedControl, Slider, Switch } from "../components/choice";
import { CommandPalette } from "../components/command-palette";
import { Copy } from "../components/copy";
import { Counts } from "../components/counts";
import { DateField } from "../components/date-field";
import { Confirm, Dialog } from "../components/dialog";
import { Disclosure } from "../components/disclosure";
import { Empty } from "../components/empty";
import { Facts } from "../components/facts";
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
import { Foot, Turn } from "../components/foot";
import { Kbd } from "../components/kbd";
import { Lines } from "../components/lines";
import { Link } from "../components/link";
import { BulkBar, type Column, Large, List, Pagination, Queue, RowName } from "../components/list";
import { Mark } from "../components/mark";
import { Menu } from "../components/menu";
import { Meter, Progress } from "../components/meter";
import { Figures } from "../components/number";
import { People, Person } from "../components/person";
import { Band, Plane, Planes } from "../components/plane";
import { Popover } from "../components/popover";
import { Combobox, Select } from "../components/select";
import { Silhouette } from "../components/silhouette";
import { Skeleton } from "../components/skeleton";
import { Slab } from "../components/slab";
import { State } from "../components/state";
import { Steps } from "../components/steps";
import { Tabs } from "../components/tabs";
import { Tag } from "../components/tag";
import { Timeline } from "../components/timeline";
import { toast } from "../components/toast";
import { Tooltip } from "../components/tooltip";
import { navigate } from "../lib/route";
import type { Tone } from "../lib/tone";
import { Frame, type FrameArea } from "../recipes/frame";
import { SinglePage } from "../recipes/single-page";
import { StationMark } from "./brand";
import { calendar } from "./calendar";
import { experimentGroups, fieldSigns, groupOf, readingColumns } from "./kinds";

/**
 * Every component of Docket in its states: all of them at /parts, and one alone at /parts/<name>. The
 * names are those of style.json. The checks go through this page, and it shows what a change does.
 */
const words = text.experiments;
const tones: [Tone, string][] = [
  ["danger", words.states.stopped],
  ["warning", words.states.gaps],
  ["success", words.states.recording],
  ["info", text.flights.states.flying],
  ["neutral", words.states.paused],
];
const kinds: [ButtonProps["kind"], string][] = [
  ["main", text.flights.depart],
  ["plain", words.edit],
  ["quiet", text.clear],
  ["danger", words.remove],
];
/** The main action stands once on a page. The page of all parts shows it with the buttons, a part alone has its own. */
const main = (alone: boolean) => (alone ? "main" : "plain");
/** What a button of an example does: it says that it was pressed. */
const say = (said: string) => () => toast(said);
const shown = experiments.filter((one) =>
  ["seismometer-array", "firn-temperature", "snow-stakes", "ozone-column"].includes(one.id),
);
const few = shown.length > 2 ? shown : experiments.slice(0, 5);
const some = experiments[0] as Experiment;
const leads = people.slice(0, 6).map((one) => ({
  value: one.id,
  label: one.name,
  note: text.team.teams[one.team],
  lead: <Person short name={one.name} />,
}));
const addressOf = (one: Experiment) => `/experiments/${one.id}`;
const columns: Column<Experiment>[] = [
  {
    key: "name",
    label: words.columns.name,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName to={addressOf(one)} with={one.code} note={one.reason ?? one.place}>
        {one.name}
      </RowName>
    ),
  },
  {
    key: "hours",
    label: words.columns.hours,
    width: "34%",
    phone: "under",
    cell: (one) => (
      <Silhouette columns={readingColumns(hoursOf(one))} label={words.columns.hours} />
    ),
  },
  {
    key: "every",
    label: words.columns.every,
    width: "120px",
    end: true,
    phone: "end",
    sort: (one) => one.every,
    cell: (one) => <Large>{one.every}</Large>,
  },
];

function Held<Value>({
  first,
  children,
}: {
  first: Value;
  children: (value: Value, set: (value: Value) => void) => ReactNode;
}) {
  const [value, set] = useState(first);
  return children(value, set);
}

/** Something that lies over the page: open at once when it is alone, and behind a button when it is not. */
function Over({
  alone,
  label,
  children,
}: {
  alone: boolean;
  label: string;
  children: (open: boolean, close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(alone), [alone]);
  return (
    <Row>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      {children(open, () => setOpen(false))}
    </Row>
  );
}

/** Opens what belongs to a button, by pressing it as a person does. */
function Pressed({ alone, children }: { alone: boolean; children: ReactNode }) {
  useEffect(() => {
    if (!alone) return;
    const timer = setTimeout(() => {
      const button = document.querySelector<HTMLElement>("[data-pressed] button");
      button?.focus();
      if (button?.hasAttribute("aria-haspopup")) button.click();
    }, 60);
    return () => clearTimeout(timer);
  }, [alone]);
  return <div data-pressed>{children}</div>;
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="docket-parts-row">{children}</div>
);
const Grid = ({ children }: { children: ReactNode }) => (
  <div className="docket-parts-grid">{children}</div>
);

/** What is paused has no address here, as a record that is only changed has none. It opens its form in a dialog. */
const isPaused = (one: Experiment) => one.state === "paused";
const several = [...experiments.slice(0, 5), ...experiments.filter(isPaused)];
function TableSample() {
  const [ticked, setTicked] = useState<string[]>([]);
  const [only, setOnly] = useState<string | null>(null);
  const [open, setOpen] = useState<Experiment | null>(null);
  const [name, ...others] = columns as [Column<Experiment>, ...Column<Experiment>[]];
  return (
    <>
      <List
        label={words.title}
        rows={several}
        rowId={(one) => one.id}
        groups={experimentGroups}
        groupOf={(one) => one.state}
        columns={[
          {
            ...name,
            cell: (one) => (
              <RowName
                to={isPaused(one) ? undefined : addressOf(one)}
                onOpen={() => setOpen(one)}
                with={one.code}
                note={one.reason ?? one.place}
              >
                {one.name}
              </RowName>
            ),
          },
          ...others,
        ]}
        to={(one) => (isPaused(one) ? undefined : addressOf(one))}
        onOpen={setOpen}
        only={only}
        onOnly={setOnly}
        ticked={{
          ids: ticked,
          onChange: setTicked,
          label: (one) => one.name,
          all: `${text.all} ${text.experiments.title.toLowerCase()}`,
        }}
      />
      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.name ?? ""}
        closeLabel={text.close}
        onSubmit={() => setOpen(null)}
        answers={
          <Button kind="main" type="submit">
            {text.save}
          </Button>
        }
      >
        <Held first={open?.reason ?? ""}>
          {(value, set) => (
            <Field label={text.experiments.states.paused}>
              <TextField value={value} onChange={set} />
            </Field>
          )}
        </Held>
      </Dialog>
    </>
  );
}

const parts: Record<string, (alone: boolean) => ReactNode> = {
  link: () => (
    <Row>
      <Link to="/experiments">{words.title}</Link>
      <Link to="/experiments" plain>
        {words.title}
      </Link>
    </Row>
  ),
  button: (alone) => (
    <>
      <Row>
        {kinds.map(([kind, label]) => (
          <Button key={kind} kind={kind} onClick={say(label)}>
            {label}
          </Button>
        ))}
        <Button disabled>{words.edit}</Button>
        <Button kind={main(alone)} busy>
          {text.save}
        </Button>
      </Row>
      <Row>
        {kinds.slice(alone ? 0 : 1).map(([kind, label]) => (
          <Button key={kind} kind={kind} small onClick={say(label)}>
            {label}
          </Button>
        ))}
      </Row>
    </>
  ),
  "icon-button": () => (
    <Row>
      <IconButton label={words.edit} icon={PencilSimpleIcon} onClick={say(words.edit)} />
      <IconButton label={text.more} icon={DotsThreeOutlineIcon} onClick={say(text.more)} />
      <IconButton label={words.edit} icon={PencilSimpleIcon} small onClick={say(words.edit)} />
      <IconButton
        label={text.frame.copy}
        icon={CopyIcon}
        small
        quiet
        onClick={say(text.frame.copied)}
      />
      <IconButton label={words.remove} icon={TrashIcon} disabled />
    </Row>
  ),
  menu: (alone) => (
    <Pressed alone={alone}>
      <Menu
        align="start"
        trigger={<Button>{text.more}</Button>}
        groups={[
          [
            { label: words.export, icon: ArchiveIcon, note: "CSV", onChoose: say("CSV") },
            { label: words.resume, disabled: true, onChoose: say(words.resumed) },
          ],
          [{ label: words.remove, danger: true, onChoose: say(words.removed) }],
        ]}
      />
    </Pressed>
  ),
  popover: (alone) => (
    <Pressed alone={alone}>
      <Popover align="start" label={words.lead} trigger={<Button>{words.lead}</Button>}>
        <Person name={personOf(some.lead).name} note={personOf(some.lead).role} />
      </Popover>
    </Pressed>
  ),
  tooltip: (alone) => (
    <Pressed alone={alone}>
      <Tooltip words={text.form.callHelp} side="bottom">
        <Button onClick={say(text.parties.called)}>{text.parties.call}</Button>
      </Tooltip>
    </Pressed>
  ),
  dialog: (alone) => (
    <Over alone={alone} label={words.edit}>
      {(open, close) => (
        <Dialog
          open={open}
          onClose={close}
          title={some.name}
          note={some.place}
          closeLabel={text.close}
          onSubmit={close}
          answers={
            <>
              <Button onClick={close}>{text.cancel}</Button>
              <Button kind="main" type="submit">
                {text.save}
              </Button>
            </>
          }
        >
          <Held first={some.name}>
            {(value, set) => (
              <Field label={text.form.name}>
                <TextField value={value} onChange={set} />
              </Field>
            )}
          </Held>
        </Dialog>
      )}
    </Over>
  ),
  confirm: (alone) => (
    <Over alone={alone} label={words.remove}>
      {(open, close) => (
        <Confirm
          open={open}
          onClose={close}
          title={words.removeTitle}
          what={words.removeWhat}
          confirm={words.remove}
          keep={text.cancel}
          onConfirm={close}
        />
      )}
    </Over>
  ),
  toast: (alone) => <ToastPart alone={alone} />,
  "command-palette": (alone) => (
    <Over alone={alone} label={text.search}>
      {(open, close) => (
        <CommandPalette
          open={open}
          onClose={close}
          label={text.search}
          placeholder={text.palette.placeholder}
          empty={text.palette.empty}
          groups={[
            {
              heading: text.palette.experiments,
              entries: experiments.slice(0, 7).map((one) => {
                const group = groupOf(experimentGroups, one.state);
                return {
                  id: one.id,
                  label: one.name,
                  note: one.code,
                  icon: fieldSigns[one.field],
                  state: <State tone={group.tone}>{group.label}</State>,
                  onChoose: close,
                };
              }),
            },
          ]}
        />
      )}
    </Over>
  ),
  kbd: () => (
    <Row>
      <Kbd>⌘K</Kbd>
      <Kbd>J</Kbd>
      <Kbd>K</Kbd>
    </Row>
  ),
  field: () => (
    <Held first="">
      {(value, set) => (
        <Grid>
          <Field label={text.form.code} help={text.form.codeHelp}>
            <TextField code value={value} onChange={set} placeholder="GLA-06" />
          </Field>
          <Field label={text.form.code} error={text.form.needCode}>
            <TextField code value={value} onChange={set} />
          </Field>
        </Grid>
      )}
    </Held>
  ),
  "text-field": () => (
    <Held first={some.name}>
      {(value, set) => (
        <>
          <Field label={text.form.name}>
            <TextField matter value={value} onChange={set} />
          </Field>
          <Grid>
            <Field label={text.form.name}>
              <TextField value={value} onChange={set} />
            </Field>
            <Field label={text.form.name}>
              <TextField value={value} onChange={set} disabled />
            </Field>
          </Grid>
        </>
      )}
    </Held>
  ),
  "text-area": () => (
    <Held first="">
      {(value, set) => (
        <Field label={text.form.notes}>
          <TextArea value={value} onChange={set} />
        </Field>
      )}
    </Held>
  ),
  "number-field": () => (
    <Held first={10 as number | null}>
      {(value, set) => (
        <Grid>
          <Field label={text.form.interval}>
            <NumberField
              value={value}
              onChange={set}
              min={1}
              max={60}
              unit={text.form.minutes}
              steps={text.steps}
            />
          </Field>
          <Held first={1200 as number | null}>
            {(sum, setSum) => (
              <Field label="Freight">
                <NumberField
                  value={sum}
                  onChange={setSum}
                  min={0}
                  step={100}
                  sign="€"
                  steps={text.steps}
                />
              </Field>
            )}
          </Held>
        </Grid>
      )}
    </Held>
  ),
  "password-field": () => (
    <Held first="ice shelf">
      {(value, set) => (
        <Grid>
          <Field label={text.signIn.password}>
            <PasswordField value={value} onChange={set} showLabel={text.signIn.show} />
          </Field>
        </Grid>
      )}
    </Held>
  ),
  "code-field": () => (
    <Held first="214">
      {(value, set) => (
        <Field label={text.form.code} group>
          <CodeField
            value={value}
            onChange={set}
            place={(index) => `${text.form.code} ${index + 1} ${text.flights.of} 6`}
          />
        </Field>
      )}
    </Held>
  ),
  "date-field": (alone) => (
    <Held first={new Date(now) as Date | null}>
      {(value, set) => (
        <Pressed alone={alone}>
          <Grid>
            <Field label={text.form.starts} group>
              <DateField
                value={value}
                onChange={set}
                write={(day) => format.dayAndYear(day.getTime())}
                placeholder={text.form.startsPlaceholder}
                today={new Date(now)}
                from={new Date(now)}
                locale={calendar}
              />
            </Field>
          </Grid>
        </Pressed>
      )}
    </Held>
  ),
  "file-field": () => (
    <Held first={[new File(["temperature"], "GLA-02 calibration.csv")]}>
      {(value, set) => (
        <Field label={text.form.files} help={text.form.filesHelp} group>
          <FileField
            files={value}
            onChange={set}
            action={text.form.filesAction}
            drop={text.form.filesDrop}
            removeLabel={(name) => `${words.remove} ${name}`}
          />
        </Field>
      )}
    </Held>
  ),
  search: () => (
    <Held first="">
      {(value, set) => (
        <Grid>
          <Search label={words.search} value={value} onChange={set} hint="⌘K" />
          <Held first="ice">
            {(other, setOther) => (
              <Search label={text.stock.search} value={other} onChange={setOther} />
            )}
          </Held>
        </Grid>
      )}
    </Held>
  ),
  select: () => (
    <Held first={"glaciology"}>
      {(value, set) => (
        <Row>
          <Select
            label={words.field}
            value={value}
            onChange={set}
            options={Object.entries(words.fields).map(([key, label]) => ({
              value: key,
              label,
              lead: <Mark icon={fieldSigns[key as keyof typeof fieldSigns]} />,
            }))}
          />
          <Held first="">
            {(lead, setLead) => (
              <Select
                before={words.lead}
                value={lead}
                onChange={setLead}
                options={[{ value: "", label: text.all }, ...leads]}
              />
            )}
          </Held>
        </Row>
      )}
    </Held>
  ),
  combobox: () => (
    <Held first={null as string | null}>
      {(value, set) => (
        <Grid>
          <Field label={words.lead}>
            <Combobox
              value={value}
              onChange={set}
              options={leads}
              placeholder={text.form.leadPlaceholder}
              empty={text.palette.empty}
              openLabel={text.frame.open}
            />
          </Field>
        </Grid>
      )}
    </Held>
  ),
  checkbox: () => (
    <Held first={true as boolean}>
      {(value, set) => (
        <Grid>
          <Checkbox checked={value} onChange={set} label={text.settings.notices.stopped} />
          <Held first={false as boolean}>
            {(other, setOther) => (
              <>
                <Checkbox checked={other} onChange={setOther} label={text.settings.notices.hold} />
                <Checkbox
                  checked={value && other}
                  partly={value !== other}
                  onChange={(all) => {
                    set(all);
                    setOther(all);
                  }}
                  label={text.all}
                />
              </>
            )}
          </Held>
        </Grid>
      )}
    </Held>
  ),
  "radio-group": () => (
    <Held first="quiet">
      {(value, set) => (
        <RadioGroup
          label={text.settings.notices.quiet}
          value={value}
          onChange={set}
          options={[
            { value: "all", label: text.settings.notices.always },
            {
              value: "quiet",
              label: text.settings.notices.quietNight,
              help: text.settings.notices.quietHelp,
            },
          ]}
        />
      )}
    </Held>
  ),
  switch: () => (
    <Held first={true as boolean}>
      {(value, set) => (
        <Grid>
          <Switch checked={value} onChange={set} label={text.form.call} help={text.form.callHelp} />
          <Held first={false as boolean}>
            {(other, setOther) => (
              <Switch checked={other} onChange={setOther} label={text.settings.station.live} />
            )}
          </Held>
        </Grid>
      )}
    </Held>
  ),
  slider: () => (
    <Held first={25}>
      {(value, set) => (
        <Grid>
          <Field label={text.settings.station.windLimit} group>
            <Slider
              value={value}
              onChange={set}
              min={10}
              max={50}
              words={(knots) => `${knots} ${text.settings.station.knots.toLowerCase()}`}
            />
          </Field>
        </Grid>
      )}
    </Held>
  ),
  "segmented-control": () => (
    <Held first="24h">
      {(value, set) => (
        <Row>
          {[false, true].map((small) => (
            <SegmentedControl
              key={`${small}`}
              small={small}
              label={text.range}
              value={value}
              onChange={set}
              options={Object.entries(text.ranges).map(([key, label]) => ({ value: key, label }))}
            />
          ))}
        </Row>
      )}
    </Held>
  ),
  tabs: () => (
    <Held first="people">
      {(value, set) => (
        <Tabs
          label={text.flights.title}
          value={value}
          onChange={set}
          tabs={[
            {
              value: "people",
              label: text.flights.tabs.people,
              count: 4,
              content: <People names={leads.slice(0, 4).map((one) => one.label)} />,
            },
            {
              value: "cargo",
              label: text.flights.tabs.cargo,
              count: 0,
              content: text.flights.noCargo,
            },
          ]}
        />
      )}
    </Held>
  ),
  table: () => <TableSample />,
  "bulk-bar": (alone) => (
    <Held first={3}>
      {(count, set) => {
        const answer = (said: string) => () => {
          set(0);
          toast(said, { undo: { label: text.undo, onUndo: () => set(count) } });
        };
        return (
          <Foot>
            {count > 0 ? (
              <BulkBar
                count={count}
                words={words.selected}
                clear={text.clear}
                onClear={() => set(0)}
              >
                <Button kind="danger" onClick={answer(words.removed)}>
                  {words.remove}
                </Button>
                <Button kind={main(alone)} onClick={answer(words.paused)}>
                  {words.pause}
                </Button>
              </BulkBar>
            ) : (
              <Button onClick={() => set(3)}>{`${text.all} 3`}</Button>
            )}
          </Foot>
        );
      }}
    </Held>
  ),
  pagination: () => (
    <Held first={0}>
      {(page, set) => (
        <Pagination
          words={`${page * 50 + 1}–${Math.min(1204, page * 50 + 50)} ${text.flights.of} ${format.number(1204)}`}
          previousLabel={text.frame.previous}
          nextLabel={text.frame.next}
          onPrevious={page > 0 ? () => set(page - 1) : undefined}
          onNext={page < 24 ? () => set(page + 1) : undefined}
        />
      )}
    </Held>
  ),
  mark: () => (
    <Row>
      {Object.entries(words.fields).map(([key, label]) => (
        <Mark key={key} label={label} icon={fieldSigns[key as keyof typeof fieldSigns]} />
      ))}
    </Row>
  ),
  person: () => (
    <Row>
      <Person name={personOf(some.lead).name} />
      <Person name={personOf(some.lead).name} note={personOf(some.lead).role} />
      <Person short name={personOf(some.lead).name} />
    </Row>
  ),
  people: () => (
    <Row>
      <People names={people.slice(0, 3).map((one) => one.name)} />
      <People names={people.slice(0, 9).map((one) => one.name)} />
      <People names={[]} none={text.none} />
    </Row>
  ),
  state: () => (
    <Row>
      {tones.map(([tone, word]) => (
        <State key={tone} tone={tone}>
          {word}
        </State>
      ))}
    </Row>
  ),
  tag: () => (
    <Row>
      <Tag>Refuelling</Tag>
      <Tag>First aid</Tag>
    </Row>
  ),
  counts: () => (
    <Held first={null as string | null}>
      {(only, setOnly) => (
        <Counts
          label={words.title}
          only={only}
          onOnly={setOnly}
          counts={experimentGroups.map((group) => ({
            ...group,
            count: experiments.filter((one) => one.state === group.key).length,
          }))}
        />
      )}
    </Held>
  ),
  figures: () => (
    <Figures
      figures={[
        {
          name: text.weather.temperature,
          value: format.number(conditions.temperature, 1),
          unit: "°C",
          with: `${text.weather.felt} ${format.number(conditions.felt)} °C`,
        },
        { name: text.weather.wind, value: `${conditions.wind}`, unit: "kn", with: conditions.from },
        { name: text.weather.pressure, value: `${conditions.pressure}`, unit: "hPa" },
        { name: "Power", value: "87,300", unit: "kilowatt hours", with: "in 30 days" },
      ]}
    />
  ),
  meter: () => (
    <Grid>
      <Meter value={0.72} limit={0.25} label={text.stock.columns.level} words="72%" />
      <Meter
        value={0.18}
        limit={0.25}
        tone="warning"
        label={text.stock.columns.level}
        words="18%"
      />
      <Meter value={0} limit={0.25} tone="danger" label={text.stock.columns.level} words="0%" />
    </Grid>
  ),
  progress: () => (
    <Grid>
      <Progress value={0.4} label={words.export} />
      <Progress value={null} label={words.export} />
    </Grid>
  ),
  "line-chart": () => {
    const series = seriesOf(some, "24h");
    return (
      <LineChart
        label={some.name}
        {...series}
        gaps={series.gaps.map((gap) => ({ ...gap, label: words.gap }))}
        height={200}
        write={(value) => format.number(value, 1)}
        moment={format.dateTime}
        tick={format.time}
      />
    );
  },
  "bar-chart": () => {
    const course = coursesOf("24h", text.overview.parts)[0];
    return (
      course && (
        <BarChart
          label={text.overview.figures.readings}
          bars={course.bars}
          parts={course.parts}
          write={(value) => format.number(value)}
          moment={format.dateTime}
          tick={format.time}
        />
      )
    );
  },
  panel: () => (
    <Planes>
      <Plane span={5} ground="evidence" title={words.lastHours} with="100%">
        <Silhouette height={64} columns={readingColumns(hoursOf(some))} label={words.lastHours} />
      </Plane>
      <Plane span={4} ground="evidence-2" title={words.lead}>
        <Person name={personOf(some.lead).name} note={personOf(some.lead).role} />
      </Plane>
      <Plane span={3} title={words.instruments} none={words.noReadings} />
    </Planes>
  ),
  facts: () => {
    const facts = [
      { name: words.place, value: some.place },
      { name: words.lead, value: personOf(some.lead).name },
      { name: words.started, value: format.longDate(some.started) },
    ];
    return (
      <>
        <Facts facts={facts} />
        <Facts facts={facts} stacked />
      </>
    );
  },
  timeline: () => (
    <Timeline
      events={[
        {
          key: "stop",
          at: format.moment(now - 5 * hour),
          what: words.states.stopped,
          with: personOf(some.lead).name,
          tone: "danger",
        },
        { key: "start", at: format.moment(some.started), what: words.started },
      ]}
    />
  ),
  disclosure: () => (
    <Disclosure title={words.instruments} with={3} open>
      {words.noReadings}
    </Disclosure>
  ),
  callout: () => (
    <Held first={true as boolean}>
      {(failed, set) => (
        <>
          <Callout tone="warning" title={text.weather.outingsWhat} />
          {failed ? (
            <Callout
              tone="danger"
              title={words.failed}
              action={
                <Button small onClick={() => set(false)}>
                  {text.retry}
                </Button>
              }
            >
              {words.failedWhat}
            </Callout>
          ) : (
            <Callout tone="success" title={words.readings.complete} />
          )}
        </>
      )}
    </Held>
  ),
  "empty-state": () => (
    <Empty icon={TestTubeIcon} title={text.samples.empty}>
      {text.samples.emptyWhat}
    </Empty>
  ),
  skeleton: () => (
    <Grid>
      <Skeleton shape="name" />
      <Skeleton shape="line" />
      <Skeleton shape="number" />
      <Skeleton shape="plane" />
    </Grid>
  ),
  "back-link": () => (
    <Row>
      <BackLink to="/experiments">{words.title}</BackLink>
    </Row>
  ),
  copy: () => (
    <Row>
      <Copy value={some.code} label={text.frame.copy} done={text.frame.copied} />
    </Row>
  ),
  slab: () => (
    <Held first={0}>
      {(at, set) => {
        const [tone, word] = tones[at % tones.length] ?? ["neutral", ""];
        return (
          <>
            <Slab tone={tone} word={word} with={format.relative(now - 5 * hour)} end={some.code}>
              <p>{some.name}</p>
            </Slab>
            <Row>
              {tones.map(([key, label], index) => (
                <Button key={key} small disabled={index === at} onClick={() => set(index)}>
                  {label}
                </Button>
              ))}
            </Row>
          </>
        );
      }}
    </Held>
  ),
  silhouette: () => (
    <Grid>
      {few.map((one) => (
        <Silhouette
          key={one.id}
          height={56}
          columns={readingColumns(hoursOf(one))}
          label={`${one.name}, ${words.lastHours}`}
        />
      ))}
    </Grid>
  ),
  queue: () => (
    <Held first={some.id}>
      {(current) => (
        <div style={{ maxWidth: "var(--queue)" }}>
          <Queue
            label={words.title}
            rows={several}
            rowId={(one) => one.id}
            groups={experimentGroups}
            groupOf={(one) => one.state}
            // What is paused has no address here, to show a row that is only read.
            to={(one) => (isPaused(one) ? undefined : addressOf(one))}
            current={current}
            name={(one) => one.name}
            brief={(one) => one.reason ?? one.place}
          />
          {/* The page itself keeps which of these is open. */}
          <Held first={leads[0]?.value ?? ""}>
            {(person, setPerson) => (
              <Queue
                label={text.team.title}
                rows={leads}
                rowId={(one) => one.value}
                groups={[{ key: "all", label: text.team.title, tone: "neutral" }]}
                groupOf={() => "all"}
                onOpen={(one) => setPerson(one.value)}
                current={person}
                name={(one) => one.label}
                brief={(one) => one.note}
              />
            )}
          </Held>
        </div>
      )}
    </Held>
  ),
  lines: () => (
    <div className="docket-parts-stack">
      <Lines
        label={text.team.title}
        columns={[text.team.columns.name, text.team.columns.team, text.team.facts.call]}
        rows={people.slice(0, 4).map((one) => ({
          key: one.id,
          name: one.name,
          to: `/team/${one.id}`,
          note: one.role,
          lead: <Person short name={one.name} />,
          cells: [text.team.teams[one.team], one.callSign],
          more: {
            label: `${text.team.facts.training}, ${one.name}`,
            content: one.training.join(", "),
          },
        }))}
        total={[text.all, "", "4"]}
      />
      {/* Long values in four columns, which a phone has no room for. */}
      <Lines
        label={words.columns.name}
        columns={[words.columns.name, words.place, words.lead, words.started]}
        rows={few.map((one) => ({
          key: one.id,
          name: one.name,
          to: `/experiments/${one.id}`,
          cells: [one.place, personOf(one.lead).name, format.longDate(one.started)],
        }))}
      />
    </div>
  ),
  steps: () => {
    const course = Object.entries(text.orders.states).slice(0, 7);
    return (
      <Held first={4}>
        {(at, set) => (
          <>
            <Steps
              label={text.orders.course}
              current={course[at]?.[0] ?? ""}
              tone={at === course.length - 1 ? "success" : "info"}
              steps={course.map(([key, label], place) => ({
                key,
                label,
                at: place <= at && format.date(now - (at - place) * 72 * hour),
              }))}
            />
            <Row>
              <Button onClick={() => set(at < course.length - 1 ? at + 1 : 0)}>
                {at < course.length - 1 ? text.orders.moveOn : text.retry}
              </Button>
            </Row>
          </>
        )}
      </Held>
    );
  },
  band: () => (
    <Band title={text.settings.notices.radio} note={text.form.callHelp}>
      <Held first={true as boolean}>
        {(value, set) => (
          <Checkbox checked={value} onChange={set} label={text.settings.notices.stopped} />
        )}
      </Held>
    </Band>
  ),
  foot: (alone) => (
    <Foot
      answers={
        <>
          <Button onClick={say(words.edit)}>{words.edit}</Button>
          <Button kind={main(alone)} onClick={say(words.paused)}>
            {words.pause}
          </Button>
        </>
      }
    >
      <Held first="">
        {(value, set) => <Search label={words.search} value={value} onChange={set} />}
      </Held>
    </Foot>
  ),
  turn: () => (
    <Held first="b">
      {(at, set) => (
        <Turn
          order={["a", "b", "c", "d"]}
          current={at}
          previousLabel={text.frame.previous}
          nextLabel={text.frame.next}
          words={text.frame.place}
          onTurn={set}
        />
      )}
    </Held>
  ),
};

function ToastPart({ alone }: { alone: boolean }) {
  const undone = { undo: { label: text.undo, onUndo: say(words.resumed) } };
  useEffect(() => {
    if (!alone) return;
    // The place of the messages listens only after the first picture.
    const soon = setTimeout(() => {
      toast(words.removed, undone);
      toast(words.failed, { wrong: true });
    });
    return () => clearTimeout(soon);
  }, [alone]);
  return (
    <Row>
      <Button onClick={() => toast(words.removed, undone)}>{words.remove}</Button>
      <Button onClick={() => toast(words.failed, { wrong: true })}>{text.retry}</Button>
    </Row>
  );
}

const frameAt = "/parts/frame";
const passwordAt = "/parts/frame/password";
const wrongPassword = "ice shelf";
const functions: FrameArea[] = (
  [
    ["overview", text.overview.title, SquaresFourIcon],
    ["monitoring", "Monitoring", PulseIcon],
    ["flights", text.flights.title, AirplaneTiltIcon],
    ["stock", text.stock.title, PackageIcon],
    ["users", "User management", UsersThreeIcon],
    ["weather", text.weather.title, CloudSunIcon],
    ["system", "System settings", GearSixIcon],
  ] as const
).map(([key, label, icon]) => ({
  key,
  label,
  icon,
  pages: [{ key, label, to: key === "flights" ? frameAt : `${frameAt}?on=${key}` }],
}));

/**
 * What an application can have and the station has not: seven functions with a name of ten letters beside the present
 * one, and a dialog with a password that is wrong. The dialog has an address, so that a check comes to it before it
 * comes to the same field on the page for signing in.
 */
function FrameAlone() {
  const { path, query } = useAddress();
  const here = functions.find((one) => one.key === query.get("on")) ?? functions[2];
  const [password, setPassword] = useState(wrongPassword);
  const close = () => navigate(frameAt);
  return (
    <Frame
      brand={{ name: text.station, mark: <StationMark />, to: frameAt }}
      areas={functions}
      page={here?.key}
      words={text.frame}
    >
      <SinglePage
        title={here?.label ?? ""}
        answers={
          <Button kind="main" to={passwordAt}>
            {text.signIn.title}
          </Button>
        }
      >
        {parts.panel?.(true)}
      </SinglePage>
      <Dialog
        open={path === passwordAt}
        onClose={close}
        title={text.signIn.title}
        closeLabel={text.close}
        onSubmit={close}
        answers={
          <Button kind="main" type="submit">
            {text.signIn.submit}
          </Button>
        }
      >
        <Field
          label={text.signIn.password}
          required={text.signIn.needPassword}
          error={password === wrongPassword && text.signIn.wrong}
        >
          <PasswordField
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            showLabel={text.signIn.show}
          />
        </Field>
      </Dialog>
    </Frame>
  );
}

export interface PartsProps {
  /** The name of the one that is shown alone, as in style.json. */
  only?: string;
}

export function Parts({ only }: PartsProps) {
  if (only === "frame" || only === "frame/password") return <FrameAlone />;
  if (only) {
    const part = parts[only];
    return (
      <main className="docket-parts" data-only>
        <section data-part={only}>
          {part ? part(true) : <Empty icon={MapPinLineIcon} title={text.missing.title} />}
        </section>
      </main>
    );
  }
  return (
    <main className="docket-parts">
      {Object.entries(parts).map(([name, part]) => (
        <section key={name} data-part={name}>
          <h2>{name}</h2>
          {part(false)}
        </section>
      ))}
    </main>
  );
}
