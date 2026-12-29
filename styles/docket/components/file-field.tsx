import { TrashIcon } from "@phosphor-icons/react";
import { useDropzone } from "react-dropzone";
import { language } from "../lib/language";
import { StandIn } from "../lib/required";
import { Button, IconButton } from "./button";

export interface FileFieldProps {
  files: File[];
  onChange: (files: File[]) => void;
  /** The words of the button. */
  action: string;
  /** The words after it, that say a file can be dropped here. */
  drop: string;
  /** The name of the button that takes a file away. */
  removeLabel: (name: string) => string;
  /** The kinds of file, by their type, such as `{ "text/csv": [".csv"] }`. */
  accept?: Record<string, string[]>;
  /** In bytes. A larger file is not taken. */
  maxSize?: number;
}

const size = (bytes: number) =>
  bytes < 1e6
    ? `${Math.max(1, Math.round(bytes / 1e3))} KB`
    : `${(bytes / 1e6).toLocaleString(language(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;

/** Files, chosen or dropped. The plane fills up while a file is held over it. */
export function FileField({
  files,
  onChange,
  action,
  drop,
  removeLabel,
  accept,
  maxSize,
}: FileFieldProps) {
  const zone = useDropzone({
    accept,
    maxSize,
    noClick: true,
    noKeyboard: true,
    onDropAccepted: (added) => onChange([...files, ...added]),
  });
  return (
    <div
      {...zone.getRootProps({
        className: "docket-files",
        "data-over": zone.isDragActive || undefined,
      } as object)}
    >
      <input {...zone.getInputProps({ "aria-label": action })} />
      <p>
        <Button small onClick={zone.open}>
          {action}
        </Button>
        <span>{drop}</span>
      </p>
      <StandIn filled={files.length > 0} />
      {files.length > 0 && (
        <ul>
          {files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${file.size}`}>
              <span>{file.name}</span>
              <small className="docket-digits">{size(file.size)}</small>
              <IconButton
                small
                quiet
                label={removeLabel(file.name)}
                icon={TrashIcon}
                onClick={() => onChange(files.filter((_, other) => other !== index))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
