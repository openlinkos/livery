"use client";

import { Field } from "@base-ui/react/field";
import {
  type FileInputProps,
  fileInput,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { ErrorCode, type FileRejection, useDropzone } from "react-dropzone";
import { writeFigure } from "../../foundation/figures.ts";
import {
  KeepsOrder,
  stillThere,
  useArrange,
  useControllable,
  useField,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Progress } from "../progress/Progress.tsx";
import { fits, isSame, keyOf } from "./files.ts";

const none: readonly File[] = [];
const isTooMany = ({ errors }: FileRejection) =>
  errors.some(({ code }) => code === ErrorCode.TooManyFiles);

export function FileInput(props: FileInputProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    multiple,
    accept,
    maxSize,
    progress,
    errors,
    label,
    name,
    disabled,
    ref,
  } = withDefaults(fileInput, props);
  const { required, invalid } = useField("FileInput", label);
  const { locale } = useLivery();
  const message = useMessages(fileInput);
  const arrange = useArrange(fileInput);
  const [files, setFiles] = useControllable(value, defaultValue ?? none, onValueChange);
  const [refused, setRefused] = useState<readonly FileRejection[]>([]);
  const writeSize = (bytes: number) => writeFigure(bytes, { measure: "bytes" }, locale);
  const list = useRef<HTMLUListElement>(null);
  /** Reading a folder takes a moment. What is there by then counts, not what was there before. */
  const there = useRef(files);

  const { getRootProps, getInputProps, inputRef, isDragActive } = useDropzone({
    multiple,
    disabled,
    // The control covers the zone, so the browser opens the dialog by itself.
    noClick: true,
    noKeyboard: true,
    ...(maxSize !== undefined && { maxSize }),
    validator: (file) =>
      fits(file, accept) ? null : { code: ErrorCode.FileInvalidType, message: "" },
    onDrop: (taken, rejected) => {
      setRefused(rejected);
      // Which of several files was meant, only the person knows.
      if (rejected.some(isTooMany)) return;
      const added = taken.filter((file) => !there.current.some((other) => isSame(other, file)));
      if (added.length > 0) setFiles(multiple ? [...there.current, ...added] : added);
    },
  });
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

  // The control holds what the list shows, so that the browser sends these files and no others.
  // `refused` is new after every choice, also when the list stays as it was.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useLayoutEffect(() => {
    there.current = files;
    if (!inputRef.current) return;
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    inputRef.current.files = transfer.files;
  }, [files, refused, inputRef]);

  const remove = (index: number) => {
    setFiles(files.filter((_, place) => place !== index));
    const buttons = stillThere(list.current?.querySelectorAll("button") ?? []);
    (buttons[index + 1] ?? buttons[index - 1] ?? inputRef.current)?.focus();
  };

  const why = ({ file, errors }: FileRejection) =>
    errors.some(({ code }) => code === ErrorCode.FileTooLarge)
      ? message("tooLarge", { name: file.name, size: writeSize(maxSize ?? 0) })
      : message("wrongType", { name: file.name });
  const reasons = refused.some(isTooMany) ? [message("onlyOne")] : [...new Set(refused.map(why))];

  return (
    <div {...rootAttributes(fileInput, {})}>
      {arrange("root", {
        zone: (
          <div
            {...getRootProps()}
            {...partAttributes(fileInput, "zone", {
              dropping: isDragActive,
              disabled,
              required,
              invalid,
            })}
          >
            {arrange("zone", {
              icon: (
                <span {...partAttributes(fileInput, "icon")}>
                  <Icon name="upload" />
                </span>
              ),
              prompt: (
                <span
                  {...partAttributes(fileInput, "prompt")}
                  aria-hidden="true"
                  aria-disabled={disabled || undefined}
                >
                  {message(multiple ? "several" : "one")}
                </span>
              ),
              control: (
                <Field.Control
                  {...getInputProps({
                    style: {},
                    tabIndex: 0,
                    "aria-label": label,
                    accept: accept?.join(","),
                  })}
                  {...partAttributes(fileInput, "control")}
                  name={name}
                  required={required}
                />
              ),
            })}
          </div>
        ),
        refused: (
          <div role="status">
            {reasons.length > 0 && (
              <ul {...partAttributes(fileInput, "refused")}>
                {reasons.map((reason) => (
                  <li key={reason} data-livery-own="">
                    {reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ),
        files: files.length > 0 && (
          <ul {...partAttributes(fileInput, "files")} ref={list}>
            {files.map((file, index) => {
              const done = progress?.get(file);
              const error = errors?.get(file);
              return (
                <li {...partAttributes(fileInput, "file")} key={keyOf(file)}>
                  {arrange("file", {
                    name: <span {...partAttributes(fileInput, "name")}>{file.name}</span>,
                    size: (
                      <span {...partAttributes(fileInput, "size")}>{writeSize(file.size)}</span>
                    ),
                    remove: (
                      <IconButton
                        icon="close"
                        emphasis="quiet"
                        label={message("remove", { name: file.name })}
                        disabled={disabled}
                        onPress={() => remove(index)}
                      />
                    ),
                    progress: done !== undefined && (
                      <span {...partAttributes(fileInput, "progress")}>
                        <Progress
                          label={message("sending", { name: file.name })}
                          labelPosition="hidden"
                          value={done * 100}
                        />
                      </span>
                    ),
                    error: error && <span {...partAttributes(fileInput, "error")}>{error}</span>,
                  })}
                </li>
              );
            })}
            <KeepsOrder list={list} of={files} />
          </ul>
        ),
      })}
    </div>
  );
}
