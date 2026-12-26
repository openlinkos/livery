import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { files, root } from "./repository.ts";

/** A picture of a document: where the site has it, and its size. */
export interface Image {
  to: string;
  file: string;
  width: number;
  height: number;
}

/** The size that a JPEG names in the first of its frames. */
function sizeOf(image: Buffer) {
  for (let at = 2; at < image.length; at += 2 + image.readUInt16BE(at + 2)) {
    const marker = image[at + 1] ?? 0;
    if (marker >= 0xc0 && marker <= 0xc3)
      return { height: image.readUInt16BE(at + 5), width: image.readUInt16BE(at + 7) };
  }
  throw new Error("This is no JPEG with a size.");
}

/** The pictures in the records of the trials, by their paths in the repository. */
export const images = new Map<string, Image>(
  files("trials/pictures/*.jpg").map((path) => {
    const image = readFileSync(join(root, path));
    const name = createHash("sha256").update(image).digest("hex").slice(0, 8);
    const to = `/assets/pictures/trial-${basename(path, ".jpg")}-${name}.jpg`;
    return [path, { to, file: join(root, path), ...sizeOf(image) }];
  }),
);
/** The same by their addresses on the site. */
export const imageAt = new Map([...images.values()].map((one) => [one.to, one]));
