import type { Browser, Page } from "playwright";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Reads and draws pictures in an empty page of the browser, so that the command needs no library for them. */
export class Pictures {
  private readonly page: Promise<Page>;

  constructor(browser: Browser) {
    this.page = browser.newPage();
  }

  /** How much two pictures of one place differ: the pixels that changed by 3:1 or more, and the strongest change. */
  async apart(
    before: Buffer,
    after: Buffer,
  ): Promise<{ strong: number; any: number; most: number }> {
    return (await this.page).evaluate(
      async ([one = "", other = ""]) => {
        const read = async (data: string) => {
          const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
          const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
          const canvas = new OffscreenCanvas(image.width, image.height);
          const pen = canvas.getContext("2d");
          pen?.drawImage(image, 0, 0);
          return pen?.getImageData(0, 0, image.width, image.height).data ?? new Uint8ClampedArray();
        };
        const [a, b] = [await read(one), await read(other)];
        const line = (part = 0) =>
          part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4;
        const light = (of: Uint8ClampedArray, at: number) =>
          0.2126 * line(of[at]) + 0.7152 * line(of[at + 1]) + 0.0722 * line(of[at + 2]);
        let [strong, any, most] = [0, 0, 1];
        for (let at = 0; at < Math.min(a.length, b.length); at += 4) {
          if (a[at] === b[at] && a[at + 1] === b[at + 1] && a[at + 2] === b[at + 2]) continue;
          any++;
          const [high = 0, low = 0] = [light(a, at), light(b, at)].sort((x, y) => y - x);
          const ratio = (high + 0.05) / (low + 0.05);
          if (ratio >= 3) strong++;
          most = Math.max(most, ratio);
        }
        return { strong, any, most };
      },
      [before.toString("base64"), after.toString("base64")],
    );
  }

  /** The contrast of an ink on a picture of its ground, where the ground is worst for it but for single pixels. */
  async contrastOn(ground: Buffer, ink: number[]): Promise<number> {
    return (await this.page).evaluate(
      async ({ data, ink }) => {
        const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        const canvas = new OffscreenCanvas(image.width, image.height);
        const pen = canvas.getContext("2d");
        pen?.drawImage(image, 0, 0);
        const all = pen?.getImageData(0, 0, image.width, image.height).data ?? [];
        const line = (part = 0) =>
          part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4;
        const light = (r = 0, g = 0, b = 0) =>
          0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b);
        const share = ink[3] ?? 1;
        const ratios: number[] = [];
        for (let at = 0; at < all.length; at += 4) {
          const under = [all[at] ?? 0, all[at + 1] ?? 0, all[at + 2] ?? 0];
          const text = under.map((part, index) => (ink[index] ?? 0) * share + part * (1 - share));
          const [high = 0, low = 0] = [light(...text), light(...under)].sort((x, y) => y - x);
          ratios.push((high + 0.05) / (low + 0.05));
        }
        ratios.sort((x, y) => x - y);
        return ratios[Math.floor(ratios.length * 0.05)] ?? 21;
      },
      { data: ground.toString("base64"), ink },
    );
  }

  /** The picture with a frame around one place. */
  async framed(picture: Buffer, box: Box): Promise<Buffer> {
    const data = await (await this.page).evaluate(
      async ({ data, box }) => {
        const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        const canvas = new OffscreenCanvas(image.width, image.height);
        const pen = canvas.getContext("2d");
        if (!pen) return data;
        pen.drawImage(image, 0, 0);
        for (const [width, colour] of [
          [4, "#ffffff"],
          [2, "#e5007a"],
        ] as const) {
          pen.lineWidth = width;
          pen.strokeStyle = colour;
          pen.strokeRect(box.x - 3, box.y - 3, box.width + 6, box.height + 6);
        }
        const blob = await canvas.convertToBlob({ type: "image/png" });
        const out = new Uint8Array(await blob.arrayBuffer());
        let text = "";
        for (let at = 0; at < out.length; at += 8192)
          text += String.fromCharCode(...out.subarray(at, at + 8192));
        return btoa(text);
      },
      { data: picture.toString("base64"), box },
    );
    return Buffer.from(data, "base64");
  }
}
