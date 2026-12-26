/** When everything in the example takes place. Nothing here reads the clock of the computer. */
export const now = "2026-03-12T10:24:00Z";

const instant = Date.parse(now);

/** A moment some seconds before now. */
export const ago = (seconds: number): string => new Date(instant - seconds * 1000).toISOString();

/** A moment some seconds from now. */
export const ahead = (seconds: number): string => ago(-seconds);

export const minutes = (count: number): number => count * 60;
export const hours = (count: number): number => count * 3600;
export const days = (count: number): number => count * 86_400;
