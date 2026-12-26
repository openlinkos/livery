import { text } from "@openlinkos/livery-example";
import { Plus, TestTubes } from "lucide-react";
import { Button } from "../components/button";
import { ListPage } from "../recipes/list-page";
import { Nothing } from "../recipes/states";

export function Samples() {
  return (
    <ListPage
      title={text.samples.title}
      action={
        <Button kind="main" icon={Plus}>
          {text.samples.add}
        </Button>
      }
    >
      <Nothing icon={TestTubes} title={text.samples.empty} what={text.samples.emptyWhat} />
    </ListPage>
  );
}
