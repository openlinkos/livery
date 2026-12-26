import { Field, FileInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const backup = new File(["x".repeat(48_200_000)], "db-primary-eu-central-1a-2026-03-01.tar.gz");
const notes = new File(["x".repeat(812)], "备份说明.txt");
const broken = new File(["x".repeat(3_400_000)], "db-replica.tar.gz");
const progress = new Map([[backup, 0.4]]);
const errors = new Map([[broken, "The file is damaged. Export it again."]]);

function Pictures() {
  const [pictures, setPictures] = useState<readonly File[]>([]);
  return (
    <Field label="Pictures" help={`PNG or JPEG, up to 5 MB each. There are ${pictures.length}.`}>
      <FileInput
        multiple
        value={pictures}
        onValueChange={setPictures}
        accept={["image/png", "image/jpeg"]}
        maxSize={5_000_000}
      />
    </Field>
  );
}

export const examples: readonly Example[] = [
  { title: "Several pictures, and nothing else", Show: Pictures },
  {
    title: "Being sent, waiting, and not accepted",
    Show: () => (
      <Field label="Backups to restore">
        <FileInput
          multiple
          defaultValue={[backup, notes, broken]}
          progress={progress}
          errors={errors}
        />
      </Field>
    ),
  },
  {
    title: "One file, which has to be there",
    Show: () => (
      <Field label="Certificate" help="A PEM file." error="Choose a certificate." required>
        <FileInput accept={[".pem", ".crt"]} />
      </Field>
    ),
  },
  { title: "Not available", Show: () => <FileInput label="Not available" disabled /> },
];
