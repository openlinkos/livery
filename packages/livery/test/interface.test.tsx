import { Button, Icon, IconButton, Link, TextInput } from "@openlinkos/livery";
import { expect, test } from "vitest";

// The type checker runs this file too: each line below has to be an error, or it reports the
// directive as unused.
test("a project can only write what the interface allows", () => {
  const written = [
    // @ts-expect-error an intent outside the list
    <Button key="1" intent="red">
      Delete
    </Button>,
    // @ts-expect-error a class name
    <Button key="2" className="big">
      Delete
    </Button>,
    // @ts-expect-error a style
    <Button key="3" style={{ color: "red" }}>
      Delete
    </Button>,
    // @ts-expect-error no children
    <Button key="4" />,
    // @ts-expect-error a name for tests, which find things by role and name
    <Button key="5" data-testid="delete">
      Delete
    </Button>,
    // @ts-expect-error an attribute that the component sets itself
    <IconButton key="6" icon="delete" label="Delete" aria-label="Remove" />,
    // @ts-expect-error an icon without a name
    <IconButton key="7" icon="delete" />,
    // @ts-expect-error an icon that is not on the list
    <Icon key="8" name="Trash2" />,
    // @ts-expect-error a link without an address
    <Link key="9">Machines</Link>,
    // @ts-expect-error the DOM event instead of the value
    <TextInput key="10" label="Name" onChange={(event) => event} />,
    <TextInput key="11" label="Name" onValueChange={(value: string) => value.trim()} />,
  ];
  expect(written).toHaveLength(11);
});
