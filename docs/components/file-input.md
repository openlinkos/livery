# FileInput

Takes files, by dropping or by choosing, and lists them.

## When to use

- A person hands over one or several files: a logo, a certificate, a backup to restore, pictures for a report.

## When not to use

| Instead of a file input for | Use |
| --- | --- |
| The content of a small file that people have on the clipboard: a key, a certificate | `Textarea` with `type="code"` |
| A picture that stands for a person or a project | This, with `accept="image/*"`, and an `Identity` beside it that shows the picture |
| Files that are on the server already | `Table`, with a button to add more |
| A file that is given to the person | `Button` with the icon `download` and an `href` |

## Examples

In a form the files are sent under the `name`.

```tsx
<Field label="Certificate" help="A PEM file, up to 100 kB.">
  <FileInput name="certificate" accept={[".pem", ".crt"]} maxSize={100000} />
</Field>
```

With `multiple` files are collected, whether they come at once or one after the other.

```tsx
<Field label="Pictures" help="PNG or JPEG, up to 5 MB each.">
  <FileInput name="pictures" multiple accept={["image/png", "image/jpeg"]} maxSize={5000000} />
</Field>
```

Files that are sent while the page is open say how far they are. The project knows each by its `File`.

```tsx
function Backups() {
  const [progress, setProgress] = useState(new Map());
  const send = (files: readonly File[]) => {
    for (const file of files) {
      const request = new XMLHttpRequest();
      request.upload.onprogress = ({ loaded, total }) =>
        setProgress((before) => new Map(before).set(file, loaded / total));
      request.open("POST", "/api/backups");
      request.send(file);
    }
  };
  return (
    <Field label="Backup to restore">
      <FileInput onValueChange={send} progress={progress} accept={[".tar.gz"]} />
    </Field>
  );
}
```

## Props

<!-- generated: props FileInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | `readonly File[]` |  | The files that were taken, when the project keeps them. `[]` when there are none. |
| `defaultValue` | `readonly File[]` |  | The files at the start, when the input keeps them itself. |
| `onValueChange` | `(value: readonly File[]) => void` |  | Called with all files that are there now, when some were added or one was removed. Files that do not fit are never among them. |
| `multiple` | boolean | `false` | Several files can be there. New ones are added to those that are there already. Without it a new file takes the place of the old one. |
| `accept` | list of strings |  | Which files fit, by ending or by type: `.pdf`, `image/png`, `image/*`. Others are refused, with a word why. All fit when it is left out. |
| `maxSize` | number |  | How large one file can be, in bytes. Larger ones are refused. |
| `progress` | `ReadonlyMap<File, number>` |  | For files that are being sent while the page is open: how far each is, from 0 to 1. A file that is not in it shows nothing. |
| `errors` | `ReadonlyMap<File, string>` |  | What went wrong with single files: “The file is damaged.” What concerns all of them is the `error` of the `Field`. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `name` | string |  | Its name in the data of a form, which gets the files themselves. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- The `help` of the `Field` says before anyone tries which files fit and how large they can be: “PNG or JPEG, up to 5 MB each.”
- What to do stands in the zone already. Do not repeat it in the label.
- An entry in `errors` says what is wrong and what helps: “The file is damaged. Export it again.”

## States

| State | What the project does |
| --- | --- |
| A file does not fit | Nothing. The input refuses it, says why, and never gives it to the project. |
| Being sent | Gives the file a number in `progress`. |
| Sent | Takes the file out of `progress`. |
| Not sent, or not accepted by the server | Gives the file its words in `errors`. |
| `disabled` | The files do not matter now, and they are not sent with the form. |

The words why a file was refused go away with the next choice.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the zone, then to the button of each file that removes it. |
| Enter, Space in the zone | Opens the dialog of the system. |
| Ctrl+V or ⌘V in the zone | Takes a file or a picture from the clipboard. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- The zone is the control for files of the browser. It says by itself that it takes files, and which are chosen.
- Dropping is never the only way.
- The files that were refused are read out with the reason. When a file is removed, the focus goes to the next one.

## Do and do not

- Do set `accept` and `maxSize`, and check both on the server again. The browser only believes the name of a file.
- Do keep the files when the form was not accepted. Choosing them again is work.
- Do not start to send a file as soon as it is there if the form still can be left. Start when the form is sent, or offer to stop.
- Do not use it to show files that were sent earlier.

```tsx wrong
<label>
  Upload <input type="file" hidden />
</label>
```

```tsx
<FileInput label="Logo" accept={["image/svg+xml", "image/png"]} maxSize={1000000} />
```

## For styles

<!-- generated: for-styles FileInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="file-input"]` |  | always | Holds the zone and what was taken. |
| `zone` | `[data-livery="file-input.zone"]` | `root` | always | Where files are dropped. Pressing it opens the dialog of the system. Family `field`. |
| `icon` | `[data-livery="file-input.icon"]` | `zone` | always | Holds the icon. |
| `prompt` | `[data-livery="file-input.prompt"]` | `zone` | always | Says what can be done here. |
| `control` | `[data-livery="file-input.control"]` | `zone` | always | The control for files. It covers the zone. Nobody sees it. Acts by keyboard and pointer. |
| `refused` | `[data-livery="file-input.refused"]` | `root` | a file did not fit | Says which files were not taken, and why. |
| `files` | `[data-livery="file-input.files"]` | `root` | there are files | The files that were taken. |
| `file` | `[data-livery="file-input.file"]` | `files` | always, one for each entry | One file, with a button that removes it. |
| `name` | `[data-livery="file-input.name"]` | `file` | there are files | Its name. |
| `size` | `[data-livery="file-input.size"]` | `file` | there are files | How large it is. |
| `progress` | `[data-livery="file-input.progress"]` | `file` | `progress` knows the file | Holds the `Progress` that says how far it is. |
| `error` | `[data-livery="file-input.error"]` | `file` | `errors` knows the file | What is wrong with it. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `zone` | `[data-dropping]` | files are held over it | Files are held over it. | visible |
| `zone` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `zone` | `[data-required]` | it stands in a `Field` with `required` | A file has to be there. | free |
| `zone` | `[data-invalid]` | it stands in a `Field` with an `error` | Its files were not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `file`, `refused`, `error` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `file`, `refused`, `error` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `file` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [hover](../spec/motion.md#moments) | `zone` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `zone` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `zone` | `:focus-visible` |

Movement: A file that is held over it is a state, `data-dropping`.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `FileInput.one` | Drop a file here, or press to choose one | 将文件拖到此处，或点击选择 | Stands in the zone when one file can be there. |
| `FileInput.several` | Drop files here, or press to choose them | 将文件拖到此处，或点击选择，可多选 | Stands in the zone with `multiple`. |
| `FileInput.wrongType` | {name} was not taken: files of this kind do not fit here. | 未添加 {name}：不支持这种文件。 | A file was refused because of `accept`. |
| `FileInput.tooLarge` | {name} was not taken: it is larger than {size}. | 未添加 {name}：文件大于 {size}。 | A file was refused because of `maxSize`. |
| `FileInput.onlyOne` | Nothing was taken: only one file fits here. | 未添加：此处只能放一个文件。 | Several files were dropped where one can be there. |
| `FileInput.remove` | Remove {name} | 移除 {name} | The name of the button that removes a file. |
| `FileInput.sending` | Sending {name} | 正在上传 {name} | The name of the bar that shows how far a file is sent. |

<!-- /generated -->

- `file-input.zone` is the frame, of the family `field`. The focus shows on it, because `file-input.control` covers it and cannot be seen. It has to stay as large as the zone.
- `file-input.progress` holds a `Progress` without its label, because the name of the file stands above it.
- `file-input.file` sets `--lv-size-control` for the button in it.
