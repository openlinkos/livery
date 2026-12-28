import { hour, minute, now, seeded } from "../now.ts";
import { told } from "./words.ts";

export interface Conditions {
  at: number;
  temperature: number;
  felt: number;
  wind: number;
  gusts: number;
  from: string;
  visibility: number;
  pressure: number;
  change: number;
}

export const conditions: Conditions = {
  at: now - 1 * minute,
  temperature: -18.4,
  felt: -34,
  wind: 27,
  gusts: 38,
  from: told("south-east"),
  visibility: 1.2,
  pressure: 981,
  change: 3.1,
};

/** Hourly values of the last 24 hours and of the forecast for the next 24. */
export const weather = (() => {
  const random = seeded("weather");
  const times = Array.from(
    { length: 49 },
    (_, index) => Math.floor(now / hour) * hour + (index - 24) * hour,
  );
  let drift = 0;
  const temperature = times.map((_, index) => {
    drift = drift * 0.7 + (random() - 0.5) * 0.7;
    const later = index - 24;
    return Math.round((-18.4 + Math.sin(index / 3.9) * 2.1 - later * 0.045 + drift) * 10) / 10;
  });
  const wind = times.map((_, index) => {
    const later = index - 24;
    const shape = later <= 0 ? 27 + later * 0.75 : 27 - later * 0.8;
    return Math.max(5, Math.round((shape + (random() - 0.5) * 3) * 10) / 10);
  });
  return { times, temperature, wind };
})();

/** Hours of sun on every day of the year at the latitude of the station, 74° 12′ south. */
export const daylight = (() => {
  const latitude = (-74.2 * Math.PI) / 180;
  return Array.from({ length: 365 }, (_, index) => {
    const tilt = -0.4093 * Math.cos((2 * Math.PI * (index + 10)) / 365);
    const height =
      (Math.sin(-0.01454) - Math.sin(latitude) * Math.sin(tilt)) /
      (Math.cos(latitude) * Math.cos(tilt));
    const hours = height <= -1 ? 24 : height >= 1 ? 0 : (Math.acos(height) * 24) / Math.PI;
    return { day: Date.UTC(2026, 0, 1 + index), hours: Math.round(hours * 10) / 10 };
  });
})();
