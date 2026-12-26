import { afterEach, expect, test } from "vitest";
import { inEach } from "../dist/mount.js";
import { changedPixels, picture, pixelAt } from "../dist/picture.js";

const style = document.createElement("style");
const box = document.createElement("div");
const put = (css: string) => {
  style.textContent = `body { margin: 0; background: white }
    #box { inline-size: 100px; block-size: 100px; ${css}`;
  box.id = "box";
  document.body.append(style, box);
};
afterEach(() => {
  style.remove();
  box.remove();
  box.removeAttribute("style");
});

test("a picture shows a change that is slow when it has ended", async () => {
  put("background: rgb(255 0 0); transition: background 60s linear }");
  await picture();
  box.style.background = "rgb(0 0 255)";
  expect(pixelAt(await picture(), 50, 50)).toEqual([0, 0, 255]);
});

test("what repeats stands still in a picture, and goes on afterwards", async () => {
  put(`background: rgb(255 0 0); animation: turn 200ms linear infinite alternate }
    @keyframes turn { from { background: rgb(0 128 0) } to { background: rgb(0 0 255) } }`);
  const one = await picture();
  expect(pixelAt(one, 50, 50)).toEqual([255, 0, 0]);
  await new Promise((resolve) => setTimeout(resolve, 70));
  expect(changedPixels(one, await picture())).toBe(0);
  expect(box.getAnimations().map(({ playState }) => playState)).toEqual(["running"]);
});

test("the colours of a mode are there when a check looks at it", async () => {
  put(`background: rgb(255 0 0); transition: background 60s linear }
    [data-mode="dark"] #box { background: rgb(0 0 255) }`);
  await inEach("mode", async (mode) => {
    const wanted = mode === "dark" ? "rgb(0, 0, 255)" : "rgb(255, 0, 0)";
    expect(getComputedStyle(box).backgroundColor, mode).toBe(wanted);
  });
});
