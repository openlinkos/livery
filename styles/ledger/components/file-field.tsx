import { FileText, Upload, X } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { language } from "../lib/language";
import { StandIn } from "../lib/required";
import { IconButton } from "./button";

export interface FileFieldProps {
  files: File[];
  onChange: (files: File[]) => void;
  /** The words of the button, and those after it. */
  action: string;
  drop: string;
  removeLabel: (name: string) => string;
  accept?: Record<string, string[]>;
  maxSize?: number;
}

const size = (bytes: number) =>
  bytes < 1e6
    ? `${Math.max(1, Math.round(bytes / 1e3))} KB`
    : `${(bytes / 1e6).toLocaleString(language(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;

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
        className: "ledger-files",
        "data-over": zone.isDragActive || undefined,
      } as object)}
    >
      <input {...zone.getInputProps({ "aria-label": action })} />
      <p>
        <Upload className="ledger-icon" aria-hidden />
        <button type="button" className="ledger-text-button" onClick={zone.open}>
          {action}
        </button>
        <span>{drop}</span>
      </p>
      <StandIn filled={files.length > 0} />
      {files.length > 0 && (
        <ul>
          {files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${file.size}`}>
              <FileText className="ledger-icon" aria-hidden />
              <span>{file.name}</span>
              <small className="ledger-digits">{size(file.size)}</small>
              <IconButton
                label={removeLabel(file.name)}
                icon={X}
                onClick={() => onChange(files.filter((_, other) => other !== index))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
