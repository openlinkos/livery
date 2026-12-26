import {
  Amount,
  Button,
  Code,
  Field,
  FileInput,
  IconButton,
  Section,
  Split,
  Table,
  type TableColumn,
  Time,
  Tree,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { useWords } from "../copy.ts";
import type { Machine } from "../data/machines.ts";
import type { directories, StoredFile } from "../data/output.ts";
import { machineWords } from "../words/machine.ts";
import { type MachineAction, MachineFrame } from "./machine-frame.tsx";

export interface MachineFilesPageProps {
  readonly machine: Machine;
  readonly directories: typeof directories;
  readonly files: Readonly<Record<string, readonly StoredFile[]>>;
  readonly defaultFolder: string;
  /** Files that are on their way to the machine, and how far each one is. */
  readonly sending?: readonly { readonly file: File; readonly done: number }[];
  readonly onNewFolder: (path: string) => void;
  readonly onDownload: (id: string) => void;
  readonly onDelete: (id: string) => void;
  readonly onAct: (action: MachineAction) => void;
}

export function MachineFilesPage(props: MachineFilesPageProps) {
  const { machine, directories, files, defaultFolder, sending = [] } = props;
  const { onNewFolder, onDownload, onDelete, onAct } = props;
  const words = useWords(machineWords);
  const [folder, setFolder] = useState<string | null>(defaultFolder);
  const [chosen, setChosen] = useState<readonly File[]>(sending.map(({ file }) => file));
  const columns = useMemo(
    (): readonly TableColumn<StoredFile>[] => [
      { id: "name", label: words.name, cell: ({ name }) => name, sortValue: ({ name }) => name },
      {
        id: "size",
        label: words.size,
        kind: "number",
        cell: ({ size }) => <Amount value={size} measure="bytes" />,
        sortValue: ({ size }) => size,
      },
      {
        id: "changed",
        label: words.changed,
        cell: ({ changed }) => <Time at={changed} />,
        sortValue: ({ changed }) => changed,
      },
      { id: "owner", label: words.owner, cell: ({ owner }) => <Code>{owner}</Code> },
    ],
    [words],
  );
  const path = `/${folder ?? ""}`;
  return (
    <MachineFrame id={machine.id} machine={machine} tab="files" onAct={onAct}>
      <Split
        sidePosition="start"
        sideWidth="quarter"
        side={
          <Tree
            label={words.folders}
            items={directories.map(({ id, name, parent }) => ({
              id,
              label: name,
              icon: "folder",
              container: true,
              ...(parent && { parent }),
            }))}
            value={folder}
            onValueChange={setFolder}
            defaultOpenItems={["var"]}
          />
        }
      >
        <Section
          title={path}
          actions={
            <Button icon="add" emphasis="quiet" onPress={() => onNewFolder(path)}>
              {words.newFolder}
            </Button>
          }
        >
          <Table
            label={words.filesIn(path)}
            rows={files[folder ?? ""] ?? []}
            columns={columns}
            defaultSort={{ column: "changed", direction: "descending" }}
            rowActions={({ id, name }) => (
              <>
                <IconButton
                  icon="download"
                  label={words.download(name)}
                  onPress={() => onDownload(id)}
                />
                <IconButton
                  icon="delete"
                  label={words.deleteFile(name)}
                  intent="danger"
                  onPress={() => onDelete(id)}
                />
              </>
            )}
            empty={words.folderEmpty}
          />
          <Field label={words.upload}>
            <FileInput
              multiple
              value={chosen}
              onValueChange={setChosen}
              progress={new Map(sending.map(({ file, done }) => [file, done]))}
            />
          </Field>
        </Section>
      </Split>
    </MachineFrame>
  );
}
