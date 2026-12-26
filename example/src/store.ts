import { useSyncExternalStore } from "react";
import {
  type Experiment,
  type ExperimentState,
  type Field,
  experiments as given,
} from "./data/experiments.ts";
import { type FlightState, flights as givenFlights } from "./data/flights.ts";
import { now } from "./now.ts";

/** What the application can do. It keeps its state in memory, and a reload starts again. */
let experiments = given;
let flights = givenFlights;
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useExperiments = () =>
  useSyncExternalStore(
    subscribe,
    () => experiments,
    () => given,
  );
export const useFlights = () =>
  useSyncExternalStore(
    subscribe,
    () => flights,
    () => givenFlights,
  );

export interface NewExperiment {
  name: string;
  code: string;
  field: Field;
  place: string;
  lead: string;
  every: number;
  notes: string;
}

export const actions = {
  addExperiment(input: NewExperiment): Experiment {
    const id = input.name
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-");
    const made: Experiment = { ...input, id, state: "recording", since: now, started: now };
    experiments = [made, ...experiments];
    tell();
    return made;
  },
  setExperiment(id: string, state: ExperimentState) {
    experiments = experiments.map((one) => {
      if (one.id !== id) return one;
      const { reason: _reason, ...rest } = one;
      return { ...rest, state, since: now };
    });
    tell();
  },
  removeExperiments(ids: string[]) {
    const before = experiments;
    experiments = experiments.filter((one) => !ids.includes(one.id));
    tell();
    return () => {
      experiments = before;
      tell();
    };
  },
  setFlight(id: string, state: FlightState) {
    flights = flights.map((one) => (one.id === id ? { ...one, state } : one));
    tell();
  },
  signIn: (email: string, password: string) => email.includes("@") && password.length >= 4,
};
