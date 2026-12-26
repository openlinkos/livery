import { afterEach, expect, test, vi } from "vitest";
import { over } from "../dist/color.js";

const canvas = CanvasRenderingContext2D.prototype;
const nothing = () => new ImageData(1, 1);

afterEach(() => {
  vi.restoreAllMocks();
});

test("a colour is measured although the browser has taken the canvas away", () => {
  expect(over("rgb(255 0 0 / 0.5)", [255, 255, 255])).toEqual([255, 127, 127]);
  const read = vi.spyOn(canvas, "getImageData").mockImplementationOnce(nothing);
  expect(over("rgb(255 0 0 / 0.5)", [255, 255, 255])).toEqual([255, 127, 127]);
  expect(read.mock.contexts[1], "another canvas").not.toBe(read.mock.contexts[0]);
});

test("a browser that draws nothing gives no answer, and not a wrong one", () => {
  vi.spyOn(canvas, "getImageData").mockImplementation(nothing);
  expect(() => over("red", [255, 255, 255])).toThrow("draws nothing");
});
