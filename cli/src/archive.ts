import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";

/** A file of a style: its path in the folder, with forward slashes, and what is in it. */
export type Files = Map<string, Buffer>;

export const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");

const block = 512;

function header(path: string, size: number): Buffer {
  const head = Buffer.alloc(block);
  // A path of more than 100 characters is split at a slash into the two fields that the format has.
  let [prefix, name] = ["", path];
  if (Buffer.byteLength(path) > 100) {
    const at = path.lastIndexOf("/", 154);
    [prefix, name] = [path.slice(0, at), path.slice(at + 1)];
    if (at < 0 || Buffer.byteLength(name) > 100) throw new Error(`The path is too long: ${path}`);
  }
  head.write(name, 0);
  head.write("0000644\0", 100);
  head.write("0000000\0", 108);
  head.write("0000000\0", 116);
  head.write(`${size.toString(8).padStart(11, "0")}\0`, 124);
  head.write("00000000000\0", 136);
  head.write("        ", 148);
  head.write("0", 156);
  head.write("ustar\0", 257);
  head.write("00", 263);
  head.write(prefix, 345);
  const sum = head.reduce((all, one) => all + one, 0);
  head.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  return head;
}

const crcs = Array.from({ length: 256 }, (_, at) => {
  let value = at;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value >>> 0;
});
const crc32 = (data: Buffer) => {
  let value = 0xffffffff;
  for (const one of data) value = (crcs[(value ^ one) & 255] ?? 0) ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
};

/**
 * The files as a .tgz that has the same bytes on every machine and in every year, so that a version can be
 * made again from its tag and still has the hash that a project has written down. That is why the paths are
 * sorted, no time and no owner is in it, and nothing is packed: what a packer writes changes with its version.
 */
export function pack(files: Files): Buffer {
  const parts: Buffer[] = [];
  for (const [path, data] of [...files].sort(([one], [other]) => (one < other ? -1 : 1))) {
    parts.push(header(path, data.length), data);
    parts.push(Buffer.alloc((block - (data.length % block)) % block));
  }
  const tar = Buffer.concat([...parts, Buffer.alloc(block * 2)]);
  const stored: Buffer[] = [Buffer.from([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255])];
  const most = 0xffff;
  for (let at = 0; at < tar.length; at += most) {
    const piece = tar.subarray(at, at + most);
    const start = Buffer.alloc(5);
    start.writeUInt8(at + most >= tar.length ? 1 : 0, 0);
    start.writeUInt16LE(piece.length, 1);
    start.writeUInt16LE(~piece.length & 0xffff, 3);
    stored.push(start, piece);
  }
  const end = Buffer.alloc(8);
  end.writeUInt32LE(crc32(tar), 0);
  end.writeUInt32LE(tar.length, 4);
  return Buffer.concat([...stored, end]);
}

/** The files of a .tgz. A path that leads out of the folder is refused. */
export function unpack(archive: Buffer): Files {
  const tar = gunzipSync(archive);
  const files: Files = new Map();
  const text = (from: number, length: number) => {
    const field = tar.subarray(from, from + length);
    const end = field.indexOf(0);
    return field.subarray(0, end < 0 ? length : end).toString("utf8");
  };
  for (let at = 0; at + block <= tar.length && tar[at] !== 0; ) {
    const prefix = text(at + 345, 155);
    const path = (prefix ? `${prefix}/` : "") + text(at, 100);
    const size = Number.parseInt(text(at + 124, 12), 8);
    if (path.startsWith("/") || /(^|[\\/])\.\.([\\/]|$)|^[a-z]:|\\/i.test(path) || !(size >= 0))
      throw new Error(`The archive has a path that is not allowed: ${path}`);
    if (text(at + 156, 1) === "0")
      files.set(path, Buffer.from(tar.subarray(at + block, at + block + size)));
    at += block + Math.ceil(size / block) * block;
  }
  return files;
}
