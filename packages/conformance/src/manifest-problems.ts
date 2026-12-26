import { manifestSchema, type StyleManifest } from "@openlinkos/livery-spec";
import { Ajv2020 } from "ajv/dist/2020.js";

const validate = new Ajv2020({ allErrors: true }).compile(manifestSchema);

/** What is wrong with a manifest, a sentence each. Nothing when it is right. */
export function manifestProblems(manifest: unknown): string[] {
  if (!validate(manifest)) {
    return (validate.errors ?? []).map(({ instancePath, message, params }) => {
      const extra = "additionalProperty" in params ? `: ${params.additionalProperty}` : "";
      return `${instancePath || "manifest"} ${message}${extra}`;
    });
  }
  const { glyphs } = (manifest as StyleManifest).icons;
  const names = new Map<string, string>();
  return Object.entries(glyphs).flatMap(([name, glyph]) => {
    const drawing = JSON.stringify(glyph);
    const first = names.get(drawing);
    names.set(drawing, first ?? name);
    return first ? [`the icons ${first} and ${name} look the same`] : [];
  });
}
