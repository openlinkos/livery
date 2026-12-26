import {
  type Interval,
  type MonitorCondition,
  monitors,
  services as names,
  worst,
} from "./monitors.ts";

export interface Service {
  readonly id: string;
  readonly name: string;
  readonly condition: MonitorCondition;
  readonly uptime: number;
  readonly history: readonly Interval[];
}

/** A service is as good as the first few monitors that belong to it. */
export const services: readonly Service[] = names.map((name) => {
  const own = monitors.filter(({ service }) => service === name).slice(0, 3);
  const [first] = own;
  return {
    id: name,
    name,
    condition: worst(own.map(({ condition }) => condition)),
    uptime: own.reduce((sum, { uptime }) => sum + (uptime ?? 100), 0) / own.length,
    history: (first?.history ?? []).map((interval, index) => ({
      ...interval,
      condition: worst(own.map(({ history }) => history[index]?.condition ?? "up")),
    })),
  };
});
