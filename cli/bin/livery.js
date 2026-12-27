#!/usr/bin/env node
import { existsSync } from "node:fs";

// In a clone that nobody has built, Node runs the source as it is.
const built = new URL("../dist/livery.mjs", import.meta.url);
await import(existsSync(built) ? built.href : new URL("../src/main.ts", import.meta.url).href);
